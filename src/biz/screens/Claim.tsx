import { DateField } from "@/components/DateField";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { biz, type Claim, type Trip } from "../api";
import { useBiz } from "../BizApp";
import { CLAIM_TYPES, Icon, SIGN, TopBar, claimLabel, ddmm, money, todayIso } from "../ui";
import { loadIsraeliBanksData, type IsraeliBank } from "@/lib/israeliBanks";

export default function ClaimFlow() {
  const { me, reload } = useBiz();
  const [params] = useSearchParams();
  const [step, setStep] = useState(params.get("type") ? 2 : 1);
  const [type, setType] = useState(params.get("type") ?? "medical");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripId, setTripId] = useState<number | "">("");
  const [files, setFiles] = useState<File[]>([]);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [desc, setDesc] = useState("");
  const [eventDate, setEventDate] = useState(todayIso());
  const [acct, setAcct] = useState<"mine" | "other">(me.user.refundAccount ? "mine" : "other");
  const [banks, setBanks] = useState<IsraeliBank[]>([]);
  const [bank, setBank] = useState("");
  const [branch, setBranch] = useState("");
  const [account, setAccount] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<Claim | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    biz.get<Trip[]>("/trips").then((l) => {
      const ok = l.filter((t) => t.status !== "cancelled" && t.fromDate.slice(0, 10) <= todayIso()).sort((a, b) => b.fromDate.localeCompare(a.fromDate));
      setTrips(ok);
      if (ok[0]) setTripId(ok[0].id);
    }).catch(() => undefined);
    loadIsraeliBanksData().then((d) => setBanks(d.banks)).catch(() => undefined);
  }, []);

  const trip = trips.find((t) => t.id === tripId);
  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      const refund = acct === "mine" ? "" : `בנק ${bank} · סניף ${branch} · חשבון ${account}`;
      const c = await biz.post<Claim>("/claims", {
        tripId: tripId === "" ? null : tripId, type, description: desc, eventDate, amount: amount ? Number(amount) : null, currency, refundAccount: refund,
      });
      for (const f of files) await biz.upload(`/claims/${c.id}/files`, f);
      setDone(c);
      if (acct === "other") reload();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const labels = ["מה קרה", "קבלות", "לאן להעביר"];
  return (
    <>
      <TopBar title="תביעה או החזר" />
      <div className="tsb-scroll" style={{ paddingTop: 8 }}>
        <div className="tsb-steps" aria-hidden="true">
          {labels.map((l, i) => <div key={l} className={done || i + 1 <= step ? "on" : ""}>{l}</div>)}
        </div>

        {!done && step === 1 && (
          <>
            <div className="tsb-card" style={{ flexDirection: "row", alignItems: "center" }}>
              <Icon n="plane" c="#1D3FBF" />
              <label htmlFor="ctrip" className="tsb-grow" style={{ fontSize: 14 }}>הנסיעה:</label>
              <select id="ctrip" className="tsb-chip" value={String(tripId)} onChange={(e) => setTripId(e.target.value ? Number(e.target.value) : "")}>
                <option value="">בלי נסיעה</option>
                {trips.map((t) => <option key={t.id} value={t.id}>{t.destination.split(",")[0]} · {ddmm(t.fromDate)}–{ddmm(t.toDate)}</option>)}
              </select>
            </div>
            <h2 className="tsb-h">מה קרה?</h2>
            <div className="tsb-actions" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
              {CLAIM_TYPES.map((t) => (
                <a key={t.id} href="#" onClick={(e) => { e.preventDefault(); setType(t.id); setStep(2); }}>
                  <div className="tsb-ico"><Icon n={t.icon} /></div>{t.label}
                </a>
              ))}
            </div>
          </>
        )}

        {!done && step === 2 && (
          <>
            <h2 className="tsb-h">{claimLabel(type)}: הקבלות והמסמכים</h2>
            <input ref={fileRef} type="file" accept="image/*,application/pdf" multiple hidden onChange={(e) => setFiles((f) => [...f, ...Array.from(e.target.files ?? [])].slice(0, 20))} />
            <button className="tsb-card" style={{ alignItems: "center", cursor: "pointer", borderStyle: "dashed" }} onClick={() => fileRef.current?.click()}>
              <div className="tsb-ico lg"><Icon n="camera" s={24} /></div>
              <div style={{ fontWeight: 600, color: "var(--navy)" }}>צילום קבלה או מסמך</div>
              <div className="tsb-sub">או בחירה מהגלריה / מקובץ</div>
            </button>
            {files.map((f, i) => (
              <div key={i} className="tsb-list-item">
                <div className="tsb-ico"><Icon n="doc" /></div>
                <div className="tsb-grow"><div className="t" style={{ overflowWrap: "anywhere" }}>{f.name}</div><div className="tsb-sub">{Math.round(f.size / 1024)} KB</div></div>
                <button className="tsb-iconbtn" aria-label="הסרה" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))}><Icon n="trash" s={18} /></button>
              </div>
            ))}
            <div className="tsb-row" style={{ gap: 10 }}>
              <div className="tsb-field tsb-grow">
                <label htmlFor="amount">סכום לתביעה</label>
                <input id="amount" className="tsb-input ltr" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0" />
              </div>
              <div className="tsb-field" style={{ width: 120 }}>
                <label htmlFor="ccur">מטבע</label>
                <select id="ccur" className="tsb-input" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {["USD", "EUR", "GBP", "ILS"].map((c) => <option key={c} value={c}>{SIGN[c]} {c}</option>)}
                </select>
              </div>
            </div>
            <div className="tsb-field">
              <label htmlFor="cdate">מתי זה קרה?</label>
              <DateField id="cdate" className="tsb-input" max={todayIso()} value={eventDate} onChange={(val) => setEventDate(val)} />
            </div>
            <div className="tsb-field">
              <label htmlFor="cdesc">מה קרה, בכמה מילים</label>
              <textarea id="cdesc" className="tsb-input" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="למשל: המזוודה הגיעה אחרי יומיים, קניתי בגדים ותרופות" />
            </div>
            <button className="tsb-btn" onClick={() => setStep(3)}>המשך</button>
            <button className="tsb-btn ghost sm" onClick={() => setStep(1)}>חזרה</button>
          </>
        )}

        {!done && step === 3 && (
          <>
            <h2 className="tsb-h">לאן להעביר את הכסף?</h2>
            {me.user.refundAccount && (
              <button className="tsb-list-item" style={acct === "mine" ? { borderColor: "var(--navy)" } : undefined} onClick={() => setAcct("mine")} aria-pressed={acct === "mine"}>
                <span className="tsb-check" style={{ background: acct === "mine" ? "var(--navy)" : "var(--line2)" }} />
                <div className="tsb-grow"><div className="t">חשבון הבנק שלי</div><div className="tsb-sub" dir="ltr" style={{ textAlign: "right" }}>{me.user.refundAccount}</div></div>
              </button>
            )}
            <button className="tsb-list-item" style={acct === "other" ? { borderColor: "var(--navy)" } : undefined} onClick={() => setAcct("other")} aria-pressed={acct === "other"}>
              <span className="tsb-check" style={{ background: acct === "other" ? "var(--navy)" : "var(--line2)" }} />
              <div className="tsb-grow"><div className="t">{me.user.refundAccount ? "חשבון אחר" : "חשבון בנק להחזר"}</div><div className="tsb-sub">מזינים פעם אחת, נשמר לפעם הבאה</div></div>
            </button>
            {acct === "other" && (
              <div className="tsb-card">
                <div className="tsb-field">
                  <label htmlFor="bank">בנק</label>
                  <select id="bank" className="tsb-input" value={bank} onChange={(e) => setBank(e.target.value)}>
                    <option value="">בחרו בנק</option>
                    {banks.map((b) => <option key={b.code} value={b.code}>{b.code} · {b.name}</option>)}
                  </select>
                </div>
                <div className="tsb-row" style={{ gap: 10 }}>
                  <div className="tsb-field" style={{ width: 110 }}>
                    <label htmlFor="branch">סניף</label>
                    <input id="branch" className="tsb-input ltr" inputMode="numeric" value={branch} onChange={(e) => setBranch(e.target.value.replace(/\D/g, "").slice(0, 4))} />
                  </div>
                  <div className="tsb-field tsb-grow">
                    <label htmlFor="account">מספר חשבון</label>
                    <input id="account" className="tsb-input ltr" inputMode="numeric" value={account} onChange={(e) => setAccount(e.target.value.replace(/\D/g, "").slice(0, 12))} />
                  </div>
                </div>
              </div>
            )}
            <div className="tsb-note"><Icon n="shield" /><div>התביעה מגיעה אלינו עם כל המסמכים. אנחנו מגישים אותה להראל, עוקבים בשבילך ומעדכנים בכל שלב.</div></div>
            {err && <div className="tsb-err" role="alert">{err}</div>}
            <button className="tsb-btn" disabled={busy || (acct === "other" && (!bank || !branch || account.length < 4))} onClick={submit}>{busy ? "שולחים…" : "שליחת התביעה"}</button>
            <button className="tsb-btn ghost sm" onClick={() => setStep(2)}>חזרה</button>
          </>
        )}

        {done && (
          <>
            <div className="tsb-card lg" style={{ alignItems: "center", textAlign: "center" }}>
              <div className="tsb-ico lg"><Icon n="check" s={26} w={2.6} /></div>
              <div className="rk" style={{ fontWeight: 700, fontSize: 22, color: "var(--navy)" }}>התביעה נשלחה</div>
              <div className="tsb-sub">{claimLabel(done.type)}{done.amount ? " · " + money(done.amount, done.currency) : ""} · מספר {done.id}{trip ? " · " + trip.destination.split(",")[0] : ""}</div>
            </div>
            <div className="tsb-card lg">
              <div className="tsb-timeline">
                {[
                  { l: "התביעה נשלחה", w: "עכשיו", s: "done" },
                  { l: files.length ? `${files.length} מסמכים התקבלו` : "מסמכים", w: files.length ? "עכשיו" : "אפשר לשלוח גם בוואטסאפ", s: files.length ? "done" : "" },
                  { l: "בבדיקה אצל הראל", w: "נעדכן כשמגישים", s: "now" },
                  { l: "הכסף הועבר", w: "נעדכן בהודעה", s: "" },
                ].map((e, i, a) => (
                  <div className="s" key={e.l}>
                    <div className="rail"><div className={"dot " + e.s} />{i < a.length - 1 && <div className="line" />}</div>
                    <div className="txt"><div style={{ fontWeight: 600, color: "var(--navy)" }}>{e.l}</div><div className="tsb-sub">{e.w}</div></div>
                  </div>
                ))}
              </div>
            </div>
            <Link className="tsb-btn" to="/biz">חזרה לבית</Link>
          </>
        )}
      </div>
    </>
  );
}
