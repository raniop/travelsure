import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { biz, type Claim } from "../api";
import { useBiz } from "../BizApp";
import { CLAIM_STATUS, Icon, type IconName, Pill, TabBar, claimLabel, ddmm, money, waLink } from "../ui";

export default function Help() {
  const { me } = useBiz();
  const { hash } = useLocation();
  const [claims, setClaims] = useState<Claim[]>([]);
  const s = me.company.support;
  const hi = `שלום, אני ${me.user.name} מ${me.company.name} (TravelSure Business). `;

  useEffect(() => {
    biz.get<Claim[]>("/claims").then(setClaims).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "center" });
  }, [hash, claims.length]);

  const services: { id: string; label: string; sub: string; href: string; icon: IconName; ext?: boolean }[] = [
    { id: "doctor", label: "רופא בחו״ל", sub: "נתאם לך רופא או וידאו בעברית", href: waLink(s.whatsapp, hi + "אני בחו״ל וצריך/ה רופא."), icon: "video", ext: true },
    { id: "clinic", label: "מרפאה קרובה", sub: "מרפאות ובתי חולים קרובים במפה", href: "https://www.google.com/maps/search/clinic+hospital/", icon: "pin", ext: true },
    { id: "fx", label: "מט״ח", sub: "בקשה להזמנת מט״ח לפני הנסיעה", href: waLink(s.whatsapp, hi + "אני רוצה להזמין מט״ח לנסיעה."), icon: "fx", ext: true },
    { id: "cert", label: "אישור ביטוח", sub: "באנגלית, לשגרירות או למלון", href: "/biz/certificate", icon: "doc" },
  ];
  const cases: { id: string; label: string; to: string; ext?: boolean }[] = [
    { id: "bag", label: "המזוודה לא הגיעה", to: "/biz/claim?type=baggage" },
    { id: "delay", label: "הטיסה בוטלה או מתעכבת", to: waLink(s.whatsapp, hi + "הטיסה שלי מתעכבת / בוטלה."), ext: true },
    { id: "passport", label: "הלך לי הדרכון", to: waLink(s.whatsapp, hi + "איבדתי את הדרכון בחו״ל."), ext: true },
    { id: "med", label: "הייתי אצל רופא ושילמתי", to: "/biz/claim?type=medical" },
  ];

  return (
    <>
      <div className="tsb-scroll">
        <div>
          <h1 className="rk" style={{ margin: 0, fontSize: 22, color: "var(--navy)" }}>עזרה 24/7</h1>
          <div className="tsb-sub">בכל שעה, מכל מקום בעולם</div>
        </div>

        <div className="tsb-policy" style={{ gap: 10 }}>
          <div className="rk" style={{ fontWeight: 700, fontSize: 19 }}>מצב חירום רפואי?</div>
          <div style={{ fontSize: 14, color: "#D9DDF0" }}>מוקד החירום עונה 24/7 בעברית ומפנה לרופא או לבית חולים</div>
          <div className="w"><a className="a" href={`tel:+972${s.phone.replace(/\D/g, "").replace(/^0/, "")}`}><Icon n="phone" s={18} c="#000144" />חיוג למוקד החירום</a></div>
        </div>

        <div className="tsb-card lg" id="whatsapp">
          <div className="tsb-row">
            <div className="tsb-ico" style={{ background: "#E7F8EE" }}><Icon n="whatsapp" c="#128C4A" /></div>
            <div className="tsb-grow"><div style={{ fontWeight: 700, color: "var(--navy)" }}>וואטסאפ</div><div className="tsb-sub">נציג אמיתי של אופיר ושות׳ עונה</div></div>
          </div>
          <a className="tsb-btn green sm" href={waLink(s.whatsapp, hi)} target="_blank" rel="noreferrer">פתיחת שיחה</a>
        </div>

        <div className="tsb-actions" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          {services.map((x) =>
            x.ext ? (
              <a key={x.id} id={x.id} href={x.href} target="_blank" rel="noreferrer" style={{ alignItems: "flex-start", textAlign: "right", padding: 14 }}>
                <div className="tsb-ico"><Icon n={x.icon} /></div>{x.label}<span className="tsb-sub" style={{ fontWeight: 400 }}>{x.sub}</span>
              </a>
            ) : (
              <Link key={x.id} id={x.id} to={x.href} style={{ alignItems: "flex-start", textAlign: "right", padding: 14 }}>
                <div className="tsb-ico"><Icon n={x.icon} /></div>{x.label}<span className="tsb-sub" style={{ fontWeight: 400 }}>{x.sub}</span>
              </Link>
            ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <h2 className="tsb-h">קרה לי…</h2>
          {cases.map((c) =>
            c.ext ? (
              <a key={c.id} id={c.id} className="tsb-list-item" href={c.to} target="_blank" rel="noreferrer"><div className="tsb-grow t">{c.label}</div><Icon n="next" s={18} c="#46557A" /></a>
            ) : (
              <Link key={c.id} id={c.id} className="tsb-list-item" to={c.to}><div className="tsb-grow t">{c.label}</div><Icon n="next" s={18} c="#46557A" /></Link>
            ))}
        </div>

        <div id="claims" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div className="tsb-row" style={{ justifyContent: "space-between" }}>
            <h2 className="tsb-h">התביעות שלי</h2>
            <Link to="/biz/claim" className="tsb-chip" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>+ תביעה חדשה</Link>
          </div>
          {claims.length === 0 && <div className="tsb-empty">אין תביעות פתוחות</div>}
          {claims.map((c) => {
            const st = CLAIM_STATUS[c.status] ?? { label: c.status, tone: "gray" as const };
            return (
              <div key={c.id} className="tsb-list-item" style={{ cursor: "default" }}>
                <div className="tsb-grow">
                  <div className="t">{claimLabel(c.type)}</div>
                  <div className="tsb-sub">מספר {c.id} · {ddmm(c.createdAt)}{c.amount ? " · " + money(c.amount, c.currency) : ""} · {c.files} מסמכים</div>
                </div>
                <Pill tone={st.tone}>{st.label}</Pill>
              </div>
            );
          })}
        </div>
      </div>
      <TabBar />
    </>
  );
}
