import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import "../biz.css";
import { biz, getToken, setToken, type Me } from "../api";
import { usePwaHead } from "../BizApp";
import { Icon, type IconName, Spinner, Toast, useToast, waLink } from "../ui";
import Overview from "./Overview";
import Employees from "./Employees";
import Trips from "./Trips";
import Expenses from "./Expenses";
import { Claims, Billing, Settings } from "./Policy";

type Ctx = { me: Me; toast: (s: string) => void; logout: () => void };
const MCtx = createContext<Ctx | null>(null);
export const useManage = () => useContext(MCtx)!;

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: "/biz/manage", label: "סקירה", icon: "home" },
  { to: "/biz/manage/employees", label: "עובדים", icon: "users" },
  { to: "/biz/manage/trips", label: "נסיעות", icon: "plane" },
  { to: "/biz/manage/expenses", label: "הוצאות", icon: "receipt" },
  { to: "/biz/manage/claims", label: "תביעות", icon: "doc" },
  { to: "/biz/manage/billing", label: "פוליסה וחשבונות", icon: "money" },
  { to: "/biz/manage/settings", label: "הגדרות", icon: "edit" },
];

export default function BizManage() {
  usePwaHead("TravelSure Business · ניהול", "/tsb-manifest.webmanifest");
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "out" | "in" | "notManager">(getToken() ? "loading" : "out");
  const [toastText, toast] = useToast();
  const { pathname } = useLocation();

  const load = useCallback(async () => {
    try {
      const m = await biz.get<Me>("/me");
      setMe(m);
      setState(m.user.isManager ? "in" : "notManager");
    } catch {
      setState("out");
    }
  }, []);
  useEffect(() => {
    if (state === "loading") load();
  }, [state, load]);
  useEffect(() => {
    const h = () => setState("out");
    window.addEventListener("tsb-logout", h);
    return () => window.removeEventListener("tsb-logout", h);
  }, []);
  const logout = () => {
    biz.post("/auth/logout").catch(() => undefined);
    setToken(null);
    setMe(null);
    setState("out");
  };

  if (state === "loading") return <div className="tsbm"><Spinner /></div>;
  if (state === "out") return <ManagerLogin onIn={(t) => { setToken(t); setState("loading"); }} />;
  if (state === "notManager" || !me)
    return (
      <div className="tsbm" style={{ alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div className="tsbm-panel" style={{ maxWidth: 420 }}>
          <h2>אין לך הרשאת מנהל</h2>
          <div className="tsb-sub">המספר הזה רשום כעובד. מסך הניהול פתוח למנהלי החשבון בחברה.</div>
          <Link className="tsb-btn sm" to="/biz">לאפליקציה שלי</Link>
          <button className="tsb-btn ghost sm" onClick={logout}>כניסה עם מספר אחר</button>
        </div>
      </div>
    );

  const isOn = (to: string) => (to === "/biz/manage" ? pathname === to || pathname === to + "/" : pathname.startsWith(to));
  const c = me.company;
  return (
    <MCtx.Provider value={{ me, toast, logout }}>
      <div className="tsbm">
        <aside className="tsbm-side">
          <div className="tsb-brand" style={{ padding: "0 8px 6px" }}>
            <div className="logo"><Icon n="shield" c="#fff" /></div>
            <div><div className="name" style={{ fontSize: 18 }}>TravelSure</div><div style={{ fontSize: 12, color: "#C9CEE6" }}>Business · ניהול</div></div>
          </div>
          <div className="co">{c.name}</div>
          <nav aria-label="ניהול" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {NAV.map((n) => (
              <Link key={n.to} to={n.to} className={isOn(n.to) ? "on" : ""} aria-current={isOn(n.to) ? "page" : undefined}>
                <Icon n={n.icon} s={20} w={1.8} />{n.label}
              </Link>
            ))}
          </nav>
          <div className="foot">
            <div>מנהל התיק שלכם באופיר ושות׳</div>
            <div style={{ color: "#fff", fontWeight: 600, margin: "2px 0 6px" }}>{c.support.manager ?? "צוות TravelSure Business"}</div>
            <a href={waLink(c.support.whatsapp, `שלום, כאן ${me.user.name} מ${c.name}.`)} target="_blank" rel="noreferrer" style={{ padding: 0, minHeight: 0, color: "#7CF0AE", fontSize: 13 }}>וואטסאפ ישיר ←</a>
            <button onClick={logout} style={{ marginTop: 14, background: "none", border: 0, color: "#C9CEE6", cursor: "pointer", fontSize: 13, padding: 0, display: "flex", gap: 6, alignItems: "center" }}><Icon n="logout" s={16} />יציאה · {me.user.firstName}</button>
          </div>
        </aside>
        <nav className="tsbm-mobilebar" aria-label="ניהול">
          {NAV.map((n) => <Link key={n.to} to={n.to} className={isOn(n.to) ? "on" : ""}>{n.label}</Link>)}
        </nav>
        <main className="tsbm-main">
          {c.isDemo && <DemoBar toast={toast} />}
          <Routes>
            <Route index element={<Overview />} />
            <Route path="employees" element={<Employees />} />
            <Route path="trips" element={<Trips />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="claims" element={<Claims />} />
            <Route path="billing" element={<Billing />} />
            <Route path="settings" element={<Settings />} />
          </Routes>
        </main>
        <Toast text={toastText} />
      </div>
    </MCtx.Provider>
  );
}

/** Demo company: the data refills itself before each presentation; this button refills it now. */
function DemoBar({ toast }: { toast: (s: string) => void }) {
  const [busy, setBusy] = useState(false);
  const reset = async () => {
    if (!window.confirm("להחזיר את חברת ההדגמה לנתוני ההתחלה? כל מה שנוסף בהדגמה יימחק.")) return;
    setBusy(true);
    try {
      await biz.post("/manage/demo/reset");
      window.location.reload();
    } catch (e) {
      toast((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="tsb-demo" style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <span className="tsb-grow">חברת הדגמה · כל השמות והמספרים כאן לדוגמה בלבד. הנתונים מתחדשים לבד לפני כל הצגה.</span>
      <button className="tsb-chip" onClick={reset} disabled={busy}>{busy ? "מאפסים…" : "איפוס נתוני ההדגמה"}</button>
    </div>
  );
}

function ManagerLogin({ onIn }: { onIn: (t: string) => void }) {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [demo, setDemo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const send = async () => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ devCode?: string }>("/auth/send", { mobile, manager: true });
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
      const r = await biz.post<{ token: string }>("/auth/verify", { mobile, code: v, manager: true });
      onIn(r.token);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="tsbm" style={{ alignItems: "stretch" }}>
      <div className="tsbm-side" style={{ width: "42%", maxWidth: 560, padding: 48, justifyContent: "center", gap: 22, position: "static", height: "auto", minHeight: "100dvh" }}>
        <div className="tsb-brand"><div className="logo"><Icon n="shield" c="#fff" /></div><div className="name">TravelSure</div><div className="tag">Business · ניהול</div></div>
        <h1 style={{ margin: 0, fontSize: 32, lineHeight: 1.2, color: "#fff" }}>כל הנסיעות של העובדים, במקום אחד.</h1>
        <p style={{ margin: 0, color: "#D9DDF0", fontSize: 16, lineHeight: 1.6 }}>מי בחו״ל עכשיו, אישור הוצאות בלחיצה, תביעות וחשבונות. הביטוח של הראל, השירות של אופיר ושות׳.</p>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div className="tsbm-panel" style={{ width: "100%", maxWidth: 400, gap: 16 }}>
          <h2 style={{ fontSize: 22 }}>כניסת מנהלים</h2>
          {step === 1 ? (
            <>
              <div className="tsb-field"><label htmlFor="mm">מספר נייד</label>
                <input id="mm" className="tsb-input ltr" type="tel" value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="050-0000000" autoComplete="tel" /></div>
              {err && <div className="tsb-err" role="alert">{err}</div>}
              <button className="tsb-btn" disabled={busy || mobile.replace(/\D/g, "").length < 9} onClick={send}>{busy ? "שולחים…" : "שלחו לי קוד"}</button>
            </>
          ) : (
            <>
              {demo && <div className="tsb-demo">חברת הדגמה: לא נשלח SMS. הקוד הוא <b dir="ltr">{demo}</b></div>}
              <div className="tsb-field"><label htmlFor="mo">קוד מה-SMS</label>
                <input id="mo" className="tsb-input ltr code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} style={{ textAlign: "center", letterSpacing: 8 }}
                  onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 6); setOtp(v); if (v.length === 6) verify(v); }} autoFocus /></div>
              {err && <div className="tsb-err" role="alert">{err}</div>}
              <button className="tsb-btn" disabled={busy || otp.length !== 6} onClick={() => verify()}>כניסה</button>
              <button className="tsb-btn ghost sm" onClick={() => { setStep(1); setOtp(""); }}>חזרה</button>
            </>
          )}
          <div className="tsb-sub">עובדים? <Link to="/biz">לאפליקציה</Link></div>
        </div>
      </div>
    </div>
  );
}
