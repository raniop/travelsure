import { DateField } from "@/components/DateField";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { biz, type Company } from "../api";
import { useManage } from "./BizManage";
import { Icon, Pill, Spinner, ddmm, prettyMobile } from "../ui";

type Emp = {
  id: number; name: string; firstName: string; lastName?: string; mobile: string; email?: string; department?: string; isManager: boolean;
  status: "invited" | "joined"; joinedAt?: string; lastInviteAt?: string; tripsYear: number; daysYear: number; passportExpiry?: string;
  passport: "ok" | "soon" | "expired" | "unknown"; now?: string; nowUntil?: string; next?: string; nextFrom?: string;
  personId?: string; birthDate?: string; gender?: "M" | "F"; engFirstName?: string; engLastName?: string; missing?: string[];
};
type EmpList = { company: Company; link: string; items: Emp[] };

export default function Employees() {
  const { toast } = useManage();
  const [params, setParams] = useSearchParams();
  const [d, setD] = useState<EmpList | null>(null);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Emp | "new" | null>(null);
  const [imp, setImp] = useState(false);
  const f = params.get("f") ?? "all";
  const load = () => biz.get<EmpList>("/manage/employees").then(setD).catch((e) => toast(e.message));
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const items = d?.items ?? [];
  const warn = (e: Emp) => e.passport !== "ok";
  const counts = { all: items.length, joined: items.filter((e) => e.status === "joined").length, invited: items.filter((e) => e.status === "invited").length, notSent: items.filter((e) => e.status === "invited" && !e.lastInviteAt).length, abroad: items.filter((e) => e.now).length, warn: items.filter(warn).length };
  const rows = useMemo(() => items.filter((e) =>
    (f === "all" || (f === "joined" && e.status === "joined") || (f === "invited" && e.status === "invited") || (f === "abroad" && !!e.now) || (f === "warn" && warn(e))) &&
    (!q || `${e.name} ${e.department ?? ""} ${e.mobile}`.includes(q.trim()))), [items, f, q]);

  const invite = async (ids: number[]) => {
    try {
      toast(await sendInvites(ids));
      load();
    } catch (e) {
      toast((e as Error).message);
    }
  };
  const copyLink = async () => {
    if (!d) return;
    const text = `${d.company.name} מצרפת אותך לביטוח נסיעות לעבודה של TravelSure Business.\nלהצטרפות: ${d.link}\nקוד חברה: ${d.company.code}`;
    try {
      await navigator.clipboard.writeText(text);
      toast("ההודעה הועתקה. אפשר להדביק בוואטסאפ או במייל");
    } catch {
      window.prompt("העתיקו:", text);
    }
  };

  if (!d) return <Spinner />;
  const defs = [
    { id: "all", label: `כולם · ${counts.all}` }, { id: "joined", label: `הצטרפו · ${counts.joined}` }, { id: "invited", label: `הוזמנו · ${counts.invited}` },
    { id: "abroad", label: `בחו״ל עכשיו · ${counts.abroad}` }, { id: "warn", label: `דרכון לבדיקה · ${counts.warn}` },
  ];

  return (
    <>
      <div className="tsbm-head">
        <div style={{ flex: 1 }}>
          <h1>עובדים</h1>
          <div className="sub">{counts.all} מבוטחים · {counts.invited} הוזמנו ועוד לא הצטרפו · עובד שעוזב מסירים בלחיצה</div>
        </div>
        <button className="tsb-btn sm" style={{ width: "auto" }} onClick={() => setEdit("new")}><Icon n="plus" s={18} c="#fff" />עובד חדש</button>
      </div>

      <div className="tsbm-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
        <section className="tsbm-panel">
          <h2>קישור וקוד לכל החברה</h2>
          <div className="tsbm-link"><code>{d.link.replace("https://", "")}</code><code>{d.company.code}</code></div>
          <button className="tsb-btn ghost sm" onClick={copyLink}><Icon n="copy" s={18} />העתקת ההודעה לשליחה בוואטסאפ או במייל</button>
        </section>
        <section className="tsbm-panel">
          <h2>ייבוא מאקסל</h2>
          <div className="tsb-sub">שם פרטי, שם משפחה, נייד, מחלקה. מוסיפים ומעדכנים בבת אחת.</div>
          <button className="tsb-btn ghost sm" onClick={() => setImp(true)}><Icon n="upload" s={18} />הדבקה מאקסל או קובץ CSV</button>
        </section>
        <section className="tsbm-panel">
          <h2>הזמנה למי שעוד לא הצטרף</h2>
          <div className="tsb-sub">{counts.invited === 0 ? "כולם הצטרפו לאפליקציה." : counts.invited === 1
            ? `עובד אחד עוד לא נכנס לאפליקציה${counts.notSent ? " ועוד לא קיבל הזמנה" : ""}. הוא יקבל SMS עם הקישור והקוד.`
            : `${counts.invited} עובדים עוד לא נכנסו לאפליקציה${counts.notSent ? `, ${counts.notSent} מהם עוד לא קיבלו הזמנה` : ""}. כל אחד יקבל SMS עם הקישור והקוד.`}</div>
          <button className="tsb-btn sm" disabled={!counts.invited} onClick={() => invite([])}>{counts.invited === 1 ? "שליחת הזמנה לעובד שעוד לא הצטרף" : `שליחת הזמנה ל-${counts.invited} שעוד לא הצטרפו`}</button>
        </section>
      </div>

      <section className="tsbm-panel">
        <div className="tsbm-toolbar">
          {defs.map((x) => (
            <button key={x.id} className="tsb-chip" aria-pressed={f === x.id} style={f === x.id ? { background: "var(--navy)", color: "#fff", borderColor: "var(--navy)" } : undefined}
              onClick={() => setParams(x.id === "all" ? {} : { f: x.id })}>{x.label}</button>
          ))}
          <div style={{ flex: 1 }} />
          <input id="empSearch" aria-label="חיפוש עובד" className="tsb-input" style={{ height: 42, maxWidth: 280 }} placeholder="חיפוש לפי שם, נייד או מחלקה" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="tsbm-tablewrap">
          <table className="tsbm-table">
            <thead><tr><th>עובד</th><th>מחלקה</th><th>אפליקציה</th><th>נסיעות השנה</th><th>ימים בחו״ל</th><th>דרכון</th><th>עכשיו</th><th /></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td><div style={{ fontWeight: 600, color: "var(--navy)" }}>{e.name}{e.isManager && <span className="tsb-sub"> · מנהל/ת</span>}</div><div className="tsb-sub" dir="ltr" style={{ textAlign: "right" }}>{prettyMobile(e.mobile)}</div>{(e.missing?.length ?? 0) > 0 && <span className="tsb-sub" style={{ color: "var(--orange)", fontWeight: 600 }}>חסר לפוליסה: {e.missing!.join(", ")}</span>}</td>
                  <td>{e.department}</td>
                  <td>{e.status === "joined" ? <Pill tone="green">מחובר</Pill> : e.lastInviteAt ? <Pill tone="orange">הוזמן</Pill> : <Pill tone="gray">לא נשלחה הזמנה</Pill>}</td>
                  <td className="num">{e.tripsYear}</td>
                  <td className="num">{e.daysYear}</td>
                  <td style={{ color: e.passport === "ok" ? undefined : e.passport === "unknown" ? "var(--orange)" : "var(--red)", fontWeight: e.passport === "ok" ? 400 : 600 }}>
                    {e.passportExpiry ? new Date(e.passportExpiry).toLocaleDateString("he-IL", { month: "2-digit", year: "numeric" }) : "לא הוזן"}
                  </td>
                  <td>{e.now ? <Pill tone="blue">{e.now.split(",")[0]}</Pill> : e.next ? <span className="tsb-sub">יוצא/ת {ddmm(e.nextFrom)}</span> : <span className="tsb-sub">בארץ</span>}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {e.status === "invited" && <button className="tsb-chip" onClick={() => invite([e.id])}>{e.lastInviteAt ? "שליחה שוב" : "שליחת הזמנה"}</button>}{" "}
                    <button className="tsb-chip" onClick={() => setEdit(e)}>פרטים</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="tsb-empty">אין עובדים ברשימה הזאת</div>}
        </div>
      </section>
      {edit && <EmpModal emp={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={(m) => { setEdit(null); toast(m); load(); }} />}
      {imp && <ImportModal knownIds={items.map((e) => e.id)} onClose={() => setImp(false)} onDone={(m) => { setImp(false); toast(m); load(); }} />}
    </>
  );
}

/** Sends the join SMS and returns the line for the toast. An empty list means everyone who has not joined yet. */
async function sendInvites(ids: number[]): Promise<string> {
  const r = await biz.post<{ sent: number; skipped: number; failed: number }>("/manage/employees/invite", { ids }, "app");
  if (!r.sent) return r.skipped ? "כבר נשלחה הזמנה היום" : "ההזמנה לא נשלחה. כדאי לבדוק את מספר הנייד";
  return `${r.sent === 1 ? "נשלחה הזמנה ב-SMS" : `נשלחו ${r.sent} הזמנות ב-SMS`}${r.skipped ? ` · ${r.skipped} קיבלו כבר היום` : ""}${r.failed ? ` · ${r.failed} לא נשלחו` : ""}`;
}

function EmpModal({ emp, onClose, onDone }: { emp: Emp | null; onClose: () => void; onDone: (m: string) => void }) {
  const [v, setV] = useState({ firstName: emp?.firstName ?? "", lastName: emp?.lastName ?? "", mobile: emp?.mobile ?? "", email: emp?.email ?? "", department: emp?.department ?? "", isManager: emp?.isManager ?? false, passportExpiry: emp?.passportExpiry?.slice(0, 10) ?? "",
    personId: emp?.personId ?? "", birthDate: emp?.birthDate?.slice(0, 10) ?? "", gender: emp?.gender ?? "", engFirstName: emp?.engFirstName ?? "", engLastName: emp?.engLastName ?? "" });
  const [err, setErr] = useState<string | null>(null);
  const [sendNow, setSendNow] = useState(true);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const save = async () => {
    setErr(null);
    setBusy(true);
    let added: { id: number } | null = null;
    try {
      const body = { ...v, passportExpiry: v.passportExpiry || null, birthDate: v.birthDate || null };
      if (emp) {
        await biz.put(`/manage/employees/${emp.id}`, body);
        onDone("נשמר");
        return;
      }
      added = await biz.post<{ id: number }>("/manage/employees", body);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
      return;
    }
    // Only this one person: an empty id list would invite everyone who has not joined.
    if (!sendNow || !added?.id) {
      onDone("העובד נוסף. לא נשלחה לו הזמנה");
      return;
    }
    try {
      onDone(`העובד נוסף · ${await sendInvites([added.id])}`);
    } catch (e) {
      onDone(`העובד נוסף, אבל ההזמנה לא נשלחה: ${(e as Error).message}`);
    }
  };
  const remove = async () => {
    if (!emp || !window.confirm(`להסיר את ${emp.name}? הכיסוי שלו בפוליסה נגמר היום.`)) return;
    try {
      await biz.del(`/manage/employees/${emp.id}`);
      onDone("העובד הוסר");
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="עובד" onClick={(e) => e.stopPropagation()}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>{emp ? emp.name : "עובד חדש"}</h2>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="ef">שם פרטי</label><input id="ef" className="tsb-input" value={v.firstName} onChange={set("firstName")} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="el">שם משפחה</label><input id="el" className="tsb-input" value={v.lastName} onChange={set("lastName")} /></div>
        </div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="em">נייד</label><input id="em" className="tsb-input ltr" value={v.mobile} onChange={set("mobile")} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="ed">מחלקה</label><input id="ed" className="tsb-input" value={v.department} onChange={set("department")} /></div>
        </div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="ee">מייל</label><input id="ee" className="tsb-input ltr" value={v.email} onChange={set("email")} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="ep">תוקף דרכון</label><DateField id="ep" className="tsb-input" value={v.passportExpiry} onChange={(val) => setV({ ...v, passportExpiry: val })} /></div>
        </div>
        <div className="tsb-sub" style={{ fontWeight: 600 }}>פרטים לפוליסה בהראל <span style={{ fontWeight: 400 }}>(העובד יכול גם להשלים לבד באפליקציה)</span></div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="eid">תעודת זהות</label><input id="eid" className="tsb-input ltr" inputMode="numeric" maxLength={9} value={v.personId} onChange={(e) => setV({ ...v, personId: e.target.value.replace(/\D/g, "").slice(0, 9) })} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="ebd">תאריך לידה</label><DateField id="ebd" className="tsb-input" value={v.birthDate} onChange={(val) => setV({ ...v, birthDate: val })} /></div>
          <div className="tsb-field"><div style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>מין</div>
            <div className="tsb-seg" role="group" aria-label="מין">
              <button type="button" aria-pressed={v.gender === "M"} onClick={() => setV({ ...v, gender: "M" })}>ז</button>
              <button type="button" aria-pressed={v.gender === "F"} onClick={() => setV({ ...v, gender: "F" })}>נ</button>
            </div></div>
        </div>
        <div className="tsb-row" style={{ gap: 10 }}>
          <div className="tsb-field tsb-grow"><label htmlFor="eef">שם פרטי באנגלית</label><input id="eef" className="tsb-input ltr" dir="ltr" style={{ textAlign: "left" }} value={v.engFirstName} onChange={(e) => setV({ ...v, engFirstName: e.target.value.toUpperCase() })} /></div>
          <div className="tsb-field tsb-grow"><label htmlFor="eel">שם משפחה באנגלית</label><input id="eel" className="tsb-input ltr" dir="ltr" style={{ textAlign: "left" }} value={v.engLastName} onChange={(e) => setV({ ...v, engLastName: e.target.value.toUpperCase() })} /></div>
        </div>
        <label className="tsb-row"><input type="checkbox" checked={v.isManager} onChange={set("isManager")} /> מנהל/ת (רואה את מסך הניהול ומאשר/ת הוצאות)</label>
        {!emp && <label className="tsb-row"><input type="checkbox" checked={sendNow} onChange={(e) => setSendNow(e.target.checked)} /> לשלוח לו עכשיו הזמנה ב-SMS (קישור וקוד להצטרפות)</label>}
        {err && <div className="tsb-err" role="alert">{err}</div>}
        <div className="tsb-row" style={{ gap: 8 }}>
          <button className="tsb-btn sm" disabled={busy} onClick={save}>{emp ? "שמירה" : sendNow ? "הוספה ושליחת הזמנה" : "הוספה"}</button>
          <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
        </div>
        {emp && <button className="tsb-btn ghost sm" style={{ color: "var(--red)" }} onClick={remove}>הסרת העובד (עזב את החברה)</button>}
      </div>
    </div>
  );
}

/** dd/mm/yyyy (or Excel's yyyy-mm-dd) -> yyyy-mm-dd; anything else -> undefined. */
function isoDate(s?: string): string | undefined {
  const t = (s ?? "").trim();
  let m = t.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  m = t.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
}

/** Paste rows straight from Excel (tab separated) or open a CSV. Columns: first, last, mobile, department[, email, id, birth, gender, English first, English last]. */
function ImportModal({ knownIds, onClose, onDone }: { knownIds: number[]; onClose: () => void; onDone: (m: string) => void }) {
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ask, setAsk] = useState<{ msg: string; ids: number[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const rows = text.split(/\r?\n/).map((l) => l.split(/\t|,|;/).map((x) => x.trim().replace(/^"|"$/g, ""))).filter((r) => r.some(Boolean))
    .filter((r) => /\d{9,}/.test(r.join("").replace(/\D/g, "")) || r.length >= 3)
    .filter((r) => !/נייד|טלפון|mobile/i.test(r.join(" ")))
    .map((r) => ({ firstName: r[0], lastName: r[1], mobile: r[2], department: r[3], email: r[4], personId: r[5] || undefined, birthDate: isoDate(r[6]), gender: r[7] || undefined, engFirstName: r[8] || undefined, engLastName: r[9] || undefined }));
  const go = async () => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ added: number; updated: number; errors: string[] }>("/manage/employees/import", rows);
      if (r.errors.length) setErr(r.errors.slice(0, 5).join(" · "));
      const msg = `נוספו ${r.added} · עודכנו ${r.updated}${r.errors.length ? ` · ${r.errors.length} שורות לא נקלטו` : ""}`;
      // The import answer has no ids: the new people are the ones that were not in the list before.
      let fresh: number[] = [];
      if (r.added) {
        try {
          const list = await biz.get<EmpList>("/manage/employees");
          fresh = list.items.filter((e) => !knownIds.includes(e.id) && e.status === "invited" && !e.lastInviteAt).map((e) => e.id);
        } catch {
          /* no offer then; the list on the page reloads anyway */
        }
      }
      if (fresh.length) {
        setAsk({ msg, ids: fresh });
        setBusy(false);
      } else onDone(msg);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  const sendNew = async () => {
    if (!ask || !ask.ids.length) return;
    setErr(null);
    setBusy(true);
    try {
      onDone(`${ask.msg} · ${await sendInvites(ask.ids)}`);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  if (ask) {
    const one = ask.ids.length === 1;
    return (
      <div className="tsbm-modal-back" onClick={() => onDone(ask.msg)}>
        <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="שליחת הזמנה לעובדים החדשים" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
          <h2 className="tsb-h" style={{ fontSize: 20 }}>{one ? "לשלוח הזמנה לעובד החדש?" : `לשלוח הזמנה ל-${ask.ids.length} העובדים החדשים?`}</h2>
          <div className="tsb-sub">{ask.msg}</div>
          <div className="tsb-sub">{one ? "הוא יקבל" : "כל אחד יקבל"} SMS עם הקישור והקוד להצטרפות. אפשר גם לשלוח אחר כך מהרשימה.</div>
          {err && <div className="tsb-err" role="alert">{err}</div>}
          <div className="tsb-row" style={{ gap: 8 }}>
            <button className="tsb-btn sm" disabled={busy} onClick={sendNew}>{one ? "שליחת הזמנה" : `שליחת הזמנה ל-${ask.ids.length}`}</button>
            <button className="tsb-btn ghost sm" disabled={busy} onClick={() => onDone(ask.msg)}>לא עכשיו</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="ייבוא עובדים" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>ייבוא עובדים</h2>
        <div className="tsb-sub">מעתיקים מהאקסל את העמודות <b>שם פרטי · שם משפחה · נייד · מחלקה</b> ומדביקים כאן. עובד שכבר קיים לפי הנייד מתעדכן.</div>
        <div className="tsb-sub">אפשר להוסיף אחריהן, באותו סדר: מייל · ת״ז · תאריך לידה (31/12/1985) · מין (ז/נ) · שם פרטי באנגלית · שם משפחה באנגלית. כך הפוליסה בהראל מוכנה בלי שהעובד ימלא.</div>
        <textarea className="tsb-input" style={{ minHeight: 180, direction: "rtl" }} value={text} onChange={(e) => setText(e.target.value)} placeholder={"דנה\tכהן\t050-1234567\tמכירות"} aria-label="שורות מהאקסל" />
        <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
        <button className="tsb-btn ghost sm" onClick={() => fileRef.current?.click()}><Icon n="upload" s={18} />או פתיחת קובץ CSV</button>
        {rows.length > 0 && <div className="tsb-sub">נמצאו {rows.length} שורות · לדוגמה: {rows[0].firstName} {rows[0].lastName} · {rows[0].mobile}</div>}
        {err && <div className="tsb-err" role="alert">{err}</div>}
        <div className="tsb-row" style={{ gap: 8 }}>
          <button className="tsb-btn sm" disabled={busy || rows.length === 0} onClick={go}>ייבוא {rows.length || ""} עובדים</button>
          <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
        </div>
      </div>
    </div>
  );
}
