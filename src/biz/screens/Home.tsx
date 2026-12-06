import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { biz, type Company, type Trip } from "../api";
import { useBiz } from "../BizApp";
import {
  CATEGORY, CLAIM_STATUS, EXP_STATUS, Icon, type IconName, Pill, Spinner, TabBar, type Tone, claimLabel, daysUntil, ddmm, ddmmyyyy, money, tripPill,
} from "../ui";

type HomeData = {
  company: Company; firstName: string; insuredNow: boolean; current?: Trip; next?: Trip; passportWarn: boolean;
  activity: { kind: "expense" | "claim" | "trip"; id: number; title: string; category?: string; status: string; amount?: number; currency?: string; at: string }[];
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 ? "לילה טוב" : h < 12 ? "בוקר טוב" : h < 17 ? "צהריים טובים" : h < 22 ? "ערב טוב" : "לילה טוב";
};

const ACTIONS: { label: string; to: string; icon: IconName }[] = [
  { label: "נסיעה חדשה", to: "/biz/new-trip", icon: "plus" },
  { label: "החזר הוצאה", to: "/biz/expenses?add=1", icon: "camera" },
  { label: "תביעה", to: "/biz/claim", icon: "doc" },
  { label: "רופא בחו״ל", to: "/biz/help#doctor", icon: "doctor" },
  { label: "מט״ח", to: "/biz/help#fx", icon: "fx" },
  { label: "אישור ביטוח", to: "/biz/certificate", icon: "download" },
];

export default function Home() {
  const { me } = useBiz();
  const [d, setD] = useState<HomeData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    biz.get<HomeData>("/home").then(setD).catch((e) => setErr(e.message));
  }, []);

  const c = me.company;
  const trip = d?.current ?? d?.next;
  const tripDays = trip ? daysUntil(trip.fromDate) : 0;
  // Harel company (Rani 2026-12-06 "מה זה ביטוח פעיל?"): no annual policy - every trip is its own policy, so "insured" only on an insured trip
  const harel = !!c.harel;
  const annual = c.model === "annual" && !harel;
  const insuredTrip = trip && trip.status === "insured" && trip.coverage !== "private" ? trip : undefined;
  const insuredNow = harel ? d?.current?.status === "insured" : !!d?.insuredNow;
  const off = harel ? !insuredNow : !!d && !d.insuredNow;

  return (
    <>
      <div className="tsb-scroll">
        <div className="tsb-row" style={{ gap: 12 }}>
          <div className="tsb-avatar" aria-hidden="true">{me.user.firstName.slice(0, 1)}</div>
          <div className="tsb-grow">
            <div className="rk" style={{ fontWeight: 700, fontSize: 21, color: "var(--navy)" }}>{greeting()}, {me.user.firstName}</div>
            <div className="tsb-sub">{c.name}{me.user.department ? " · " + me.user.department : ""}</div>
          </div>
          {me.user.isManager && (
            <Link to="/biz/manage" className="tsb-iconbtn" aria-label="מסך המנהל" title="מסך המנהל"><Icon n="grid" s={20} /></Link>
          )}
        </div>

        <div className="tsb-policy">
          <div className="tsb-row" style={{ justifyContent: "space-between" }}>
            <div className={"live" + (off ? " off" : "")}>
              <div className="dot" />
              {harel
                ? (insuredNow ? "בנסיעה מבוטחת עכשיו" : insuredTrip ? "הנסיעה הקרובה מבוטחת" : "פוליסה לכל נסיעה")
                : d && !d.insuredNow ? (c.model === "perTrip" ? "מבוטחים בכל נסיעה" : "הפוליסה לא פעילה") : "ביטוח פעיל"}
            </div>
            <div style={{ fontSize: 13, color: "#C9CEE6" }}>מבטחת: {c.insurer}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div className="rk" style={{ fontWeight: 600, fontSize: 19 }}>
              {harel ? `פוליסה אישית ב${c.insurer} לכל נסיעה` : annual ? `פוליסה שנתית לעובדי ${c.name}` : `ביטוח לכל נסיעה, על חשבון ${c.name}`}
            </div>
            <div style={{ fontSize: 14, color: "#D9DDF0" }}>
              {harel
                ? `כל נסיעת עבודה נרשמת כאן ומקבלת פוליסה משלה, על חשבון ${c.name}`
                : annual
                ? `נסיעות עבודה וגם חופשה${c.policyTo ? " · עד " + ddmmyyyy(c.policyTo) : ""}`
                : "כל נסיעה נרשמת באפליקציה והביטוח יוצא על חשבון החברה"}
            </div>
          </div>
          <div className="w">
            {harel && !insuredTrip
              ? <Link className="a" to="/biz/new-trip"><Icon n="plus" s={18} c="#000144" />רישום נסיעה</Link>
              : <Link className="a" to={insuredTrip ? `/biz/certificate/${insuredTrip.id}` : "/biz/certificate"}><Icon n="download" s={18} c="#000144" />אישור ביטוח באנגלית</Link>}
            <Link className="b" to="/biz/trips">הנסיעות שלי</Link>
          </div>
        </div>

        {me.company.harel && (me.policyMissing?.length ?? 0) > 0 && (
          <Link to="/biz/me?edit=policy" className="tsb-note orange" style={{ textDecoration: "none" }}>
            <Icon n="doc" /><div><b>חסרים לנו פרטים לפוליסה שלך:</b> {me.policyMissing!.join(", ")}. בלי זה לא נוכל להנפיק לך ביטוח לנסיעה. להשלמה ←</div>
          </Link>
        )}
        {d?.passportWarn && (
          <Link to="/biz/me" className="tsb-note orange" style={{ textDecoration: "none" }}>
            <Icon n="doc" /><div><b>הדרכון שלך פג תוך פחות מחצי שנה מהנסיעה.</b> רוב המדינות לא יכניסו כך. כדאי לחדש.</div>
          </Link>
        )}

        {!d && !err && <Spinner />}
        {err && <div className="tsb-err">{err}</div>}

        {d && (trip ? (
          <Link to={`/biz/trip/${trip.id}`} className="tsb-card" style={{ flexDirection: "row", alignItems: "center", gap: 14, textDecoration: "none" }}>
            <div className="tsb-ico lg blue"><Icon n="plane" s={24} w={1.8} /></div>
            <div className="tsb-grow" style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <div className="tsb-row" style={{ gap: 8 }}>
                <div className="tsb-sub">{d.current ? "בנסיעה עכשיו" : "הנסיעה הבאה"}</div>
                {d.current ? <Pill tone="blue">עד {ddmm(trip.toDate)}</Pill>
                  : <Pill tone="blue">{tripDays === 0 ? "היום" : tripDays === 1 ? "מחר" : `בעוד ${tripDays} ימים`}</Pill>}
              </div>
              <div className="rk" style={{ fontWeight: 600, fontSize: 17, color: "var(--navy)" }}>{trip.destination}</div>
              <div className="tsb-sub">{ddmm(trip.fromDate)} – {ddmm(trip.toDate)}{trip.flightNo ? " · " + trip.flightNo : ""} · {tripPill(trip).label}</div>
            </div>
            <Icon n="next" s={20} c="#46557A" />
          </Link>
        ) : (
          <Link to="/biz/new-trip" className="tsb-card" style={{ flexDirection: "row", alignItems: "center", gap: 14, textDecoration: "none" }}>
            <div className="tsb-ico lg blue"><Icon n="plane" s={24} w={1.8} /></div>
            <div className="tsb-grow">
              <div className="rk" style={{ fontWeight: 600, fontSize: 17, color: "var(--navy)" }}>טסים בקרוב?</div>
              <div className="tsb-sub">רושמים את הנסיעה בחצי דקה ומקבלים אישור ביטוח</div>
            </div>
            <Icon n="next" s={20} c="#46557A" />
          </Link>
        ))}

        <div className="tsb-actions">
          {ACTIONS.map((a) => (
            <Link key={a.label} to={a.to}>
              <div className="tsb-ico"><Icon n={a.icon} /></div>
              {a.label}
            </Link>
          ))}
        </div>

        {d && d.activity.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <h2 className="tsb-h">מה קרה לאחרונה</h2>
            {d.activity.map((a) => {
              const st: { label: string; tone: Tone } | undefined = a.kind === "expense" ? EXP_STATUS[a.status] : a.kind === "claim" ? CLAIM_STATUS[a.status]
                : { label: a.status === "insured" ? "מבוטחת" : a.status === "cancelled" ? "בוטלה" : "ממתינה", tone: a.status === "insured" ? "green" : "gray" };
              const title = a.kind === "expense" ? `החזר הוצאות · ${a.title || CATEGORY[a.category ?? "other"]?.label}`
                : a.kind === "claim" ? `תביעה · ${claimLabel(a.title)}` : `נסיעה · ${a.title}`;
              const to = a.kind === "expense" ? "/biz/expenses" : a.kind === "claim" ? "/biz/help#claims" : `/biz/trip/${a.id}`;
              return (
                <Link key={a.kind + a.id} to={to} className="tsb-list-item">
                  <div className="tsb-grow">
                    <div className="t">{title}</div>
                    <div className="tsb-sub">{a.amount != null ? money(a.amount, a.currency) + " · " : ""}{ddmm(a.at)}</div>
                  </div>
                  {st && <Pill tone={st.tone}>{st.label}</Pill>}
                </Link>
              );
            })}
          </div>
        )}
      </div>
      <TabBar />
    </>
  );
}
