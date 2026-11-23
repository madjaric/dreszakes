"use client";
import { sortSizes } from "@/lib/format";

/**
 * One size selector for the whole shop (product page, quick add, Mystery gift, inquiry).
 * Shows only the sizes the product actually has; 48 px touch targets; wraps on narrow screens.
 */
export default function SizePicker({
  sizes, value, onChange, labelId, invalid, optional,
}: { sizes: string[]; value: string | null; onChange: (s: string | null) => void; labelId: string; invalid?: boolean; optional?: boolean }) {
  const list = sortSizes(sizes);
  return (
    <div role="radiogroup" aria-labelledby={labelId} aria-invalid={invalid || undefined} className="grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-1.5 sm:flex sm:flex-wrap">
      {list.map((s) => {
        const on = value === s;
        return (
          <button
            key={s} type="button" role="radio" aria-checked={on}
            onClick={() => onChange(optional && on ? null : s)}
            onKeyDown={(e) => {
              // Arrow keys move between sizes like a native radio group.
              const i = list.indexOf(s);
              const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? list[(i + 1) % list.length] : e.key === "ArrowLeft" || e.key === "ArrowUp" ? list[(i - 1 + list.length) % list.length] : null;
              if (next) { e.preventDefault(); onChange(next); (e.currentTarget.parentElement?.querySelector(`[data-size="${next}"]`) as HTMLElement | null)?.focus(); }
            }}
            data-size={s}
            tabIndex={on || (!value && s === list[0]) ? 0 : -1}
            className={`h-12 min-w-[3.25rem] border px-2 text-sm font-bold tabular-nums transition-[background,color,border-color,transform] duration-150 active:scale-95 sm:flex-none ${
              on ? "border-lime bg-lime text-ink" : invalid ? "border-signal/70 hover:border-chalk" : "border-line hover:border-chalk"
            }`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}
