import { useMemo, useState } from "react";
import { completeDest, suggestDest } from "./destinations";

/** The destination field with suggestions while typing ("רומ" -> רומא, איטליה). Free text still goes. */
export function DestInput({ id, value, onChange, placeholder = "עיר, מדינה", className = "tsb-input" }: {
  id: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const list = useMemo(() => suggestDest(value), [value]);
  const show = open && list.length > 0 && !(list.length === 1 && list[0] === value.trim());
  const pick = (v: string) => { onChange(v); setOpen(false); };

  return (
    <div className="tsb-dest">
      <input
        id={id} className={className} value={value} placeholder={placeholder} autoComplete="off"
        role="combobox" aria-autocomplete="list" aria-expanded={show} aria-controls={`${id}-list`}
        aria-activedescendant={show ? `${id}-o${hi}` : undefined}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setHi(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => { setOpen(false); const c = completeDest(value); if (c !== value) onChange(c); }}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setHi((hi + 1) % list.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHi((hi - 1 + list.length) % list.length); }
          else if (e.key === "Enter") { e.preventDefault(); pick(list[hi]); }
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {show && (
        <ul id={`${id}-list`} role="listbox" className="tsb-suggest">
          {list.map((d, i) => {
            const [place, country] = d.split(", ");
            return (
              <li key={d} id={`${id}-o${i}`} role="option" aria-selected={i === hi}
                onMouseDown={(e) => { e.preventDefault(); pick(d); }} onMouseEnter={() => setHi(i)}>
                <b>{place}</b>{country && <span>{country}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
