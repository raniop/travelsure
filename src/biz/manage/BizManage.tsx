import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import "../biz.css";
import { biz, getToken, setToken, type Me } from "../api";
import { usePwaHead } from "../BizApp";
import { BrandMark, Icon, type IconName, Spinner, Toast, useToast, waLink } from "../ui";
import BizLogin from "../Login";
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
            <BrandMark />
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
  return (
    <BizLogin
      title="מסך המנהל"
      text="העובדים, הנסיעות וההוצאות של החברה, במקום אחד."
      perks={["רואים מי בחו״ל עכשיו", "עובדים מצטרפים בקישור אחד", "דוח חודשי לחשבונות"]}
      heading="כניסת מנהל/ת"
      sub="עם הנייד שנרשם כמנהל/ת החברה."
      demoWord="חברת הדגמה"
      send={(mobile) => biz.post<{ devCode?: string }>("/auth/send", { mobile, manager: true })}
      verify={async (mobile, code) => (await biz.post<{ token: string }>("/auth/verify", { mobile, code, manager: true })).token}
      onIn={onIn}
      extra={() => <div className="tsbl-extra">עובדים? <Link className="tsbl-link" to="/biz">לאפליקציה</Link></div>}
    />
  );
}
