import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { biz, type Company, type Trip } from "../api";
import { useManage } from "./BizManage";
import { Icon, Pill, Spinner, daysUntil, ddmm, ddmmyyyy, ils, tripPill } from "../ui";

type Ov = {
  company: Company; manager: string;
  kpi: { insured: number; joined: number; abroadNow: number; tripsThisMonth: number; expensesWaiting: number; expensesWaitingIls: number; openClaims: number };
  abroadNow: Trip[]; leavingThisWeek: Trip[];
  months: { month: string; m: number; trips: number; future: boolean }[]; year: number; yearTrips: number; yearDays: number; abroadCountries: number;
  todo: { kind: string; count: number; text: string; amountIls?: number }[];
};
const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
const MONTH_FULL = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const TODO_LINK: Record<string, string> = { expenses: "/biz/manage/expenses", invites: "/biz/manage/employees?f=invited", passport: "/biz/manage/employees?f=warn", pendingTrips: "/biz/manage/trips?f=pending", renewal: "/biz/manage/billing" };

export default function Overview() {
  const { me } = useManage();
  const [d, setD] = useState<Ov | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    biz.get<Ov>("/manage/overview").then(setD).catch((e) => setErr(e.message));
  }, []);
  if (err) return <div className="tsb-err">{err}</div>;
  if (!d) return <Spinner />;
  const c = d.company;
  const max = Math.max(1, ...d.months.map((m) => m.trips));
  const nowMonth = new Date().getMonth();

  const kpis = [
    { l: me.company.harel ? "עובדים בחשבון" : "עובדים מבוטחים", v: String(d.kpi.insured), n: d.kpi.insured - d.kpi.joined > 0 ? `${d.kpi.insured - d.kpi.joined} עוד לא הצטרפו לאפליקציה` : "כולם באפליקציה", to: "/biz/manage/employees", warn: false },
    { l: "בחו״ל עכשיו", v: String(d.kpi.abroadNow), n: d.kpi.abroadNow ? `ב-${d.abroadCountries} מדינות` : "כולם בארץ", to: "/biz/manage/trips?f=now", warn: false },
    { l: `נסיעות ב${MONTH_FULL[nowMonth]}`, v: String(d.kpi.tripsThisMonth), n: `${d.yearTrips} מתחילת השנה`, to: "/biz/manage/trips", warn: false },
    { l: "הוצאות לאישור", v: ils(d.kpi.expensesWaitingIls), n: `${d.kpi.expensesWaiting} קבלות מחכות`, to: "/biz/manage/expenses", warn: d.kpi.expensesWaiting > 0 },
    { l: "תביעות פתוחות", v: String(d.kpi.openClaims), n: d.kpi.openClaims ? "אנחנו מטפלים מול הראל" : "אין תביעות פתוחות", to: "/biz/manage/claims", warn: false },
  ];

  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>שלום {me.user.firstName}</h1>
          <div className="sub">{c.name} · {c.harel ? `פוליסה אישית ב${c.insurer} לכל נסיעה` : c.model === "annual" ? `פוליסה שנתית ${c.policyActive ? "פעילה" : "לא פעילה"}${c.policyTo ? " עד " + ddmmyyyy(c.policyTo) : ""}` : "ביטוח לכל נסיעה, חשבון חודשי"}</div>
        </div>
        <Link className="tsb-btn sm" style={{ width: "auto" }} to="/biz/manage/employees"><Icon n="plus" s={18} c="#fff" />הזמנת עובדים</Link>
        <Link className="tsb-btn ghost sm" style={{ width: "auto" }} to="/biz/manage/expenses"><Icon n="download" s={18} />ייצוא לאקסל</Link>
      </div>

      <div className="tsbm-kpis">
        {kpis.map((k) => (
          <Link key={k.l} to={k.to} className={"tsbm-kpi" + (k.warn ? " warn" : "")}>
            <div className="l">{k.l}</div>
            <div className="n" dir="ltr" style={{ textAlign: "right" }}>{k.v}</div>
            <div className="l" style={{ color: k.warn ? "var(--orange)" : undefined }}>{k.n}</div>
          </Link>
        ))}
      </div>

      <div className="tsbm-grid">
        <section className="tsbm-panel">
          <div className="tsb-row" style={{ justifyContent: "space-between" }}>
            <h2>בחו״ל עכשיו · {d.abroadNow.length}</h2>
            <div className="tsb-sub">לפי הנסיעות שנרשמו</div>
          </div>
          {d.abroadNow.length === 0 ? <div className="tsb-empty">אף עובד לא בחו״ל כרגע</div> : (
            <div className="tsbm-tablewrap">
              <table className="tsbm-table">
                <thead><tr><th>עובד</th><th>מחלקה</th><th>יעד</th><th>תאריכים</th><th>טיסה</th><th>מצב</th></tr></thead>
                <tbody>
                  {d.abroadNow.map((t) => {
                    const back = daysUntil(t.toDate);
                    return (
                      <tr key={t.id}>
                        <td style={{ fontWeight: 600, color: "var(--navy)" }}>{t.employee}</td>
                        <td>{t.department}</td>
                        <td>{t.destination.split(",")[0]}</td>
                        <td>{ddmm(t.fromDate)}–{ddmm(t.toDate)}</td>
                        <td dir="ltr" style={{ textAlign: "right" }}>{t.flightNo}</td>
                        <td>{back === 0 ? <Pill tone="blue">חוזר/ת היום</Pill> : t.purpose === "bleisure" ? <Pill tone="blue">עבודה + חופשה</Pill> : <Pill tone="green">בנסיעה</Pill>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="tsbm-panel">
          <h2>מחכה לך</h2>
          {d.todo.length === 0 && <div className="tsb-empty">הכל מטופל</div>}
          {d.todo.map((t) => (
            <Link key={t.kind} to={TODO_LINK[t.kind] ?? "/biz/manage"} className="tsbm-todo">
              <Pill tone={t.kind === "passport" ? "red" : t.kind === "renewal" ? "blue" : "orange"}>{t.count}</Pill>
              <div className="tsb-grow">{t.text}{t.amountIls ? <> · <b>{ils(t.amountIls)}</b></> : null}</div>
              <Icon n="next" s={18} c="#46557A" />
            </Link>
          ))}
        </section>
      </div>

      <div className="tsbm-grid">
        <section className="tsbm-panel">
          <div className="tsb-row" style={{ justifyContent: "space-between" }}>
            <h2>נסיעות לפי חודש · {d.year}</h2>
            <div className="tsb-sub">סה״כ {d.yearTrips} נסיעות · {d.yearDays.toLocaleString("en-US")} ימים בחו״ל</div>
          </div>
          <div className="tsbm-bars" role="img" aria-label={`נסיעות לפי חודש ב-${d.year}`}>
            {d.months.map((m) => (
              <div key={m.month} className={"b" + (m.future ? " f" : "")}>
                <div className="v">{m.trips || ""}</div>
                <i style={{ height: `${Math.round((m.trips / max) * 110)}px`, background: m.m - 1 === nowMonth ? "var(--navy)" : m.future ? "#9DB0F5" : "#8E9AB8" }} />
                <div>{MONTHS[m.m - 1]}</div>
              </div>
            ))}
          </div>
        </section>
        <section className="tsbm-panel">
          <h2>יוצאים השבוע</h2>
          {d.leavingThisWeek.length === 0 && <div className="tsb-empty">אין יציאות השבוע</div>}
          {d.leavingThisWeek.map((t) => {
            const p = tripPill(t);
            return (
              <div key={t.id} className="tsb-row" style={{ padding: "6px 0", borderBottom: "1px solid var(--line)" }}>
                <div className="rk" style={{ fontWeight: 700, color: "var(--navy)", width: 48 }}>{ddmm(t.fromDate)}</div>
                <div className="tsb-grow"><div style={{ fontWeight: 600, color: "var(--navy)" }}>{t.employee}</div><div className="tsb-sub">{t.destination.split(",")[0]} · {t.days} ימים</div></div>
                <Pill tone={p.tone}>{p.label}</Pill>
              </div>
            );
          })}
        </section>
      </div>
    </>
  );
}
