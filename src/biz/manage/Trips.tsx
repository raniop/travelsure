import { DateField } from "@/components/DateField";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { biz, type Quote, type Trip } from "../api";
import { useManage } from "./BizManage";
import { DestInput } from "../DestInput";
import { Icon, PURPOSE, Pill, Spinner, addDays, ddmm, ddmmyyyy, todayIso, tripPill } from "../ui";

export default function Trips() {
  const { toast } = useManage();
  const [params, setParams] = useSearchParams();
  const f = params.get("f") ?? "all";
  const [list, setList] = useState<Trip[] | null>(null);
  const [add, setAdd] = useState(false);
  const load = () => { setList(null); biz.get<Trip[]>(`/manage/trips?filter=${f}`).then(setList).catch((e) => toast(e.message)); };
  useEffect(load, [f]); // eslint-disable-line react-hooks/exhaustive-deps

  const defs = [{ id: "all", l: "כל השנה" }, { id: "now", l: "בחו״ל עכשיו" }, { id: "upcoming", l: "בקרוב" }, { id: "past", l: "היו" }, { id: "pending", l: "ממתינות להנפקה" }];
  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>נסיעות</h1>
          <div className="sub">העובדים רושמים באפליקציה, ואפשר לרשום גם מכאן בשמם</div>
        </div>
        <button className="tsb-btn sm" style={{ width: "auto" }} onClick={() => setAdd(true)}><Icon n="plus" s={18} c="#fff" />נסיעה לעובד</button>
      </div>
      <section className="tsbm-panel">
        <div className="tsbm-toolbar">
          {defs.map((x) => (
            <button key={x.id} className="tsb-chip" aria-pressed={f === x.id} style={f === x.id ? { background: "var(--navy)", color: "#fff", borderColor: "var(--navy)" } : undefined}
              onClick={() => setParams(x.id === "all" ? {} : { f: x.id })}>{x.l}</button>
          ))}
        </div>
        {!list ? <Spinner /> : list.length === 0 ? <div className="tsb-empty">אין נסיעות ברשימה הזאת</div> : (
          <div className="tsbm-tablewrap">
            <table className="tsbm-table">
              <thead><tr><th>עובד</th><th>מחלקה</th><th>יעד</th><th>תאריכים</th><th>ימים</th><th>מטרה</th><th>טיסה</th><th>פוליסה</th><th>מצב</th></tr></thead>
              <tbody>
                {list.map((t) => {
                  const p = tripPill(t);
                  return (
                    <tr key={t.id}>
                      <td style={{ fontWeight: 600, color: "var(--navy)" }}>{t.employee}</td>
                      <td>{t.department}</td>
                      <td>{t.destination}</td>
                      <td style={{ whiteSpace: "nowrap" }}>{ddmm(t.fromDate)} – {ddmmyyyy(t.toDate)}</td>
                      <td className="num">{t.days}</td>
                      <td>{PURPOSE[t.purpose]}</td>
                      <td dir="ltr" style={{ textAlign: "right" }}>{t.flightNo}</td>
                      <td dir="ltr" style={{ textAlign: "right" }}>{t.policyNo}</td>
                      <td><Pill tone={p.tone}>{p.label}</Pill></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {add && <AddTrip onClose={() => setAdd(false)} onDone={(m) => { setAdd(false); toast(m); load(); }} />}
    </>
  );
}

function AddTrip({ onClose, onDone }: { onClose: () => void; onDone: (m: string) => void }) {
  const [emps, setEmps] = useState<{ id: number; name: string; department?: string }[]>([]);
  const [userId, setUserId] = useState("");
  const [dest, setDest] = useState("");
  const [from, setFrom] = useState(addDays(todayIso(), 7));
  const [to, setTo] = useState(addDays(todayIso(), 10));
  const [flight, setFlight] = useState("");
  const [purpose, setPurpose] = useState("work");
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    biz.get<{ items: { id: number; name: string; department?: string }[] }>("/manage/employees").then((r) => setEmps(r.items)).catch(() => undefined);
  }, []);
  const save = async () => {
    setErr(null);
    try {
      const r = await biz.post<{ quote: Quote }>("/manage/trips", { userId: Number(userId), destination: dest, fromDate: from, toDate: to, flightNo: flight, purpose });
      onDone(r.quote.message);
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="נסיעה לעובד" onClick={(e) => e.stopPropagation()}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>נסיעה לעובד</h2>
        <div className="tsb-field"><label htmlFor="tu">עובד</label>
          <select id="tu" className="tsb-input" value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">בחרו עובד</option>
            {emps.map((e) => <option key={e.id} value={e.id}>{e.name}{e.department ? " · " + e.department : ""}</option>)}
          </select></div>
        <div className="tsb-field"><label htmlFor="td">יעד</label><DestInput id="td" value={dest} onChange={setDest} /></div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="tf">יציאה</label><DateField id="tf" next="tt" className="tsb-input" min={todayIso()} value={from} onChange={(val) => setFrom(val)} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="tt">חזרה</label><DateField id="tt" className="tsb-input" min={from} value={to} onChange={(val) => setTo(val)} /></div>
        </div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="tfl">טיסה (לא חובה)</label><input id="tfl" className="tsb-input ltr" value={flight} onChange={(e) => setFlight(e.target.value.toUpperCase())} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="tp">מטרה</label>
            <select id="tp" className="tsb-input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
              <option value="work">עבודה</option><option value="bleisure">עבודה + חופשה</option>
            </select></div>
        </div>
        {err && <div className="tsb-err" role="alert">{err}</div>}
        <div className="tsb-row" style={{ gap: 8 }}>
          <button className="tsb-btn sm" disabled={!userId || dest.trim().length < 2} onClick={save}>רישום הנסיעה</button>
          <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
        </div>
      </div>
    </div>
  );
}
