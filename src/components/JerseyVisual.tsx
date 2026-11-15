import Image from "next/image";
import { isStudioPhoto } from "@/lib/format";

type Props = {
  src: string | null | undefined;
  alt: string;
  /** Shown on the neutral placeholder when there is no real photo. */
  label?: string | null;
  sub?: string | null;
  sizes?: string;
  priority?: boolean;
  className?: string;
};

/**
 * Every product visual goes through here so ratios and backdrops stay consistent.
 * Real photos sit on a lit studio plate; products without photography get a neutral,
 * unbranded jersey form — never a borrowed or invented image.
 */
export default function JerseyVisual({ src, alt, label, sub, sizes = "(max-width: 768px) 50vw, 25vw", priority, className = "" }: Props) {
  if (src && isStudioPhoto(src)) {
    return (
      <div className={`relative h-full w-full bg-graphite ${className}`}>
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-[900ms] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
      </div>
    );
  }
  if (src) {
    return (
      <div className={`plate relative h-full w-full ${className}`}>
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-contain p-[7%] mix-blend-multiply transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.045]"
        />
      </div>
    );
  }
  return (
    <div className={`stage relative flex h-full w-full flex-col items-center justify-center ${className}`} role="img" aria-label={`${alt} — fotografija u pripremi`}>
      <NeutralJersey className="w-[58%] max-w-[260px] transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-[1.04]" />
      {(label || sub) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[7%] px-3 text-center">
          {label && <div className="display text-[clamp(0.95rem,1.6vw,1.35rem)] text-chalk/90">{label}</div>}
          {sub && <div className="eyebrow mt-1">{sub}</div>}
        </div>
      )}
    </div>
  );
}

/** Small product thumbnail for cart, checkout and lists. */
export function Thumb({ src, sizes = "84px", jersey = "w-12" }: { src: string | null | undefined; sizes?: string; jersey?: string }) {
  if (src && isStudioPhoto(src)) return <span className="absolute inset-0 bg-graphite"><Image src={src} alt="" fill sizes={sizes} className="object-cover" /></span>;
  if (src) return <span className="plate absolute inset-0"><Image src={src} alt="" fill sizes={sizes} className="object-contain p-1.5 mix-blend-multiply" /></span>;
  return <span className="stage absolute inset-0 grid place-items-center"><NeutralJersey className={jersey} /></span>;
}

/** Unbranded jersey silhouette: graphite body, silver seams. No crest, sponsor or club colours. */
export function NeutralJersey({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 250" className={className} fill="none" aria-hidden>
      <defs>
        <linearGradient id="nj-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#343a40" />
          <stop offset="0.5" stopColor="#23282c" />
          <stop offset="1" stopColor="#15181b" />
        </linearGradient>
        <linearGradient id="nj-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0.09" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M84 14c10 9 22 13 36 13s26-4 36-13l44 17 34 44-33 25-13-15v147c0 5-4 8-9 8H61c-5 0-9-3-9-8V85L39 100 6 75l34-44 44-17Z"
        fill="url(#nj-body)" stroke="#59616a" strokeWidth="1.2" strokeLinejoin="round"
      />
      <path d="M84 14c10 9 22 13 36 13s26-4 36-13" stroke="#aab2b9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M92 17c8 6 17 9 28 9s20-3 28-9" stroke="#59616a" strokeWidth="1" />
      <path d="M52 85c5-18 8-36 10-58M188 85c-5-18-8-36-10-58" stroke="#4a5158" strokeWidth="1" strokeDasharray="2 3" />
      <path d="M17 67l31 23M223 67l-31 23" stroke="#aab2b9" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M52 228h136" stroke="#4a5158" strokeWidth="1" strokeDasharray="2 3" />
      <path d="M70 40h100v190H70z" fill="url(#nj-sheen)" />
    </svg>
  );
}
