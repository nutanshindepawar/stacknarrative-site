// State of Hotel Tech Brands 2027: plain-text findings computed at build time from the master Google Sheet data,
// so search engines and AI answer engines can read every key number without running JavaScript.
import fs from "node:fs";
import path from "node:path";

export type HtbCompany = {
  cat: string; subs: string[]; n: number; en: boolean; ai: "headline" | "hero" | "lower" | "none"; aio: number;
  segs: string[]; segsHero: string[]; bens: string[]; lead: string | null; num: number; cust: number;
  btn: string; desc: string; gen: number | null; twin?: number; ai2?: "headline" | "hero" | "lower" | "none";
};
export type HtbData = {
  meta: { generated: string; captured_from: string; captured_to: string; tracked: number; in_scope: number; studied: number; english: number; similarity_n: number };
  labels: { cats: Record<string, string>; subs: Record<string, string>; segs: Record<string, string>; bens: Record<string, string>; leads: Record<string, string> };
  companies: HtbCompany[];
  phrases: { p: string; uses: number; co: number[] }[];
  sim: Record<string, number>;
  sim_avg: number;
};

// ---------- competition analysis: named companies (published by the research system, step 13) ----------
export type HtbCo = {
  name: string; url: string; domain: string; cat: string; read: string;
  title: string; meta: string; headline: string; sub: string; hero: string;
  button: string; buzz: string[]; desc: string; bens: string[]; segs: string[];
};
export type HtbCos = { generated: string; cats: Record<string, string>; companies: HtbCo[] };
export const loadCompanies = (): HtbCos => JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "research", "hotel-tech-brands-companies.json"), "utf8"));
export const HTB_PATH = "/research/state-of-hotel-tech-brands";
export const COMP_PATH = `${HTB_PATH}/competition-analysis`;
export const catSlug = (k: string) => k.replace(/_/g, "-");
export const slugToCat = (s: string) => s.replace(/-/g, "_");
export const catList = (d: HtbCos) => Object.entries(d.cats)
  .map(([key, label]) => ({ key, label, n: d.companies.filter((c) => c.cat === key).length }))
  .sort((a, b) => b.n - a.n);

export const cosN = (n: number) => `${n} ${n === 1 ? "company" : "companies"}`;

// the words homepages repeat most (share of companies using each in the headline, subheadline or hero text)
export const topWords = (d: HtbData, n = 6) => {
  const C = d.companies as (HtbCompany & { termsAny?: string[] })[];
  const m = new Map<string, number>();
  for (const c of C) for (const t of c.termsAny || []) if (!/^AI/.test(t)) m.set(t, (m.get(t) || 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([w, k]) => ({ w: w.split(" / ")[0], share: Math.round((k / C.length) * 100) }));
};

export const HTB_FILE = path.join(process.cwd(), "data", "research", "hotel-tech-brands-explorer.json");
export const loadHtbRaw = () => fs.readFileSync(HTB_FILE, "utf8");
export const loadHtb = (): HtbData => JSON.parse(loadHtbRaw());

const pct = <T,>(arr: T[], f: (x: T) => unknown) => (arr.length ? Math.round((arr.filter(f).length / arr.length) * 100) : 0);
export const monthYear = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

const BTN: Record<string, string> = { book_demo: "Book a demo", learn_more: "Learn more", other: "Other wording", none: "No clear button", sign_up: "Sign up / get started", free_trial: "Start a free trial", see_pricing: "See pricing", contact_sales: "Contact sales", download: "Download" };

export function htbFindings(d: HtbData) {
  const C = d.companies, E = C.filter((c) => c.en), L = d.labels;
  const cats = Object.keys(L.cats).map((k) => ({ key: k, label: L.cats[k], n: C.filter((c) => c.cat === k).length }))
    .sort((a, b) => b.n - a.n).map((c) => ({ ...c, share: C.length ? Math.round((c.n / C.length) * 100) : 0 }));
  const benefits = Object.keys(L.bens).map((k) => ({ label: L.bens[k], n: C.filter((c) => c.bens.includes(k)).length, share: pct(C, (c) => c.bens.includes(k)) })).sort((a, b) => b.n - a.n);
  const promises = benefits.filter((b) => b.label !== L.bens.none && b.n > 0);
  const noPromise = { n: C.filter((c) => c.bens.includes("none")).length, share: pct(C, (c) => c.bens.includes("none")) };
  const segments = Object.keys(L.segs).map((k) => ({ label: L.segs[k], share: pct(C, (c) => c.segs.includes(k)), top: pct(C, (c) => c.segsHero.includes(k)) })).sort((a, b) => b.share - a.share);
  const leads = ["outcome", "technology", "feature", "problem", "other"].map((k) => ({ label: L.leads[k], share: pct(E, (c) => c.lead === k) }));
  // strict AI count (AI, artificial intelligence, machine learning, agentic), same as the report
  const az = (c: HtbCompany) => c.ai2 ?? c.ai;
  const ai = { any: pct(C, (c) => az(c) !== "none"), headline: pct(C, (c) => az(c) === "headline"), hero: pct(C, (c) => az(c) === "hero"), lower: pct(C, (c) => az(c) === "lower"), none: pct(C, (c) => az(c) === "none") };
  const buttons = Object.keys(BTN).map((k) => ({ label: BTN[k], share: pct(C, (c) => c.btn === k) })).filter((b) => b.share).sort((a, b) => Number(a.label === BTN.other || a.label === BTN.none) - Number(b.label === BTN.other || b.label === BTN.none) || b.share - a.share);
  const phrases = d.phrases.slice(0, 15).map((p) => ({ phrase: p.p, companies: p.co.length, uses: p.uses }));
  const keys = cats.filter((c) => d.sim[`${c.key}|${c.key}`] != null).map((c) => c.key);
  const alike = keys.map((k) => ({ label: L.cats[k], x: Math.round(((d.sim[`${k}|${k}`] || 0) / d.sim_avg) * 10) / 10 })).sort((a, b) => b.x - a.x);
  return {
    n: C.length, english: E.length, tracked: d.meta.tracked, asOf: monthYear(d.meta.captured_to), date: d.meta.captured_to,
    cats, benefits, promises, noPromise, segments, leads, ai, buttons, phrases, alike,
    multi: pct(C, (c) => c.n >= 2), allInOne: pct(C, (c) => c.aio), proofNone: pct(C, (c) => !c.num && !c.cust),
    custCount: pct(C, (c) => c.cust), outcome: pct(E, (c) => c.lead === "outcome"), problem: pct(E, (c) => c.lead === "problem"),
    platform: pct(C, (c) => c.desc === "platform"),
  };
}
