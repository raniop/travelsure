import { Fragment, useEffect, useMemo, useState } from "react";
import { biz, type Expense } from "../api";
import { useManage } from "./BizManage";
import { CATEGORY, EXP_STATUS, Icon, Pill, Spinner, ddmm, ils, money } from "../ui";

type ExpData = {
  month: string; items: Expense[];
  budgets: { department: string; budgetIls?: number; spentIls: number }[];
  totals: { waiting: number; waitingIls: number; approvedIls: number; monthIls: number };
};
const HE_MONTH = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const monthLabel = (m: string) => `${HE_MONTH[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
const shiftMonth = (m: string, n: number) => {
  const d = new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

export default function Expenses() {
  const { toast } = useManage();
  const [waiting, setWaiting] = useState<ExpData | null>(null);
  const [month, setMonth] = useState<string | null>(null);
  const [monthData, setMonthData] = useState<ExpData | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [back, setBack] = useState<{ ids: number[]; name: string } | null>(null);
  const [budgets, setBudgets] = useState(false);

  const load = () => {
    biz.get<ExpData>("/manage/expenses?status=submitted").then((d) => { setWaiting(d); setMonth((m) => m ?? d.month); }).catch((e) => toast(e.message));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (month) biz.get<ExpData>(`/manage/expenses?status=all&month=${month}`).then(setMonthData).catch(() => undefined);
  }, [month, waiting]);

  // one report = one employee's receipts for one trip (or without a trip)
  const reports = useMemo(() => {
    const g = new Map<string, Expense[]>();
    (waiting?.items ?? []).forEach((e) => {
      const k = `${e.userId}|${e.tripId ?? 0}`;
      g.set(k, [...(g.get(k) ?? []), e]);
    });
    return [...g.entries()].map(([k, list]) => {
      const curs = [...new Set(list.map((e) => e.currency))];
      return {
        k, list, name: list[0].employee ?? "", dept: list[0].department, trip: list[0].trip ? `${list[0].trip.split(",")[0]}` : "בלי נסיעה",
        orig: curs.length === 1 ? money(list.reduce((s, e) => s + e.amount, 0), curs[0]) : "כמה מטבעות",
        ilsSum: list.reduce((s, e) => s + (e.amountIls ?? 0), 0),
        flags: list.map((e) => e.flag).filter(Boolean) as string[], noFile: list.filter((e) => !e.files).length,
      };
    });
  }, [waiting]);

  const decide = async (ids: number[], decision: "approve" | "return" | "paid", note?: string) => {
    try {
      const r = await biz.post<{ changed: number }>("/manage/expenses/decide", { ids, decision, note });
      toast(decision === "approve" ? `אושרו ${r.changed} קבלות` : decision === "paid" ? "סומן כשולם" : "הוחזר לעובד עם ההערה");
      setBack(null);
      load();
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const showFile = async (expId: number) => {
    try {
      const files = await biz.get<{ id: number; fileName: string }[]>(`/files?ownerType=expense&ownerId=${expId}`);
      if (!files.length) { toast("אין קבלה מצורפת"); return; }
      const blob = await biz.blob(`/files/${files[0].id}`);
      window.open(URL.createObjectURL(blob), "_blank");
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const exportCsv = async () => {
    if (!month) return;
    try {
      const blob = await biz.blob(`/manage/expenses/export?month=${month}`);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `הוצאות-${month}.csv`;
      a.click();
    } catch (e) {
      toast((e as Error).message);
    }
  };

  if (!waiting || !month) return <Spinner />;
  const approvedMonth = (monthData?.items ?? []).filter((e) => e.status === "approved");

  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>הוצאות</h1>
          <div className="sub">{reports.length ? `${reports.length} דוחות מחכים לאישור · ${ils(waiting.totals.waitingIls)}` : "אין דוחות שמחכים לאישור"}</div>
        </div>
        <div className="tsb-row" style={{ gap: 6 }}>
          <button className="tsb-iconbtn" aria-label="חודש קודם" onClick={() => setMonth(shiftMonth(month, -1))}><Icon n="back" s={18} /></button>
          <div style={{ fontWeight: 700, color: "var(--navy)", minWidth: 110, textAlign: "center" }}>{monthLabel(month)}</div>
          <button className="tsb-iconbtn" aria-label="חודש הבא" onClick={() => setMonth(shiftMonth(month, 1))}><Icon n="next" s={18} /></button>
        </div>
        <button className="tsb-btn sm" style={{ width: "auto" }} onClick={exportCsv}><Icon n="download" s={18} c="#fff" />ייצוא להנהלת חשבונות</button>
        <button className="tsb-btn ghost sm" style={{ width: "auto" }} onClick={() => setBudgets(true)}>תקציבים לפי מחלקה</button>
      </div>

        <section className="tsbm-panel">
          <h2>דוחות לאישור</h2>
          {reports.length === 0 ? <div className="tsb-empty">הכל מאושר. כשעובד שולח קבלה היא מופיעה כאן.</div> : (
            <div className="tsbm-tablewrap">
              <table className="tsbm-table">
                <thead><tr><th>עובד</th><th>נסיעה</th><th>קבלות</th><th>סכום</th><th>בשקלים</th><th>שימו לב</th><th /></tr></thead>
                <tbody>
                  {reports.map((r) => (
                    <Fragment key={r.k}>
                      <tr>
                        <td><button className="tsbm-rowbtn" onClick={() => setOpen(open === r.k ? null : r.k)} aria-expanded={open === r.k}>{r.name} {open === r.k ? "▴" : "▾"}</button><div className="tsb-sub">{r.dept}</div></td>
                        <td>{r.trip}</td>
                        <td className="num">{r.list.length}</td>
                        <td className="num">{r.orig}</td>
                        <td className="num" style={{ fontWeight: 700, color: "var(--navy)" }}>{ils(r.ilsSum)}</td>
                        <td style={{ color: r.flags.length || r.noFile ? "var(--orange)" : "var(--green)", fontSize: 13, fontWeight: 600 }}>
                          {r.flags[0] ?? (r.noFile ? `${r.noFile} בלי קבלה` : "הכל תקין")}
                        </td>
                        <td style={{ whiteSpace: "nowrap" }}>
                          <button className="tsb-chip" style={{ background: "var(--green)", color: "#fff", borderColor: "var(--green)" }} onClick={() => decide(r.list.map((e) => e.id), "approve")}>אישור</button>{" "}
                          <button className="tsb-chip" onClick={() => setBack({ ids: r.list.map((e) => e.id), name: r.name })}>החזרה לעובד</button>
                        </td>
                      </tr>
                      {open === r.k && r.list.map((e) => (
                        <tr key={r.k + e.id} style={{ background: "var(--ground)" }}>
                          <td colSpan={2} style={{ paddingRight: 24 }}>{ddmm(e.expenseDate)} · {e.description || CATEGORY[e.category]?.label}</td>
                          <td>{CATEGORY[e.category]?.label}</td>
                          <td className="num">{money(e.amount, e.currency, 2)}</td>
                          <td className="num">{ils(e.amountIls)}{e.rate && e.currency !== "ILS" ? <div className="tsb-sub">שער {e.rate}</div> : null}</td>
                          <td style={{ fontSize: 13, color: "var(--orange)" }}>{e.flag}</td>
                          <td>{e.files ? <button className="tsb-chip" onClick={() => showFile(e.id)}>הקבלה</button> : <span className="tsb-sub">אין קבלה</span>}</td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="tsb-sub">אחרי אישור, ההחזר עובר לעובד עם המשכורת או בהעברה, לפי הנוהל אצלכם. ההמרה לשקלים לפי שער בנק ישראל ביום הקבלה.</div>
        </section>

      <div className="tsbm-grid">
        {monthData ? (
        <section className="tsbm-panel">
          <h2>כל ההוצאות · {monthLabel(month)} · {ils(monthData.totals.monthIls)}</h2>
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>תאריך</th><th>עובד</th><th>מחלקה</th><th>על מה</th><th>סכום</th><th>בשקלים</th><th>מצב</th></tr></thead>
              <tbody>
                {monthData.items.map((e) => (
                  <tr key={e.id}>
                    <td>{ddmm(e.expenseDate)}</td><td>{e.employee}</td><td>{e.department}</td>
                    <td>{e.description || CATEGORY[e.category]?.label}</td>
                    <td className="num">{money(e.amount, e.currency, 2)}</td><td className="num">{ils(e.amountIls)}</td>
                    <td><Pill tone={EXP_STATUS[e.status].tone}>{EXP_STATUS[e.status].label}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {monthData.items.length === 0 && <div className="tsb-empty">אין הוצאות בחודש הזה</div>}
          </div>
        </section>
        ) : <Spinner />}
        <section className="tsbm-panel">
          <h2>תקציב לפי מחלקה · {monthLabel(month)}</h2>
          {(monthData?.budgets ?? []).length === 0 && <div className="tsb-empty">עוד אין הוצאות החודש</div>}
          {(monthData?.budgets ?? []).map((b) => {
            const pct = b.budgetIls ? Math.round((b.spentIls / b.budgetIls) * 100) : null;
            return (
              <div key={b.department} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="tsb-row" style={{ justifyContent: "space-between" }}>
                  <div style={{ fontWeight: 600, color: "var(--navy)" }}>{b.department}</div>
                  <div style={{ fontWeight: 700, color: pct != null && pct > 85 ? "var(--orange)" : "var(--ink)" }}>{pct != null ? `${pct}%` : ""}</div>
                </div>
                <div className={"tsbm-meter" + (pct != null && pct > 85 ? " over" : "")}><i style={{ width: `${Math.min(100, pct ?? 0)}%` }} /></div>
                <div className="tsb-sub">{ils(b.spentIls)}{b.budgetIls ? ` מתוך ${ils(b.budgetIls)}` : " · לא הוגדר תקציב"}</div>
              </div>
            );
          })}
          {approvedMonth.length > 0 && (
            <>
              <div className="tsb-row" style={{ justifyContent: "space-between", marginTop: 8 }}>
                <h2>אושרו ועוד לא שולמו · {approvedMonth.length}</h2>
              </div>
              <button className="tsb-btn ghost sm" onClick={() => decide(approvedMonth.map((e) => e.id), "paid")}>סימון כשולמו לעובדים ({ils(approvedMonth.reduce((s, e) => s + (e.amountIls ?? 0), 0))})</button>
            </>
          )}
        </section>
      </div>

      {back && <ReturnModal name={back.name} onClose={() => setBack(null)} onSend={(note) => decide(back.ids, "return", note)} />}
      {budgets && <BudgetModal current={monthData?.budgets ?? []} onClose={() => setBudgets(false)} onDone={() => { setBudgets(false); toast("התקציבים נשמרו"); load(); }} />}
    </>
  );
}

function ReturnModal({ name, onClose, onSend }: { name: string; onClose: () => void; onSend: (n: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="החזרה לעובד" onClick={(e) => e.stopPropagation()}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>החזרה ל{name}</h2>
        <textarea className="tsb-input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="מה לתקן? למשל: חסרה קבלה על הארוחה" aria-label="הערה לעובד" autoFocus />
        <div className="tsb-row" style={{ gap: 8 }}>
          <button className="tsb-btn sm" disabled={!note.trim()} onClick={() => onSend(note)}>החזרה עם ההערה</button>
          <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
        </div>
      </div>
    </div>
  );
}

function BudgetModal({ current, onClose, onDone }: { current: { department: string; budgetIls?: number }[]; onClose: () => void; onDone: () => void }) {
  const [rows, setRows] = useState(current.map((b) => ({ department: b.department, v: b.budgetIls ? String(b.budgetIls) : "" })).concat([{ department: "", v: "" }]));
  const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    try {
      for (const r of rows.filter((x) => x.department.trim()))
        await biz.post("/manage/budgets", { department: r.department.trim(), monthlyIls: r.v ? Number(r.v) : null });
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="תקציבים" onClick={(e) => e.stopPropagation()}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>תקציב חודשי לנסיעות, לפי מחלקה</h2>
        {rows.map((r, i) => (
          <div key={i} className="tsb-row" style={{ gap: 8 }}>
            <input className="tsb-input tsb-grow" placeholder="מחלקה" aria-label="מחלקה" value={r.department} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, department: e.target.value } : x)))} />
            <input className="tsb-input ltr" style={{ width: 150 }} inputMode="numeric" placeholder="₪ בחודש" aria-label="תקציב בשקלים" value={r.v} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, v: e.target.value.replace(/\D/g, "") } : x)))} />
          </div>
        ))}
        <button className="tsb-btn ghost sm" onClick={() => setRows([...rows, { department: "", v: "" }])}>+ מחלקה</button>
        {err && <div className="tsb-err">{err}</div>}
        <div className="tsb-row" style={{ gap: 8 }}>
          <button className="tsb-btn sm" onClick={save}>שמירה</button>
          <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
        </div>
      </div>
    </div>
  );
}
