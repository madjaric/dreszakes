"use client";
import { memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { weaveNormal } from "./jerseyTexture";
import { INTRO_LENGTH, centerOn, frontIndex, rig, step, touch, useHanger, type HangerItem } from "./hangerStore";

export type Quality = "high" | "medium" | "low";

/**
 * The showroom carousel.
 *
 * A circular chrome rail carried by a central mast; every jersey hangs on its own hanger and
 * faces outwards, so the one at the front is always seen square-on and nothing covers its crest
 * or sponsor. Spacing is derived from the jersey count, so shirts never overlap.
 *
 * Performance budget (measured against the previous version, see the audit):
 *  - ~50 draw calls: each hanger is one merged mesh, front + back cloth are one mesh (vertex
 *    colours darken the back), static rack parts are merged per material, hit planes are not drawn.
 *  - No real-time reflection pass; contact shadows are rendered once.
 *  - Textures decode off the main thread (ImageBitmapLoader) and upload one per frame, front first.
 *  - Shaders compile asynchronously before the scene is shown.
 *  - Quality steps down automatically when the frame rate drops; idle rendering is 30 fps on phones.
 */
const RAIL_Y = 1.32;
const CLOTH_H = 1.86;
const FLOOR_Y = -1.74;
const MAST_TOP = RAIL_Y + 1.05;
const SLOT = 1.82; // arc length reserved per jersey (widest shirts are ~1.86 × aspect)
const QUALITY_ORDER: Quality[] = ["high", "medium", "low"];

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);
const damp = THREE.MathUtils.damp;

/** Draped cloth of unit width: chest curvature, hem folds, shoulder drape. */
function clothSheet(sx: number, sy: number, seed: number, back: boolean) {
  const g = new THREE.PlaneGeometry(1, CLOTH_H, sx, sy);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5;
    const v = p.getY(i) / CLOTH_H + 0.5;
    const chest = Math.cos((u - 0.5) * Math.PI);
    const hem = 1 - smooth(0, 0.72, v);
    let z = 0.15 * chest * (0.5 + 0.5 * Math.sin(v * Math.PI));
    z += 0.022 * Math.sin(u * Math.PI * 6 + seed * 1.7) * hem;
    z += 0.01 * Math.sin((u - 0.5) * 18 + (1 - v) * 5 + seed);
    z -= 0.1 * Math.pow(Math.abs(u - 0.5) * 2, 3);
    p.setZ(i, back ? -z * 0.55 - 0.035 : z);
  }
  g.computeVertexNormals();
  // Vertex colour: full brightness in front, half at the back (one mesh, one material).
  const shade = back ? 0.5 : 1;
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Array(p.count * 3).fill(shade), 3));
  return g;
}
function clothGeometry(seg: [number, number], seed: number, withBack: boolean) {
  const front = clothSheet(seg[0], seg[1], seed, false);
  if (!withBack) return front;
  const back = clothSheet(Math.round(seg[0] / 2), Math.round(seg[1] / 2), seed, true);
  const merged = mergeGeometries([front, back])!;
  front.dispose();
  back.dispose();
  return merged;
}

/** Fabric with a wind ripple injected into the standard vertex pipeline (lighting stays correct). */
function fabricMaterial(map: THREE.Texture, quality: Quality, seed: number) {
  const m = new THREE.MeshStandardMaterial({
    map,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0,
    vertexColors: true,
    normalMap: quality === "low" ? null : weaveNormal(),
    normalScale: new THREE.Vector2(0.2, 0.2),
  });
  const uniforms = { uTime: { value: 0 }, uAmp: { value: 0.01 }, uSeed: { value: seed } };
  m.userData.uniforms = uniforms;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;\nuniform float uAmp;\nuniform float uSeed;")
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
        float dzkW = 1.0 - uv.y; dzkW *= dzkW;
        float dzkPh = uTime * 1.2 + uSeed + position.x * 5.6 + position.y * 1.6;
        objectNormal.x -= cos(dzkPh) * uAmp * 5.6 * dzkW;
        objectNormal = normalize(objectNormal);`,
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.z += sin(dzkPh) * uAmp * dzkW;");
  };
  // Every jersey shares one shader program per quality tier.
  m.customProgramCacheKey = () => `dzk-fabric-${quality === "low" ? "l" : "n"}`;
  return m;
}

const chrome = new THREE.MeshStandardMaterial({ color: "#e2e6e9", metalness: 1, roughness: 0.14 });
const brushed = new THREE.MeshStandardMaterial({ color: "#9aa1a8", metalness: 1, roughness: 0.34 });
const gunmetal = new THREE.MeshStandardMaterial({ color: "#2b3035", metalness: 1, roughness: 0.42 });

/** Hanger as one merged mesh: hook round the rail, neck, knob, shaped shoulder bar, lower bar. */
function hangerGeometry(width: number) {
  const w = Math.min(0.62, width * 0.36);
  const parts: THREE.BufferGeometry[] = [];
  const hook = new THREE.TorusGeometry(0.064, 0.011, 8, 24, Math.PI * 1.5);
  hook.rotateZ(Math.PI * 0.8);
  hook.rotateY(Math.PI / 2);
  hook.translate(0, -0.066, 0);
  parts.push(hook);
  const neck = new THREE.CylinderGeometry(0.011, 0.013, 0.055, 8);
  neck.translate(0, -0.147, 0.011);
  parts.push(neck);
  const knob = new THREE.SphereGeometry(0.022, 10, 8);
  knob.translate(0, -0.172, 0.018);
  parts.push(knob);
  const shoulder = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-w, -0.34, 0),
    new THREE.Vector3(-w * 0.62, -0.26, 0.012),
    new THREE.Vector3(-w * 0.22, -0.185, 0.02),
    new THREE.Vector3(0, -0.165, 0.022),
    new THREE.Vector3(w * 0.22, -0.185, 0.02),
    new THREE.Vector3(w * 0.62, -0.26, 0.012),
    new THREE.Vector3(w, -0.34, 0),
  ]);
  parts.push(new THREE.TubeGeometry(shoulder, 32, 0.017, 8));
  parts.push(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-w, -0.34, 0), new THREE.Vector3(w, -0.34, 0)), 2, 0.009, 6));
  const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
  parts.forEach((g) => g.dispose());
  return merged;
}

type Shared = { cloth: THREE.BufferGeometry[]; hit: THREE.BufferGeometry };
const hitMaterial = new THREE.MeshBasicMaterial({ visible: false }); // raycast only, never drawn

const Jersey = memo(function Jersey({ index, item, radius, quality, shared, tex, onOpen }: { index: number; item: HangerItem; radius: number; quality: Quality; shared: Shared; tex: THREE.Texture | null; onOpen: (i: number) => void }) {
  const pivot = useRef<THREE.Group>(null!);
  const cloth = useRef<THREE.Group>(null!);
  const hit = useRef<THREE.Mesh>(null!);
  const seed = index * 2.399 + 0.7;
  const angle = index * step();
  const sim = useRef({ th: 0, thV: 0, ph: 0, phV: 0, out: 0, lift: 0, k: 0, wasActive: false, born: -1 });
  const w = CLOTH_H * item.aspect;
  const hanger = useMemo(() => hangerGeometry(w), [w]);
  useEffect(() => () => hanger.dispose(), [hanger]);

  const mat = useMemo(() => (tex ? fabricMaterial(tex, quality, seed) : null), [tex, quality, seed]);
  useEffect(() => () => mat?.dispose(), [mat]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = sim.current;
    const st = useHanger.getState();
    const t = state.clock.elapsedTime;
    // How squarely this jersey faces the camera: 1 = front, -1 = far side of the rack.
    const facing = Math.cos(angle + rig.rot);
    const isActive = rig.mobile ? st.front === index && !rig.dragging : st.active === index;
    if (isActive && !s.wasActive) s.phV += 0.5;
    s.wasActive = isActive;

    // Pendulum: the rack's angular acceleration swings the shirt along the rail, plus a little air.
    const air = Math.sin(t * 0.7 + seed) * 0.045 + Math.sin(t * 1.9 + seed * 2.1) * 0.018;
    s.thV += (-24 * s.th - 3.4 * s.thV - rig.rotAcc * radius * 0.05 + air) * dt;
    s.th = THREE.MathUtils.clamp(s.th + s.thV * dt, -0.45, 0.45);
    s.phV += (-22 * s.ph - 3.6 * s.phV + air * 0.6) * dt;
    s.ph += s.phV * dt;

    s.out = damp(s.out, isActive ? 0.85 : 0, 5, dt);
    s.lift = damp(s.lift, isActive ? 0.05 : 0, 5, dt);
    pivot.current.rotation.set(s.ph, 0, s.th);
    pivot.current.position.set(0, s.lift, s.out);
    cloth.current.rotation.y = damp(cloth.current.rotation.y, isActive ? Math.sin(t * 0.8) * 0.2 : 0, 3, dt);

    // Only shirts turned towards the camera can be picked.
    hit.current.visible = facing > 0.45;

    if (mat) {
      // A shirt that arrives after the intro fades in instead of popping.
      if (s.born < 0) s.born = t;
      const arrive = smooth(0, 0.6, t - s.born);
      const lit = rig.introSkip ? 1 : smooth(0.3 + (1 - facing) * 0.35, 1.9 + (1 - facing) * 0.35, rig.introT);
      const depth = 0.34 + 0.66 * smooth(-0.6, 0.35, facing);
      const focus = st.active === null || isActive ? 1 : 0.5;
      s.k = damp(s.k, lit * depth * focus * arrive, 6, dt);
      mat.color.setScalar(s.k);
      const u = mat.userData.uniforms;
      u.uTime.value = t;
      u.uAmp.value = 0.009 + Math.min(0.028, Math.abs(s.thV) * 0.03);
    }
  });

  return (
    <group position={[Math.sin(angle) * radius, RAIL_Y, Math.cos(angle) * radius]} rotation={[0, angle, 0]}>
      <group ref={pivot}>
        <mesh geometry={hanger} material={chrome} />
        <group ref={cloth} position={[0, -0.215 - CLOTH_H / 2, 0]}>
          {mat && <mesh geometry={shared.cloth[index % shared.cloth.length]} material={mat} scale={[w, 1, 1]} />}
          <mesh
            ref={hit}
            geometry={shared.hit}
            material={hitMaterial}
            scale-x={w * 0.7}
            position={[0, 0, 0.14]}
            onPointerOver={(e) => { e.stopPropagation(); if (!rig.dragging && !rig.mobile) { useHanger.getState().setActive(index); touch(); document.body.style.cursor = "pointer"; } }}
            onPointerOut={() => { document.body.style.cursor = ""; }}
            onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onOpen(index); }}
          />
        </group>
      </group>
    </group>
  );
});

/** The rack: mast, hub, spokes, tension rods, rail and a weighted base — merged per material. */
function Rack({ radius, quality }: { radius: number; quality: Quality }) {
  const led = useRef<THREE.MeshStandardMaterial>(null!);
  const crown = useRef<THREE.MeshStandardMaterial>(null!);
  const geo = useMemo(() => {
    const SPOKES = 6;
    const seg = quality === "low" ? 72 : 144;
    const ch: THREE.BufferGeometry[] = [], br: THREE.BufferGeometry[] = [], gm: THREE.BufferGeometry[] = [];
    const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
    const rail = new THREE.TorusGeometry(radius, 0.03, 12, seg); rail.rotateX(Math.PI / 2); rail.translate(0, RAIL_Y, 0); ch.push(rail);
    const channel = new THREE.TorusGeometry(radius + 0.012, 0.016, 8, seg); channel.rotateX(Math.PI / 2); channel.translate(0, RAIL_Y + 0.085, 0); gm.push(channel);
    const from = new THREE.Vector3(0, MAST_TOP - 0.06, 0);
    for (let i = 0; i < SPOKES; i++) {
      const a = (i / SPOKES) * Math.PI * 2 + Math.PI / SPOKES;
      const spoke = new THREE.CylinderGeometry(0.014, 0.02, radius, 8); spoke.rotateX(Math.PI / 2); spoke.translate(0, RAIL_Y + 0.085, radius / 2); spoke.rotateY(a); br.push(spoke);
      const ball = new THREE.SphereGeometry(0.04, 12, 8); ball.translate(0, RAIL_Y + 0.085, radius); ball.rotateY(a); ch.push(ball);
      const to = new THREE.Vector3(Math.sin(a) * radius, RAIL_Y, Math.cos(a) * radius);
      const rod = new THREE.CylinderGeometry(0.005, 0.005, from.distanceTo(to), 5);
      rod.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
      const mid = from.clone().add(to).multiplyScalar(0.5); rod.translate(mid.x, mid.y, mid.z); ch.push(rod);
    }
    const mast = new THREE.CylinderGeometry(0.06, 0.075, MAST_TOP - FLOOR_Y, 24); mast.translate(0, (MAST_TOP + FLOOR_Y) / 2, 0); gm.push(mast);
    const hub = new THREE.CylinderGeometry(0.17, 0.17, 0.11, 32); hub.translate(0, RAIL_Y + 0.085, 0); ch.push(hub);
    const cap = new THREE.CylinderGeometry(0.1, 0.085, 0.12, 24); cap.translate(0, MAST_TOP, 0); ch.push(cap);
    const base = new THREE.CylinderGeometry(1.35, 1.5, 0.06, 64); base.translate(0, FLOOR_Y + 0.03, 0); gm.push(base);
    const foot = new THREE.CylinderGeometry(0.2, 0.34, 0.12, 32); foot.translate(0, FLOOR_Y + 0.11, 0); ch.push(foot);
    const ledRing = new THREE.TorusGeometry(radius - 0.012, 0.007, 6, seg); ledRing.rotateX(Math.PI / 2); ledRing.translate(0, RAIL_Y + 0.085, 0);
    const crownRing = new THREE.TorusGeometry(0.62, 0.012, 6, 64); crownRing.rotateX(Math.PI / 2); crownRing.translate(0, MAST_TOP - 0.2, 0);
    const merge = (list: THREE.BufferGeometry[]) => { const m = mergeGeometries(list.map(flat))!; list.forEach((g) => g.dispose()); return m; };
    return { chrome: merge(ch), brushed: merge(br), gunmetal: merge(gm), led: ledRing, crown: crownRing };
  }, [radius, quality]);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  useFrame(() => {
    const k = rig.introSkip ? 1 : smooth(0.2, 1.6, rig.introT);
    const flick = rig.introSkip || rig.introT > 1.1 ? 1 : 0.5 + 0.5 * Math.sin(rig.introT * 52);
    led.current.emissiveIntensity = 2.6 * k * flick;
    crown.current.emissiveIntensity = 3.2 * k * flick;
  });

  return (
    <group>
      <mesh geometry={geo.chrome} material={chrome} />
      <mesh geometry={geo.brushed} material={brushed} />
      <mesh geometry={geo.gunmetal} material={gunmetal} />
      <mesh geometry={geo.led}><meshStandardMaterial ref={led} color="#101214" emissive="#eef4ff" emissiveIntensity={0} toneMapped={false} /></mesh>
      <mesh geometry={geo.crown}><meshStandardMaterial ref={crown} color="#101214" emissive="#f4f7ff" emissiveIntensity={0} toneMapped={false} /></mesh>
    </group>
  );
}

/** Soft radial shadow under the base: a 64 px gradient texture, no render pass. */
function floorBlob() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(0,0,0,0.85)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Stage({ radius, quality, shift, idleFps, shadowKey, children }: { radius: number; quality: Quality; shift: number; idleFps: number; shadowKey: number; children: React.ReactNode }) {
  const spin = useRef<THREE.Group>(null!);
  const key = useRef<THREE.SpotLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const rimL = useRef<THREE.SpotLight>(null!);
  const rimR = useRef<THREE.SpotLight>(null!);
  const keyTarget = useMemo(() => new THREE.Object3D(), []);
  const blob = useMemo(() => floorBlob(), []);
  useEffect(() => () => blob.dispose(), [blob]);
  const { scene, camera, size, invalidate } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const persp = camera as THREE.PerspectiveCamera;

  // Shift the picture sideways without skewing the rack: text sits on the left on wide screens.
  useEffect(() => {
    if (shift) persp.setViewOffset(size.width, size.height, -size.width * shift, 0, size.width, size.height);
    else persp.clearViewOffset();
    persp.updateProjectionMatrix();
  }, [persp, size.width, size.height, shift]);

  // Frame driver ("demand" loop): full rate while anything moves fast, reduced rate when idle.
  useEffect(() => {
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const busy = rig.dragging || !rig.introSkip || useHanger.getState().active !== null || Math.abs(rig.targetRot - rig.rot) > 0.002 || performance.now() < rig.idleAfter - 4000;
      if (busy || now - last >= 1000 / idleFps - 2) { last = now; invalidate(); }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [invalidate, idleFps]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    if (!rig.introSkip) {
      rig.introT += dt;
      if (rig.introT >= INTRO_LENGTH) {
        rig.introSkip = true;
        useHanger.getState().setIntro(false);
      }
    }
    const it = rig.introSkip ? INTRO_LENGTH : rig.introT;
    const e = easeOut(it / INTRO_LENGTH);
    const lit = rig.introSkip ? 1 : smooth(0.25, 2.1, it);

    // Idle: the rack turns slowly on its own; any interaction holds it still for a while.
    const hovering = useHanger.getState().active !== null;
    if (!rig.dragging && !hovering && rig.introSkip && performance.now() > rig.idleAfter) rig.targetRot -= 0.045 * dt;

    const prev = rig.rot;
    rig.rot = damp(rig.rot, rig.targetRot, rig.dragging ? 16 : 4, dt);
    const vel = (rig.rot - prev) / dt;
    rig.rotAcc = THREE.MathUtils.clamp((vel - rig.rotVel) / dt, -12, 12);
    rig.rotVel = vel;
    spin.current.rotation.y = rig.rot + (1 - e) * 1.25;
    useHanger.getState().setFront(frontIndex());

    scene.environmentIntensity = 0.05 + 0.95 * lit;
    key.current.intensity = 420 * lit;
    fill.current.intensity = 1.25 * lit;
    rimL.current.intensity = 150 * lit;
    rimR.current.intensity = 150 * lit;

    // Camera: slightly above the rail, looking down into the ring; gentle parallax and intro dolly.
    const mobile = rig.mobile;
    // Phones/tablets: frame the front jersey at ~40% of the stage height (neighbours peek in at the
    // sides); wide screens keep the whole ring in view.
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(persp.fov / 2));
    const fitDist = (CLOTH_H / 0.4) / (2 * tanHalf);
    const dist = (mobile ? THREE.MathUtils.clamp(fitDist, 5.6, 8.5) : 9.3) + (1 - e) * 2.6;
    const px = rig.pointerX * (mobile ? 0 : 0.55);
    const py = rig.pointerY * (mobile ? 0 : 0.22);
    camera.position.x = damp(camera.position.x, px, 2.5, dt);
    camera.position.y = damp(camera.position.y, (mobile ? 1.15 : 1.0) - py, 2.5, dt);
    camera.position.z = damp(camera.position.z, dist, 2.5, dt);
    look.set(px * 0.25, mobile ? 0.42 : 0.3, mobile ? -radius * 0.12 : -radius * 0.22);
    camera.lookAt(look);

    // Drag sensitivity: one jersey slot ≈ the on-screen width of the front shirt.
    const frontWidthPx = (CLOTH_H * 0.8 * size.height) / (2 * dist * tanHalf);
    rig.radPerPx = step() / Math.max(120, frontWidthPx * 1.15);
  });

  return (
    <>
      <color attach="background" args={["#070809"]} />
      <fog attach="fog" args={["#070809", 12, 14 + radius * 2.8]} />
      <hemisphereLight args={["#dfe6f2", "#0a0b0d", 0.55]} />
      <spotLight ref={key} position={[0.8, 4.6, 8.4]} angle={0.95} penumbra={1} intensity={0} color="#fff6ec" distance={30} target={keyTarget} />
      <primitive object={keyTarget} position={[0, -0.1, -1]} />
      <directionalLight ref={fill} position={[-4, 1.5, 8]} intensity={0} color="#e6edff" />
      <spotLight ref={rimL} position={[-radius - 2, 3.2, -radius * 0.6]} angle={0.9} penumbra={1} intensity={0} color="#bcd0ff" distance={30} />
      <spotLight ref={rimR} position={[radius + 2, 3.2, -radius * 0.6]} angle={0.9} penumbra={1} intensity={0} color="#ffe9d6" distance={30} />

      <group position={[0, 0, -radius]}>
        <group ref={spin}>{children}</group>
        {/* Polished showroom floor: reflects the studio environment, no extra render pass. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
          <circleGeometry args={[40, 48]} />
          <meshStandardMaterial color="#0b0c0e" roughness={0.32} metalness={0.72} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y + 0.004, 0]}>
          <planeGeometry args={[radius * 2.6, radius * 2.6]} />
          <meshBasicMaterial map={blob} transparent depthWrite={false} opacity={0.9} />
        </mesh>
        {quality !== "low" && (
          // Rendered once after the jerseys are in place: the rack turns about its own axis, so the shadow ring stays put.
          <ContactShadows key={shadowKey} position={[0, FLOOR_Y + 0.006, 0]} opacity={0.55} scale={radius * 2 + 4} blur={2.4} far={3.7} resolution={quality === "high" ? 512 : 256} frames={1} color="#000000" />
        )}
      </group>

      <Environment resolution={quality === "low" ? 64 : 128} frames={1}>
        <color attach="background" args={["#040506"]} />
        <Lightformer form="ring" intensity={4.5} position={[0, 6, -2]} rotation={[Math.PI / 2, 0, 0]} scale={7} />
        <Lightformer form="rect" intensity={3} position={[0, 3.5, 9]} scale={[12, 1.2, 1]} />
        <Lightformer form="rect" intensity={2.4} position={[-9, 1.5, 2]} rotation={[0, Math.PI / 2.3, 0]} scale={[6, 3.5, 1]} color="#dfe8ff" />
        <Lightformer form="rect" intensity={2} position={[9, 1, 2]} rotation={[0, -Math.PI / 2.3, 0]} scale={[5, 2.5, 1]} color="#fff0e0" />
        <Lightformer form="rect" intensity={0.8} position={[0, -1, 8]} scale={[14, 0.4, 1]} />
      </Environment>
    </>
  );
}

/**
 * Loads jersey textures front-first: decode off the main thread, then upload to the GPU one per
 * frame, so no single task blocks input. Compiles the fabric shader asynchronously before the
 * first jersey appears and reports when the scene may be revealed.
 */
function Loader({ items, quality, onTexture, onReady }: { items: HangerItem[]; quality: Quality; onTexture: (i: number, t: THREE.Texture) => void; onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let alive = true;
    const n = items.length;
    const order: number[] = [];
    for (let k = 0; order.length < n; k++) { order.push(k % n); if (k && order.length < n) order.push((n - k) % n); }
    const uniq = [...new Set(order)];
    const loader = new THREE.ImageBitmapLoader();
    loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });
    const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));
    (async () => {
      // Compile the shared fabric program (and the rack's) without blocking the main thread.
      const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      dummyTex.needsUpdate = true;
      const dummy = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), fabricMaterial(dummyTex, quality, 0));
      dummy.geometry.setAttribute("color", new THREE.Float32BufferAttribute(new Array(dummy.geometry.attributes.position.count * 3).fill(1), 3));
      dummy.position.set(0, -50, 0);
      scene.add(dummy);
      try { await gl.compileAsync(scene, camera); } catch { /* falls back to compiling on first render */ }
      scene.remove(dummy);
      dummy.geometry.dispose();
      (dummy.material as THREE.Material).dispose();
      dummyTex.dispose();
      if (!alive) return;
      onReady();
      for (const i of uniq) {
        const src = items[i]?.image;
        if (!src || !alive) continue;
        try {
          const bmp = await loader.loadAsync(src);
          if (!alive) { bmp.close?.(); return; }
          const tex = new THREE.Texture(bmp as unknown as HTMLImageElement);
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = quality === "high" ? 4 : 2;
          tex.flipY = false;
          tex.needsUpdate = true;
          await nextFrame();
          gl.initTexture(tex); // upload now, one texture per frame
          onTexture(i, tex);
        } catch { /* a missing jersey leaves an empty hanger */ }
        await nextFrame();
      }
    })();
    return () => { alive = false; };
    // Loaded once per item list; a later quality step keeps the textures already on the GPU.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  return null;
}

export default function HangerCanvas({ items, quality: initialQuality, playIntro, shift, onOpen, onLost }: { items: HangerItem[]; quality: Quality; playIntro: boolean; shift: number; onOpen: (i: number) => void; onLost: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const [dpr, setDpr] = useState(1);
  const [textures, setTextures] = useState<(THREE.Texture | null)[]>(() => items.map(() => null));
  const mobile = rig.mobile;
  const radius = Math.max(3.4, (items.length * SLOT) / (Math.PI * 2));
  const loaded = textures.filter(Boolean).length;
  const idleFps = mobile || quality !== "high" ? 30 : 60;

  const shared = useMemo<Shared>(() => {
    const seg: [number, number] = quality === "high" ? [30, 38] : quality === "medium" ? [22, 28] : [14, 18];
    return { cloth: [0.7, 3.1, 5.5].map((s) => clothGeometry(seg, s, quality !== "low")), hit: new THREE.PlaneGeometry(1, CLOTH_H * 0.96) };
  }, [quality]);
  useEffect(() => () => { shared.cloth.forEach((g) => g.dispose()); shared.hit.dispose(); }, [shared]);
  // Textures live as long as the canvas (quality changes reuse them); released once on unmount.
  const texRef = useRef(textures);
  texRef.current = textures;
  useEffect(() => () => texRef.current.forEach((t) => t?.dispose()), []);

  useMemo(() => {
    rig.count = items.length;
    rig.rot = rig.targetRot = 0;
    rig.introT = 0;
    rig.introSkip = !playIntro;
  }, [items.length, playIntro]);

  useEffect(() => {
    useHanger.getState().setIntro(playIntro);
    const cap = initialQuality === "low" ? 1 : rig.mobile ? 1.5 : 1.5;
    setDpr(Math.min(window.devicePixelRatio || 1, cap));
    const el = wrap.current!;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    const vis = () => setOnScreen(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); document.body.style.cursor = ""; useHanger.getState().setReady(false); };
  }, [playIntro, initialQuality]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={dpr}
        frameloop={onScreen ? "demand" : "never"}
        camera={{ position: [0, 1.25, 12.5], fov: mobile ? 40 : 30, near: 0.1, far: 80 }}
        gl={{ antialias: quality !== "low", alpha: false, powerPreference: "high-performance", stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
          gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); });
        }}
        aria-hidden
      >
        <PerformanceMonitor
          // Idle frames are capped on purpose, so "slow" means well below that cap, not below 60.
          bounds={() => [idleFps * 0.75, idleFps]}
          flipflops={3}
          onDecline={() => {
            // First lower the resolution, then step the scene down a tier.
            setDpr((d) => {
              if (d > 1) return 1;
              setQuality((q) => QUALITY_ORDER[Math.min(QUALITY_ORDER.length - 1, QUALITY_ORDER.indexOf(q) + 1)]);
              return d;
            });
          }}
        />
        <Suspense fallback={null}>
          <Stage radius={radius} quality={quality} shift={shift} idleFps={idleFps} shadowKey={loaded === items.length ? 1 : 0}>
            <Rack radius={radius} quality={quality} />
            {items.map((it, i) => (
              <Jersey key={it.slug + i} index={i} item={it} radius={radius} quality={quality} shared={shared} tex={textures[i]} onOpen={onOpen} />
            ))}
          </Stage>
          <Loader
            items={items}
            quality={quality}
            onReady={() => useHanger.getState().setReady(true)}
            onTexture={(i, t) => setTextures((prev) => { const next = prev.slice(); next[i] = t; return next; })}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

export { centerOn };
