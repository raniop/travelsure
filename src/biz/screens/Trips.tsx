import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { biz, type Company, type Expense, type Quote, type Trip } from "../api";
import { useBiz } from "../BizApp";
import { DestInput } from "../DestInput";
import { destEnglish } from "../destinations";
import {
  BIZ_COVER, BIZ_COVER_EN, Icon, PRIVATE_TRIPS, PURPOSE, Pill, Sheet, Spinner, TabBar, TopBar, addDays, ddmm, ddmmyyyy, money, todayIso, tripPill, waLink,
} from "../ui";

const COVER = BIZ_COVER;

// ---------------------------------------------------------------- list
export function TripsList() {
  const [list, setList] = useState<Trip[] | null>(null);
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  useEffect(() => {
    biz.get<Trip[]>("/trips").then(setList).catch(() => setList([]));
  }, []);
  const shown = (list ?? []).filter((t) => (tab === "upcoming" ? t.phase === "now" || t.phase === "upcoming" : t.phase === "past" || t.phase === "cancelled"));
  if (tab === "upcoming") shown.sort((a, b) => a.fromDate.localeCompare(b.fromDate));
  return (
    <>
      <TopBar title="הנסיעות שלי" right={<Link to="/biz/new-trip" className="tsb-iconbtn" aria-label="נסיעה חדשה"><Icon n="plus" s={20} /></Link>} />
      <div className="tsb-scroll">
        <div className="tsb-tabs" role="group" aria-label="סינון">
          <button aria-pressed={tab === "upcoming"} onClick={() => setTab("upcoming")}>עכשיו ובקרוב</button>
          <button aria-pressed={tab === "past"} onClick={() => setTab("past")}>היו</button>
        </div>
        {!list && <Spinner />}
        {list && shown.length === 0 && (
          <div className="tsb-card" style={{ alignItems: "center", textAlign: "center" }}>
            <div className="tsb-sub">{tab === "upcoming" ? "אין נסיעות רשומות." : "עוד אין נסיעות שהסתיימו."}</div>
            {tab === "upcoming" && <Link className="tsb-btn sm" to="/biz/new-trip">רישום נסיעה חדשה</Link>}
          </div>
        )}
        {shown.map((t) => {
          const p = tripPill(t);
          return (
            <Link key={t.id} to={`/biz/trip/${t.id}`} className="tsb-list-item">
              <div className="tsb-ico blue"><Icon n="plane" w={1.8} /></div>
              <div className="tsb-grow">
                <div className="t">{t.destination}</div>
                <div className="tsb-sub">{ddmm(t.fromDate)} – {ddmmyyyy(t.toDate)} · {t.days} ימים · {PURPOSE[t.purpose]}</div>
              </div>
              <Pill tone={p.tone}>{p.label}</Pill>
            </Link>
          );
        })}
      </div>
      <TabBar />
    </>
  );
}

// ---------------------------------------------------------------- trip page
export function TripPage() {
  const { id } = useParams();
  const { me, toast } = useBiz();
  const nav = useNavigate();
  const [d, setD] = useState<{ trip: Trip; expenses: Expense[]; company: Company } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [extend, setExtend] = useState(false);
  const [newTo, setNewTo] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => biz.get<{ trip: Trip; expenses: Expense[]; company: Company }>(`/trips/${id}`).then(setD).catch((e) => setErr(e.message));
  useEffect(() => {
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return (<><TopBar title="הנסיעה שלי" back="/biz/trips" /><div className="tsb-scroll"><div className="tsb-err">{err}</div></div><TabBar /></>);
  if (!d) return (<><TopBar title="הנסיעה שלי" back="/biz/trips" /><Spinner /><TabBar /></>);
  const t = d.trip;
  const p = tripPill(t);
  const wa = me.company.support.whatsapp;
  const spent = d.expenses.reduce((s, e) => s + (e.amountIls ?? 0), 0);

  const doExtend = async () => {
    setBusy(true);
    try {
      const r = await biz.post<{ trip: Trip; quote: Quote }>(`/trips/${t.id}/extend`, { toDate: newTo });
      setExtend(false);
      toast(r.quote.covered ? "הנסיעה הוארכה והביטוח מעודכן" : r.quote.message);
      load();
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const cancel = async () => {
    if (!window.confirm("לבטל את הנסיעה?")) return;
    try {
      await biz.post(`/trips/${t.id}/cancel`);
      toast("הנסיעה בוטלה");
      nav("/biz/trips");
    } catch (e) {
      toast((e as Error).message);
    }
  };

  return (
    <>
      <TopBar title="הנסיעה שלי" back="/biz/trips" />
      <div className="tsb-scroll" style={{ paddingTop: 8 }}>
        <div className="tsb-card lg">
          <div className="tsb-row" style={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <div className="rk" style={{ fontWeight: 700, fontSize: 22, color: "var(--navy)" }}>{t.destination}</div>
              <div style={{ fontSize: 14, color: "var(--muted)" }}>{ddmm(t.fromDate)} – {ddmmyyyy(t.toDate)} · {t.days} ימים · {PURPOSE[t.purpose]}</div>
            </div>
            <Pill tone={p.tone}>{p.label}</Pill>
          </div>
          <div className="tsb-flight">
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <div className="big">TLV</div>
              <div className="tsb-sub">יציאה · {ddmm(t.fromDate)}</div>
            </div>
            <div className="mid">
              <div>{t.flightNo || "טיסה"}</div>
              <i />
              <div style={{ fontWeight: 700, color: "var(--navy)" }}>{t.days} ימים</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "flex-end" }}>
              <div className="big" style={{ fontSize: 16 }}>{t.destination.split(",")[0]}</div>
              <div className="tsb-sub">חזרה · {ddmm(t.toDate)}</div>
            </div>
          </div>
          {t.status === "pending" && t.coverage !== "private" && (
            <div className="tsb-note orange"><Icon n="clock" /><div>הנסיעה התקבלה. {me.company.harel ? "מספר הפוליסה ואישור הביטוח באנגלית יופיעו כאן ויישלחו אליך ב-SMS, בדרך כלל עד יום עסקים." : "אישור הביטוח יופיע כאן."}</div></div>
          )}
          {t.coverage === "private" && (
            <div className="tsb-note"><Icon n="user" /><div>נסיעה פרטית.{PRIVATE_TRIPS ? " בני משפחה מבטחים במחיר עובדים דרך מסך \"פרטי\"." : ""}</div></div>
          )}
          {t.policyNo && <div className="tsb-sub">פוליסה: <b dir="ltr">{t.policyNo}</b> · {d.company.insurer}</div>}
        </div>

        {(t.phase === "upcoming" || t.phase === "now") && (
          <div className="tsb-note" style={{ flexDirection: "column", borderRadius: 20, padding: "14px 16px", gap: 10 }}>
            <div className="tsb-row" style={{ alignItems: "flex-start", gap: 12 }}>
              <Icon n="lounge" s={24} c="#1D3FBF" />
              <div style={{ fontSize: 15 }}><b>הטיסה מתעכבת או בוטלה?</b> כתבו לנו ונטפל: טיסה חלופית, מלון ופיצוי לפי הכיסוי. שמרו את אישור העיכוב מחברת התעופה.</div>
            </div>
            <a className="tsb-btn blue-o sm" href={waLink(wa, `שלום, אני ${me.user.name} מ${me.company.name}. הטיסה שלי ${t.flightNo || ""} ל${t.destination} מתעכבת.`)} target="_blank" rel="noreferrer">כתבו לנו בוואטסאפ</a>
          </div>
        )}

        <div className="tsb-card lg" style={{ gap: 10 }}>
          <h2 className="tsb-h">מה מכוסה בנסיעה הזאת</h2>
          {COVER.map((c) => (
            <div key={c} className="tsb-row" style={{ fontSize: 14 }}>
              <span className="tsb-check"><Icon n="check" s={14} w={3} c="#007A35" /></span>{c}
            </div>
          ))}
          <div className="tsb-sub">הכיסוי המלא לפי תנאי הפוליסה של {d.company.insurer}.</div>
        </div>

        {d.expenses.length > 0 && (
          <Link to="/biz/expenses" className="tsb-list-item">
            <div className="tsb-ico"><Icon n="receipt" /></div>
            <div className="tsb-grow"><div className="t">הוצאות בנסיעה</div><div className="tsb-sub">{d.expenses.length} קבלות · {money(spent, "ILS")}</div></div>
            <Icon n="next" s={18} c="#46557A" />
          </Link>
        )}

        <div className="tsb-row" style={{ gap: 8 }}>
          {/* the English confirmation only once the policy exists (Rani 2026-12-06) */}
          {t.status === "insured" && t.coverage !== "private" && (
            <Link className="tsb-btn" style={{ flex: 1, height: 48, fontSize: 14 }} to={`/biz/certificate/${t.id}`}><Icon n="download" s={18} c="#fff" />אישור ביטוח באנגלית</Link>
          )}
          {t.status !== "cancelled" && t.phase !== "past" && (
            <button className="tsb-btn ghost" style={{ width: t.status === "insured" ? "auto" : undefined, flex: t.status === "insured" ? undefined : 1, height: 48, fontSize: 14 }} onClick={() => { setNewTo(addDays(t.toDate, 1)); setExtend(true); }}>הארכת נסיעה</button>
          )}
        </div>
        {t.phase === "upcoming" && t.status !== "cancelled" && (
          <button className="tsb-btn ghost sm" style={{ color: "var(--red)" }} onClick={cancel}>ביטול הנסיעה</button>
        )}
      </div>
      {extend && (
        <Sheet onClose={() => setExtend(false)} label="הארכת נסיעה">
          <h2 className="tsb-h">הארכת נסיעה</h2>
          <div className="tsb-field">
            <label htmlFor="newTo">תאריך חזרה חדש</label>
            <input id="newTo" type="date" className="tsb-input" min={addDays(t.toDate, 1)} value={newTo} onChange={(e) => setNewTo(e.target.value)} />
          </div>
          <button className="tsb-btn" disabled={busy || !newTo} onClick={doExtend}>{busy ? "שומרים…" : "עדכון הביטוח"}</button>
        </Sheet>
      )}
      <TabBar />
    </>
  );
}

// ---------------------------------------------------------------- new trip
export function NewTrip() {
  const { me, toast, reload } = useBiz();
  const nav = useNavigate();
  const [dest, setDest] = useState("");
  const [from, setFrom] = useState(addDays(todayIso(), 7));
  const [to, setTo] = useState(addDays(todayIso(), 11));
  const [flight, setFlight] = useState("");
  const [purpose, setPurpose] = useState<"work" | "bleisure" | "private">("work");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    biz.get<Trip[]>("/trips").then((l) => setRecent([...new Set(l.map((t) => t.destination))].slice(0, 3))).catch(() => undefined);
  }, []);

  const valid = dest.trim().length >= 2 && from && to && to >= from;
  useEffect(() => {
    if (!from || !to || to < from) { setQuote(null); return; }
    const h = setTimeout(() => {
      biz.post<Quote>("/trips/quote", { destination: dest || "-", fromDate: from, toDate: to, purpose }).then(setQuote).catch(() => setQuote(null));
    }, 300);
    return () => clearTimeout(h);
  }, [from, to, purpose]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setErr(null);
    setBusy(true);
    try {
      const r = await biz.post<{ trip: Trip; quote: Quote; missing?: string[] }>("/trips", { destination: dest, fromDate: from, toDate: to, flightNo: flight, purpose });
      if (r.missing?.length) {
        // the Harel policy is issued on the employee's details: ask for what is missing right away
        toast(`הנסיעה נרשמה. כדי להנפיק את הפוליסה חסרים: ${r.missing.join(", ")}`);
        await reload();
        nav("/biz/me?edit=policy", { replace: true });
        return;
      }
      toast(r.quote.covered ? "הנסיעה נרשמה. יש לך ביטוח" : "הנסיעה נרשמה");
      nav(`/biz/trip/${r.trip.id}`, { replace: true });
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  };

  const days = useMemo(() => (from && to && to >= from ? Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1 : 0), [from, to]);

  return (
    <>
      <TopBar title="נסיעה חדשה" />
      <div className="tsb-scroll" style={{ paddingTop: 6 }}>
        <div className="tsb-sub" style={{ marginTop: -8 }}>חצי דקה, ואתם מסודרים</div>
        <div className="tsb-card lg">
          <div className="tsb-field">
            <label htmlFor="dest">לאן?</label>
            <DestInput id="dest" value={dest} onChange={setDest} />
            {recent.length > 0 && (
              <div className="tsb-chips"><span className="tsb-sub">לאחרונה:</span>{recent.map((r) => <button key={r} className="tsb-chip" onClick={() => setDest(r)}>{r.split(",")[0]}</button>)}</div>
            )}
          </div>
          <div className="tsb-row" style={{ gap: 10 }}>
            <div className="tsb-field tsb-grow">
              <label htmlFor="dFrom">יציאה</label>
              <input id="dFrom" type="date" className="tsb-input" min={todayIso()} value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} />
            </div>
            <div className="tsb-field tsb-grow">
              <label htmlFor="dTo">חזרה</label>
              <input id="dTo" type="date" className="tsb-input" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          <div className="tsb-field">
            <label htmlFor="flight">מספר טיסה <span>(לא חובה)</span></label>
            <input id="flight" className="tsb-input ltr" value={flight} onChange={(e) => setFlight(e.target.value.toUpperCase())} placeholder="LY 315" />
          </div>
          <div className="tsb-field">
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--muted)" }}>מטרת הנסיעה</div>
            <div className="tsb-seg" role="group" aria-label="מטרת הנסיעה">
              {(PRIVATE_TRIPS ? (["work", "bleisure", "private"] as const) : (["work", "bleisure"] as const)).map((p) => (
                <button key={p} aria-pressed={purpose === p} onClick={() => setPurpose(p)}>{p === "work" ? "עבודה" : p === "bleisure" ? "עבודה + חופשה" : "פרטית"}</button>
              ))}
            </div>
          </div>
        </div>

        {PRIVATE_TRIPS && (
          <Link to="/biz/me" className="tsb-list-item">
            <div className="tsb-ico blue"><Icon n="users" /></div>
            <div className="tsb-grow"><div className="t">מצטרפים בני משפחה?</div><div className="tsb-sub">ביטוח בשבילם במחיר עובדים, בתשלום פרטי</div></div>
            <Icon n="next" s={18} c="#46557A" />
          </Link>
        )}

        {quote && (
          <div className={"tsb-note " + (quote.covered ? "green" : quote.coverage === "perTrip" ? "" : "orange")}>
            <Icon n={quote.covered ? "shield" : "clock"} />
            <div>
              {me.company.harel && quote.coverage !== "private"
                ? <><b>{purpose === "private" ? "פוליסה אישית בהראל." : "פוליסה אישית בהראל, על חשבון החברה."}</b> {days} ימים. מספר הפוליסה ואישור באנגלית יגיעו לאפליקציה וב-SMS, בדרך כלל עד יום עסקים.</>
                : quote.coverage === "perTrip"
                ? <><b>הפוליסה יוצאת על חשבון החברה.</b> {days} ימים{quote.priceUsd ? ` · ${money(quote.priceUsd, "USD")}` : ""} · מופיע בחשבון החודשי של {me.company.name}.</>
                : quote.covered ? <><b>מכוסה בפוליסה השנתית של החברה.</b> אין מה לשלם, אישור הביטוח באנגלית מוכן מיד.</>
                  : quote.message}
            </div>
          </div>
        )}
        {me.company.harel && (me.policyMissing?.length ?? 0) > 0 && (
          <Link to="/biz/me?edit=policy" className="tsb-note orange" style={{ textDecoration: "none" }}>
            <Icon n="doc" /><div><b>לפני ההנפקה חסרים לנו פרטים שלך:</b> {me.policyMissing!.join(", ")}. אפשר לשמור את הנסיעה ולהשלים מיד אחרי.</div>
          </Link>
        )}
        {err && <div className="tsb-err" role="alert">{err}</div>}
        <button className="tsb-btn" disabled={!valid || busy} onClick={save}>{busy ? "שומרים…" : "שמירת הנסיעה"}</button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- English confirmation
// Only for a policy that exists (Rani 2026-12-06): an insured trip, or the company's own annual policy (old model, not Harel).
// No "Worldwide" and no invented cover: the trip's destination + Harel region, and the same 4 cover lines as the app.
export function Certificate() {
  const { id } = useParams();
  const { me, reload, toast } = useBiz();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [insured, setInsured] = useState<Trip[] | null>(null);   // without an id: the employee's insured trips to choose from
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState(me.user.englishName ?? "");
  const [saving, setSaving] = useState(false);
  const c = me.company;
  const annual = c.model === "annual" && !c.harel && c.policyActive && !!c.policyNo;
  useEffect(() => {
    if (id) biz.get<{ trip: Trip }>(`/trips/${id}`).then((r) => setTrip(r.trip)).catch(() => undefined).finally(() => setLoaded(true));
    else if (!annual)
      biz.get<Trip[]>("/trips")
        .then((l) => setInsured(l.filter((t) => t.status === "insured" && t.coverage !== "private" && (t.phase === "now" || t.phase === "upcoming"))))
        .catch(() => setInsured([]));
  }, [id, annual]);
  const ok = trip ? trip.status === "insured" && trip.coverage !== "private" && (!!trip.policyNo || annual) : annual;
  const place = trip ? destEnglish(trip.destination) : null;

  if (!loaded || (!id && !annual && insured === null))
    return (<><TopBar title="אישור ביטוח באנגלית" back={-1} /><div className="tsb-scroll"><Spinner /></div></>);

  if (!id && !annual && insured && insured.length === 1) return <Navigate to={`/biz/certificate/${insured[0].id}`} replace />;

  if (!ok)
    return (
      <>
        <TopBar title="אישור ביטוח באנגלית" back={-1} />
        <div className="tsb-scroll">
          {!id && insured && insured.length > 1 ? (
            <div className="tsb-card lg">
              <h2 className="tsb-h">לאיזו נסיעה?</h2>
              {insured.map((t) => (
                <Link key={t.id} to={`/biz/certificate/${t.id}`} className="tsb-list-item">
                  <div className="tsb-ico"><Icon n="doc" /></div>
                  <div className="tsb-grow"><div className="t">{t.destination}</div><div className="tsb-sub">{ddmm(t.fromDate)} – {ddmmyyyy(t.toDate)}</div></div>
                  <Icon n="next" s={18} c="#46557A" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="tsb-note orange">
              <Icon n="clock" />
              <div>
                {trip?.status === "cancelled" ? "הנסיעה בוטלה, אין לה אישור ביטוח." : trip ? "האישור יהיה כאן ברגע שהפוליסה של הנסיעה תונפק." + (c.harel ? " נשלח לך גם SMS." : "") : "עוד אין לך נסיעה מבוטחת. האישור יופיע אחרי שהפוליסה של הנסיעה תונפק."}
              </div>
            </div>
          )}
          <Link className="tsb-btn ghost" to={trip ? `/biz/trip/${trip.id}` : "/biz/trips"}>{trip ? "חזרה לנסיעה" : "לנסיעות שלי"}</Link>
        </div>
      </>
    );
  const en = (s?: string) => (s ? new Date(s).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-");
  const saveName = async () => {
    setSaving(true);
    try {
      await biz.put("/me", { englishName: name });
      await reload();
      toast("נשמר");
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!me.user.englishName)
    return (
      <>
        <TopBar title="אישור ביטוח באנגלית" back={-1} />
        <div className="tsb-scroll">
          <div className="tsb-card lg">
            <h2 className="tsb-h">השם שלך באנגלית, כמו בדרכון</h2>
            <input className="tsb-input ltr" dir="ltr" style={{ textAlign: "left" }} value={name} onChange={(e) => setName(e.target.value.toUpperCase())} placeholder="COHEN DANA" />
            <button className="tsb-btn" disabled={saving || name.trim().length < 3} onClick={saveName}>שמירה והפקת האישור</button>
          </div>
        </div>
      </>
    );

  return (
    <>
      <TopBar title="אישור ביטוח באנגלית" back={-1} />
      <div className="tsb-scroll">
        <div className="tsb-cert" dir="ltr" lang="en">
          <h2>Confirmation of Travel Insurance</h2>
          <div style={{ fontSize: 13, color: "#46557A" }}>Issued {en(new Date().toISOString())} by Ophir &amp; Co. Insurance Agency (TravelSure)</div>
          <table>
            <tbody>
              <tr><td>Insured</td><td><b>{me.user.englishName}</b></td></tr>
              <tr><td>Employer</td><td><bdi>{c.nameEn || c.name}</bdi></td></tr>
              <tr><td>Insurer</td><td>Harel Insurance Company Ltd.</td></tr>
              <tr><td>Policy</td><td>{trip?.policyNo || c.policyNo}{annual && !trip?.policyNo ? " (annual group travel policy)" : ""}</td></tr>
              {annual && !trip?.policyNo && <tr><td>Policy period</td><td>{en(c.policyFrom)} – {en(c.policyTo)}</td></tr>}
              {trip && <tr><td>Travel dates</td><td>{en(trip.fromDate)} – {en(trip.toDate)}</td></tr>}
              {trip && <tr><td>Destination</td><td>{place ? `${place.place} (${place.region})` : <bdi>{trip.destination}</bdi>}</td></tr>}
              <tr><td>Main cover</td><td>{BIZ_COVER_EN.map((x) => <div key={x}>{x}</div>)}</td></tr>
              <tr><td>24/7 assistance</td><td dir="ltr">+972-{c.support.phone.replace(/^0/, "").replace(/-/g, "-")}</td></tr>
            </tbody>
          </table>
          <div style={{ fontSize: 12, color: "#46557A" }}>This confirmation is issued by the insurance agency for the insured's convenience. Cover is subject to the policy terms and conditions.</div>
        </div>
        <button className="tsb-btn" onClick={() => window.print()}><Icon n="download" s={18} c="#fff" />שמירה כ-PDF / הדפסה</button>
        <Link className="tsb-btn ghost sm" to="/biz/me">השם באנגלית: {me.user.englishName} · שינוי</Link>
      </div>
    </>
  );
}
