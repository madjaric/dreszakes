import * as THREE from "three";

/**
 * Asset pipeline for the 3D rail.
 *
 * Real product photos are studio shots on a white background. At runtime each photo is
 * drawn to a canvas, the background is removed with a border flood-fill (so white kits
 * keep their white fabric), the result is cropped to the garment and turned into a
 * texture. Any photo uploaded later through the admin panel works without a build step.
 *
 * Products without photography get a neutral, unbranded jersey — no crest, no sponsor,
 * no club colours.
 */

export type JerseyTex = { texture: THREE.Texture; aspect: number; tint: THREE.Color; neutral: boolean };

const SIZE = 512;
const JERSEY_PATH =
  "M84 14c10 9 22 13 36 13s26-4 36-13l44 17 34 44-33 25-13-15v147c0 5-4 8-9 8H61c-5 0-9-3-9-8V85L39 100 6 75l34-44 44-17Z";

const cache = new Map<string, Promise<JerseyTex>>();

function finish(canvas: HTMLCanvasElement, tint: THREE.Color, neutral: boolean): JerseyTex {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return { texture, aspect: canvas.width / canvas.height, tint, neutral };
}

export function neutralJersey(): Promise<JerseyTex> {
  const key = "__neutral";
  if (!cache.has(key)) {
    cache.set(
      key,
      Promise.resolve().then(() => {
        const c = document.createElement("canvas");
        c.width = 480;
        c.height = 500;
        const g = c.getContext("2d")!;
        g.scale(2, 2);
        const p = new Path2D(JERSEY_PATH);
        const grad = g.createLinearGradient(0, 0, 0, 250);
        grad.addColorStop(0, "#4a5158");
        grad.addColorStop(0.55, "#30363b");
        grad.addColorStop(1, "#1e2226");
        g.fillStyle = grad;
        g.fill(p);
        g.strokeStyle = "#8d959c";
        g.lineWidth = 1.4;
        g.stroke(p);
        g.strokeStyle = "#c3c9ce";
        g.lineWidth = 2.4;
        g.lineCap = "round";
        g.stroke(new Path2D("M84 14c10 9 22 13 36 13s26-4 36-13"));
        g.stroke(new Path2D("M17 67l31 23M223 67l-31 23"));
        g.strokeStyle = "#5c646b";
        g.lineWidth = 1;
        g.setLineDash([2, 3]);
        g.stroke(new Path2D("M52 85c5-18 8-36 10-58M188 85c-5-18-8-36-10-58M52 228h136"));
        return finish(c, new THREE.Color("#2b3035"), true);
      }),
    );
  }
  return cache.get(key)!;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

/** Photo → cut-out garment texture. Falls back to the neutral jersey if the photo cannot be read. */
export function jerseyFromPhoto(url: string): Promise<JerseyTex> {
  if (!cache.has(url)) {
    cache.set(
      url,
      (async () => {
        // Same-origin, resized and re-encoded by the Next image optimizer.
        const img = await loadImage(`/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`);
        const c = document.createElement("canvas");
        c.width = c.height = SIZE;
        const g = c.getContext("2d", { willReadFrequently: true })!;
        const s = Math.min(SIZE / img.naturalWidth, SIZE / img.naturalHeight);
        const w = img.naturalWidth * s;
        const h = img.naturalHeight * s;
        g.drawImage(img, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
        const data = g.getImageData(0, 0, SIZE, SIZE);
        const px = data.data;
        const N = SIZE * SIZE;

        // Background = near-white (or already transparent) pixels connected to the border.
        const isBg = (i: number) => {
          const o = i * 4;
          if (px[o + 3] < 24) return true;
          const r = px[o], gg = px[o + 1], b = px[o + 2];
          return r > 247 && gg > 247 && b > 247 && Math.max(r, gg, b) - Math.min(r, gg, b) < 7;
        };
        // Candidates are opened (eroded) before the fill so it cannot leak into white fabric
        // through thin gaps in the garment outline; the reached area is grown back afterwards.
        const cand = new Uint8Array(N);
        for (let i = 0; i < N; i++) cand[i] = isBg(i) ? 1 : 0;
        const R = 3;
        const tmp = new Uint8Array(N);
        const open = new Uint8Array(N);
        for (let y = 0; y < SIZE; y++) {
          for (let x = 0; x < SIZE; x++) {
            let ok = 1;
            for (let k = -R; k <= R && ok; k++) {
              const xx = x + k;
              if (xx >= 0 && xx < SIZE && !cand[y * SIZE + xx]) ok = 0;
            }
            tmp[y * SIZE + x] = ok;
          }
        }
        for (let y = 0; y < SIZE; y++) {
          for (let x = 0; x < SIZE; x++) {
            let ok = 1;
            for (let k = -R; k <= R && ok; k++) {
              const yy = y + k;
              if (yy >= 0 && yy < SIZE && !tmp[yy * SIZE + x]) ok = 0;
            }
            open[y * SIZE + x] = ok;
          }
        }
        const reach = new Uint8Array(N);
        const stack = new Int32Array(N);
        let sp = 0;
        const push = (i: number) => {
          if (!reach[i] && open[i]) {
            reach[i] = 1;
            stack[sp++] = i;
          }
        };
        for (let x = 0; x < SIZE; x++) {
          push(x);
          push(N - SIZE + x);
        }
        for (let y = 0; y < SIZE; y++) {
          push(y * SIZE);
          push(y * SIZE + SIZE - 1);
        }
        while (sp) {
          const i = stack[--sp];
          const x = i % SIZE;
          if (x > 0) push(i - 1);
          if (x < SIZE - 1) push(i + 1);
          if (i >= SIZE) push(i - SIZE);
          if (i < N - SIZE) push(i + SIZE);
        }
        // Grow back by R (+1) inside the candidate set.
        let bg = reach;
        for (let pass = 0; pass <= R; pass++) {
          const next = new Uint8Array(bg);
          for (let y = 1; y < SIZE - 1; y++) {
            for (let x = 1; x < SIZE - 1; x++) {
              const i = y * SIZE + x;
              if (!bg[i] && cand[i] && (bg[i - 1] || bg[i + 1] || bg[i - SIZE] || bg[i + SIZE])) next[i] = 1;
            }
          }
          bg = next;
        }

        // Erode 2px to remove the anti-aliased white fringe, then crop to the garment.
        let cur = bg;
        for (let pass = 0; pass < 2; pass++) {
          const next = new Uint8Array(cur);
          for (let y = 1; y < SIZE - 1; y++) {
            for (let x = 1; x < SIZE - 1; x++) {
              const i = y * SIZE + x;
              if (!cur[i] && (cur[i - 1] || cur[i + 1] || cur[i - SIZE] || cur[i + SIZE])) next[i] = 1;
            }
          }
          cur = next;
        }
        let x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0, n = 0, sr = 0, sg = 0, sb = 0;
        for (let i = 0; i < N; i++) {
          const o = i * 4;
          if (cur[i]) {
            px[o + 3] = 0;
            continue;
          }
          const x = i % SIZE, y = (i / SIZE) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
          sr += px[o]; sg += px[o + 1]; sb += px[o + 2]; n++;
        }
        // A photo that is almost all background or almost all foreground was not a clean studio shot.
        if (n < N * 0.08 || n > N * 0.92) return neutralJersey();
        g.putImageData(data, 0, 0);
        const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
        const out = document.createElement("canvas");
        out.width = cw;
        out.height = ch;
        out.getContext("2d")!.drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
        return finish(out, new THREE.Color(sr / n / 255, sg / n / 255, sb / n / 255).convertSRGBToLinear(), false);
      })().catch(() => neutralJersey()),
    );
  }
  return cache.get(url)!;
}

/** Tiling weave normal map so fabric catches light like knit, not like plastic. */
let weave: THREE.DataTexture | null = null;
export function weaveNormal() {
  if (weave) return weave;
  const S = 64;
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = Math.sin((x / S) * Math.PI * 16) * 0.5;
      const ny = Math.sin((y / S) * Math.PI * 16 + (x % 8 < 4 ? 0 : Math.PI)) * 0.5;
      const o = (y * S + x) * 4;
      d[o] = 128 + nx * 90;
      d[o + 1] = 128 + ny * 90;
      d[o + 2] = 255;
      d[o + 3] = 255;
    }
  }
  weave = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(26, 26);
  weave.generateMipmaps = true;
  weave.minFilter = THREE.LinearMipmapLinearFilter;
  weave.magFilter = THREE.LinearFilter;
  weave.needsUpdate = true;
  return weave;
}
