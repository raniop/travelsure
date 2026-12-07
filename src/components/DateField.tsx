import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Date field that always shows DD/MM/YYYY, whatever the browser, OS or region settings.
 * A native <input type="date"> shows the visitor's locale format (Safari on a Mac set to
 * another region shows 2026/12/07), so the visible field is plain text and the native
 * picker is only used for its calendar.
 *
 * value / onChange use ISO YYYY-MM-DD, exactly like the native input did.
 * Touch devices: tapping anywhere opens the phone's own date picker.
 * Mouse: type 07122026 / 7/12/2026 / 7.12.26, or click the calendar icon.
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

export function DateField({
  value, onChange, id, name, min, max, disabled, required, placeholder = "DD/MM/YYYY",
  className, wrapperClassName, iconClassName, ...aria
}: Props) {
  const [text, setText] = useState(() => isoToDisplay(value));
  const [touch] = useState(coarsePointer);
  const pickerRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => { setText(isoToDisplay(value)); }, [value]);

  const commit = (raw: string) => {
    if (!raw.trim()) { if (value) onChange(""); setText(""); return; }
    const iso = displayToIso(raw, max);
    if (iso) { if (iso !== value) onChange(iso); setText(isoToDisplay(iso)); }
    else setText(isoToDisplay(value)); // not a date: back to the last good value
  };

  const openPicker = () => {
    const el = pickerRef.current;
    if (!el || disabled) return;
    try { el.showPicker?.(); } catch { el.focus(); }
  };

  return (
    <div className={cn("relative", wrapperClassName)}>
      <input
        id={touch ? undefined : id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        dir="ltr"
        disabled={disabled}
        required={required}
        placeholder={placeholder}
        readOnly={touch}
        tabIndex={touch ? -1 : undefined}
        value={text}
        onChange={(e) => {
          const next = maskDateText(e.target.value);
          setText(next);
          if (next.length === 10) { const iso = displayToIso(next, max); if (iso && iso !== value) onChange(iso); }
        }}
        onBlur={() => commit(text)}
        onKeyDown={(e) => { if (e.key === "Enter") commit(text); }}
        // room for the icon on the left; repeated per breakpoint so a caller's md:!px-… can't take it back
        className={cn(className, "!pl-10 text-left sm:!pl-10 md:!pl-10 lg:!pl-10")}
        {...aria}
      />
      <CalendarDays
        aria-hidden="true"
        className={cn("pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 opacity-70", iconClassName)}
      />
      {!touch && (
        <button
          type="button"
          tabIndex={-1}
          disabled={disabled}
          aria-label="בחירת תאריך מלוח שנה"
          onClick={openPicker}
          className="absolute left-1 top-1/2 h-9 w-9 -translate-y-1/2 rounded-md bg-transparent"
        />
      )}
      {/* The native input only supplies the calendar. On touch it covers the field, so a tap
          opens the phone's picker; with a mouse it sits hidden under the field. */}
      <input
        ref={pickerRef}
        id={touch ? id : undefined}
        type="date"
        tabIndex={touch ? undefined : -1}
        aria-hidden={touch ? undefined : true}
        aria-label={touch ? aria["aria-label"] : undefined}
        disabled={disabled}
        min={min}
        max={max}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        className={
          touch
            ? "absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
            : "pointer-events-none absolute bottom-0 left-0 h-px w-full opacity-0"
        }
      />
    </div>
  );
}

export default DateField;
