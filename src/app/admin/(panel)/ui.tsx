import { ALL_SIZES } from "@/lib/format";

export function Flash({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p role="status" className="mb-6 border border-lime/40 bg-lime/10 px-4 py-3 text-sm text-lime">{msg}</p>;
}

export function StatusSelect({ value, id }: { value: string; id?: string }) {
  return (
    <select id={id} name="status" defaultValue={value} className="field !min-h-10 !py-1.5 text-sm">
      <option value="active">Active — može da se kupi</option>
      <option value="coming_soon">Coming soon — najavljeno</option>
      <option value="draft">Draft — nije vidljiv kupcima</option>
    </select>
  );
}

export function SizeChecks({ value }: { value: string[] }) {
  return (
    <fieldset className="flex flex-wrap gap-1">
      <legend className="sr-only">Dostupne veličine</legend>
      {ALL_SIZES.map((s) => (
        <label key={s} className="cursor-pointer">
          <input type="checkbox" name="sizes" value={s} defaultChecked={value.includes(s)} className="peer sr-only" />
          <span className="grid h-9 min-w-9 place-items-center border border-line px-1.5 text-xs font-bold text-steel peer-checked:border-lime peer-checked:bg-lime peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lime">{s}</span>
        </label>
      ))}
    </fieldset>
  );
}
