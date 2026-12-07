import { DateField } from "@/components/DateField";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { biz, type Me, type Trip } from "../api";
import { useBiz } from "../BizApp";
import { Icon, PRIVATE_TRIPS, Sheet, TabBar, ddmm, ddmmyyyy, prettyMobile, todayIso, waLink } from "../ui";

type Edit = "passport" | "policy" | "email" | "account" | "notify" | "family" | null;

export default function Private() {
  const { me, reload, logout, toast } = useBiz();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [params, setParams] = useSearchParams();
  const [edit, setEdit] = useState<Edit>(params.get("edit") === "policy" ? "policy" : null);
  useEffect(() => {
    biz.get<Trip[]>("/trips").then(setTrips).catch(() => undefined);
  }, []);
  const closeEdit = () => { setEdit(null); if (params.get("edit")) setParams({}, { replace: true }); };

  const c = me.company;
  const vacation = trips.filter((t) => t.status !== "cancelled" && t.phase === "upcoming" && t.purpose !== "work").sort((a, b) => a.fromDate.localeCompare(b.fromDate))[0];
  const going = me.family.filter((f) => f.active);
  const age = (b?: string) => (b ? Math.floor((Date.now() - new Date(b).getTime()) / 31557600000) : null);

  const toggle = async (id: number, active: boolean) => {
    const f = me.family.find((x) => x.id === id)!;
    try {
      await biz.post("/me/family", { id, name: f.name, relation: f.relation, birthDate: f.birthDate, active });
      await reload();
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const ask = waLink(c.support.whatsapp,
    `שלום, אני ${me.user.name} מ${c.name}. אשמח להצעה לביטוח לבני המשפחה במחיר עובדים: ${going.map((f) => f.name).join(", ") || "-"}` +
    (vacation ? `, ל${vacation.destination} ${ddmm(vacation.fromDate)}–${ddmmyyyy(vacation.toDate)}` : ""));

  const passportOk = me.user.passportExpiry && new Date(me.user.passportExpiry) > new Date(Date.now() + 182 * 86400000);
  const rows: { k: string; v: string; e?: Edit; tone?: string }[] = [
    { k: "דרכון", v: me.user.passportExpiry ? `בתוקף עד ${ddmmyyyy(me.user.passportExpiry)}` : "לא הוזן", e: "passport", tone: me.user.passportExpiry ? (passportOk ? "var(--green)" : "var(--orange)") : undefined },
    { k: "פרטים לפוליסה", v: me.policyMissing?.length ? `חסר: ${me.policyMissing.join(", ")}` : me.user.englishName || "לא הוזן", e: "policy", tone: me.policyMissing?.length ? "var(--orange)" : undefined },
    { k: "חשבון להחזרים", v: me.user.refundAccount || "לא הוזן", e: "account" },
    { k: "מייל", v: me.user.email || "לא הוזן", e: "email" },
    { k: "נייד", v: prettyMobile(me.user.mobile) },
    { k: "התראות", v: me.user.notifyTrips || me.user.notifyExpenses ? "SMS" : "כבויות", e: "notify" },
  ];

  return (
    <>
      <div className="tsb-scroll">
        <div>
          <h1 className="rk" style={{ margin: 0, fontSize: 22, color: "var(--navy)" }}>פרטי</h1>
          <div className="tsb-sub">ההטבות שלך כעובד/ת {c.name}</div>
        </div>

        {PRIVATE_TRIPS && (<>
        <div className="tsb-card lg">
          <div className="tsb-h">{vacation ? "חופשה עם המשפחה" : "בני המשפחה"}</div>
          {vacation && <div className="tsb-sub">{vacation.destination} · {ddmm(vacation.fromDate)} – {ddmmyyyy(vacation.toDate)} · {vacation.days} ימים</div>}
          <div style={{ fontSize: 14 }}>
            {c.model === "annual" ? "יש לך כיסוי בפוליסה של החברה גם בחופשה. " : ""}לבני המשפחה מוציאים פוליסה במחיר עובדים.
          </div>
          {me.family.map((f) => (
            <button key={f.id} className="tsb-list-item" aria-pressed={f.active} onClick={() => toggle(f.id, !f.active)} style={f.active ? { borderColor: "var(--navy)" } : undefined}>
              <span className="tsb-check" style={{ background: f.active ? "var(--navy)" : "var(--line2)", borderRadius: 6 }}>{f.active && <Icon n="check" s={14} w={3} c="#fff" />}</span>
              <div className="tsb-grow"><div className="t">{f.name}</div><div className="tsb-sub">{f.relation === "spouse" ? "בן/בת זוג" : age(f.birthDate) != null ? `ילד/ה · גיל ${age(f.birthDate)}` : "ילד/ה"}</div></div>
            </button>
          ))}
          <button className="tsb-btn ghost sm" onClick={() => setEdit("family")}>+ הוספת בן משפחה</button>
          {going.length > 0 && (
            <div className="tsb-row" style={{ background: "var(--ground)", borderRadius: 14, padding: "10px 12px" }}>
              <div className="tsb-grow">
                <div style={{ fontWeight: 600, color: "var(--navy)" }}>{going.length} נוסעים{vacation ? ` · ${vacation.days} ימים` : ""}</div>
                {c.employeeDiscountPct ? <div className="tsb-sub">הנחת עובדים {c.employeeDiscountPct}%</div> : null}
              </div>
              <a className="tsb-btn sm" style={{ width: "auto" }} href={ask} target="_blank" rel="noreferrer">להצעת מחיר</a>
            </div>
          )}
        </div>

        <div className="tsb-card lg">
          <div className="tsb-h">נוסעים הרבה גם בפרטי?</div>
          <div style={{ fontSize: 14 }}>פוליסה שנתית פרטית: $398 לשנה עד גיל 65, כל נסיעה עד 60 יום.</div>
          <Link to="/annual" style={{ fontWeight: 700, color: "var(--navy)" }}>לבדוק אם זה משתלם לנו ←</Link>
        </div>
        </>)}

        <div className="tsb-card lg" style={{ gap: 0, padding: "6px 16px" }}>
          {rows.map((r, i) => (
            <button key={r.k} onClick={() => r.e && setEdit(r.e)} disabled={!r.e} className="tsb-row"
              style={{ background: "none", border: 0, borderBottom: i < rows.length - 1 ? "1px solid var(--line)" : 0, padding: "12px 0", cursor: r.e ? "pointer" : "default", width: "100%", textAlign: "right" }}>
              <div className="tsb-grow tsb-sub" style={{ fontSize: 14 }}>{r.k}</div>
              <div style={{ fontWeight: 600, color: r.tone ?? "var(--navy)", fontSize: 14, direction: r.k === "נייד" || r.k === "מייל" ? "ltr" : undefined }}>{r.v}</div>
              {r.e && <Icon n="edit" s={16} c="#46557A" />}
            </button>
          ))}
        </div>
        {me.user.isManager && <Link className="tsb-btn ghost" to="/biz/manage"><Icon n="grid" s={18} />מסך המנהל</Link>}
        <button className="tsb-btn ghost sm" onClick={logout}><Icon n="logout" s={18} />יציאה</button>
        <div className="tsb-sub" style={{ textAlign: "center" }}>הביטוח: {c.insurer} · השירות: אופיר ושות׳ סוכנות לביטוח</div>
      </div>
      {edit && <EditSheet what={edit} me={me} onClose={closeEdit} onDone={async (m) => { closeEdit(); await reload(); toast(m); }} />}
      <TabBar />
    </>
  );
}

function EditSheet({ what, me, onClose, onDone }: { what: Exclude<Edit, null>; me: Me; onClose: () => void; onDone: (m: string) => void }) {
  const [v1, setV1] = useState(what === "passport" ? me.user.passportExpiry?.slice(0, 10) ?? "" : what === "email" ? me.user.email ?? "" : "");
  const [pd, setPd] = useState({
    personId: me.user.personId ?? "", birthDate: me.user.birthDate?.slice(0, 10) ?? "", gender: me.user.gender ?? "",
    engFirstName: me.user.engFirstName ?? (me.user.englishName && !me.user.engLastName ? me.user.englishName.split(" ").slice(1).join(" ") : ""),
    engLastName: me.user.engLastName ?? (me.user.englishName && !me.user.engFirstName ? me.user.englishName.split(" ")[0] : ""),
  });
  const [v2, setV2] = useState("");
  const [v3, setV3] = useState("");
  const [rel, setRel] = useState<"spouse" | "child">("child");
  const [n1, setN1] = useState(me.user.notifyTrips);
  const [n2, setN2] = useState(me.user.notifyExpenses);
  const [err, setErr] = useState<string | null>(null);
  const title = { passport: "תוקף הדרכון", policy: "פרטים לפוליסה", email: "מייל", account: "חשבון בנק להחזרים", notify: "התראות", family: "בן משפחה" }[what];

  const save = async () => {
    setErr(null);
    try {
      if (what === "family") await biz.post("/me/family", { name: v1, relation: rel, birthDate: v2 || null, active: true });
      else if (what === "passport") await biz.put("/me", { passportExpiry: v1 });
      // englishName too: the server before the Harel fields only knows the one-field name
      else if (what === "policy") await biz.put("/me", { ...pd, birthDate: pd.birthDate || null, englishName: `${pd.engFirstName} ${pd.engLastName}`.trim() });
      else if (what === "email") await biz.put("/me", { email: v1 });
      else if (what === "account") await biz.put("/me", { refundAccount: `בנק ${v1} · סניף ${v2} · חשבון ${v3}` });
      else await biz.put("/me", { notifyTrips: n1, notifyExpenses: n2 });
      onDone("נשמר");
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <Sheet onClose={onClose} label={title}>
      <h2 className="tsb-h">{title}</h2>
      {what === "passport" && <DateField className="tsb-input" min={todayIso()} value={v1} onChange={(val) => setV1(val)} aria-label="תוקף הדרכון" />}
      {what === "policy" && (
        <>
          <div className="tsb-sub">פעם אחת, והפוליסה בהראל יוצאת על שמך בכל נסיעה. השם באנגלית בדיוק כמו בדרכון.</div>
          <div className="tsb-field"><label htmlFor="pid">תעודת זהות</label>
            <input id="pid" className="tsb-input ltr" inputMode="numeric" autoComplete="off" maxLength={9} value={pd.personId} onChange={(e) => setPd({ ...pd, personId: e.target.value.replace(/\D/g, "").slice(0, 9) })} placeholder="9 ספרות" /></div>
          <div className="tsb-row" style={{ gap: 10 }}>
            <div className="tsb-field tsb-grow"><label htmlFor="pbd">תאריך לידה</label>
              <DateField id="pbd" className="tsb-input" max={todayIso()} value={pd.birthDate} onChange={(val) => setPd({ ...pd, birthDate: val })} /></div>
            <div className="tsb-field"><div style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>מין</div>
              <div className="tsb-seg" role="group" aria-label="מין">
                <button aria-pressed={pd.gender === "M"} onClick={() => setPd({ ...pd, gender: "M" })}>זכר</button>
                <button aria-pressed={pd.gender === "F"} onClick={() => setPd({ ...pd, gender: "F" })}>נקבה</button>
              </div></div>
          </div>
          <div className="tsb-row" style={{ gap: 10 }}>
            <div className="tsb-field tsb-grow"><label htmlFor="pef">שם פרטי באנגלית</label>
              <input id="pef" className="tsb-input ltr" dir="ltr" style={{ textAlign: "left" }} value={pd.engFirstName} onChange={(e) => setPd({ ...pd, engFirstName: e.target.value.toUpperCase() })} placeholder="DANA" /></div>
            <div className="tsb-field tsb-grow"><label htmlFor="pel">שם משפחה באנגלית</label>
              <input id="pel" className="tsb-input ltr" dir="ltr" style={{ textAlign: "left" }} value={pd.engLastName} onChange={(e) => setPd({ ...pd, engLastName: e.target.value.toUpperCase() })} placeholder="COHEN" /></div>
          </div>
        </>
      )}
      {what === "email" && <input type="email" className="tsb-input ltr" value={v1} onChange={(e) => setV1(e.target.value)} aria-label="מייל" />}
      {what === "account" && (
        <div className="tsb-row" style={{ gap: 8 }}>
          <input className="tsb-input ltr" style={{ width: 80 }} inputMode="numeric" placeholder="בנק" aria-label="בנק" value={v1} onChange={(e) => setV1(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          <input className="tsb-input ltr" style={{ width: 90 }} inputMode="numeric" placeholder="סניף" aria-label="סניף" value={v2} onChange={(e) => setV2(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          <input className="tsb-input ltr tsb-grow" inputMode="numeric" placeholder="מספר חשבון" aria-label="מספר חשבון" value={v3} onChange={(e) => setV3(e.target.value.replace(/\D/g, "").slice(0, 12))} />
        </div>
      )}
      {what === "notify" && (
        <>
          <label className="tsb-row"><input type="checkbox" checked={n1} onChange={(e) => setN1(e.target.checked)} /> עדכונים על נסיעות וביטוח</label>
          <label className="tsb-row"><input type="checkbox" checked={n2} onChange={(e) => setN2(e.target.checked)} /> עדכונים על הוצאות ותביעות</label>
        </>
      )}
      {what === "family" && (
        <>
          <input className="tsb-input" placeholder="שם" aria-label="שם" value={v1} onChange={(e) => setV1(e.target.value)} />
          <div className="tsb-seg" role="group" aria-label="קרבה">
            <button aria-pressed={rel === "spouse"} onClick={() => setRel("spouse")}>בן/בת זוג</button>
            <button aria-pressed={rel === "child"} onClick={() => setRel("child")}>ילד/ה</button>
          </div>
          <div className="tsb-field"><label htmlFor="fb">תאריך לידה <span>(לא חובה)</span></label><DateField id="fb" className="tsb-input" max={todayIso()} value={v2} onChange={(val) => setV2(val)} /></div>
        </>
      )}
      {err && <div className="tsb-err" role="alert">{err}</div>}
      <button className="tsb-btn" onClick={save}>שמירה</button>
    </Sheet>
  );
}
