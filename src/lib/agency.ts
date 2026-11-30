import { useEffect, useState } from "react";
import { fetchShatapName } from "@/lib/purchase/harel";

/**
 * Which travel agency a request came through (Rani 2026-11-30: most customers come from our agencies and the office could not
 * tell which one). Each agency gets the form link with its partner number - the same `aff` it already has in its purchase link:
 *   travelsure.co.il/tourists?aff=1810 · /foreigners?aff=1810 · /annual?aff=1810
 * The number is kept in the browser for 30 days, so a customer who opens the link and comes back later still counts for the agency.
 * Without a link the form asks (optional) which agency sent them - free text, because the partner list holds private people's names.
 */
const KEY = "ts_agency_v1";
const DAYS = 30;

export type AgencyInfo = { aff: string; name: string; typed: string };

const cleanAff = (v: string | null | undefined) => String(v ?? "").trim().replace(/[^0-9A-Za-z_-]/g, "").slice(0, 20);

/** The agency number from the link (?aff=, as the purchase link) or from an earlier visit in the last 30 days. */
export function readAgencyAff(): string {
  let aff = "";
  try {
    const p = new URLSearchParams(window.location.search);
    aff = cleanAff(p.get("aff") || p.get("shatapId") || p.get("agent"));
  } catch {
    /* no URL */
  }
  try {
    if (aff) {
      localStorage.setItem(KEY, JSON.stringify({ aff, at: Date.now() }));
      return aff;
    }
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as { aff?: string; at?: number };
      if (saved?.aff && Date.now() - Number(saved.at || 0) < DAYS * 86400000) return cleanAff(saved.aff);
    }
  } catch {
    /* storage blocked: the link still works for this visit */
  }
  return aff;
}

/** The agency of this visit: its number and, once looked up, its name (same lookup as the purchase page). */
export function useAgency() {
  const [aff] = useState(readAgencyAff);
  const [name, setName] = useState("");
  useEffect(() => {
    if (!aff) return;
    const ac = new AbortController();
    fetchShatapName(aff, ac.signal).then((n) => {
      if (!ac.signal.aborted) setName(n);
    });
    return () => ac.abort();
  }, [aff]);
  return { aff, name };
}

/** One line for the office: "שם הסוכנות (1810)", "סוכנות מס' 1810", "לפי הלקוח: …" or "" (none). */
export function agencyLabel(a?: AgencyInfo | null): string {
  if (!a) return "";
  const typed = String(a.typed || "").trim();
  if (a.aff && a.name) return `${a.name} (${a.aff})`;
  if (a.aff) return `סוכנות מס' ${a.aff}`;
  if (typed) return `לפי הלקוח: ${typed}`;
  return "";
}

/** The fields every submit adds to its payload. */
export function agencyPayload(a?: AgencyInfo | null) {
  const label = agencyLabel(a);
  return {
    agency: a ? { aff: a.aff, name: a.name, typed: String(a.typed || "").trim().slice(0, 120) } : null,
    agencyLabel: label,
  };
}
