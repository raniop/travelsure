import { useEffect, useRef, useState } from "react";
import { biz } from "../api";
import { Icon } from "../ui";

type Found = { name: string; model: string; policyActive: boolean; code?: string };

export default function Join({ onIn, slug }: { onIn: (token: string) => void; slug?: string }) {
  const [code, setCode] = useState(slug ? slug.toUpperCase() : "");
  const [found, setFound] = useState<Found | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [mobile, setMobile] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const [otp, setOtp] = useState("");
  const [demo, setDemo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  // company lookup while typing (the link fills it by itself)
  useEffect(() => {
    const c = code.trim();
    setFound(null);
    setNotFound(false);
    if (c.length < 3) return;
    const h = setTimeout(() => {
      biz.get<Found>("/company/" + encodeURIComponent(c))
        .then((f) => {
          setFound(f);
          if (f.code && f.code !== c.toUpperCase()) setCode(f.code);
        })
        .catch(() => setNotFound(true));
    }, 350);
    return () => clearTimeout(h);
  }, [code]);

  useEffect(() => {
    if (step === 2) otpRef.current?.focus();
  }, [step]);

  const send = async () => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ sent: boolean; devCode?: string }>("/auth/send", { mobile, companyCode: code.trim() });
      setDemo(r.devCode ?? null);
      setStep(2);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (value = otp) => {
    if (value.length !== 6) return;
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ token: string }>("/auth/verify", { mobile, code: value });
      onIn(r.token);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const stepCls = (n: number) => (n <= (step === 1 ? 1 : 2) ? "on" : "");

  return (
    <div className="tsb" style={{ minHeight: "100dvh" }}>
      <div className="tsb-hero">
        <div className="tsb-brand">
          <div className="logo"><Icon n="shield" c="#fff" /></div>
          <div className="name">TravelSure</div>
          <div className="tag">Business</div>
        </div>
        <h1>הביטוח של הנסיעות לעבודה, באפליקציה אחת.</h1>
        <p>החברה שלך כבר דאגה לביטוח. נשאר רק להצטרף, וזה לוקח חצי דקה.</p>
      </div>

      <div className="tsb-joincard">
        <div className="tsb-steps" aria-hidden="true">
          <div className={stepCls(1)}>קוד חברה</div>
          <div className={stepCls(2)}>אימות בנייד</div>
          <div>מבוטחים</div>
        </div>

        {step === 1 && (
          <>
            <div className="tsb-field">
              <label htmlFor="companyCode">קוד החברה</label>
              <input id="companyCode" className="tsb-input ltr code" style={{ borderColor: found ? "var(--navy)" : undefined }} value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ABCD-1234" autoComplete="off" />
              {found && (
                <div className="tsb-sub">
                  נמצאה: <b style={{ color: "var(--green)" }}>{found.name}</b> · {found.model === "annual" ? "פוליסה שנתית" : "ביטוח לכל נסיעה"} {found.policyActive ? "פעילה" : ""}
                </div>
              )}
              {notFound && <div className="tsb-sub">הקוד לא נמצא. הוא מופיע בהודעה שקיבלתם מהחברה</div>}
            </div>
            <div className="tsb-field">
              <label htmlFor="mobile">מספר נייד</label>
              <input id="mobile" className="tsb-input ltr" type="tel" inputMode="tel" autoComplete="tel" value={mobile}
                onChange={(e) => setMobile(e.target.value)} placeholder="050-0000000" />
            </div>
            {err && <div className="tsb-err" role="alert">{err}</div>}
            <button className="tsb-btn" disabled={busy || !found || mobile.replace(/\D/g, "").length < 9} onClick={send}>
              {busy ? "שולחים…" : "שלחו לי קוד אימות"}
            </button>
            <div className="tsb-sub" style={{ textAlign: "center" }}>קיבלתם קישור מהחברה? לחיצה עליו ממלאת את הקוד לבד.</div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="tsb-sub">שלחנו קוד ב-SMS למספר <b dir="ltr">{mobile}</b></div>
            {demo && <div className="tsb-demo">מצב הדגמה: לא נשלח SMS. הקוד הוא <b dir="ltr">{demo}</b></div>}
            <div className="tsb-field">
              <label htmlFor="otp">קוד אימות</label>
              <input id="otp" ref={otpRef} className="tsb-input ltr code" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                value={otp} placeholder="••••••"
                onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setOtp(v);
                  if (v.length === 6) verify(v);
                }} style={{ textAlign: "center", letterSpacing: 8 }} />
            </div>
            {err && <div className="tsb-err" role="alert">{err}</div>}
            <button className="tsb-btn" disabled={busy || otp.length !== 6} onClick={() => verify()}>
              {busy ? "בודקים…" : "כניסה"}
            </button>
            <button className="tsb-btn ghost sm" onClick={() => { setStep(1); setOtp(""); setErr(null); }}>שינוי מספר או קוד חדש</button>
          </>
        )}
      </div>

      <div className="tsb-perks">
        {["מבוטחים בכל נסיעה לעבודה, בכל העולם", "עזרה בוואטסאפ ובטלפון, מכל מקום", "תביעות והחזרי הוצאות מהטלפון"].map((t) => (
          <div className="tsb-row" key={t}>
            <div className="tsb-ico" style={{ width: 36, height: 36, borderRadius: 10 }}><Icon n="check" s={20} /></div>
            <div>{t}</div>
          </div>
        ))}
      </div>
      <div className="tsb-foot">הביטוח: הראל חברה לביטוח · השירות: אופיר ושות׳ סוכנות לביטוח</div>
    </div>
  );
}
