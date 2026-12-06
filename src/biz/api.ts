// TravelSure Business - client for the Olamit mobile API (api/biz).
// Sign-in = mobile + SMS code; the session token lives in localStorage and goes in X-Biz-Token.

const BASE = (import.meta.env.VITE_BIZ_API_BASE as string | undefined) || "https://mobile.ophirins.co.il/api/biz";
const KEY = "tsb_token";
const MKEY = "tsb_mtoken";
const AKEY = "tsb_atoken"; // agency portal - its own session, never mixed with an employee's

export type Scope = "app" | "manage" | "agency";
const keyOf = (scope: Scope) => (scope === "app" ? KEY : scope === "agency" ? AKEY : MKEY);

export function getToken(scope: Scope = "app"): string | null {
  try {
    return localStorage.getItem(keyOf(scope));
  } catch {
    return null;
  }
}
export function setToken(t: string | null, scope: Scope = "app") {
  try {
    const k = keyOf(scope);
    if (t) localStorage.setItem(k, t);
    else localStorage.removeItem(k);
  } catch {
    /* private mode */
  }
}

export class BizError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function req<T>(method: string, path: string, body?: unknown, scope: Scope = "app"): Promise<T> {
  const headers: Record<string, string> = {};
  const t = getToken(scope);
  if (t) headers["X-Biz-Token"] = t;
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  let res: Response;
  try {
    res = await fetch(BASE + path, { method, headers, body: payload });
  } catch {
    throw new BizError("אין חיבור לאינטרנט כרגע. נסו שוב", 0);
  }
  if (res.status === 401) {
    setToken(null, scope);
    window.dispatchEvent(new CustomEvent("tsb-logout", { detail: scope }));
  }
  const ct = res.headers.get("content-type") || "";
  if (!res.ok) {
    let msg = "משהו השתבש. נסו שוב בעוד רגע";
    if (ct.includes("json")) {
      try {
        const j = await res.json();
        if (j?.error) msg = j.error;
      } catch {
        /* keep default */
      }
    }
    throw new BizError(msg, res.status);
  }
  if (ct.includes("json")) return (await res.json()) as T;
  return (await res.blob()) as unknown as T;
}

export const biz = {
  get: <T,>(p: string, scope: Scope = "app") => req<T>("GET", p, undefined, scope),
  post: <T,>(p: string, b?: unknown, scope: Scope = "app") => req<T>("POST", p, b ?? {}, scope),
  put: <T,>(p: string, b?: unknown, scope: Scope = "app") => req<T>("PUT", p, b ?? {}, scope),
  del: <T,>(p: string, scope: Scope = "app") => req<T>("DELETE", p, undefined, scope),
  upload: <T,>(p: string, file: File, scope: Scope = "app") => {
    const fd = new FormData();
    fd.append("file", file, file.name);
    return req<T>("POST", p, fd, scope);
  },
  blob: (p: string, scope: Scope = "app") => req<Blob>("GET", p, undefined, scope),
};

// ---------- agency portal shapes ----------
export type AgencyMe = {
  user: { id: number; firstName: string; lastName?: string; name: string; mobile: string };
  agency: { id: number; name: string; agentCode?: number; isDemo: boolean };
  support: { phone: string; whatsapp: string; manager?: string };
};
export type AgencyCompany = {
  id: number; name: string; nameEn?: string | null; code: string; slug: string; link: string; model: "annual" | "perTrip"; insurer: string;
  policyNo?: string; policyTo?: string; policyActive: boolean; awaitingPolicy: boolean; tripPriceUsd?: number;
  employees: number; joined: number; tripsMonth: number; abroadNow: number; isDemo: boolean;
  /** Each trip is its own Harel policy (no annual policy) - sent by the API from 2026-12-06 on. */
  harel?: boolean;
  managerName?: string; managerMobile?: string;
};
export type AgencyOverview = {
  month: string;
  companies: AgencyCompany[];
  totals: { companies: number; employees: number; tripsMonth: number; abroadNow: number; pending: number };
  recent: { id: number; company: string; employee: string; destination: string; fromDate: string; toDate: string; status: string; coverage: string; createdAt: string }[];
};
export type AgencyEmployee = { id: number; name: string; department?: string; mobile: string; passportExpiry?: string; status: string; isManager: boolean };

// ---------- shapes ----------
export type Company = {
  id: number; name: string; nameEn?: string; code: string; slug: string; model: "annual" | "perTrip"; insurer: string;
  policyNo?: string; policyFrom?: string; policyTo?: string; policyActive: boolean;
  employeeDiscountPct?: number; tripPriceUsd?: number; annualPremiumUsd?: number;
  contactName?: string; contactMobile?: string; contactEmail?: string;
  support: { phone: string; whatsapp: string; manager?: string };
  isDemo?: boolean;
  /** Each work trip becomes its own Harel policy (collective set by the office). */
  harel?: boolean;
};
export type Trip = {
  id: number; userId: number; employee?: string; department?: string; destination: string; fromDate: string; toDate: string;
  days: number; flightNo?: string; purpose: "work" | "bleisure" | "private"; coverage: "annual" | "perTrip" | "private";
  status: "pending" | "insured" | "cancelled"; phase: "upcoming" | "now" | "past" | "cancelled"; policyNo?: string;
  priceUsd?: number; familyCount: number; extended: boolean; createdBy: string; notes?: string; createdAt: string;
  /** The office already sent it to Harel for issuing. */
  harelSent?: boolean;
};
export type Expense = {
  id: number; userId: number; employee?: string; department?: string; tripId?: number; trip?: string; expenseDate: string;
  category: string; description?: string; amount: number; currency: string; rate?: number; rateDate?: string; amountIls?: number;
  status: "draft" | "submitted" | "approved" | "returned" | "paid"; managerNote?: string; files: number; flag?: string; createdAt: string;
};
export type Claim = {
  id: number; tripId?: number; type: string; description?: string; amount?: number; currency?: string; refundAccount?: string;
  status: string; insurerClaimNo?: string; files: number; createdAt: string; updatedAt: string;
};
export type Me = {
  user: {
    id: number; firstName: string; lastName?: string; englishName?: string; name: string; mobile: string; email?: string; department?: string;
    isManager: boolean; passportExpiry?: string; refundAccount?: string; notifyTrips: boolean; notifyExpenses: boolean;
    personId?: string; birthDate?: string; gender?: "M" | "F"; engFirstName?: string; engLastName?: string;
  };
  /** What the Harel policy still needs from me (Hebrew labels); empty when complete or not relevant. */
  policyMissing?: string[];
  company: Company;
  family: { id: number; name: string; relation: "spouse" | "child"; birthDate?: string; active: boolean }[];
};
export type Quote = { coverage: string; status: string; days: number; covered: boolean; priceUsd?: number; message: string };
