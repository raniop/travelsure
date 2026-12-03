import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { biz, type AgencyCompany, type AgencyEmployee, type Quote } from "../api";
import { Icon, Pill, Spinner, addDays, ddmm, ddmmyyyy, money, prettyMobile, todayIso, type Tone } from "../ui";
import { copyText, joinText, useAgency } from "./BizAgency";

const monthName = (ym: string) => new Date(ym + "-01T00:00:00").toLocaleDateString("he-IL", { month: "long", year: "numeric" });
const shiftMonth = (ym: string, n: number) => {
  const d = new Date(ym + "-01T00:00:00");
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export function companyState(c: AgencyCompany): { label: string; tone: Tone } {
  if (c.awaitingPolicy) return { label: "הפוליסה בהקמה", tone: "orange" };
  if (c.model === "annual") return c.policyActive ? { label: "פוליסה שנתית פעילה", tone: "green" } : { label: "פוליסה לא בתוקף", tone: "red" };
  return { label: "ביטוח לכל נסיעה", tone: "blue" };
}
const companyNote = (c: AgencyCompany) =>
  c.awaitingPolicy ? `הפוליסה בהקמה אצלנו · ${c.employees} עובדים`
    : c.model === "annual" ? (c.policyActive ? `פוליסה שנתית פעילה · ${c.employees} עובדים` : `הפוליסה לא בתוקף · ${c.employees} עובדים`)
      : `חיוב חודשי לחברה · ${c.employees} עובדים`;

// ======================================================================= ביטוח לנוסע
type Done = { results: { userId: number; name: string; ok: boolean; error?: string; notified?: boolean; demo?: boolean }[]; quote: Quote };

export function Book() {
  const { me, ov, reload, toast, newCompany } = useAgency();
  const cos = ov!.companies;
  const loc = useLocation();
  const pre = Number(new URLSearchParams(loc.search).get("c")) || null;
  const [kind, setKind] = useState<"biz" | "private">("biz");
  const [cid, setCid] = useState<number | null>(pre && cos.some((c) => c.id === pre) ? pre : cos[0]?.id ?? null);
  const co = cos.find((c) => c.id === cid) ?? null;

  const [q, setQ] = useState("");
  const [found, setFound] = useState<AgencyEmployee[]>([]);
  const [listOpen, setListOpen] = useState(false);
  const [picked, setPicked] = useState<AgencyEmployee[]>([]);
  const [dest, setDest] = useState("");
  const [from, setFrom] = useState(addDays(todayIso(), 7));
  const [to, setTo] = useState(addDays(todayIso(), 11));
  const [purpose, setPurpose] = useState<"work" | "bleisure">("work");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [warns, setWarns] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setPicked([]); setQ(""); setDone(null); }, [cid]);

  // employees of the chosen company (search as you type)
  useEffect(() => {
    if (!co) return;
    const h = setTimeout(async () => {
      try {
        const r = await biz.get<{ employees: AgencyEmployee[] }>(`/agency/companies/${co.id}/employees?q=${encodeURIComponent(q)}`, "agency");
        setFound(r.employees);
      } catch (e) {
        toast((e as Error).message);
      }
    }, 180);
    return () => clearTimeout(h);
  }, [co, q, toast]);

  // what the trip gets: covered by the annual policy / issued and billed / waiting for the policy - plus passport checks
  const pickedIds = picked.map((p) => p.id).join(",");
  useEffect(() => {
    if (!co || !from || !to || to < from) { setQuote(null); setWarns([]); return; }
    const h = setTimeout(async () => {
      try {
        const ids: (number | null)[] = pickedIds ? pickedIds.split(",").map(Number) : [null];
        const res = await Promise.all(ids.map((id) => biz.post<{ quote: Quote; passportWarn?: string }>("/agency/trips/quote", { companyId: co.id, userId: id, fromDate: from, toDate: to, purpose }, "agency")));
        setQuote(res[0].quote);
        setWarns(res.map((r) => r.passportWarn).filter((x): x is string => !!x));
      } catch {
        setQuote(null);
      }
    }, 220);
    return () => clearTimeout(h);
  }, [co, pickedIds, from, to, purpose]);

  const pick = (e: AgencyEmployee) => {
    if (!picked.some((p) => p.id === e.id)) setPicked([...picked, e]);
    setQ("");
    setListOpen(false);
  };
  const names = picked.map((p) => p.name.split(" ")[0]).join(", ");
  const last = picked[picked.length - 1];
  const submitText = !quote ? "רישום הנסיעה"
    : co?.awaitingPolicy ? "רישום הנסיעה (ממתינה לפוליסה)"
      : quote.covered ? "רישום הנסיעה"
        : quote.coverage === "perTrip" ? "הנפקה וחיוב החברה" : "רישום ושליחה לאישור";

  const submit = async () => {
    if (!co) return;
    setErr(null);
    if (picked.length === 0) { setErr("בחרו עובד מהרשימה"); searchRef.current?.focus(); return; }
    if (dest.trim().length < 2) { setErr("לאן טסים?"); return; }
    setBusy(true);
    try {
      const r = await biz.post<Done>("/agency/trips", { companyId: co.id, userIds: picked.map((p) => p.id), destination: dest, fromDate: from, toDate: to, purpose }, "agency");
      setDone(r);
      reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const again = () => { setDone(null); setPicked([]); setDest(""); setQ(""); };

  const okCount = done?.results.filter((x) => x.ok).length ?? 0;
  const tone = !quote ? "" : quote.covered ? "green" : "orange";

  return (
    <div className="tsba-cols">
      <section className="tsbm-panel tsba-book">
        <div className="tsba-bookhead">
          <h1>ביטוח לנוסע</h1>
          <div role="group" aria-label="סוג לקוח" className="tsba-kind">
            <button aria-pressed={kind === "private"} onClick={() => setKind("private")}>לקוח פרטי</button>
            <button aria-pressed={kind === "biz"} onClick={() => setKind("biz")}>לקוח עסקי</button>
          </div>
        </div>

        {kind === "private" && (
          <div className="tsba-private">
            <div>הנפקת ביטוח ללקוח פרטי נשארת בפורטל הסוכנים הרגיל, בדיוק כמו היום.</div>
            <a className="tsb-btn sm" href={me.portalUrl} target="_blank" rel="noreferrer" style={{ width: "auto", alignSelf: "flex-start" }}>לפורטל הרגיל ↗</a>
          </div>
        )}

        {kind === "biz" && cos.length === 0 && (
          <div className="tsba-private">
            <div>עוד אין לך לקוחות עסקיים. פותחים חברה בדקה, והעובדים שלה מקבלים קישור וקוד.</div>
            <button className="tsb-btn sm" style={{ width: "auto", alignSelf: "flex-start" }} onClick={newCompany}>+ צירוף חברה חדשה</button>
          </div>
        )}

        {kind === "biz" && co && done && (
          <div className="tsba-done">
            <div className={`tsb-note ${done.quote.covered ? "green" : "orange"}`}>
              <Icon n={done.quote.covered ? "check" : "clock"} />
              <div>
                <b>{okCount === done.results.length ? (okCount === 1 ? "הנסיעה נרשמה" : `${okCount} נסיעות נרשמו`) : `${okCount} מתוך ${done.results.length} נרשמו`}</b>
                <div>{done.quote.message}</div>
              </div>
            </div>
            <ul className="tsba-results">
              {done.results.map((x) => (
                <li key={x.userId} className={x.ok ? "ok" : "bad"}>
                  <Icon n={x.ok ? "check" : "calX"} s={18} />
                  <b>{x.name}</b>
                  <span>{x.ok ? (x.demo ? "נרשם · בהדגמה לא נשלח SMS" : x.notified ? "נשלח SMS עם הקישור לאפליקציה" : "נרשם") : x.error}</span>
                </li>
              ))}
            </ul>
            <div className="tsb-sub">הנסיעה מופיעה מיד במסך הניהול של {co.name} ובדוח החודשי שלך.</div>
            <div className="tsb-row" style={{ gap: 10, flexWrap: "wrap" }}>
              <button className="tsb-btn sm" style={{ width: "auto" }} onClick={again}>נסיעה נוספת ל{co.name}</button>
              <Link className="tsb-btn ghost sm" style={{ width: "auto" }} to="/biz/agency/report">לדוח החודשי</Link>
            </div>
          </div>
        )}

        {kind === "biz" && co && !done && (
          <div className="tsba-form">
            <div className="tsba-grid">
              <div className="tsb-field">
                <label htmlFor="ag-co">חברה</label>
                <select id="ag-co" className="tsb-input tsba-select" value={co.id} onChange={(e) => setCid(Number(e.target.value))}>
                  {cos.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.code}</option>)}
                </select>
                <div className={`tsba-hint ${co.awaitingPolicy ? "warn" : co.policyActive || co.model === "perTrip" ? "good" : "warn"}`}>{companyNote(co)}</div>
              </div>

              <div className="tsb-field tsba-picker">
                <label htmlFor="ag-emp">עובד</label>
                {picked.length > 0 && (
                  <div className="tsb-chips">
                    {picked.map((p) => (
                      <span key={p.id} className="tsba-chip">{p.name}
                        <button aria-label={`הסרת ${p.name}`} onClick={() => setPicked(picked.filter((x) => x.id !== p.id))}>×</button>
                      </span>
                    ))}
                  </div>
                )}
                <input id="ag-emp" ref={searchRef} className="tsb-input" value={q} autoComplete="off"
                  placeholder={picked.length ? "+ עוד עובד לאותה נסיעה" : "שם, מחלקה או נייד"}
                  onChange={(e) => { setQ(e.target.value); setListOpen(true); }} onFocus={() => setListOpen(true)}
                  onBlur={() => setTimeout(() => setListOpen(false), 150)}
                  aria-expanded={listOpen} aria-controls="ag-emp-list" role="combobox" />
                {listOpen && (
                  <ul id="ag-emp-list" className="tsba-list" role="listbox">
                    {found.filter((e) => !picked.some((p) => p.id === e.id)).slice(0, 7).map((e) => (
                      <li key={e.id} role="option" aria-selected={false}>
                        <button type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={() => pick(e)}>
                          <b>{e.name}</b><span>{e.department ?? ""}{e.department ? " · " : ""}<bdi dir="ltr">{prettyMobile(e.mobile)}</bdi></span>
                        </button>
                      </li>
                    ))}
                    {found.length === 0 && <li className="none">לא נמצא ברשימת העובדים של {co.name}</li>}
                  </ul>
                )}
                {last && <div className="tsba-hint">נמצא ברשימת העובדים · {last.department ?? "ללא מחלקה"} · <bdi dir="ltr">{prettyMobile(last.mobile)}</bdi></div>}
              </div>

              <div className="tsb-field">
                <label htmlFor="ag-dest">יעד</label>
                <input id="ag-dest" className="tsb-input" value={dest} onChange={(e) => setDest(e.target.value)} placeholder="בוסטון, ארה״ב" />
              </div>
              <div className="tsba-dates">
                <div className="tsb-field"><label htmlFor="ag-f">יציאה</label><input id="ag-f" type="date" className="tsb-input" value={from} min={addDays(todayIso(), -1)} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} /></div>
                <div className="tsb-field"><label htmlFor="ag-t">חזרה</label><input id="ag-t" type="date" className="tsb-input" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></div>
              </div>
            </div>

            <div className="tsb-seg" role="group" aria-label="מטרת הנסיעה" style={{ maxWidth: 420 }}>
              <button type="button" aria-pressed={purpose === "work"} onClick={() => setPurpose("work")}>נסיעת עבודה</button>
              <button type="button" aria-pressed={purpose === "bleisure"} onClick={() => setPurpose("bleisure")}>עבודה + כמה ימי חופשה</button>
            </div>

            {warns.map((w) => <div key={w} className="tsba-warn" role="note">{w}</div>)}

            {quote && (
              <div className={`tsb-note ${tone}`}>
                <Icon n={quote.covered ? "shield" : "clock"} />
                <div>
                  <b>{quote.message}{quote.priceUsd ? ` · ${quote.days} ימים · ${money(quote.priceUsd, "USD")}` : quote.coverage === "perTrip" && !co.awaitingPolicy ? ` · ${quote.days} ימים` : ""}</b>
                  <div>
                    {quote.covered
                      ? `אישור ביטוח באנגלית יוצא ${picked.length ? "ל" + names : "לעובד"} ב-SMS, והנסיעה מופיעה מיד בניהול של ${co.name}.`
                      : `הנסיעה נרשמת ומופיעה מיד בניהול של ${co.name}. ברגע שהביטוח מונפק, האישור באנגלית יוצא ${picked.length ? "ל" + names : "לעובד"}.`}
                  </div>
                </div>
              </div>
            )}

            {err && <div className="tsb-err" role="alert">{err}</div>}
            <div className="tsb-row" style={{ gap: 10, flexWrap: "wrap" }}>
              <button className="tsb-btn" style={{ width: "auto", paddingInline: 28 }} disabled={busy} onClick={submit}>{busy ? "רושמים…" : submitText}</button>
              <button className="tsb-btn ghost" style={{ width: "auto" }} onClick={() => { searchRef.current?.focus(); setListOpen(true); }}>+ עוד עובד לאותה נסיעה</button>
            </div>
          </div>
        )}
      </section>

      <aside className="tsba-aside">
        <ClientsCard />
        <CommissionCard />
      </aside>
    </div>
  );
}

function ClientsCard() {
  const { ov, newCompany } = useAgency();
  const nav = useNavigate();
  return (
    <section className="tsbm-panel">
      <h2>הלקוחות העסקיים שלך</h2>
      <div className="tsba-clients">
        {ov!.companies.map((c) => (
          <button key={c.id} className="tsba-client" onClick={() => nav(`/biz/agency?c=${c.id}`)}>
            <span className="ico" aria-hidden="true"><Icon n="grid" s={20} c="#1D3FBF" /></span>
            <span className="txt">
              <b>{c.name}</b>
              <span>{c.employees} עובדים · {c.tripsMonth} נסיעות החודש{c.awaitingPolicy ? " · הפוליסה בהקמה" : ""}</span>
            </span>
          </button>
        ))}
      </div>
      <button className="tsba-add" onClick={newCompany}>+ צירוף חברה חדשה</button>
      <div className="tsb-sub" style={{ lineHeight: 1.5 }}>חברה חדשה מקבלת קישור וקוד לעובדים, ואת/ה מקבל/ת עמלה על כל נסיעה שלהם, גם כשהעובד נרשם לבד באפליקציה.</div>
    </section>
  );
}

function CommissionCard() {
  const { me, ov } = useAgency();
  const t = ov!.totals;
  const pct = me.agency.commissionPct;
  return (
    <Link to="/biz/agency/report" className="tsba-comm">
      <div className="l">עמלות מלקוחות עסקיים · {monthName(ov!.month)}</div>
      <div className="n">{t.commissionUsd != null ? money(t.commissionUsd, "USD", 0) : `${t.tripsMonth} נסיעות`}</div>
      <div className="l">{t.commissionUsd != null ? `${t.tripsMonth} נסיעות · ` : ""}{t.companies} חברות · {pct != null ? `עמלה ${pct}%` : "העמלה לפי ההסכם שלך"}</div>
    </Link>
  );
}

// ======================================================================= לקוחות עסקיים
export function Clients() {
  const { ov, toast, newCompany } = useAgency();
  const nav = useNavigate();
  const t = ov!.totals;
  return (
    <>
      <div className="tsbm-head">
        <div className="tsb-grow">
          <h1>לקוחות עסקיים</h1>
          <div className="sub">{t.companies} חברות · {t.employees} עובדים · {t.abroadNow} בחו״ל עכשיו{t.pending ? ` · ${t.pending} נסיעות ממתינות להנפקה` : ""}</div>
        </div>
        <button className="tsb-btn sm" style={{ width: "auto" }} onClick={newCompany}>+ צירוף חברה חדשה</button>
      </div>
      <section className="tsbm-panel">
        {ov!.companies.length === 0 ? <div className="tsb-empty">עוד אין לקוחות עסקיים</div> : (
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>חברה</th><th>מסלול</th><th>עובדים באפליקציה</th><th>נסיעות החודש</th><th>בחו״ל עכשיו</th><th>הצטרפות עובדים</th><th></th></tr></thead>
              <tbody>
                {ov!.companies.map((c) => {
                  const s = companyState(c);
                  return (
                    <tr key={c.id}>
                      <td><b style={{ color: "var(--navy)" }}>{c.name}</b><div className="tsb-sub" dir="ltr" style={{ textAlign: "right" }}>{c.code}</div></td>
                      <td><Pill tone={s.tone}>{s.label}</Pill>{c.policyTo && c.model === "annual" && !c.awaitingPolicy && <div className="tsb-sub">עד {ddmmyyyy(c.policyTo)}</div>}</td>
                      <td className="num">{c.joined} / {c.employees}</td>
                      <td className="num">{c.tripsMonth}</td>
                      <td className="num">{c.abroadNow}</td>
                      <td>
                        <div className="tsb-row" style={{ gap: 6 }}>
                          <button className="tsb-chip" onClick={() => copyText(joinText(c), toast, "הקישור והקוד הועתקו")}><Icon n="copy" s={16} /> העתקה</button>
                          <a className="tsb-chip tsba-wa" href={`https://wa.me/?text=${encodeURIComponent(joinText(c))}`} target="_blank" rel="noreferrer">וואטסאפ</a>
                        </div>
                      </td>
                      <td><button className="tsb-btn sm" style={{ width: "auto", height: 40 }} onClick={() => nav(`/biz/agency?c=${c.id}`)}>רישום נסיעה</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section className="tsbm-panel">
        <h2>נסיעות אחרונות שרשמת</h2>
        {ov!.recent.length === 0 ? <div className="tsb-empty">עוד לא נרשמו נסיעות מהפורטל</div> : (
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>עובד</th><th>חברה</th><th>יעד</th><th>תאריכים</th><th>מצב</th></tr></thead>
              <tbody>
                {ov!.recent.map((r) => (
                  <tr key={r.id}>
                    <td><b>{r.employee}</b></td><td>{r.company}</td><td>{r.destination}</td>
                    <td className="num">{ddmm(r.fromDate)}–{ddmm(r.toDate)}</td>
                    <td>{r.status === "insured" ? <Pill tone="green">מבוטח</Pill> : <Pill tone="orange">ממתין להנפקה</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

// ======================================================================= דוחות ועמלות
type ReportRow = { id: number; companyId: number; company: string; employee: string; destination: string; fromDate: string; toDate: string; days: number; coverage: string; status: string; createdBy: string; priceUsd?: number; commissionUsd?: number };
type ReportData = {
  month: string; commissionPct?: number | null; rows: ReportRow[];
  byCompany: { id: number; name: string; model: string; trips: number; priceUsd: number; commissionUsd?: number | null }[];
  totals: { trips: number; companies: number; commissionUsd?: number | null };
};
const BY: Record<string, string> = { app: "העובד באפליקציה", manager: "מנהל החברה", agency: "את/ה בפורטל" };

export function Report() {
  const { ov, toast } = useAgency();
  const [month, setMonth] = useState(ov!.month);
  const [d, setD] = useState<ReportData | null>(null);
  useEffect(() => {
    setD(null);
    biz.get<ReportData>(`/agency/report?month=${month}`, "agency").then(setD).catch((e) => toast((e as Error).message));
  }, [month, toast]);
  const csv = useMemo(() => {
    if (!d) return "";
    const head = ["תאריך יציאה", "תאריך חזרה", "ימים", "חברה", "עובד", "יעד", "מסלול", "מצב", "נרשם על ידי", "מחיר $", "עמלה $"];
    const esc = (s: unknown) => `"${String(s ?? "").replace(/"/g, '""')}"`;
    return "﻿" + [head, ...d.rows.map((r) => [ddmmyyyy(r.fromDate), ddmmyyyy(r.toDate), r.days, r.company, r.employee, r.destination,
      r.coverage === "annual" ? "פוליסה שנתית" : "לכל נסיעה", r.status === "insured" ? "מבוטח" : "ממתין", BY[r.createdBy] ?? r.createdBy, r.priceUsd ?? "", r.commissionUsd ?? ""])]
      .map((row) => row.map(esc).join(",")).join("\r\n");
  }, [d]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `business-trips-${month}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  return (
    <>
      <div className="tsbm-head">
        <div className="tsb-grow">
          <h1>דוחות ועמלות</h1>
          <div className="sub">כל הנסיעות של הלקוחות העסקיים שלך, לפי חודש היציאה. נסיעות פרטיות של עובדים לא מוצגות.</div>
        </div>
        <div className="tsb-row" style={{ gap: 6 }}>
          <button className="tsb-iconbtn" aria-label="חודש קודם" onClick={() => setMonth(shiftMonth(month, -1))}><Icon n="back" /></button>
          <b style={{ minWidth: 130, textAlign: "center", color: "var(--navy)" }}>{monthName(month)}</b>
          <button className="tsb-iconbtn" aria-label="חודש הבא" onClick={() => setMonth(shiftMonth(month, 1))}><Icon n="next" /></button>
        </div>
      </div>
      {!d ? <Spinner /> : (
        <>
          <div className="tsbm-kpis tsba-kpis">
            <div className="tsbm-kpi"><span className="l">נסיעות</span><span className="n">{d.totals.trips}</span></div>
            <div className="tsbm-kpi"><span className="l">חברות עם נסיעות</span><span className="n">{d.totals.companies}</span></div>
            <div className="tsbm-kpi"><span className="l">עמלה</span><span className="n">{d.totals.commissionUsd != null ? money(d.totals.commissionUsd, "USD", 0) : "לפי ההסכם"}</span>{d.commissionPct != null && <span className="l">{d.commissionPct}% מהפרמיה</span>}</div>
          </div>
          <section className="tsbm-panel">
            <div className="tsb-row"><h2 className="tsb-grow">לפי חברה</h2>
              <button className="tsb-btn ghost sm" style={{ width: "auto" }} disabled={d.rows.length === 0} onClick={download}><Icon n="download" s={18} />ייצוא לאקסל</button></div>
            {d.byCompany.length === 0 ? <div className="tsb-empty">אין נסיעות בחודש הזה</div> : (
              <div className="tsbm-tablewrap">
                <table className="tsbm-table">
                  <thead><tr><th>חברה</th><th>מסלול</th><th>נסיעות</th><th>פרמיה לפי נסיעה</th><th>עמלה</th></tr></thead>
                  <tbody>
                    {d.byCompany.map((c) => (
                      <tr key={c.id}>
                        <td><b>{c.name}</b></td><td>{c.model === "annual" ? "פוליסה שנתית" : "ביטוח לכל נסיעה"}</td>
                        <td className="num">{c.trips}</td>
                        <td className="num">{c.priceUsd ? money(c.priceUsd, "USD", 0) : "–"}</td>
                        <td className="num">{c.commissionUsd != null ? money(c.commissionUsd, "USD", 0) : "לפי ההסכם"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {d.rows.length > 0 && (
            <section className="tsbm-panel">
              <h2>כל הנסיעות · {d.rows.length}</h2>
              <div className="tsbm-tablewrap">
                <table className="tsbm-table">
                  <thead><tr><th>תאריכים</th><th>חברה</th><th>עובד</th><th>יעד</th><th>מצב</th><th>נרשם על ידי</th></tr></thead>
                  <tbody>
                    {d.rows.map((r) => (
                      <tr key={r.id}>
                        <td className="num">{ddmm(r.fromDate)}–{ddmm(r.toDate)}</td>
                        <td>{r.company}</td><td><b>{r.employee}</b></td><td>{r.destination}</td>
                        <td>{r.status === "insured" ? <Pill tone="green">מבוטח</Pill> : <Pill tone="orange">ממתין להנפקה</Pill>}</td>
                        <td className="tsb-sub">{BY[r.createdBy] ?? r.createdBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}
