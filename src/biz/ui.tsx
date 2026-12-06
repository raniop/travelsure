import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ophirLogo from "@/assets/ophir-logo.png";

/** Our logo (the U with the plane, same file as the site header) on a white tile. */
export function BrandMark() {
  return <div className="logo"><img src={ophirLogo} alt="" /></div>;
}

// ---------- icons (stroke paths from the approved mockup) ----------
export const IC = {
  back: "M9 6l6 6-6 6",
  next: "M15 18l-6-6 6-6",
  bell: "M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  plane: "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z",
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  receipt: "M6 2h12v20l-3-2-3 2-3-2-3 2zM9 7h6M9 11h6M9 15h4",
  chat: "M4 5h16v11H9l-5 4z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  plus: "M12 5v14M5 12h14",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z",
  doc: "M6 2h8l5 5v15H6zM14 2v5h5M9 13h6M9 17h4",
  doctor: "M6 3v6a4 4 0 0 0 8 0V3M10 13v3a4 4 0 0 0 8 0v-2M18 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  fx: "M7 7h12l-3-3M17 17H5l3 3",
  lounge: "M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  check: "M5 12l5 5 9-10",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  video: "M3 7h12v10H3zM15 10l6-3v10l-6-3",
  pin: "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  bag: "M7 7h10v13H7zM10 7V4h4v3M10 11v5M14 11v5",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2",
  calX: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M10 13l4 4M14 13l-4 4",
  car: "M5 16l1.5-6h11L19 16M3 16h18v3H3zM7 19v2M17 19v2",
  laptop: "M4 5h16v10H4zM2 19h20",
  food: "M4 3v8a3 3 0 0 0 6 0V3M7 3v18M16 3c-2 2-2 7 0 9v9",
  bed: "M3 18V8M3 14h18v4M21 18v-6a3 3 0 0 0-3-3h-7v5M7 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  train: "M6 3h12v13H6zM6 11h12M9 19l-2 2M15 19l2 2M9 14h.01M15 14h.01",
  other: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12h.01M12 12h.01M16 12h.01",
  users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  money: "M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9v.01M18 15v.01",
  logout: "M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10",
  trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  whatsapp: "M4 20l1.3-4A8 8 0 1 1 8 19zM9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z",
  copy: "M8 8h12v12H8zM4 16V4h12",
  mail: "M3 5h18v14H3zM3 6l9 7 9-7",
  upload: "M12 20V9M7 14l5-5 5 5M5 4h14",
  edit: "M4 20h4L20 8l-4-4L4 16zM14 6l4 4",
};
export type IconName = keyof typeof IC;

export function Icon({ n, s = 22, w = 2, c = "currentColor" }: { n: IconName; s?: number; w?: number; c?: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={IC[n]} />
    </svg>
  );
}

// ---------- format ----------
export const d0 = (s?: string | null) => (s ? new Date(s.length <= 10 ? s + "T00:00:00" : s) : null);
export const ddmm = (s?: string | null) => {
  const d = d0(s);
  return d ? `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}` : "";
};
export const ddmmyyyy = (s?: string | null) => {
  const d = d0(s);
  return d ? `${ddmm(s)}.${d.getFullYear()}` : "";
};
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const todayIso = () => iso(new Date());
export const addDays = (s: string, n: number) => {
  const d = d0(s)!;
  d.setDate(d.getDate() + n);
  return iso(d);
};
export const daysUntil = (s?: string | null) => {
  const d = d0(s);
  if (!d) return 0;
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - t.getTime()) / 86400000);
};
export const SIGN: Record<string, string> = { ILS: "₪", USD: "$", EUR: "€", GBP: "£" };
export const money = (n?: number | null, cur = "ILS", digits = 0) =>
  n == null ? "" : `${SIGN[cur] ?? cur} ${n.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const ils = (n?: number | null) => money(n, "ILS", 0);
export const prettyMobile = (m?: string) => (m && m.length === 10 ? `${m.slice(0, 3)}-${m.slice(3)}` : m || "");

// ---------- labels ----------
/** Private trips and family offers (Rani 2026-12-06: "לא לאפשר בשלב הזה נסיעות פרטיות, כרגע רק עסקיות"). true = back on. */
export const PRIVATE_TRIPS = false;
/** "מה מכוסה" in the employee trip screen and the manager's policy page. The real cover depends on each company's agreement
 *  (Rani 2026-12-06: "זה לא נכון זה תלוי הסכם") - for now only these 4, no sums, no extras. */
export const BIZ_COVER = [
  "הוצאות רפואיות, חיפוש וחילוץ, צד ג׳",
  "כבודה: אובדן וגניבה",
  "ביטול וקיצור נסיעה",
  "החמרה של מצב רפואי קודם",
];
/** The same 4 lines in English, for the English insurance confirmation. */
export const BIZ_COVER_EN = [
  "Medical expenses, search and rescue, third-party liability",
  "Baggage: loss and theft",
  "Trip cancellation and curtailment",
  "Aggravation of a pre-existing medical condition",
];

export const PURPOSE: Record<string, string> = { work: "נסיעת עבודה", bleisure: "עבודה + חופשה", private: "נסיעה פרטית" };
export const CATEGORY: Record<string, { label: string; icon: IconName }> = {
  flight: { label: "טיסה", icon: "plane" },
  hotel: { label: "לינה", icon: "bed" },
  food: { label: "אירוח ואוכל", icon: "food" },
  taxi: { label: "מונית", icon: "car" },
  car: { label: "רכב ותחבורה", icon: "train" },
  phone: { label: "תקשורת", icon: "laptop" },
  other: { label: "אחר", icon: "other" },
};
const CLAIM_TYPES_ALL: { id: string; label: string; icon: IconName }[] = [
  { id: "medical", label: "הוצאות רפואיות", icon: "doctor" },
  { id: "baggage", label: "כבודה ומסמכים", icon: "bag" },
  { id: "flight", label: "עיכוב או ביטול טיסה", icon: "clock" },
  { id: "cancel", label: "ביטול או קיצור נסיעה", icon: "calX" },
  { id: "car", label: "רכב שכור", icon: "car" },
  { id: "device", label: "מחשב או טלפון", icon: "laptop" },
];
/** New claims: only what BIZ_COVER covers (Rani 2026-12-06: flight delay is a travel agent's matter; cover = the 4 lines).
 *  Flight / rental car / device stay in CLAIM_TYPES_ALL so older claims keep their names. */
export const CLAIM_TYPES = CLAIM_TYPES_ALL.filter((x) => ["medical", "baggage", "cancel"].includes(x.id));
export const claimLabel = (t: string) => CLAIM_TYPES_ALL.find((x) => x.id === t)?.label ?? t;
export const CLAIM_STATUS: Record<string, { label: string; tone: Tone }> = {
  sent: { label: "נשלחה", tone: "blue" },
  docs: { label: "חסרים מסמכים", tone: "orange" },
  review: { label: "בבדיקה", tone: "orange" },
  paid: { label: "הכסף הועבר", tone: "green" },
  rejected: { label: "נדחתה", tone: "red" },
};
export const EXP_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "טיוטה", tone: "gray" },
  submitted: { label: "ממתין לאישור", tone: "orange" },
  approved: { label: "אושר", tone: "green" },
  returned: { label: "הוחזר לתיקון", tone: "red" },
  paid: { label: "הועבר לחשבון", tone: "green" },
};
export type Tone = "green" | "blue" | "orange" | "gray" | "red";
export const Pill = ({ tone, children }: { tone: Tone; children: ReactNode }) => <span className={`tsb-pill ${tone}`}>{children}</span>;

export function tripPill(t: { status: string; phase: string; coverage: string }): { label: string; tone: Tone } {
  if (t.status === "cancelled") return { label: "בוטלה", tone: "gray" };
  if (t.coverage === "private") return { label: "פרטית", tone: "gray" };
  if (t.status === "pending") return { label: "ממתינה להנפקה", tone: "orange" };
  if (t.phase === "now") return { label: "בחו״ל עכשיו", tone: "blue" };
  return { label: "מבוטחת", tone: "green" };
}

// ---------- pieces ----------
export const Spinner = () => <div className="tsb-spin" role="status" aria-label="טוען" />;

export function useToast(): [string | null, (s: string) => void] {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    if (!t) return;
    const h = setTimeout(() => setT(null), 2600);
    return () => clearTimeout(h);
  }, [t]);
  return [t, setT];
}
export const Toast = ({ text }: { text: string | null }) => (text ? <div className="tsb-toast" role="status">{text}</div> : null);

export function TopBar({ title, back = "/biz", right }: { title: string; back?: string | number; right?: ReactNode }) {
  const nav = useNavigate();
  return (
    <div className="tsb-top">
      <button className="tsb-iconbtn" aria-label="חזרה" onClick={() => (typeof back === "number" ? nav(back) : nav(back))}>
        <Icon n="back" s={20} />
      </button>
      <h1>{title}</h1>
      {right}
    </div>
  );
}

const TABS: { to: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { to: "/biz", label: "בית", icon: "home", match: (p) => p === "/biz" || p === "/biz/" },
  { to: "/biz/trips", label: "נסיעות", icon: "plane", match: (p) => p.startsWith("/biz/trip") },
  { to: "/biz/expenses", label: "הוצאות", icon: "receipt", match: (p) => p.startsWith("/biz/expenses") },
  { to: "/biz/help", label: "עזרה 24/7", icon: "chat", match: (p) => p.startsWith("/biz/help") || p.startsWith("/biz/claim") },
  { to: "/biz/me", label: "פרטי", icon: "user", match: (p) => p.startsWith("/biz/me") },
];
export function TabBar() {
  const { pathname } = useLocation();
  return (
    <nav className="tsb-tabbar" aria-label="תפריט ראשי">
      {TABS.map((t) => {
        const on = t.match(pathname);
        return (
          <Link key={t.to} to={t.to} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            <Icon n={t.icon} w={on ? 2.2 : 1.8} />
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sheet({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="tsb-sheet-back" onClick={onClose}>
      <div className="tsb-sheet" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

export const waLink = (num: string, text: string) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
