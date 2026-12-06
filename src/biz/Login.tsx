import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { BrandMark } from "./ui";

// TravelSure Business - the one sign-in look for the employee app, company management and the agency portal
// (approved mockup "מסכי כניסה TravelSure Business", 2026-12-06): brand panel with a flight route + white form,
// one big Israeli mobile field with a ✓, and a 6-circle code that signs in by itself on the 6th digit.

const digitsOf = (s: string) => (s || "").replace(/\D/g, "");

/** 052-444-4244 while typing. */
const fmtMobile = (d: string) => {
  d = d.slice(0, 10);
  if (d.length <= 3) return d;
  if (d.length <= 6) return d.slice(0, 3) + "-" + d.slice(3);
  return d.slice(0, 3) + "-" + d.slice(3, 6) + "-" + d.slice(6);
};

/** +972 52..., 972-52..., 52... -> 052... (10 digits at most). */
const normMobile = (s: string) => {
  let d = digitsOf(s);
  if (d.startsWith("972")) d = "0" + d.slice(3);
  else if (d.startsWith("5")) d = "0" + d;
  return d.slice(0, 10);
};
const validMobile = (d: string) => /^05\d{8}$/.test(d);

const reduced = () => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
};

const Tick = ({ s = 16, w = 3 }: { s?: number; w?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12.5l4.2 4.2L19 7" stroke="#fff" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export type LoginText = { title: string; text: string; perks: string[]; heading: string; sub: string };

type Props = LoginText & {
  /** Sends the code; resolves with the demo code when the API shows it on screen (demo / dev), throws Error(message from the API). */
  send: (mobile: string) => Promise<{ devCode?: string | null }>;
  /** Checks the code; resolves with the session token, throws Error(message from the API). */
  verify: (mobile: string, code: string) => Promise<string>;
  onIn: (token: string) => void;
  /** Shown above the heading (employee: the company chip or the company code field). */
  top?: ReactNode;
  /** Extra condition to allow sending (employee: the company was found). */
  ready?: boolean;
  /** Under the send button (agency: the demo entry; manager: link to the app). */
  extra?: (api: { sendAs: (mobile: string) => void; busy: boolean }) => ReactNode;
  /** "מצב הדגמה" / "חברת הדגמה" / "סוכנות הדגמה" - the words before the demo code. */
  demoWord: string;
};

export default function BizLogin(p: Props) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [mobile, setMobile] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [demo, setDemo] = useState<string | null>(null);
  const [sentAt, setSentAt] = useState(0);

  const send = useCallback(async (m: string) => {
    setErr(null);
    setBusy(true);
    try {
      const r = await p.send(m);
      setDemo(r.devCode ?? null);
      setSentAt(Date.now());
      setStep("otp");
      return true;
    } catch (e) {
      setErr((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, [p]);

  const ok = validMobile(mobile);
  const canSend = ok && p.ready !== false && !busy;

  return (
    <div className="tsbl">
      <div className="tsbl-shell">
        <div className="tsbl-visual">
          <svg className="tsbl-route" viewBox="0 0 400 260" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-10 230 C 90 120, 220 210, 300 90 S 420 20, 430 10" fill="none" stroke="#9FB4FF" strokeWidth="1.6" strokeDasharray="3 7" />
            <circle cx="300" cy="90" r="3.5" fill="#fff" />
            <circle cx="60" cy="178" r="3" fill="#9FB4FF" />
          </svg>
          <div className="tsbl-brand"><BrandMark /><b>TravelSure</b><span>Business</span></div>
          <h1>{p.title}</h1>
          <p>{p.text}</p>
          <div className="tsbl-perks">
            {p.perks.map((t) => <div key={t}><i><Tick /></i>{t}</div>)}
          </div>
        </div>

        <main className="tsbl-sheet">
          <div className="tsbl-inner">
            {step === "phone" ? (
              <div className="tsbl-step">
                {p.top}
                <h2 className="tsbl-h">{p.heading}</h2>
                <p className="tsbl-sub">{p.sub}</p>
                <MobileField value={mobile} onChange={(d) => { setMobile(d); setErr(null); }} onEnter={() => canSend && send(mobile)} ok={ok} />
                {err && <div className="tsbl-err" role="alert">{err}</div>}
                <button className="tsbl-btn" disabled={!canSend} onClick={() => send(mobile)}>
                  {busy ? "שולחים…" : "שלחו לי קוד ב-SMS"}
                  {!busy && (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 18l-6-6 6-6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  )}
                </button>
                {p.extra?.({ sendAs: (m) => { const d = normMobile(m); setMobile(d); send(d); }, busy })}
                <div className="tsbl-trust">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 10V8a6 6 0 0 1 12 0v2M5 10h14v10H5z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
                  בלי סיסמה. רק קוד חד-פעמי לנייד.
                </div>
              </div>
            ) : (
              <CodeStep
                mobile={mobile}
                demo={demo}
                demoWord={p.demoWord}
                sentAt={sentAt}
                verify={(c) => p.verify(mobile, c)}
                onIn={p.onIn}
                resend={() => send(mobile)}
                change={() => { setStep("phone"); setDemo(null); setErr(null); }}
                sendErr={err}
              />
            )}
          </div>
          <div className="tsbl-foot">הביטוח: הראל חברה לביטוח · השירות: אופיר ושות׳ סוכנות לביטוח</div>
        </main>
      </div>
    </div>
  );
}

/** One big Israeli mobile: +972 prefix, digits group by themselves (052-444-4244), green ✓ when valid. */
function MobileField({ value, onChange, onEnter, ok }: { value: string; onChange: (d: string) => void; onEnter: () => void; ok: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null); // digits before the caret, restored after the value is re-formatted
  const shown = fmtMobile(value);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || caret.current == null || document.activeElement !== el) return;
    let n = caret.current, i = 0;
    while (i < shown.length && n > 0) { if (/\d/.test(shown[i])) n--; i++; }
    el.setSelectionRange(i, i);
    caret.current = null;
  }, [shown]);

  return (
    <label className="tsbl-mob" htmlFor="tsbl-mobile">
      <span className="cc"><span className="flag" aria-hidden="true"><i /></span>+972</span>
      <input
        id="tsbl-mobile"
        ref={ref}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="050-000-0000"
        aria-label="מספר נייד"
        value={shown}
        onChange={(e) => {
          const el = e.target;
          const pos = el.selectionStart ?? el.value.length;
          const before = normMobile(el.value.slice(0, pos)).length;
          const d = normMobile(el.value);
          caret.current = Math.min(before, d.length);
          onChange(d);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") { onEnter(); return; }
          // backspace right after a "-" removes the digit before it (else the dash would come straight back)
          const el = e.currentTarget;
          if (e.key === "Backspace" && el.selectionStart === el.selectionEnd && el.selectionStart && el.value[el.selectionStart - 1] === "-") {
            e.preventDefault();
            const n = digitsOf(el.value.slice(0, el.selectionStart)).length;
            if (n > 0) { caret.current = n - 1; onChange(value.slice(0, n - 1) + value.slice(n)); }
          }
        }}
      />
      <span className={"ok" + (ok ? " show" : "")} aria-hidden="true"><Tick /></span>
      {ok && <span className="tsbl-sr">המספר תקין</span>}
    </label>
  );
}

/** 6 circles over one real input (one-time-code: iPhone / Android offer the SMS code above the keyboard; paste fills all six). */
function CodeStep({ mobile, demo, demoWord, sentAt, verify, onIn, resend, change, sendErr }: {
  mobile: string; demo: string | null; demoWord: string; sentAt: number;
  verify: (code: string) => Promise<string>; onIn: (t: string) => void; resend: () => Promise<boolean>; change: () => void; sendErr: string | null;
}) {
  const [code, setCode] = useState("");
  const [phase, setPhase] = useState<"idle" | "checking" | "good" | "bad">("idle");
  const [msg, setMsg] = useState<string>("");
  const [msgBad, setMsgBad] = useState(false); // the last message was an error - stays red after the circles clear
  const [left, setLeft] = useState(30);
  const ref = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const t = window.setTimeout(() => ref.current?.focus({ preventScroll: true }), 60);
    const all = timers.current;
    return () => { window.clearTimeout(t); all.forEach((x) => window.clearTimeout(x)); };
  }, []);

  // "קוד חדש" opens 30 s after the code was sent
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, 30 - Math.floor((Date.now() - sentAt) / 1000)));
    tick();
    const h = window.setInterval(tick, 1000);
    return () => window.clearInterval(h);
  }, [sentAt]);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const check = async (v: string) => {
    setPhase("checking");
    setMsg("בודקים…");
    setMsgBad(false);
    try {
      const token = await verify(v);
      setPhase("good");
      setMsg("מעולה!");
      later(() => onIn(token), reduced() ? 150 : 650);
    } catch (e) {
      setPhase("bad");
      setMsg((e as Error).message || "הקוד לא נכון. נסו שוב");
      setMsgBad(true);
      later(() => {
        setPhase("idle");
        setCode("");
        ref.current?.focus({ preventScroll: true });
      }, reduced() ? 300 : 700);
    }
  };

  const onType = (raw: string) => {
    if (phase === "checking" || phase === "good") return;
    const v = digitsOf(raw).slice(0, 6);
    setCode(v);
    if (phase === "bad") setPhase("idle");
    if (v.length > 0 && v.length < 6 && msg && phase !== "bad") { setMsg(""); setMsgBad(false); }
    if (v.length === 6) check(v);
  };

  const fillDemo = () => {
    if (!demo) return;
    if (reduced()) { onType(demo); return; }
    let i = 0;
    const step = () => {
      i++;
      setCode(demo.slice(0, i));
      if (i < 6) later(step, 70);
      else check(demo);
    };
    setPhase("idle");
    step();
  };

  const dotCls = (i: number) => {
    if (phase === "good") return "dot good";
    if (phase === "bad") return "dot bad";
    const ch = code[i];
    return "dot" + (ch ? " fill" : "") + (i === code.length && phase === "idle" ? " active" : "");
  };

  return (
    <div className="tsbl-step">
      <h2 className="tsbl-h">הזינו את הקוד</h2>
      <p className="tsbl-sub">
        שלחנו 6 ספרות ל-<b dir="ltr">{fmtMobile(mobile)}</b> · <button type="button" className="tsbl-link" onClick={change}>שינוי</button>
      </p>
      {demo && (
        <button type="button" className="tsbl-demo" onClick={fillDemo}>
          {demoWord}: לא נשלח SMS. הקוד הוא <b dir="ltr">{demo}</b> · <u>מלאו בשבילי</u>
        </button>
      )}
      <div className={"tsbl-otp" + (phase === "bad" ? " shake" : "")} onClick={() => ref.current?.focus()}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className={dotCls(i)} aria-hidden="true">{phase === "bad" ? "" : code[i] ?? ""}</div>
        ))}
        <input
          ref={ref}
          id="tsbl-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          aria-label="קוד אימות בן 6 ספרות"
          aria-describedby="tsbl-msg"
          readOnly={phase === "checking" || phase === "good"}
          onChange={(e) => onType(e.target.value)}
          onPaste={(e) => {
            const v = digitsOf(e.clipboardData.getData("text")).slice(0, 6);
            if (v) { e.preventDefault(); onType(v); }
          }}
        />
      </div>
      <div id="tsbl-msg" className={"tsbl-msg" + (phase === "bad" || (phase === "idle" && (msgBad || (!!sendErr && !msg))) ? " bad" : phase === "good" ? " good" : "")} role="status" aria-live="polite">
        {msg || sendErr || ""}
      </div>
      <div className="tsbl-resend">
        {left > 0 ? (
          <>קוד חדש בעוד 0:{String(left).padStart(2, "0")}</>
        ) : (
          <>לא הגיע? <button type="button" className="tsbl-link" onClick={async () => { setMsg(""); setMsgBad(false); setCode(""); setPhase("idle"); if (await resend()) { setMsg("שלחנו קוד חדש"); ref.current?.focus({ preventScroll: true }); } }}>שלחו קוד חדש</button></>
        )}
      </div>
    </div>
  );
}
