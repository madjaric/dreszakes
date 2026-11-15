"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, MeshReflectorMaterial, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { weaveNormal } from "./jerseyTexture";
import { INTRO_LENGTH, centerOn, frontIndex, rig, step, touch, useHanger, type HangerItem } from "./hangerStore";

export type Quality = "high" | "medium" | "low";

/**
 * The showroom carousel.
 *
 * A circular chrome rail carried by a central mast; every jersey hangs on its own hanger and
 * faces outwards, so the one at the front is always seen square-on and nothing covers its crest
 * or sponsor. The rack turns slowly, the jerseys behind recede into the dark and give the scene
 * depth. Spacing is derived from the jersey count, so 22 shirts never overlap.
 */
const RAIL_Y = 1.32;
const CLOTH_H = 1.86;
const FLOOR_Y = -1.74;
const MAST_TOP = RAIL_Y + 1.05;
const SLOT = 1.82; // arc length reserved per jersey (widest shirts are ~1.86 × aspect)

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const easeOut = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);
const damp = THREE.MathUtils.damp;

/** Draped cloth of unit width: chest curvature, hem folds, shoulder drape, sleeves falling back. */
function clothGeometry(sx: number, sy: number, seed: number, back: boolean) {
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
  return g;
}

/** Fabric with a wind ripple injected into the standard vertex pipeline (lighting stays correct). */
function fabricMaterial(map: THREE.Texture, quality: Quality, back: boolean, seed: number) {
  const base = {
    map,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0,
    normalMap: quality === "low" ? null : weaveNormal(),
    normalScale: new THREE.Vector2(0.2, 0.2),
  };
  const m =
    quality === "high" && !back
      ? new THREE.MeshPhysicalMaterial({ ...base, sheen: 0.5, sheenRoughness: 0.55, sheenColor: new THREE.Color("#ffffff") })
      : new THREE.MeshStandardMaterial(base);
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
  m.customProgramCacheKey = () => `dzk-fabric-${quality}-${back ? 1 : 0}`;
  return m;
}

const chrome = new THREE.MeshStandardMaterial({ color: "#e2e6e9", metalness: 1, roughness: 0.12 });
const brushed = new THREE.MeshStandardMaterial({ color: "#9aa1a8", metalness: 1, roughness: 0.34 });
const gunmetal = new THREE.MeshStandardMaterial({ color: "#2b3035", metalness: 1, roughness: 0.42 });

const loader = new THREE.TextureLoader();
const texCache = new Map<string, Promise<THREE.Texture>>();
function loadTexture(src: string) {
  if (!texCache.has(src)) {
    texCache.set(
      src,
      loader.loadAsync(src).then((t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        return t;
      }),
    );
  }
  return texCache.get(src)!;
}

/** Contoured hanger: hook wrapped round the rail, neck, shaped shoulder bar and a lower bar. */
function Hanger({ width }: { width: number }) {
  const { bar, lower } = useMemo(() => {
    const w = Math.min(0.62, width * 0.36);
    const shoulder = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-w, -0.34, 0),
      new THREE.Vector3(-w * 0.62, -0.26, 0.012),
      new THREE.Vector3(-w * 0.22, -0.185, 0.02),
      new THREE.Vector3(0, -0.165, 0.022),
      new THREE.Vector3(w * 0.22, -0.185, 0.02),
      new THREE.Vector3(w * 0.62, -0.26, 0.012),
      new THREE.Vector3(w, -0.34, 0),
    ]);
    return {
      bar: new THREE.TubeGeometry(shoulder, 40, 0.017, 10),
      lower: new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(-w, -0.34, 0), new THREE.Vector3(w, -0.34, 0)), 2, 0.009, 8),
    };
  }, [width]);
  useEffect(() => () => { bar.dispose(); lower.dispose(); }, [bar, lower]);
  return (
    <group>
      {/* The hook encircles the rail tube, so its loop lies across the rail. */}
      <group rotation={[0, Math.PI / 2, 0]} position={[0, -0.066, 0]}>
        <mesh material={chrome} rotation={[0, 0, Math.PI * 0.8]}>
          <torusGeometry args={[0.064, 0.011, 10, 32, Math.PI * 1.5]} />
        </mesh>
      </group>
      <mesh material={chrome} position={[0, -0.147, 0.011]}>
        <cylinderGeometry args={[0.011, 0.013, 0.055, 10]} />
      </mesh>
      <mesh material={chrome} position={[0, -0.172, 0.018]}>
        <sphereGeometry args={[0.022, 12, 10]} />
      </mesh>
      <mesh material={chrome} geometry={bar} />
      <mesh material={brushed} geometry={lower} />
    </group>
  );
}

type Shared = { front: THREE.BufferGeometry[]; back: THREE.BufferGeometry[]; hit: THREE.BufferGeometry };

function Jersey({ index, item, radius, quality, shared, onOpen }: { index: number; item: HangerItem; radius: number; quality: Quality; shared: Shared; onOpen: (i: number) => void }) {
  const pivot = useRef<THREE.Group>(null!);
  const cloth = useRef<THREE.Group>(null!);
  const hit = useRef<THREE.Mesh>(null!);
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const seed = index * 2.399 + 0.7;
  const angle = index * step();
  const sim = useRef({ th: 0, thV: 0, ph: 0, phV: 0, out: 0, lift: 0, k: 0, wasActive: false });

  useEffect(() => {
    let alive = true;
    if (item.image) loadTexture(item.image).then((t) => alive && setTex(t), () => {});
    return () => { alive = false; };
  }, [item.image]);

  const mats = useMemo(() => {
    if (!tex) return null;
    const fm = fabricMaterial(tex, quality, false, seed);
    const bm = quality === "low" ? null : fabricMaterial(tex, quality, true, seed);
    return { fm, bm };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, quality]);
  useEffect(() => () => { mats?.fm.dispose(); mats?.bm?.dispose(); }, [mats]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30);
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
    hit.current.scale.setScalar(facing > 0.45 ? 1 : 0.0001);

    if (mats) {
      const lit = rig.introSkip ? 1 : smooth(0.3 + (1 - facing) * 0.35, 1.9 + (1 - facing) * 0.35, rig.introT);
      const depth = 0.34 + 0.66 * smooth(-0.6, 0.35, facing);
      const focus = st.active === null || isActive ? 1 : 0.5;
      s.k = damp(s.k, lit * depth * focus, 6, dt);
      mats.fm.color.setScalar(s.k);
      mats.bm?.color.setScalar(s.k * 0.5);
      const amp = 0.009 + Math.min(0.028, Math.abs(s.thV) * 0.03);
      mats.fm.userData.uniforms.uTime.value = t;
      mats.fm.userData.uniforms.uAmp.value = amp;
      if (mats.bm) { mats.bm.userData.uniforms.uTime.value = t; mats.bm.userData.uniforms.uAmp.value = amp; }
    }
  });

  const w = CLOTH_H * item.aspect;
  return (
    <group position={[Math.sin(angle) * radius, RAIL_Y, Math.cos(angle) * radius]} rotation={[0, angle, 0]}>
      <group ref={pivot}>
        <Hanger width={w} />
        <group ref={cloth} position={[0, -0.215 - CLOTH_H / 2, 0]}>
          {mats && (
            <group scale={[w, 1, 1]}>
              <mesh geometry={shared.front[index % shared.front.length]} material={mats.fm} />
              {mats.bm && <mesh geometry={shared.back[index % shared.back.length]} material={mats.bm} />}
            </group>
          )}
          <mesh
            ref={hit}
            geometry={shared.hit}
            scale-x={w * 0.7}
            position={[0, 0, 0.14]}
            onPointerOver={(e) => { e.stopPropagation(); if (!rig.dragging && !rig.mobile) { useHanger.getState().setActive(index); touch(); document.body.style.cursor = "pointer"; } }}
            onPointerOut={() => { document.body.style.cursor = ""; }}
            onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onOpen(index); }}
          >
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** The rack itself: mast, hub, spokes, tension rods, rail and a weighted base. */
function Rack({ radius, quality }: { radius: number; quality: Quality }) {
  const led = useRef<THREE.MeshStandardMaterial>(null!);
  const crown = useRef<THREE.MeshStandardMaterial>(null!);
  const SPOKES = 6;
  const seg = quality === "low" ? 64 : 160;
  const rods = useMemo(() => {
    // Tension rods from the top of the mast down to the rail.
    const from = new THREE.Vector3(0, MAST_TOP - 0.06, 0);
    return Array.from({ length: SPOKES }, (_, i) => {
      const a = (i / SPOKES) * Math.PI * 2 + Math.PI / SPOKES;
      const to = new THREE.Vector3(Math.sin(a) * radius, RAIL_Y, Math.cos(a) * radius);
      const mid = from.clone().add(to).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
      return { mid, q, len: from.distanceTo(to) };
    });
  }, [radius]);

  useFrame(() => {
    const k = rig.introSkip ? 1 : smooth(0.2, 1.6, rig.introT);
    const flick = rig.introSkip || rig.introT > 1.1 ? 1 : 0.5 + 0.5 * Math.sin(rig.introT * 52);
    led.current.emissiveIntensity = 2.6 * k * flick;
    crown.current.emissiveIntensity = 3.2 * k * flick;
  });

  return (
    <group>
      {/* Rail: polished tube with a slim LED channel on its inner side washing the shirts. */}
      <mesh material={chrome} position={[0, RAIL_Y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.03, 16, seg]} />
      </mesh>
      <mesh position={[0, RAIL_Y + 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius - 0.012, 0.007, 8, seg]} />
        <meshStandardMaterial ref={led} color="#101214" emissive="#eef4ff" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <mesh material={gunmetal} position={[0, RAIL_Y + 0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius + 0.012, 0.016, 10, seg]} />
      </mesh>

      {/* Spokes and tension rods. */}
      {Array.from({ length: SPOKES }, (_, i) => {
        const a = (i / SPOKES) * Math.PI * 2 + Math.PI / SPOKES;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh material={brushed} position={[0, RAIL_Y + 0.085, radius / 2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.02, radius, 10]} />
            </mesh>
            <mesh material={chrome} position={[0, RAIL_Y + 0.085, radius]}>
              <sphereGeometry args={[0.04, 14, 10]} />
            </mesh>
          </group>
        );
      })}
      {rods.map((r, i) => (
        <mesh key={i} material={chrome} position={r.mid} quaternion={r.q}>
          <cylinderGeometry args={[0.005, 0.005, r.len, 6]} />
        </mesh>
      ))}

      {/* Mast, hub, crown light, base. */}
      <mesh material={gunmetal} position={[0, (MAST_TOP + FLOOR_Y) / 2, 0]}>
        <cylinderGeometry args={[0.06, 0.075, MAST_TOP - FLOOR_Y, 28]} />
      </mesh>
      <mesh material={chrome} position={[0, RAIL_Y + 0.085, 0]}>
        <cylinderGeometry args={[0.17, 0.17, 0.11, 36]} />
      </mesh>
      <mesh material={chrome} position={[0, MAST_TOP, 0]}>
        <cylinderGeometry args={[0.1, 0.085, 0.12, 28]} />
      </mesh>
      <mesh position={[0, MAST_TOP - 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.012, 8, 72]} />
        <meshStandardMaterial ref={crown} color="#101214" emissive="#f4f7ff" emissiveIntensity={0} toneMapped={false} />
      </mesh>
      <mesh material={gunmetal} position={[0, FLOOR_Y + 0.03, 0]}>
        <cylinderGeometry args={[1.35, 1.5, 0.06, 64]} />
      </mesh>
      <mesh material={chrome} position={[0, FLOOR_Y + 0.11, 0]}>
        <cylinderGeometry args={[0.2, 0.34, 0.12, 40]} />
      </mesh>
    </group>
  );
}

function Stage({ radius, quality, shift, children }: { radius: number; quality: Quality; shift: number; children: React.ReactNode }) {
  const spin = useRef<THREE.Group>(null!);
  const key = useRef<THREE.SpotLight>(null!);
  const fill = useRef<THREE.DirectionalLight>(null!);
  const rimL = useRef<THREE.SpotLight>(null!);
  const rimR = useRef<THREE.SpotLight>(null!);
  const keyTarget = useMemo(() => new THREE.Object3D(), []);
  const { scene, camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const persp = camera as THREE.PerspectiveCamera;

  // Shift the picture sideways without skewing the rack: text sits on the left on wide screens.
  useEffect(() => {
    if (shift) persp.setViewOffset(size.width, size.height, -size.width * shift, 0, size.width, size.height);
    else persp.clearViewOffset();
    persp.updateProjectionMatrix();
  }, [persp, size.width, size.height, shift]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 30);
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
    // The rack arrives with a turn and settles.
    spin.current.rotation.y = rig.rot + (1 - e) * 1.25;
    useHanger.getState().setFront(frontIndex());

    scene.environmentIntensity = 0.05 + 0.95 * lit;
    key.current.intensity = 420 * lit;
    fill.current.intensity = 1.25 * lit;
    rimL.current.intensity = 150 * lit;
    rimR.current.intensity = 150 * lit;

    // Camera: slightly above the rail, looking down into the ring; gentle parallax and intro dolly.
    const mobile = rig.mobile;
    const dist = (mobile ? 9.4 : 9.3) + (1 - e) * 2.6;
    const px = rig.pointerX * (mobile ? 0 : 0.55);
    const py = rig.pointerY * (mobile ? 0 : 0.22);
    camera.position.x = damp(camera.position.x, px, 2.5, dt);
    camera.position.y = damp(camera.position.y, (mobile ? 0.95 : 1.0) - py, 2.5, dt);
    camera.position.z = damp(camera.position.z, dist, 2.5, dt);
    look.set(px * 0.25, mobile ? 0.45 : 0.3, -radius * 0.22);
    camera.lookAt(look);

    // Drag sensitivity: one jersey slot ≈ the on-screen width of the front shirt.
    const frontWidthPx = (CLOTH_H * 0.8 * size.height) / (2 * dist * Math.tan(THREE.MathUtils.degToRad(persp.fov / 2)));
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
        {/* Showroom floor: polished, with real reflections on capable devices. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]}>
          <circleGeometry args={[60, 64]} />
          {quality === "high" ? (
            <MeshReflectorMaterial color="#0a0b0d" roughness={0.62} metalness={0.7} mirror={0.55} mixStrength={1.6} mixBlur={1.1} blur={[380, 110]} resolution={512} depthScale={0.6} minDepthThreshold={0.4} maxDepthThreshold={1.3} />
          ) : (
            <meshStandardMaterial color="#0a0b0d" roughness={0.4} metalness={0.6} />
          )}
        </mesh>
        {quality !== "low" && (
          <ContactShadows position={[0, FLOOR_Y + 0.006, 0]} opacity={0.65} scale={radius * 2 + 5} blur={2.6} far={3.7} resolution={quality === "high" ? 1024 : 512} frames={quality === "high" ? Infinity : 1} color="#000000" />
        )}
      </group>

      <Environment resolution={quality === "low" ? 64 : 256} frames={1}>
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

export default function HangerCanvas({ items, quality, playIntro, shift, onOpen, onLost }: { items: HangerItem[]; quality: Quality; playIntro: boolean; shift: number; onOpen: (i: number) => void; onLost: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [dpr, setDpr] = useState(1.5);
  const mobile = rig.mobile;
  const radius = Math.max(3.4, (items.length * SLOT) / (Math.PI * 2));

  const shared = useMemo<Shared>(() => {
    const seg = quality === "high" ? [34, 42] : quality === "medium" ? [24, 30] : [16, 20];
    return {
      front: [0.7, 3.1, 5.5].map((s) => clothGeometry(seg[0], seg[1], s, false)),
      back: [0.7, 3.1, 5.5].map((s) => clothGeometry(Math.round(seg[0] / 2), Math.round(seg[1] / 2), s, true)),
      hit: new THREE.PlaneGeometry(1, CLOTH_H * 0.96),
    };
  }, [quality]);
  useEffect(() => () => { shared.front.forEach((g) => g.dispose()); shared.back.forEach((g) => g.dispose()); shared.hit.dispose(); }, [shared]);

  useMemo(() => {
    rig.count = items.length;
    rig.rot = rig.targetRot = 0;
    rig.introT = 0;
    rig.introSkip = !playIntro;
  }, [items.length, playIntro]);

  useEffect(() => {
    useHanger.getState().setIntro(playIntro);
    setDpr(Math.min(window.devicePixelRatio || 1, rig.mobile ? 1.5 : 1.75));
    const el = wrap.current!;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    const vis = () => setOnScreen(!document.hidden && el.getBoundingClientRect().bottom > 0);
    document.addEventListener("visibilitychange", vis);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", vis); document.body.style.cursor = ""; };
  }, [playIntro]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        dpr={dpr}
        frameloop={onScreen ? "always" : "never"}
        camera={{ position: [0, 1.25, 12.5], fov: mobile ? 40 : 30, near: 0.1, far: 80 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance", stencil: false }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.0;
          gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onLost(); });
          useHanger.getState().setReady(true);
        }}
        aria-hidden
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} flipflops={2} />
        <Suspense fallback={null}>
          <Stage radius={radius} quality={quality} shift={shift}>
            <Rack radius={radius} quality={quality} />
            {items.map((it, i) => (
              <Jersey key={it.slug + i} index={i} item={it} radius={radius} quality={quality} shared={shared} onOpen={onOpen} />
            ))}
          </Stage>
        </Suspense>
      </Canvas>
    </div>
  );
}

export { centerOn };
