import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import "../biz.css";
import { biz, getToken, setToken, type AgencyCompany, type AgencyMe, type AgencyOverview } from "../api";
import { usePwaHead } from "../BizApp";
import { BrandMark, Icon, Spinner, Toast, useToast, waLink } from "../ui";
import { Book, Clients, Report } from "./AgencyScreens";

// TravelSure Business - agency portal (travelsure.co.il/biz/agency). Built 1:1 from the approved mockup (Agency-Book).

type Ctx = {
  me: AgencyMe;
  ov: AgencyOverview | null;
  reload: () => Promise<void>;
  toast: (s: string) => void;
  newCompany: () => void;
  showJoin: (c: AgencyCompany) => void;
};
const ACtx = createContext<Ctx | null>(null);
export const useAgency = () => useContext(ACtx)!;

const NAV = [
  { to: "/biz/agency", label: "ביטוח לנוסע" },
  { to: "/biz/agency/clients", label: "לקוחות עסקיים" },
  { to: "/biz/agency/report", label: "דוחות" },
];

export default function BizAgency() {
  usePwaHead("פורטל סוכנים · TravelSure Business", "/tsb-manifest.webmanifest");
  const [me, setMe] = useState<AgencyMe | null>(null);
  const [ov, setOv] = useState<AgencyOverview | null>(null);
  const [state, setState] = useState<"loading" | "out" | "in">(getToken("agency") ? "loading" : "out");
  const [toastText, toast] = useToast();
  const [opening, setOpening] = useState(false);
  const [joinOf, setJoinOf] = useState<AgencyCompany | null>(null);
  const { pathname } = useLocation();

  const reload = useCallback(async () => {
    try {
      setOv(await biz.get<AgencyOverview>("/agency/overview", "agency"));
    } catch (e) {
      toast((e as Error).message);
    }
  }, [toast]);

  const load = useCallback(async () => {
    try {
      const m = await biz.get<AgencyMe>("/agency/me", "agency");
      setMe(m);
      setState("in");
      setOv(await biz.get<AgencyOverview>("/agency/overview", "agency"));
    } catch {
      setState("out");
    }
  }, []);
  useEffect(() => {
    if (state === "loading") load();
  }, [state, load]);
  useEffect(() => {
    const h = (e: Event) => {
      if ((e as CustomEvent).detail === "agency") setState("out");
    };
    window.addEventListener("tsb-logout", h);
    return () => window.removeEventListener("tsb-logout", h);
  }, []);
  const logout = () => {
    biz.post("/agency/auth/logout", undefined, "agency").catch(() => undefined);
    setToken(null, "agency");
    setMe(null);
    setOv(null);
    setState("out");
  };

  if (state === "loading") return <div className="tsbm"><Spinner /></div>;
  if (state === "out" || !me) return <AgencyLogin onIn={(t) => { setToken(t, "agency"); setState("loading"); }} />;

  const isOn = (to: string) => (to === "/biz/agency" ? pathname === to || pathname === to + "/" : pathname.startsWith(to));
  return (
    <ACtx.Provider value={{ me, ov, reload, toast, newCompany: () => setOpening(true), showJoin: setJoinOf }}>
      <div className="tsbm tsba">
        <header className="tsba-head">
          <div className="tsb-brand tsba-brand">
            <BrandMark />
            <div>
              <div className="name">פורטל סוכנים</div>
              <div className="tsba-brandsub">TravelSure Business · אופיר ושות׳</div>
            </div>
          </div>
          <nav aria-label="פורטל סוכנים" className="tsba-nav">
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={isOn(n.to) ? "on" : ""} aria-current={isOn(n.to) ? "page" : undefined}>{n.label}</Link>
            ))}
          </nav>
          <div className="tsba-who">
            <span>{me.agency.name}{me.agency.agentCode ? ` · קוד ${me.agency.agentCode}` : ""}</span>
            <button className="tsba-out" onClick={logout} aria-label="יציאה"><Icon n="logout" s={18} />{me.user.firstName}</button>
          </div>
        </header>
        <main className="tsba-main">
          {me.agency.isDemo && <DemoBar toast={toast} />}
          {!ov ? <Spinner /> : (
            <Routes>
              <Route index element={<Book />} />
              <Route path="clients" element={<Clients />} />
              <Route path="report" element={<Report />} />
            </Routes>
          )}
          <footer className="tsba-foot">
            צריכים עזרה? {me.support.manager ?? "צוות TravelSure Business"} ·{" "}
            <a href={waLink(me.support.whatsapp, `שלום, כאן ${me.user.name} מ${me.agency.name} (פורטל סוכנים).`)} target="_blank" rel="noreferrer">וואטסאפ</a>
            {" · "}<a href={`tel:${me.support.phone}`} dir="ltr">{me.support.phone}</a>
          </footer>
        </main>
        {opening && <NewCompanyModal onClose={() => setOpening(false)} onDone={() => reload()} />}
        {joinOf && <JoinModal company={joinOf} onClose={() => setJoinOf(null)} />}
        <Toast text={toastText} />
      </div>
    </ACtx.Provider>
  );
}

/** Demo agency: refills itself before each presentation; the button refills it now. */
function DemoBar({ toast }: { toast: (s: string) => void }) {
  const [busy, setBusy] = useState(false);
  const reset = async () => {
    if (!window.confirm("להחזיר את סוכנות ההדגמה לנתוני ההתחלה? חברות ונסיעות שנוספו בהדגמה יימחקו.")) return;
    setBusy(true);
    try {
      await biz.post("/agency/demo/reset", undefined, "agency");
      window.location.reload();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="tsb-demo" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span className="tsb-grow">סוכנות הדגמה · כל החברות, השמות והמספרים כאן לדוגמה בלבד. לא נשלחים SMS. הנתונים מתחדשים לבד לפני כל הצגה.</span>
      <button className="tsb-chip" onClick={reset} disabled={busy}>{busy ? "מאפסים…" : "איפוס נתוני ההדגמה"}</button>
    </div>
  );
}

/** Copy to clipboard with a toast. */
export async function copyText(text: string, toast: (s: string) => void, what = "הועתק") {
  try {
    await navigator.clipboard.writeText(text);
    toast(what);
  } catch {
    window.prompt("להעתקה:", text);
  }
}

export const joinText = (c: Pick<AgencyCompany, "name" | "link" | "code">) =>
  `${c.name} מצטרפת ל-TravelSure Business - ביטוח הנסיעות לעבודה באפליקציה.\nלהצטרפות: ${c.link}\nקוד חברה: ${c.code}`;

function NewCompanyModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { me, toast } = useAgency();
  const [v, setV] = useState({ name: "", nameEn: "", hp: "", model: "annual", employees: "", managerFirstName: "", managerLastName: "", managerMobile: "", managerEmail: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ company: AgencyCompany; managerMobile: string; manageUrl: string } | null>(null);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });
  const go = async () => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ company: AgencyCompany; managerMobile: string; manageUrl: string }>("/agency/companies", {
        ...v, employees: v.employees ? Number(v.employees.replace(/\D/g, "")) || null : null,
      }, "agency");
      setDone(r);
      onDone();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label="צירוף חברה חדשה" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        {!done ? (
          <>
            <h2 className="tsb-h" style={{ fontSize: 20 }}>צירוף חברה חדשה</h2>
            <div className="tsb-sub">החברה מקבלת מיד קישור וקוד לעובדים. אנחנו מקימים את הפוליסה בהראל ומעדכנים אותך, ועד אז נסיעות נרשמות וממתינות לאישור.</div>
            <div className="tsba-form2">
              <div className="tsb-field"><label htmlFor="nc-n">שם החברה</label><input id="nc-n" className="tsb-input" value={v.name} onChange={set("name")} placeholder="אורבית תוכנה בע״מ" /></div>
              <div className="tsb-field"><label htmlFor="nc-e">שם באנגלית <span>(לאישור הביטוח)</span></label><input id="nc-e" className="tsb-input ltr" value={v.nameEn} onChange={set("nameEn")} placeholder="Orbit Software Ltd." /></div>
              <div className="tsb-field"><label htmlFor="nc-h">ח״פ <span>(לא חובה)</span></label><input id="nc-h" className="tsb-input ltr" inputMode="numeric" value={v.hp} onChange={set("hp")} /></div>
              <div className="tsb-field"><label htmlFor="nc-c">כמה עובדים נוסעים? <span>(בערך)</span></label><input id="nc-c" className="tsb-input ltr" inputMode="numeric" value={v.employees} onChange={set("employees")} /></div>
            </div>
            <div className="tsb-field">
              <span className="tsba-label" id="nc-m">מסלול</span>
              <div className="tsb-seg" role="group" aria-labelledby="nc-m">
                <button type="button" aria-pressed={v.model === "annual"} className={v.model === "annual" ? "on" : ""} onClick={() => setV({ ...v, model: "annual" })}>פוליסה שנתית לכל העובדים</button>
                <button type="button" aria-pressed={v.model === "perTrip"} className={v.model === "perTrip" ? "on" : ""} onClick={() => setV({ ...v, model: "perTrip" })}>ביטוח לכל נסיעה, חשבון חודשי</button>
              </div>
            </div>
            <h3 className="tsb-h" style={{ fontSize: 15 }}>מי מנהל/ת את הנסיעות בחברה</h3>
            <div className="tsba-form2">
              <div className="tsb-field"><label htmlFor="nc-f">שם פרטי</label><input id="nc-f" className="tsb-input" value={v.managerFirstName} onChange={set("managerFirstName")} /></div>
              <div className="tsb-field"><label htmlFor="nc-l">שם משפחה</label><input id="nc-l" className="tsb-input" value={v.managerLastName} onChange={set("managerLastName")} /></div>
              <div className="tsb-field"><label htmlFor="nc-p">נייד</label><input id="nc-p" className="tsb-input ltr" type="tel" value={v.managerMobile} onChange={set("managerMobile")} placeholder="050-0000000" /></div>
              <div className="tsb-field"><label htmlFor="nc-@">מייל</label><input id="nc-@" className="tsb-input ltr" type="email" value={v.managerEmail} onChange={set("managerEmail")} /></div>
            </div>
            <div className="tsb-field"><label htmlFor="nc-x">הערות לצוות שלנו <span>(לא חובה)</span></label><textarea id="nc-x" className="tsb-input" value={v.notes} onChange={set("notes")} placeholder="למשל: פוליסה קיימת שמסתיימת ב-03/2027" /></div>
            {me.agency.isDemo && <div className="tsb-demo">בסוכנות ההדגמה החברה נפתחת כחברת דוגמה, ונמחקת באיפוס הבא.</div>}
            {err && <div className="tsb-err" role="alert">{err}</div>}
            <div className="tsb-row" style={{ gap: 8 }}>
              <button className="tsb-btn sm" disabled={busy} onClick={go}>{busy ? "פותחים…" : "פתיחת החברה"}</button>
              <button className="tsb-btn ghost sm" onClick={onClose}>ביטול</button>
            </div>
          </>
        ) : (
          <>
            <div className="tsb-note green"><Icon n="check" /><div><b>{done.company.name} נפתחה.</b> {me.agency.isDemo ? "בהדגמה לא נשלחת הודעה לצוות." : "הצוות שלנו קיבל הודעה ויקים את הפוליסה בהראל."}</div></div>
            <JoinDetails company={done.company} managerMobile={done.managerMobile} onClose={onClose} />
          </>
        )}
      </div>
    </div>
  );
}

/** Link + code + how the manager signs in. Shown right after opening a company and again from "קישור וקוד". */
function JoinDetails({ company, managerMobile, onClose }: { company: AgencyCompany; managerMobile?: string; onClose: () => void }) {
  const { toast } = useAgency();
  return (
    <>
      <div className="tsbm-link"><span>קישור לעובדים</span><code>{company.link}</code></div>
      <div className="tsbm-link"><span>קוד חברה</span><code>{company.code}</code></div>
      <div className="tsb-sub">
        המנהל/ת נכנס/ת ב-<b dir="ltr">travelsure.co.il/biz/manage</b>{" "}
        {managerMobile ? <>עם הנייד <b dir="ltr">{managerMobile}</b></> : "עם הנייד שנרשם בפתיחת החברה"}, מעלה את רשימת העובדים מאקסל ושולח/ת להם הזמנה.
      </div>
      <div className="tsb-row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="tsb-btn sm" onClick={() => copyText(joinText(company), toast, "הקישור והקוד הועתקו")}><Icon n="copy" s={18} />העתקת קישור וקוד</button>
        <a className="tsb-btn ghost sm" href={`https://wa.me/?text=${encodeURIComponent(joinText(company))}`} target="_blank" rel="noreferrer">שליחה בוואטסאפ</a>
        <button className="tsb-btn ghost sm" onClick={onClose}>סגירה</button>
      </div>
    </>
  );
}

/** The same window as after opening, for a company opened earlier. */
function JoinModal({ company, onClose }: { company: AgencyCompany; onClose: () => void }) {
  return (
    <div className="tsbm-modal-back" onClick={onClose}>
      <div className="tsbm-modal" role="dialog" aria-modal="true" aria-label={"קישור וקוד · " + company.name} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <h2 className="tsb-h" style={{ fontSize: 20 }}>{company.name}</h2>
        <JoinDetails company={company} managerMobile={company.managerMobile} onClose={onClose} />
      </div>
    </div>
  );
}

function AgencyLogin({ onIn }: { onIn: (t: string) => void }) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [demo, setDemo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async (m = mobile) => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ devCode?: string }>("/agency/auth/send", { mobile: m }, "agency");
      setDemo(r.devCode ?? null);
      setStep(2);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const verify = async (v = otp) => {
    if (v.length !== 6) return;
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ token: string }>("/agency/auth/verify", { mobile, code: v }, "agency");
      onIn(r.token);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="tsbm" style={{ alignItems: "stretch" }}>
      <div className="tsbm-side tsba-loginside">
        <div className="tsb-brand"><BrandMark /><div className="name">TravelSure</div><div className="tag">Business · פורטל סוכנים</div></div>
        <h1>הלקוחות העסקיים שלך, עם ביטוח נסיעות שעובד לבד.</h1>
        <p>פותחים חברה בדקה, העובדים נרשמים באפליקציה, וכל הנסיעות שלהם אצלך במקום אחד. הביטוח של הראל, השירות של אופיר ושות׳.</p>
        <ul className="tsba-points">
          <li>רישום נסיעה לעובד של לקוח עסקי, בלי טפסים</li>
          <li>אישור ביטוח באנגלית יוצא לעובד מיד</li>
          <li>כל הלקוחות העסקיים והנסיעות שלהם במקום אחד</li>
        </ul>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div className="tsbm-panel" style={{ width: "100%", maxWidth: 400, gap: 16 }}>
          <h2 style={{ fontSize: 22 }}>כניסת סוכנים</h2>
          {step === 1 ? (
            <>
              <div className="tsb-field"><label htmlFor="am">מספר נייד</label>
                <input id="am" className="tsb-input ltr" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="050-0000000" autoComplete="tel"
                  onKeyDown={(e) => { if (e.key === "Enter" && mobile.replace(/\D/g, "").length >= 9) send(); }} /></div>
              {err && <div className="tsb-err" role="alert">{err}</div>}
              <button className="tsb-btn" disabled={busy || mobile.replace(/\D/g, "").length < 9} onClick={() => send()}>{busy ? "שולחים…" : "שלחו לי קוד"}</button>
              <button className="tsb-btn ghost sm" disabled={busy} onClick={() => { setMobile("050-0000010"); send("0500000010"); }}>כניסה לסוכנות ההדגמה</button>
            </>
          ) : (
            <>
              {demo && <div className="tsb-demo">סוכנות הדגמה: לא נשלח SMS. הקוד הוא <b dir="ltr">{demo}</b></div>}
              <div className="tsb-field"><label htmlFor="ao">קוד מה-SMS</label>
                <input id="ao" className="tsb-input ltr code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} style={{ textAlign: "center", letterSpacing: 8 }}
                  onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setOtp(v); if (v.length === 6) verify(v); }} autoFocus /></div>
              {err && <div className="tsb-err" role="alert">{err}</div>}
              <button className="tsb-btn" disabled={busy || otp.length !== 6} onClick={() => verify()}>כניסה</button>
              <button className="tsb-btn ghost sm" onClick={() => { setStep(1); setOtp(""); setDemo(null); }}>חזרה</button>
            </>
          )}
          <div className="tsb-sub">עדיין אין לך גישה? פנו אלינו ונפתח לכם חשבון סוכנות.</div>
        </div>
      </div>
    </div>
  );
}
