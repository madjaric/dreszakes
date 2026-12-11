// next/image loader. Local photos are served from the copies scripts/build-image-variants.mjs
// writes to public/_v at build time (Vercel Image Optimization quota ran out → 402, blank photos).
// Anything else (Blob uploads from the admin, SVG, GIF) is served as is.
const LOCAL = /^\/(catalog|cutouts|images|hero)\/.+\.(webp|jpe?g|png|avif)$/i;

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (!LOCAL.test(src)) return src;
  const w = width <= 480 ? 480 : 1080; // keep in sync with WIDTHS in build-image-variants.mjs
  return `/_v/${w}${src.replace(/\.[a-z]+$/i, ".webp")}`;
}
