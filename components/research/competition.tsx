"use client";
// Competition analysis: pick a category, add up to three competitors, read every company's homepage
// messaging side by side. The category tables are rendered at build time (crawlable); competitor matching
// and research requests run in the browser and are logged to the explorer-user-inputs sheet.
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { HtbCo } from "@/lib/htb";

type Cat = { key: string; label: string; n: number };
type Dir = { n: string; d: string; s: "studied" | "read" | "tracked" };
type Props = { base: string; cats: Cat[]; current?: string; companies: HtbCo[] };

const log = (action: string, value = "", context = "", extra?: { email?: string; now?: boolean }) => {
  const w = window as unknown as { htbLog?: (a: string, v: string, c: string, x?: object) => void };
  w.htbLog?.(action, value, context, extra);
};
const norm = (s: string) => s.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").trim();
const key = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
const slug = (k: string) => k.replace(/_/g, "-");
const descLabel = (d: string) => (d ? d.charAt(0).toUpperCase() + d.slice(1) : "");

// best directory entry for what the visitor typed: a domain or a company name
function match(q: string, dir: Dir[]): Dir | null {
  const t = norm(q);
  if (!t) return null;
  if (/\.[a-z]{2,}/.test(t)) {
    const d = t.split("/")[0];
    return dir.find((x) => x.d && (x.d === d || d.endsWith(`.${x.d}`) || x.d.endsWith(`.${d}`))) || null;
  }
  const k = key(t);
  if (k.length < 2) return null;
  return dir.find((x) => key(x.n) === k)
    || (k.length >= 4 ? dir.find((x) => key(x.n).startsWith(k) || (key(x.n).length >= 4 && k.startsWith(key(x.n)))) : null)
    || (k.length >= 5 ? dir.find((x) => key(x.n).includes(k) || (x.d && key(x.d.split(".")[0]) === k)) : null)
    || null;
}

const Clamp = ({ text }: { text: string }) => {
  const [open, setOpen] = useState(false);
  if (!text) return <span className="ca-empty">Not found</span>;
  return <span className={`ca-cl${open ? " open" : ""}`} onClick={() => setOpen(!open)} title={open ? "Show less" : "Show all"}>{text}</span>;
};
const Tags = ({ list }: { list: string[] }) => (list.length ? <span className="ca-tags">{list.map((x) => <i key={x}>{x}</i>)}</span> : <span className="ca-empty">None counted</span>);
const Co = ({ c, ctx }: { c: HtbCo; ctx: string }) => (
  <th scope="row" className="ca-co">
    {c.url ? <a href={c.url} target="_blank" rel="noopener nofollow" onClick={() => log("company_click", c.name, ctx)}>{c.name}</a> : <b>{c.name}</b>}
    {c.url && <small>{c.domain}</small>}
  </th>
);

// A wide table with a sideways scroll bar that can always be seen (browsers often hide theirs).
function Wide({ labelledby, children }: { labelledby: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [m, setM] = useState({ left: 0, view: 1, full: 1 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setM({ left: el.scrollLeft, view: el.clientWidth, full: el.scrollWidth });
    read();
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", read); ro.disconnect(); };
  }, []);
  const max = Math.max(0, m.full - m.view);
  const wide = max > 4, more = wide && m.left < max - 4;
  const by = (n: number) => box.current?.scrollBy({ left: n * m.view * 0.7, behavior: "smooth" });
  const size = (m.view / m.full) * 100;
  const drag = (e: React.PointerEvent) => {
    const t = track.current, el = box.current;
    if (!t || !el) return;
    const w = t.clientWidth, thumb = (w * m.view) / m.full, r = t.getBoundingClientRect();
    const at = (m.left / (max || 1)) * (w - thumb), x0 = e.clientX - r.left;
    const grab = x0 >= at && x0 <= at + thumb ? x0 - at : thumb / 2;
    const move = (x: number) => { el.scrollLeft = ((x - r.left - grab) / (w - thumb || 1)) * max; };
    move(e.clientX);
    t.setPointerCapture(e.pointerId);
    t.onpointermove = (ev) => move(ev.clientX);
    t.onpointerup = t.onpointercancel = () => { t.onpointermove = null; };
  };
  return (
    <div className={`${wide ? "ca-wide" : ""}${more ? " ca-more" : ""}`}>
      <div className="ca-hbar">
        <button type="button" aria-label="Scroll the table left" disabled={m.left < 4} onClick={() => by(-1)}>←</button>
        <div className="ca-htrack" ref={track} onPointerDown={drag} aria-hidden="true"><i style={{ width: `${size}%`, left: `${(m.left / (max || 1)) * (100 - size)}%` }} /></div>
        <button type="button" aria-label="Scroll the table right" disabled={!more} onClick={() => by(1)}>More columns →</button>
      </div>
      <div className="ca-hwrap"><div className="ca-scroll" ref={box} role="region" aria-labelledby={labelledby} tabIndex={0}>{children}</div></div>
    </div>
  );
}

function Tables({ rows, ctx, id }: { rows: HtbCo[]; ctx: string; id: string }) {
  return (
    <>
      <div className="ca-card">
        <div className="ca-card-h"><h3 id={`${id}-say`}>What they say</h3><span>The words at the top of each homepage</span></div>
        <Wide labelledby={`${id}-say`}>
          <table className="ca-table t1">
            <thead><tr><th scope="col">Company</th><th scope="col">Page title</th><th scope="col">Meta description</th><th scope="col">Headline</th><th scope="col">Subheadline</th><th scope="col">Hero text (first 400 characters)</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.name}><Co c={c} ctx={ctx} /><td><Clamp text={c.title} /></td><td><Clamp text={c.meta} /></td><td className="ca-hl"><Clamp text={c.headline} /></td><td><Clamp text={c.sub} /></td><td><Clamp text={c.hero} /></td></tr>
            ))}</tbody>
          </table>
        </Wide>
      </div>
      <div className="ca-card">
        <div className="ca-card-h"><h3 id={`${id}-how`}>How they say it</h3><span>Button, buzzwords, positioning, promises and customers</span></div>
        <Wide labelledby={`${id}-how`}>
          <table className="ca-table t2">
            <thead><tr><th scope="col">Company</th><th scope="col">Main button</th><th scope="col">Buzzwords</th><th scope="col">Positioning</th><th scope="col">Promises</th><th scope="col">Customers named</th></tr></thead>
            <tbody>{rows.map((c) => (
              <tr key={c.name}><Co c={c} ctx={ctx} /><td>{c.button || <span className="ca-empty">No clear button</span>}</td><td><Tags list={c.buzz} /></td><td>{c.desc ? <Clamp text={descLabel(c.desc)} /> : <span className="ca-empty">Not stated</span>}</td><td><Tags list={c.bens} /></td><td><Clamp text={c.segs.join(", ")} /></td></tr>
            ))}</tbody>
          </table>
        </Wide>
      </div>
    </>
  );
}

export default function Competition({ base, cats, current, companies }: Props) {
  const router = useRouter();
  const label = current ? cats.find((c) => c.key === current)?.label || "" : "";
  const [inputs, setInputs] = useState(["", "", ""]);
  const [mine, setMine] = useState<HtbCo[]>([]);
  const [missing, setMissing] = useState<{ q: string; why: string }[]>([]);
  const [modal, setModal] = useState(false);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstField = useRef<HTMLInputElement>(null);

  const run = async (list: string[]) => {
    const qs = list.map((x) => x.trim()).filter(Boolean).slice(0, 3);
    if (!qs.length) return;
    setBusy(true);
    try {
      const [dir, all] = await Promise.all([
        fetch("/research/htb-directory.json").then((r) => r.json()) as Promise<Dir[]>,
        fetch("/research/htb-companies.json").then((r) => r.json()) as Promise<{ companies: HtbCo[] }>,
      ]);
      const found: HtbCo[] = [];
      const miss: { q: string; why: string }[] = [];
      for (const q of qs) {
        const m = match(q, dir);
        const co = m && m.s === "studied" ? all.companies.find((c) => c.name === m.n) : undefined;
        if (co) { if (!found.some((x) => x.name === co.name)) found.push(co); log("competitor_search", q, `found: ${co.name}`); }
        else if (m) { miss.push({ q: m.n, why: "We track this company but haven't read its homepage yet." }); log("competitor_search", q, `tracked, not read: ${m.n}`); }
        else { miss.push({ q, why: "This company isn't in our database yet." }); log("competitor_search", q, "not in database"); }
      }
      setMine(found);
      setMissing(miss);
      setSent("");
      if (miss.length) setModal(true);
    } catch {
      setMissing([]);
    } finally {
      setBusy(false);
    }
  };

  // competitors carried in the address (?c=a|b|c) when moving between categories
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) { const list = c.split("|").slice(0, 3); setInputs([list[0] || "", list[1] || "", list[2] || ""]); run(list); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (k: string) => {
    log("category_selected", cats.find((c) => c.key === k)?.label || k, "competition analysis");
    const c = inputs.map((x) => x.trim()).filter(Boolean).join("|");
    router.push(`${base}/${slug(k)}${c ? `?c=${encodeURIComponent(c)}` : ""}`);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const c = inputs.map((x) => x.trim()).filter(Boolean);
    if (c.length) {
      const u = new URL(window.location.href);
      u.searchParams.set("c", c.join("|"));
      window.history.replaceState(null, "", u.toString());
    }
    run(inputs);
  };
  const request = () => {
    const ok = !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!ok) return;
    for (const m of missing) log("research_request", m.q, label || "no category chosen", { email, now: true });
    setSent(email ? `Thanks. We'll research ${missing.map((m) => m.q).join(", ")} and email you at ${email} when the data is ready.` : `Thanks. We'll research ${missing.map((m) => m.q).join(", ")} and add the data shortly.`);
    setModal(false);
  };
  const decline = () => { for (const m of missing) log("research_declined", m.q, label); setModal(false); };

  useEffect(() => {
    if (!modal) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") decline(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modal]);

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return companies;
    return companies.filter((c) => [c.name, c.domain, c.title, c.meta, c.headline, c.sub, c.hero].join(" ").toLowerCase().includes(f));
  }, [filter, companies]);
  const onFilter = (v: string) => {
    setFilter(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (v.trim().length >= 2) log("table_search", v.trim(), label); }, 1200);
  };

  return (
    <div className="ca">
      <form className="ca-bar" onSubmit={submit}>
        <div className="ca-field ca-cat">
          <label htmlFor="ca-cat">1. Your category</label>
          <select id="ca-cat" value={current || ""} onChange={(e) => e.target.value && go(e.target.value)}>
            <option value="">Choose a category…</option>
            {cats.map((c) => <option key={c.key} value={c.key}>{c.label} ({c.n})</option>)}
          </select>
        </div>
        <fieldset className="ca-field ca-comps">
          <legend>2. Your competitors <span>optional, up to 3: name or website</span></legend>
          <div className="ca-inputs">
            {inputs.map((v, i) => (
              <input key={i} ref={i === 0 ? firstField : undefined} id={`ca-c${i + 1}`} aria-label={`Competitor ${i + 1}`} placeholder={["e.g. Hostaway", "e.g. hotelkit.net", "Competitor 3"][i]} value={v}
                onChange={(e) => setInputs(inputs.map((x, j) => (j === i ? e.target.value : x)))} />
            ))}
            <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? "Finding…" : "Show competitors"}</button>
          </div>
        </fieldset>
      </form>

      {sent && <p className="ca-sent" role="status">{sent}</p>}

      {mine.length > 0 && (
        <section className="ca-sec ca-mine" aria-labelledby="ca-mine-h">
          <div className="ca-sec-h"><h2 id="ca-mine-h">Your competitors</h2><span>{mine.length} found in our research</span></div>
          <Tables rows={mine} ctx="your competitors" id="mine" />
        </section>
      )}

      {current ? (
        <section className="ca-sec" aria-labelledby="ca-all-h">
          <div className="ca-sec-h">
            <h2 id="ca-all-h">All {label} companies</h2>
            <span>{rows.length === companies.length ? `${companies.length} ${companies.length === 1 ? "company" : "companies"}` : `${rows.length} of ${companies.length} companies`}</span>
            <input className="ca-search" type="search" placeholder="Search names and homepage text" aria-label="Search this table" value={filter} onChange={(e) => onFilter(e.target.value)} />
          </div>
          {rows.length ? <Tables rows={rows} ctx={label} id="all" /> : <p className="ca-none">{companies.length ? `No company in this category matches “${filter}”.` : "No companies here yet. They appear as we read their homepages."}</p>}
        </section>
      ) : (
        <section className="ca-sec" aria-labelledby="ca-cats-h">
          <div className="ca-sec-h"><h2 id="ca-cats-h">Choose your category</h2><span>{cats.reduce((s, c) => s + c.n, 0)} companies in {cats.length} categories</span></div>
          <div className="ca-grid">
            {cats.map((c) => (
              <a key={c.key} className="ca-tile" href={`${base}/${slug(c.key)}`} onClick={(e) => { e.preventDefault(); go(c.key); }}>
                <b>{c.label}</b><span>{c.n} {c.n === 1 ? "company" : "companies"}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {modal && (
        <div className="ca-modal" role="dialog" aria-modal="true" aria-labelledby="ca-modal-h" onClick={(e) => e.target === e.currentTarget && decline()}>
          <div className="ca-dialog">
            <h2 id="ca-modal-h">{missing.length === 1 ? "We don't have this company yet" : "We don't have these companies yet"}</h2>
            <ul>{missing.map((m) => <li key={m.q}><b>{m.q}</b><span>{m.why}</span></li>)}</ul>
            <p>Want us to fetch it? Our team will review the homepage, do the research and add the data shortly.</p>
            <label htmlFor="ca-email">Your email <span>(optional, so we can tell you when it&apos;s ready)</span></label>
            <input id="ca-email" type="email" autoComplete="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            {email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && <p className="ca-err">Please check the email address.</p>}
            <div className="ca-dialog-b">
              <button className="btn btn-primary" type="button" onClick={request}>Yes, research {missing.length === 1 ? "it" : "them"}</button>
              <button className="btn btn-ghost" type="button" onClick={decline}>No thanks</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
