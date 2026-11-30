"use client";
import { useEffect, useState } from "react";
import { CONSENT_KEY } from "@/lib/analytics";

/** Lets the visitor see and change the analytics choice; clearing it shows the banner again. */
export default function ConsentReset() {
  const [choice, setChoice] = useState<string | null>(null);
  useEffect(() => { try { setChoice(localStorage.getItem(CONSENT_KEY)); } catch {} }, []);
  const reset = () => {
    try { localStorage.removeItem(CONSENT_KEY); } catch {}
    window.gtag?.("consent", "update", { analytics_storage: "denied" });
    window.location.reload();
  };
  return (
    <div className="flex flex-wrap items-center gap-4">
      <p className="text-sm text-steel">Tvoj izbor: {choice === "granted" ? "prihvaćeno" : choice === "denied" ? "odbijeno" : "nije izabrano"}</p>
      <button type="button" onClick={reset} className="btn btn-ghost btn-sm">Promeni izbor</button>
    </div>
  );
}
