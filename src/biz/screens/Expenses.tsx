import { DateField } from "@/components/DateField";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { biz, type Expense, type Trip } from "../api";
import { useBiz } from "../BizApp";
import { CATEGORY, EXP_STATUS, Icon, Pill, SIGN, Sheet, Spinner, TabBar, ddmm, money, todayIso } from "../ui";

type ExpList = { items: Expense[]; totals: { monthIls: number; waitingIls: number; approvedIls: number } };
const CURS = ["ILS", "USD", "EUR", "GBP"] as const;

export default function Expenses() {
  const { toast } = useBiz();
  const [params, setParams] = useSearchParams();
  const [d, setD] = useState<ExpList | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripFilter, setTripFilter] = useState<number | "all">("all");
  const [cur, setCur] = useState<(typeof CURS)[number]>("ILS");
  const [rates, setRates] = useState<Record<string, number>>({ ILS: 1 });
  const [edit, setEdit] = useState<Expense | "new" | null>(params.get("add") ? "new" : null);

  const load = () => biz.get<ExpList>("/expenses").then(setD).catch(() => setD({ items: [], totals: { monthIls: 0, waitingIls: 0, approvedIls: 0 } }));
  useEffect(() => {
    load();
    biz.get<Trip[]>("/trips").then((l) => setTrips(l.filter((t) => t.status !== "cancelled"))).catch(() => undefined);
    ["USD", "EUR", "GBP"].forEach((c) =>
      biz.get<{ rate: number }>(`/rate?currency=${c}`).then((r) => setRates((x) => ({ ...x, [c]: r.rate }))).catch(() => undefined));
  }, []);

  const items = (d?.items ?? []).filter((e) => tripFilter === "all" || e.tripId === tripFilter);
  const totalIls = items.filter((e) => e.status !== "returned").reduce((s, e) => s + (e.amountIls ?? 0), 0);
  const shownTotal = cur === "ILS" ? totalIls : rates[cur] ? totalIls / rates[cur] : null;
  const count = (st: string) => items.filter((e) => e.status === st).length;
  const drafts = items.filter((e) => e.status === "draft");
  const tripName = tripFilter === "all" ? "כל ההוצאות" : trips.find((t) => t.id === tripFilter)?.destination.split(",")[0] ?? "נסיעה";

  const submitDrafts = async () => {
    try {
      for (const e of drafts)
        await biz.put(`/expenses/${e.id}`, { tripId: e.tripId, expenseDate: e.expenseDate.slice(0, 10), category: e.category, description: e.description, amount: e.amount, currency: e.currency, submit: true });
      toast("נשלח לאישור");
      load();
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <>
      <div className="tsb-scroll">
        <div className="tsb-row" style={{ justifyContent: "space-between" }}>
          <h1 className="rk" style={{ margin: 0, fontSize: 22, color: "var(--navy)" }}>הוצאות</h1>
          <select aria-label="סינון לפי נסיעה" className="tsb-chip" value={String(tripFilter)} onChange={(e) => setTripFilter(e.target.value === "all" ? "all" : Number(e.target.value))}>
            <option value="all">כל ההוצאות</option>
            {trips.map((t) => <option key={t.id} value={t.id}>{t.destination.split(",")[0]} · {ddmm(t.fromDate)}</option>)}
          </select>
        </div>
        <div className="tsb-tabs" role="group" aria-label="מטבע">
          {CURS.map((c) => <button key={c} aria-pressed={cur === c} onClick={() => setCur(c)}>{SIGN[c]} {c}</button>)}
        </div>
        <div className="tsb-card lg" style={{ alignItems: "center", textAlign: "center", gap: 6 }}>
          <div className="tsb-sub">סה״כ · {tripName}</div>
          <div className="rk" style={{ fontWeight: 700, fontSize: 34, color: "var(--navy)", direction: "ltr" }}>{shownTotal == null ? "…" : money(shownTotal, cur)}</div>
          <div className="tsb-sub">{items.length} קבלות · {count("approved") + count("paid")} אושרו · {count("submitted")} ממתינות לאישור · {count("draft")} טיוטה</div>
        </div>
        <button className="tsb-btn green" onClick={() => setEdit("new")}><Icon n="camera" c="#fff" />צלמו קבלה</button>

        {!d && <Spinner />}
        {d && items.length === 0 && <div className="tsb-empty">עוד אין קבלות. מצלמים קבלה וזה נשלח למנהל לאישור.</div>}
        {items.map((e) => {
          const st = EXP_STATUS[e.status];
          const cat = CATEGORY[e.category] ?? CATEGORY.other;
          return (
            <button key={e.id} className="tsb-list-item" onClick={() => (e.status === "draft" || e.status === "returned") && setEdit(e)}>
              <div className="tsb-ico"><Icon n={cat.icon} /></div>
              <div className="tsb-grow">
                <div className="t">{e.description || cat.label}</div>
                <div className="tsb-sub">{ddmm(e.expenseDate)} · {cat.label}{e.files ? "" : " · בלי קבלה"}</div>
                {e.status === "returned" && e.managerNote && <div className="tsb-sub" style={{ color: "var(--red)" }}>המנהל: {e.managerNote}</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
                <div className="rk" style={{ fontWeight: 600, color: "var(--navy)", direction: "ltr" }}>{money(e.amount, e.currency, e.amount % 1 ? 2 : 0)}</div>
                <Pill tone={st.tone}>{st.label}</Pill>
              </div>
            </button>
          );
        })}
        {drafts.length > 0 && <button className="tsb-btn ghost" onClick={submitDrafts}>שליחת הטיוטות לאישור ({drafts.length})</button>}
        <div className="tsb-sub" style={{ textAlign: "center" }}>ההמרה לשקלים לפי שער בנק ישראל ביום הקבלה</div>
      </div>
      {edit && (
        <ExpenseSheet exp={edit === "new" ? null : edit} trips={trips} onClose={() => { setEdit(null); if (params.get("add")) setParams({}); }}
          onSaved={(m) => { setEdit(null); setParams({}); toast(m); load(); }} />
      )}
      <TabBar />
    </>
  );
}

function ExpenseSheet({ exp, trips, onClose, onSaved }: { exp: Expense | null; trips: Trip[]; onClose: () => void; onSaved: (msg: string) => void }) {
  const today = todayIso();
  const current = trips.find((t) => t.fromDate.slice(0, 10) <= today && t.toDate.slice(0, 10) >= today) ?? trips.filter((t) => t.toDate.slice(0, 10) < today).sort((a, b) => b.toDate.localeCompare(a.toDate))[0];
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [amount, setAmount] = useState(exp ? String(exp.amount) : "");
  const [currency, setCurrency] = useState(exp?.currency ?? "USD");
  const [date, setDate] = useState(exp ? exp.expenseDate.slice(0, 10) : today);
  const [category, setCategory] = useState(exp?.category ?? "taxi");
  const [desc, setDesc] = useState(exp?.description ?? "");
  const [tripId, setTripId] = useState<number | "">(exp ? exp.tripId ?? "" : current?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) { setPreview(null); return; }
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const save = async (submit: boolean) => {
    setErr(null);
    setBusy(true);
    try {
      const body = { tripId: tripId === "" ? null : tripId, expenseDate: date, category, description: desc, amount: Number(amount), currency, submit };
      const r = exp ? await biz.put<Expense>(`/expenses/${exp.id}`, body) : await biz.post<Expense>("/expenses", body);
      if (file) await biz.upload(`/expenses/${r.id}/files`, file);
      onSaved(submit ? "נשלח למנהל לאישור" : "נשמר כטיוטה");
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  const del = async () => {
    if (!exp || !window.confirm("למחוק את ההוצאה?")) return;
    try {
      await biz.del(`/expenses/${exp.id}`);
      onSaved("נמחק");
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <Sheet onClose={onClose} label="קבלה">
      <div className="tsb-row" style={{ justifyContent: "space-between" }}>
        <h2 className="tsb-h">{exp ? "עריכת הוצאה" : "קבלה חדשה"}</h2>
        <button className="tsb-iconbtn" aria-label="סגירה" onClick={onClose}>✕</button>
      </div>
      <input ref={fileRef} type="file" accept="image/*,application/pdf" capture="environment" hidden onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button className="tsb-card" style={{ alignItems: "center", cursor: "pointer", borderStyle: "dashed" }} onClick={() => fileRef.current?.click()}>
        {preview ? <img src={preview} alt="הקבלה" style={{ maxHeight: 160, borderRadius: 12 }} /> : <div className="tsb-ico lg"><Icon n="camera" s={24} /></div>}
        <div className="t" style={{ fontWeight: 600, color: "var(--navy)" }}>{file ? file.name : exp?.files ? "יש קבלה · להחלפה לחצו" : "צילום קבלה"}</div>
        {!file && <div className="tsb-sub">או בחירה מהגלריה / מקובץ PDF</div>}
      </button>
      <div className="tsb-row" style={{ gap: 10 }}>
        <div className="tsb-field tsb-grow">
          <label htmlFor="amt">סכום</label>
          <input id="amt" className="tsb-input ltr" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0.00" />
        </div>
        <div className="tsb-field" style={{ width: 120 }}>
          <label htmlFor="cur">מטבע</label>
          <select id="cur" className="tsb-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {CURS.map((c) => <option key={c} value={c}>{SIGN[c]} {c}</option>)}
          </select>
        </div>
      </div>
      <div className="tsb-field">
        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>על מה?</div>
        <div className="tsb-chips">
          {Object.entries(CATEGORY).map(([k, v]) => (
            <button key={k} className="tsb-chip" aria-pressed={category === k} style={category === k ? { background: "var(--navy)", color: "#fff", borderColor: "var(--navy)" } : undefined} onClick={() => setCategory(k)}>{v.label}</button>
          ))}
        </div>
      </div>
      <div className="tsb-field">
        <label htmlFor="desc">תיאור <span>(לא חובה)</span></label>
        <input id="desc" className="tsb-input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="למשל: מונית משדה התעופה" />
      </div>
      <div className="tsb-row" style={{ gap: 10 }}>
        <div className="tsb-field tsb-grow">
          <label htmlFor="edate">תאריך הקבלה</label>
          <DateField id="edate" className="tsb-input" max={today} value={date} onChange={(val) => setDate(val)} />
        </div>
        <div className="tsb-field tsb-grow">
          <label htmlFor="etrip">נסיעה</label>
          <select id="etrip" className="tsb-input" value={String(tripId)} onChange={(e) => setTripId(e.target.value ? Number(e.target.value) : "")}>
            <option value="">בלי נסיעה</option>
            {trips.map((t) => <option key={t.id} value={t.id}>{t.destination.split(",")[0]} · {ddmm(t.fromDate)}</option>)}
          </select>
        </div>
      </div>
      {err && <div className="tsb-err" role="alert">{err}</div>}
      <button className="tsb-btn" disabled={busy || !Number(amount)} onClick={() => save(true)}>{busy ? "שולחים…" : "שליחה לאישור"}</button>
      <div className="tsb-row" style={{ gap: 8 }}>
        <button className="tsb-btn ghost sm" disabled={busy || !Number(amount)} onClick={() => save(false)}>שמירה כטיוטה</button>
        {exp && <button className="tsb-btn ghost sm" style={{ color: "var(--red)" }} onClick={del}>מחיקה</button>}
      </div>
    </Sheet>
  );
}
