/**
 * Small country-flag badges used as league marks. Deliberately not the official league logos
 * (trademarks of the leagues); flags read just as fast and need no licence.
 */
const FLAGS: Record<string, React.ReactNode> = {
  england: (
    <>
      <rect width="30" height="20" fill="#fff" />
      <rect x="12.5" width="5" height="20" fill="#ce1124" />
      <rect y="7.5" width="30" height="5" fill="#ce1124" />
    </>
  ),
  spain: (
    <>
      <rect width="30" height="20" fill="#aa151b" />
      <rect y="5" width="30" height="10" fill="#f1bf00" />
    </>
  ),
  italy: (
    <>
      <rect width="10" height="20" fill="#009246" />
      <rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#ce2b37" />
    </>
  ),
  france: (
    <>
      <rect width="10" height="20" fill="#0055a4" />
      <rect x="10" width="10" height="20" fill="#fff" />
      <rect x="20" width="10" height="20" fill="#ef4135" />
    </>
  ),
  germany: (
    <>
      <rect width="30" height="6.67" fill="#000" />
      <rect y="6.67" width="30" height="6.67" fill="#dd0000" />
      <rect y="13.33" width="30" height="6.67" fill="#ffce00" />
    </>
  ),
  scotland: (
    <>
      <rect width="30" height="20" fill="#005eb8" />
      <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth="3.2" />
    </>
  ),
  brazil: (
    <>
      <rect width="30" height="20" fill="#009c3b" />
      <path d="M15 2.2L27.6 10 15 17.8 2.4 10z" fill="#ffdf00" />
      <circle cx="15" cy="10" r="4.6" fill="#002776" />
    </>
  ),
  world: (
    <>
      <rect width="30" height="20" fill="#16181d" />
      <g fill="none" stroke="#c6ff3d" strokeWidth="1.2">
        <circle cx="15" cy="10" r="7" />
        <ellipse cx="15" cy="10" rx="3" ry="7" />
        <path d="M8 10h14M9.2 6.3h11.6M9.2 13.7h11.6" />
      </g>
    </>
  ),
};

const BY_THEME: Record<string, string> = {
  premier: "england",
  england: "england",
  laliga: "spain",
  seriea: "italy",
  ligue1: "france",
  bundesliga: "germany",
  scotland: "scotland",
  brazil: "brazil",
  world: "world",
};

export default function LeagueMark({ theme, className = "h-5 w-[30px]" }: { theme: string; className?: string }) {
  const flag = FLAGS[BY_THEME[theme] ?? "world"];
  return (
    <svg viewBox="0 0 30 20" className={`shrink-0 overflow-hidden rounded-[3px] ring-1 ring-white/15 ${className}`} aria-hidden focusable="false">
      {flag}
    </svg>
  );
}
