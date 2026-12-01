import { useEffect, useState } from "react";
import { fetchShatapName } from "@/lib/purchase/harel";

/**
 * Which travel agency a request came through (Rani 2026-11-30: most customers come from our agencies and the office could not
 * tell which one). Each agency gets the form links from Olamit ("קישורים לטפסים לסוכנים") with:
 *   aff = its partner number on the site (the same number as its purchase / sales link)
 *   ag  = its agent number in Olamit - for a branch without a site user of its own (e.g. the אופיר טורס branches under 569) the link
 *         carries the main agent's aff + the branch's own ag, so the office still knows the branch.
 *   travelsure.co.il/tourists?aff=1810&ag=1123 · /foreigners?... · /annual?...
 *   An agency that has no site user at all (Rani 2026-12-01: 343 agencies, e.g. איסתא פולין, אמקס) gets ?ag= alone:
 *   travelsure.co.il/tourists?ag=36 -> the office email says "סוכן 36 בעולמית".
 * Both are kept in the browser for 30 days, so a customer who opens the link and comes back later still counts for the agency.
 * Without a link the form asks (optional) which agency sent them - free text, because the partner list holds private people's names.
 */
const KEY = "ts_agency_v1";
const DAYS = 30;

export type AgencyInfo = { aff: string; name: string; typed: string; ag?: string; known?: boolean };

const cleanAff = (v: string | null | undefined) => String(v ?? "").trim().replace(/[^0-9A-Za-z_-]/g, "").slice(0, 20);
const cleanAg = (v: string | null | undefined) => String(v ?? "").replace(/\D/g, "").slice(0, 6);

/** The agency from the link (?aff=, as the purchase link, + ?ag=) or from an earlier visit in the last 30 days. */
export function readAgencyRef(): { aff: string; ag: string } {
  let aff = "";
  let ag = "";
  try {
    const p = new URLSearchParams(window.location.search);
    aff = cleanAff(p.get("aff") || p.get("shatapId"));
    ag = cleanAg(p.get("ag"));
  } catch {
    /* no URL */
  }
  try {
    if (aff || ag) {
      localStorage.setItem(KEY, JSON.stringify({ aff, ag, at: Date.now() }));
      return { aff, ag };
    }
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { aff?: string; ag?: string; at?: number };
      if ((saved?.aff || saved?.ag) && Date.now() - Number(saved.at || 0) < DAYS * 86400000) return { aff: cleanAff(saved.aff), ag: cleanAg(saved.ag) };
    }
  } catch {
    /* storage blocked: the link still works for this visit */
  }
  return { aff, ag };
}

/** The agency of this visit: its numbers and, once looked up, its name (same lookup as the purchase page). */
export function useAgency() {
  const [ref] = useState(readAgencyRef);
  const [name, setName] = useState("");
  useEffect(() => {
    if (!ref.aff) return;
    const ac = new AbortController();
    fetchShatapName(ref.aff, ac.signal).then((n) => {
      if (!ac.signal.aborted) setName(n);
    });
    return () => ac.abort();
  }, [ref.aff]);
  // known = the link (or an earlier visit) named the agency, so the form does not ask the customer
  return { aff: ref.aff, ag: ref.ag, name, known: !!(ref.aff || ref.ag) };
}

/** One line for the office: "שם הסוכנות (1810) · סוכן 242 בעולמית", "סוכנות מס' 1810", "סוכן 36 בעולמית", "לפי הלקוח: …" or "" (none). */
export function agencyLabel(a?: AgencyInfo | null): string {
  if (!a) return "";
  const typed = String(a.typed || "").trim();
  const ag = a.aff && a.ag ? ` · סוכן ${a.ag} בעולמית` : "";
  if (a.aff && a.name) return `${a.name} (${a.aff})${ag}`;
  if (a.aff) return `סוכנות מס' ${a.aff}${ag}`;
  if (a.ag) return `סוכן ${a.ag} בעולמית`;
  if (typed) return `לפי הלקוח: ${typed}`;
  return "";
}

/** The fields every submit adds to its payload. */
export function agencyPayload(a?: AgencyInfo | null) {
  const label = agencyLabel(a);
  return {
    agency: a ? { aff: a.aff, ag: a.ag || "", name: a.name, typed: String(a.typed || "").trim().slice(0, 120) } : null,
    agencyLabel: label,
  };
}
