import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { biz, type Company } from "../api";
import { useManage } from "./BizManage";
import { BIZ_COVER, CLAIM_STATUS, Icon, PRIVATE_TRIPS, Pill, Spinner, claimLabel, ddmm, ddmmyyyy, money, prettyMobile, waLink } from "../ui";

const HE_MONTH = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const monthLabel = (m: string) => `${HE_MONTH[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;

// The same list the employees see in the app (BIZ_COVER - the real cover is per agreement).
const COVER = BIZ_COVER;

// ---------------------------------------------------------------- claims
type ClaimRow = { id: number; employee: string; type: string; status: string; trip?: string; amount?: number; currency?: string; createdAt: string; updatedAt: string };

export function Claims() {
  const { me, toast } = useManage();
  const [list, setList] = useState<ClaimRow[] | null>(null);
  useEffect(() => {
    biz.get<ClaimRow[]>("/manage/claims").then(setList).catch((e) => toast(e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = (list ?? []).filter((c) => c.status !== "paid" && c.status !== "rejected").length;
  const c = me.company;
  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>תביעות</h1>
          <div className="sub">{list ? (open ? `${open} תביעות פתוחות · אנחנו מטפלים מול ${c.insurer}` : "אין תביעות פתוחות") : ""}</div>
        </div>
      </div>
      <section className="tsbm-panel">
        <div className="tsb-row" style={{ gap: 10, alignItems: "flex-start", background: "var(--blue-bg)", borderRadius: 12, padding: "10px 12px" }}>
          <Icon n="shield" s={20} c="#1D3FBF" />
          <div style={{ fontSize: 14, color: "var(--ink)" }}>העובדים מגישים תביעה באפליקציה, היא מגיעה אלינו ואנחנו מגישים ל{c.insurer} ומלווים עד התשלום. <b>פרטים רפואיים ומסמכים לא מוצגים לחברה</b>, רק מצב התביעה.</div>
        </div>
        {!list ? <Spinner /> : list.length === 0 ? <div className="tsb-empty">עוד לא הוגשו תביעות</div> : (
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>עובד</th><th>סוג</th><th>נסיעה</th><th>סכום</th><th>הוגשה</th><th>עדכון אחרון</th><th>מצב</th></tr></thead>
              <tbody>
                {list.map((r) => {
                  const st = CLAIM_STATUS[r.status] ?? { label: r.status, tone: "gray" as const };
                  return (
                    <tr key={r.id}>
                      <td style={{ fontWeight: 600, color: "var(--navy)" }}>{r.employee}</td>
                      <td>{claimLabel(r.type)}</td>
                      <td>{r.trip ?? "—"}</td>
                      <td className="num">{r.type === "medical" ? <span className="tsb-sub">חסוי</span> : r.amount ? money(r.amount, r.currency ?? "ILS") : "—"}</td>
                      <td>{ddmmyyyy(r.createdAt)}</td>
                      <td>{ddmm(r.updatedAt)}</td>
                      <td><Pill tone={st.tone}>{st.label}</Pill></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

// ---------------------------------------------------------------- policy + bills
type Statement = {
  month: string; trips: number; issued: number; days: number; amountUsd: number; closed: boolean;
  lines: { id: number; employee: string; destination: string; fromDate: string; toDate: string; status: string; policyNo?: string; priceUsd?: number }[];
};
type BillingData = { company: Company; insured: number; statements: Statement[] };

export function Billing() {
  const { me, toast } = useManage();
  const [d, setD] = useState<BillingData | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    biz.get<BillingData>("/manage/billing").then(setD).catch((e) => toast(e.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <Spinner />;
  const c = d.company;
  const harel = !!c.harel;   // each trip its own Harel policy: no annual policy, no period, price per the agreement
  const annual = c.model === "annual" && !harel;
  const noBill = annual || harel;   // no monthly bill from us: annual premium, or Harel per agreement
  const yearTrips = d.statements.reduce((s, x) => s + x.trips, 0);
  const yearDays = d.statements.reduce((s, x) => s + x.days, 0);

  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>פוליסה וחשבונות</h1>
          <div className="sub">{c.insurer} · {harel ? "פוליסה אישית לכל נסיעה של עובד" : annual ? "פוליסה שנתית לכל העובדים" : "ביטוח לכל נסיעה, חשבון חודשי אחד"}</div>
        </div>
        <a className="tsb-btn ghost sm" style={{ width: "auto" }} href={waLink(c.support.whatsapp, `שלום, כאן ${me.user.name} מ${c.name}. שאלה על הפוליסה / החשבון:`)} target="_blank" rel="noreferrer">
          <Icon n="whatsapp" s={18} />שאלה למנהל התיק
        </a>
      </div>

      <div className="tsbm-grid">
        <section className="tsbm-panel">
          <div className="tsb-row" style={{ justifyContent: "space-between" }}>
            <h2>הפוליסה</h2>
            {harel ? <Pill tone="blue">לכל נסיעה</Pill> : <Pill tone={c.policyActive ? "green" : "orange"}>{c.policyActive ? "פעילה" : "לא פעילה"}</Pill>}
          </div>
          <dl className="tsbm-dl">
            <dt>מבטח</dt><dd>{c.insurer}</dd>
            {harel ? <><dt>מספר פוליסה</dt><dd>לכל נסיעה מספר משלה, ברשימת הנסיעות</dd></> : <><dt>מספר פוליסה</dt><dd dir="ltr">{c.policyNo ?? "יונפק עם ההצטרפות"}</dd></>}
            {annual && <><dt>תקופה</dt><dd>{ddmmyyyy(c.policyFrom)} – {ddmmyyyy(c.policyTo)}</dd></>}
            <dt>{harel ? "עובדים" : "מבוטחים"}</dt><dd>{d.insured} עובדים</dd>
            {!harel && <><dt>נסיעה אחת</dt><dd>עד 60 יום ברציפות</dd></>}
            {annual && <><dt>חופשות פרטיות</dt><dd>מכוסות גם הן, לעובד עצמו</dd></>}
            {PRIVATE_TRIPS && c.employeeDiscountPct ? <><dt>הנחת עובדים</dt><dd>{c.employeeDiscountPct}% על ביטוח פרטי ובני משפחה</dd></> : null}
          </dl>
          <div className="tsb-row" style={{ flexWrap: "wrap", gap: 6 }}>
            {COVER.map((x) => <span key={x} className="tsb-pill blue">{x}</span>)}
          </div>
          <div className="tsb-sub">התנאים המלאים בפוליסה עצמה. לשאלה על כיסוי מסוים - מנהל התיק בוואטסאפ.</div>
        </section>

        <section className="tsbm-panel">
          <h2>{annual ? "עלות שנתית" : "עלות לפי נסיעה"}</h2>
          {harel ? <div className="tsb-sub">המחיר לפי ההסכם עם {c.name}. לפרטים - מנהל התיק.</div> : annual ? (
            <>
              {c.annualPremiumUsd ? (
                <>
                  <div className="tsbm-big" dir="ltr">{money(c.annualPremiumUsd, "USD")}</div>
                  <div className="tsb-sub">פרמיה שנתית לכל החברה{d.insured ? ` · כ-${money(c.annualPremiumUsd / d.insured, "USD")} לעובד` : ""}</div>
                </>
              ) : <div className="tsb-sub">הפרמיה לפי ההצעה של {c.insurer} לחברה. לפרטים - מנהל התיק.</div>}
              <dl className="tsbm-dl" style={{ marginTop: 6 }}>
                <dt>נסיעות ב-12 החודשים</dt><dd>{yearTrips}</dd>
                <dt>ימים בחו״ל</dt><dd>{yearDays.toLocaleString("en-US")}</dd>
              </dl>
            </>
          ) : c.tripPriceUsd ? (
            <>
              <div className="tsbm-big" dir="ltr">{money(c.tripPriceUsd, "USD")}</div>
              <div className="tsb-sub">לנסיעת עבודה, עד 60 יום. חשבון אחד בסוף כל חודש לפי הנסיעות שיצאו בו.</div>
            </>
          ) : <div className="tsb-sub">המחיר לנסיעה לפי ההצעה של {c.insurer} לחברה. חשבון אחד בסוף כל חודש.</div>}
          <Link to="/biz/manage/trips" className="tsbm-more">לכל הנסיעות ←</Link>
        </section>
      </div>

      <section className="tsbm-panel">
        <h2>{noBill ? "נסיעות לפי חודש" : "חשבונות חודשיים"}</h2>
        {d.statements.length === 0 ? <div className="tsb-empty">עוד אין נסיעות ב-12 החודשים האחרונים</div> : (
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>חודש</th><th>נסיעות</th><th>הונפקו</th><th>ימים</th>{!noBill && <th>לתשלום</th>}<th>מצב</th></tr></thead>
              <tbody>
                {d.statements.map((s) => (
                  <Fragment key={s.month}>
                    <tr>
                      <td>
                        <button className="tsbm-rowbtn" aria-expanded={open === s.month} onClick={() => setOpen(open === s.month ? null : s.month)}>
                          {monthLabel(s.month)} {open === s.month ? "▴" : "▾"}
                        </button>
                      </td>
                      <td className="num">{s.trips}</td>
                      <td className="num">{s.issued}</td>
                      <td className="num">{s.days}</td>
                      {!noBill && <td className="num" style={{ fontWeight: 700, color: "var(--navy)" }}>{money(s.amountUsd, "USD")}</td>}
                      <td>{s.closed ? <Pill tone="gray">{noBill ? "נסגר" : "חשבון נשלח"}</Pill> : <Pill tone="blue">החודש</Pill>}</td>
                    </tr>
                    {open === s.month && s.lines.map((l) => (
                      <tr key={s.month + l.id} style={{ background: "var(--ground)" }}>
                        <td style={{ paddingRight: 24 }}>{l.employee}</td>
                        <td colSpan={2}>{l.destination.split(",")[0]} · {ddmm(l.fromDate)}–{ddmm(l.toDate)}</td>
                        <td dir="ltr" style={{ textAlign: "right" }}>{l.policyNo}</td>
                        {!noBill && <td className="num">{l.priceUsd ? money(l.priceUsd, "USD") : "—"}</td>}
                        <td>{l.status === "insured" ? <Pill tone="green">מבוטח</Pill> : <Pill tone="orange">ממתין להנפקה</Pill>}</td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

// ---------------------------------------------------------------- settings
export function Settings() {
  const { me, toast } = useManage();
  const c = me.company;
  const link = `https://travelsure.co.il/biz/${c.slug}`;
  const copy = (t: string, m: string) => {
    navigator.clipboard?.writeText(t).then(() => toast(m), () => toast("לא הצלחנו להעתיק"));
  };
  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>הגדרות</h1>
          <div className="sub">פרטי החברה, הקישור לעובדים ואנשי הקשר</div>
        </div>
      </div>
      <div className="tsbm-grid">
        <section className="tsbm-panel">
          <h2>פרטי החברה</h2>
          <dl className="tsbm-dl">
            <dt>שם</dt><dd>{c.name}</dd>
            <dt>איש קשר</dt><dd>{c.contactName ?? "—"}</dd>
            <dt>נייד</dt><dd dir="ltr">{prettyMobile(c.contactMobile) || "—"}</dd>
            <dt>מייל</dt><dd dir="ltr">{c.contactEmail ?? "—"}</dd>
            <dt>מודל</dt><dd>{c.harel ? "פוליסה אישית בהראל לכל נסיעה" : c.model === "annual" ? "פוליסה שנתית" : "ביטוח לכל נסיעה"}</dd>
          </dl>
          <div className="tsb-sub">לשינוי פרטים או הוספת מנהל - כתבו למנהל התיק ונעדכן.</div>
        </section>
        <section className="tsbm-panel">
          <h2>הקישור והקוד לעובדים</h2>
          <div className="tsb-row" style={{ gap: 8 }}>
            <div className="tsb-input ltr tsb-grow" style={{ display: "flex", alignItems: "center" }}>{link}</div>
            <button className="tsb-iconbtn" aria-label="העתקת הקישור" onClick={() => copy(link, "הקישור הועתק")}><Icon n="copy" s={18} /></button>
          </div>
          <div className="tsb-row" style={{ gap: 8 }}>
            <div className="tsb-input ltr tsb-grow" style={{ display: "flex", alignItems: "center", fontWeight: 700, letterSpacing: 2 }}>{c.code}</div>
            <button className="tsb-iconbtn" aria-label="העתקת הקוד" onClick={() => copy(c.code, "הקוד הועתק")}><Icon n="copy" s={18} /></button>
          </div>
          <div className="tsb-sub">רק עובדים שברשימה שלכם יכולים להיכנס. עובד שעזב - מסירים ברשימת העובדים והגישה שלו נסגרת מיד.</div>
          <Link to="/biz/manage/employees" className="tsbm-more">לרשימת העובדים ←</Link>
        </section>
      </div>
      <div className="tsbm-grid">
        <section className="tsbm-panel">
          <h2>תקציבים והוצאות</h2>
          <div className="tsb-sub">תקציב חודשי לכל מחלקה, אישור דוחות וייצוא להנהלת חשבונות - בעמוד ההוצאות.</div>
          <Link to="/biz/manage/expenses" className="tsbm-more">לעמוד ההוצאות ←</Link>
        </section>
        <section className="tsbm-panel">
          <h2>שירות</h2>
          <dl className="tsbm-dl">
            <dt>מנהל התיק</dt><dd>{c.support.manager ?? "צוות TravelSure Business"}</dd>
            <dt>מוקד</dt><dd dir="ltr">{c.support.phone}</dd>
          </dl>
          <a className="tsb-btn ghost sm" href={waLink(c.support.whatsapp, `שלום, כאן ${me.user.name} מ${c.name}.`)} target="_blank" rel="noreferrer"><Icon n="whatsapp" s={18} />וואטסאפ למנהל התיק</a>
        </section>
      </div>
    </>
  );
}
