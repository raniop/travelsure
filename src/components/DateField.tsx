import { useEffect, useMemo, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Date field that always shows DD/MM/YYYY, whatever the browser, OS or region settings.
 * A native <input type="date"> shows the visitor's locale format (Safari on a Mac set to
 * another region shows 2026/12/07) and its own little calendar, so neither is used:
 * the field is text and the calendar is ours (Hebrew, Sunday first, opens under the field).
 *
 * value / onChange use ISO YYYY-MM-DD, exactly like the native input did.
 * Click / tap opens the calendar; with a keyboard you can also type 07122026, 7/12/2026 or 7.12.26.
 */

type Props = {
  value: string;
  onChange: (iso: string) => void;
  id?: string;
  name?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
  /** Classes of the visible field (the same ones the old date input had). */
  className?: string;
  /** Classes of the wrapper (width / grid placement). */
  wrapperClassName?: string;
  iconClassName?: string;
  /** id of the field to open right after a day is picked here (departure -> return). */
  next?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
};

const pad2 = (n: number) => String(n).padStart(2, "0");

const isValid = (y: number, m: number, d: number) => {
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

/** ISO YYYY-MM-DD -> DD/MM/YYYY ("" stays ""). */
export const isoToDisplay = (iso: string): string => {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

/** Typed text (day first) -> ISO, or "" when it is not a real date. */
export const displayToIso = (text: string, max?: string): string => {
  const t = String(text || "").trim();
  if (!t) return "";
  let d = "", mo = "", y = "";
  const sep = t.match(/^(\d{1,2})\D+(\d{1,2})\D+(\d{2}|\d{4})$/);
  if (sep) [, d, mo, y] = sep;
  else {
    const digits = t.replace(/\D/g, "");
    if (digits.length !== 8 && digits.length !== 6) return "";
    d = digits.slice(0, 2); mo = digits.slice(2, 4); y = digits.slice(4);
  }
  let year = +y;
  if (y.length === 2) {
    year = 2000 + year;
    // two-digit year of a past date (birth date): 85 -> 1985
    if (max && `${year}-${pad2(+mo)}-${pad2(+d)}` > max) year -= 100;
  }
  return isValid(year, +mo, +d) ? `${year}-${pad2(+mo)}-${pad2(+d)}` : "";
};

/** Live mask while typing: 07122026 -> 07/12/2026, keeps slashes the visitor typed. */
export const maskDateText = (raw: string): string => {
  const s = raw.replace(/[^\d./\-\s]/g, "").replace(/[.\-\s]/g, "/");
  if (!s.includes("/")) {
    const d = s.slice(0, 8);
    if (d.length <= 2) return d;
    if (d.length <= 4) return `${d.slice(0, 2)}/${d.slice(2)}`;
    return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  }
  const limits = [2, 2, 4];
  const out: string[] = [];
  let carry = "";
  for (const part of s.split("/")) {
    if (out.length === 3) break;
    let p = carry + part;
    carry = "";
    const lim = limits[out.length];
    if (p.length > lim) { carry = p.slice(lim); p = p.slice(0, lim); }
    out.push(p);
  }
  while (carry && out.length < 3) {
    const lim = limits[out.length];
    out.push(carry.slice(0, lim));
    carry = carry.slice(lim);
  }
  return out.join("/");
};

const coarsePointer = () => {
  try { return window.matchMedia?.("(pointer: coarse)").matches ?? false; } catch { return false; }
};

const HE_MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const HE_DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
const toIso = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`; // m = 0..11
const todayIso = () => { const t = new Date(); return toIso(t.getFullYear(), t.getMonth(), t.getDate()); };

/** Month view: Hebrew, Sunday on the right, days outside min..max greyed out. */
function MonthCalendar({ value, min, max, onPick }: { value: string; min?: string; max?: string; onPick: (iso: string) => void }) {
  const start = value || (min && min > todayIso() ? min : "") || (max && max < todayIso() ? max : "") || todayIso();
  const [view, setView] = useState(() => ({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 }));
  const today = todayIso();
  const thisYear = new Date().getFullYear();
  const years = useMemo(() => {
    const from = min ? +min.slice(0, 4) : max ? Math.min(+max.slice(0, 4), thisYear) - 100 : thisYear - 100;
    const to = max ? +max.slice(0, 4) : min ? Math.max(+min.slice(0, 4), thisYear) + 12 : thisYear + 12;
    const list: number[] = [];
    for (let y = to; y >= from; y--) list.push(y);
    return list;
  }, [min, max, thisYear]);

  const go = (delta: number) => setView(({ y, m }) => { const d = new Date(y, m + delta, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const firstDow = new Date(view.y, view.m, 1).getDay();
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const prevOk = !min || toIso(view.y, view.m, 1) > min;
  const nextOk = !max || toIso(view.y, view.m, days) < max;

  return (
    <div dir="rtl" className="w-[320px] max-w-[calc(100vw-24px)] select-none p-3 text-[#000144]">
      {/* grid, not flex+justify-between: index.css turns that combination into row-reverse under dir=rtl */}
      <div className="mb-2 grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <button type="button" aria-label="החודש הקודם" disabled={!prevOk} onClick={() => go(-1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F1F4F9] disabled:opacity-25 disabled:hover:bg-transparent">
          <ChevronRight className="h-5 w-5" />
        </button>
        <div className="flex items-center justify-center gap-1.5 text-[17px] font-bold">
          <span>{HE_MONTHS[view.m]}</span>
          <select aria-label="שנה" value={view.y} onChange={(e) => setView((v) => ({ ...v, y: +e.target.value }))}
            className="cursor-pointer rounded-md border-0 bg-transparent px-1 py-0.5 text-[17px] font-bold text-[#000144] hover:bg-[#F1F4F9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00A247]">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button type="button" aria-label="החודש הבא" disabled={!nextOk} onClick={() => go(1)}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F1F4F9] disabled:opacity-25 disabled:hover:bg-transparent">
          <ChevronLeft className="h-5 w-5" />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-[#64748B]">
        {HE_DAYS.map((d) => <div key={d} className="flex items-center justify-center py-1 text-center">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1">
        {cells.map((d, i) => {
          if (d === null) return <div key={`b${i}`} aria-hidden="true" />;
          const iso = toIso(view.y, view.m, d);
          const off = (!!min && iso < min) || (!!max && iso > max);
          const sel = iso === value;
          const isToday = iso === today;
          return (
            <button key={iso} type="button" disabled={off} onClick={() => onPick(iso)}
              aria-label={`${d} ב${HE_MONTHS[view.m]} ${view.y}`} aria-pressed={sel}
              className={cn(
                "mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full text-[15px] font-semibold tabular-nums transition-colors",
                sel ? "bg-[#00A247] text-white" : off ? "cursor-default text-[#CBD5E1]" : "hover:bg-[#E8F6EE]",
                !sel && isToday && !off && "text-[#00A247] ring-1 ring-inset ring-[#00A247]",
              )}>
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DateField({
  value, onChange, id, name, min, max, disabled, required, placeholder = "DD/MM/YYYY",
  className, wrapperClassName, iconClassName, next, ...aria
}: Props) {
  const [text, setText] = useState(() => isoToDisplay(value));
  const [open, setOpen] = useState(false);
  const [touch] = useState(coarsePointer);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { setText(isoToDisplay(value)); }, [value]);

  const commit = (raw: string) => {
    if (!raw.trim()) { if (value) onChange(""); setText(""); return; }
    const iso = displayToIso(raw, max);
    if (iso) { if (iso !== value) onChange(iso); setText(isoToDisplay(iso)); }
    else setText(isoToDisplay(value)); // not a date: back to the last good value
  };

  return (
    <PopoverPrimitive.Root open={open && !disabled} onOpenChange={setOpen}>
      <PopoverPrimitive.Anchor asChild>
        <div ref={wrapRef} className={cn("relative", wrapperClassName)}>
          <input
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            disabled={disabled}
            required={required}
            placeholder={placeholder}
            readOnly={touch} // phones: no keyboard, the calendar does it
            value={text}
            aria-haspopup="dialog"
            aria-expanded={open}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onChange={(e) => {
              const next = maskDateText(e.target.value);
              setText(next);
              if (next.length === 10) { const iso = displayToIso(next, max); if (iso && iso !== value) onChange(iso); }
            }}
            onBlur={() => commit(text)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { commit(text); setOpen(false); }
              if (e.key === "Tab") setOpen(false);
            }}
            // room for the icon on the left; repeated per breakpoint so a caller's md:!px-… can't take it back
            className={cn(className, "!pl-10 text-left sm:!pl-10 md:!pl-10 lg:!pl-10", !disabled && "cursor-pointer")}
            {...aria}
          />
          <CalendarDays
            aria-hidden="true"
            className={cn("pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 opacity-70", iconClassName)}
          />
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side="bottom"
          align="center"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(e) => e.preventDefault()} // keep typing in the field
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => { if (wrapRef.current?.contains(e.target as Node)) e.preventDefault(); }}
          onMouseDown={(e) => { if ((e.target as HTMLElement).tagName !== "SELECT") e.preventDefault(); }}
          className="z-[1000] rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_12px_40px_rgba(0,1,68,0.18)] outline-none"
        >
          <MonthCalendar
            key={value || "empty"}
            value={value}
            min={min}
            max={max}
            onPick={(iso) => {
              onChange(iso);
              setText(isoToDisplay(iso));
              setOpen(false);
              if (next) setTimeout(() => document.getElementById(next)?.focus(), 0);
            }}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export default DateField;
