import { useEffect, useRef, useState } from "react";
import { biz } from "../api";
import BizLogin from "../Login";

type Found = { name: string; model: string; policyActive: boolean; code?: string; harel?: boolean };

/** Employee sign-in. travelsure.co.il/biz/{company} knows the company (chip, nothing to type); /biz asks for the company code first. */
export default function Join({ onIn, slug }: { onIn: (token: string) => void; slug?: string }) {
  const [code, setCode] = useState(slug ? slug.toUpperCase() : "");
  const [found, setFound] = useState<Found | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [looking, setLooking] = useState(!!slug);
  const [editing, setEditing] = useState(!slug);
  const canon = useRef(""); // the code as the API wrote it back - no second lookup for it

  // company lookup while typing (the link fills it by itself)
  useEffect(() => {
    const c = code.trim();
    if (c && c === canon.current) { setLooking(false); return; }
    setFound(null);
    setNotFound(false);
    if (c.length < 3) { setLooking(false); return; }
    setLooking(true);
    let alive = true; // an answer for an older code is dropped
    const h = setTimeout(() => {
      biz.get<Found>("/company/" + encodeURIComponent(c))
        .then((f) => {
          if (!alive) return;
          setFound(f);
          if (f.code && f.code !== c.toUpperCase()) { canon.current = f.code; setCode(f.code); }
        })
        .catch(() => { if (alive) { setNotFound(true); setEditing(true); } })
        .finally(() => { if (alive) setLooking(false); });
    }, 350);
    return () => { alive = false; clearTimeout(h); };
  }, [code]);

  // Harel company = a personal policy per trip, never "annual" (Rani 2026-12-06 "למה זה רושם פוליסה שנתית פעילה?").
  // An older server does not say (harel undefined): then no claim at all rather than a wrong one.
  const plan = !found || found.harel === undefined ? "" : found.harel ? "פוליסה אישית בהראל לכל נסיעה" : (found.model === "annual" ? "פוליסה שנתית" : "ביטוח לכל נסיעה") + (found.policyActive ? " פעילה" : "");

  const top = found && !editing ? (
    <div className="tsbl-company">
      <div className="av" aria-hidden="true">{found.name.trim().charAt(0)}</div>
      <div className="txt"><b>{found.name}</b><small>{plan}</small></div>
      <div className="code">{found.code ?? code}</div>
    </div>
  ) : slug && looking && !editing ? (
    <div className="tsbl-company wait" role="status">מחפשים את החברה…</div>
  ) : (
    <div className="tsbl-field">
      <label htmlFor="companyCode">קוד החברה</label>
      <input id="companyCode" className="tsbl-codein" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="ABCD-1234" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
      {found ? (
        <div className="tsbl-company" style={{ marginTop: 4 }}>
          <div className="av" aria-hidden="true">{found.name.trim().charAt(0)}</div>
          <div className="txt"><b>{found.name}</b><small>{plan}</small></div>
        </div>
      ) : notFound ? (
        <div className="hint bad" role="alert">הקוד לא נמצא. הוא מופיע בהודעה שקיבלתם מהחברה</div>
      ) : (
        <div className="hint">קיבלתם קישור מהחברה? לחיצה עליו ממלאת את הקוד לבד.</div>
      )}
    </div>
  );

  return (
    <BizLogin
      title="הביטוח של הנסיעות לעבודה, באפליקציה אחת."
      text={`${found ? found.name : "החברה שלך"} מבטחת כל נסיעת עבודה שלך. נשאר רק להיכנס, וזה לוקח חצי דקה.`}
      perks={["מבוטחים בכל נסיעה לעבודה", "עזרה בוואטסאפ ובטלפון, מכל מקום", "תביעות והחזרי הוצאות מהטלפון"]}
      heading="כניסה עם הנייד"
      sub="המספר שהחברה רשמה עבורך."
      top={top}
      ready={!!found}
      demoWord="מצב הדגמה"
      send={(mobile) => biz.post<{ sent: boolean; devCode?: string }>("/auth/send", { mobile, companyCode: code.trim() })}
      verify={async (mobile, c) => (await biz.post<{ token: string }>("/auth/verify", { mobile, code: c })).token}
      onIn={onIn}
    />
  );
}
