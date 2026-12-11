import type { Metadata } from "next";
import Script from "next/script";
import { JsonLd } from "@/components/shared";
import { COMP_PATH, htbFindings, loadHtb, loadHtbRaw, monthYear, topWords } from "@/lib/htb";
import { HTB_LOG_ENDPOINT, SITE_URL } from "@/lib/site";
import ReportBand, { REPORT_PDF } from "@/components/research/report-band";
import "../htb.css";

// Every number on this page is computed at build time from the master Google Sheet (research step 22),
// and written into the HTML, so search engines and AI answer engines can read it without JavaScript.
const PATH = "/research/state-of-hotel-tech-brands";
const URL = `${SITE_URL}${PATH}`;
const TITLE = "State of Hotel Tech Brands 2027";

export function generateMetadata(): Metadata {
  const f = htbFindings(loadHtb());
  const desc = `How ${f.n} hospitality tech companies describe themselves on their homepages: what they sell, what they promise, the words they repeat and where they sound alike. Read by our team, analyzed with AI. No ratings.`;
  return {
    title: `${TITLE}: hotel tech messaging data`,
    description: desc,
    alternates: { canonical: PATH },
    openGraph: { title: TITLE, description: desc, type: "article", url: URL },
    twitter: { card: "summary_large_image", title: TITLE, description: desc },
    ...(HTB_LOG_ENDPOINT ? { other: { "htb-log": HTB_LOG_ENDPOINT } } : {}),
  };
}

const T = ({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) => (
  <div className="htb-tw">
    <table className="htb-table">
      <caption>{caption}</caption>
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
    </table>
  </div>
);

// Animated picture for the hero: three competitor homepages light up the same words, the words pile up
// as "what everyone says", then your homepage arrives with a line of its own. Words and shares are real.
function HeroVisual({ words }: { words: { w: string; share: number }[] }) {
  const [a, b, c, d] = words;
  const cards = [["competitor-one.com", [a, b]], ["competitor-two.com", [c, a]], ["competitor-three.com", [b, d]]] as const;
  return (
    <div className="hv" aria-hidden="true">
      <div className="hv-cards">
        {cards.map(([dom, ws], i) => (
          <div className={`hv-card hv-c${i + 1}`} key={dom}>
            <span className="hv-url"><i />{dom}</span>
            <span className="hv-line w80" /><span className="hv-line w60" />
            <span className="hv-words">{ws.map((x) => <b key={x.w}>{x.w}</b>)}</span>
          </div>
        ))}
      </div>
      <div className="hv-pile">
        <span className="hv-pile-t">What everyone says</span>
        <span className="hv-chips">{words.map((x) => <b key={x.w}>{x.w} <em>{x.share}%</em></b>)}</span>
      </div>
      <div className="hv-you">
        <span className="hv-url"><i />your-company.com</span>
        <span className="hv-mine">What only you say</span>
      </div>
    </div>
  );
}

export default function Page() {
  const d = loadHtb();
  const f = htbFindings(d);
  const top = f.cats[0];
  const topBen = f.promises[0], lowBen = f.promises[f.promises.length - 1];
  const alike = f.alike[0] as (typeof f.alike)[number] | undefined;
  const findings = [
    `${f.n} hotel tech homepages read so far. ${top.label} has the most: ${top.n} (${top.share}%).`,
    `${f.ai.any}% mention AI on the first screen of their homepage, and ${f.ai.headline}% put it in the headline.`,
    `${f.multi}% name more than one type of product, and ${f.allInOne}% call themselves all-in-one, unified or one platform.`,
    `"${topBen.label}" is the most common promise (${topBen.n} of ${f.n} homepages). "${lowBen.label}" is the rarest (${lowBen.n}).`,
    `${f.noPromise.n} of ${f.n} homepages make no clear promise on the first screen.`,
    `${f.outcome}% of headlines lead with a business result, and ${f.problem}% open with the buyer's problem.`,
    `${f.proofNone}% show no numbers or customer counts near the top of the homepage.`,
    ...(alike ? [`${alike.label} companies sound the most alike: their headline and hero wording overlaps ${alike.x}× more than two random hotel tech companies.`] : []),
    ...(f.buttons[0] ? [`"${f.buttons[0].label}" is the most common standard button (${f.buttons[0].share}% of homepages).`] : []),
  ];
  const faq: [string, string][] = [
    ["What is the State of Hotel Tech Brands 2027?", `An independent StackNarrative study of how hospitality tech companies describe themselves on their homepages. Our team read ${f.n} homepages by hand (updated ${monthYear(d.meta.generated)}) and analyzed, with AI, what they sell, what they promise and the words they use. It contains no ratings, rankings or paid placements.`],
    ["How many hotel tech companies mention AI on their homepage?", `${f.ai.any}% of the ${f.n} hospitality tech homepages read so far mention AI on the first screen. ${f.ai.headline}% put AI in the main headline, ${f.ai.hero}% mention it elsewhere on the first screen, and ${f.ai.none}% don't mention it there.`],
    ["Which hotel tech categories does the research cover?", `${f.cats.map((c) => `${c.label} (${c.n})`).join(", ")}. Numbers show the homepages read so far, not the size of the market.`],
    ["What do hotel tech companies promise most?", `${f.promises.slice(0, 3).map((b) => `${b.label} (${b.share}%)`).join(", ")}. The least common promise is ${lowBen.label}, at ${lowBen.share}% of homepages.`],
    ["Which words and phrases do hotel tech homepages repeat most?", f.phrases.length ? `The most repeated phrases are ${f.phrases.slice(0, 5).map((p) => `"${p.phrase}" (${p.companies} companies)`).join(", ")}.` : "No phrase is repeated by three or more companies yet."],
    ["How was the data collected?", `Our team reads each company's public homepage by hand and records its first screen in one master sheet. Promises and positioning are analyzed with AI, using a formula our founder built from their strategic analysis and experience in the industry. Every promise is tied to an exact sentence from the page. AI tools then count everything else from the recorded words. No company is rated or ranked, and more homepages are added over time.`],
  ];
  return (
    <>
      <JsonLd data={[
        {
          "@context": "https://schema.org", "@type": "Dataset", name: TITLE, url: URL,
          description: `Data on the homepage messaging of ${f.n} hospitality technology companies, read by our team and analyzed with AI: product categories, promises, headline approach, AI mentions, repeated phrases and messaging similarity.`,
          creator: { "@type": "Organization", name: "StackNarrative", url: SITE_URL },
          isAccessibleForFree: true, temporalCoverage: `${d.meta.captured_from}/${d.meta.captured_to}`,
          keywords: ["hotel tech", "hospitality technology", "positioning", "messaging", "B2B marketing", "AI in hospitality"],
          variableMeasured: ["Product category", "Promises", "Headline approach", "AI mentions", "Repeated phrases", "Call to action", "Messaging similarity"],
        },
        {
          "@context": "https://schema.org", "@type": "Report", headline: TITLE, url: URL, datePublished: d.meta.generated, dateModified: d.meta.generated,
          author: { "@type": "Organization", name: "StackNarrative", url: SITE_URL }, publisher: { "@type": "Organization", name: "StackNarrative", url: SITE_URL },
          about: "How hospitality technology companies position and describe themselves", abstract: findings.join(" "),
        },
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: TITLE, item: URL },
        ] },
      ]} />

      <section className="page-hero htb-hero">
        <div className="wrap htb-hero-grid">
          <div className="htb-hero-copy">
            <a className="crumb" href="/">&larr; Back to home</a>
            <p className="eyebrow htb-tag"><i aria-hidden="true" />StackNarrative Research · 2027 edition</p>
            <h1>{TITLE}</h1>
            <p className="htb-sub">Know your market. <em>Find how you can be different and stand out.</em></p>
            <div className="htb-actions">
              <a className="btn btn-primary" href="#htb-explorer">Compare your category</a>
              <a className="btn btn-green" href={COMP_PATH}>Competition analysis &rarr;</a>
              <a className="btn htb-dl" href={REPORT_PDF} download>Download the report (PDF)</a>
            </div>
            <p className="htb-facts"><span><b>{f.n}</b> homepages read</span><span><b>{f.cats.length}</b> categories</span><span>Updated <b>{monthYear(d.meta.generated)}</b></span></p>
          </div>
          <HeroVisual words={topWords(d)} />
        </div>
      </section>

      <div id="htb-explorer" aria-label="Interactive explorer: compare your category with the market">
        <noscript><div className="wrap htb-noscript">The interactive explorer needs JavaScript. Every key number is also listed in the tables below.</div></noscript>
      </div>
      <script id="htb-data" type="application/json" dangerouslySetInnerHTML={{ __html: loadHtbRaw().replace(/</g, "\\u003c") }} />
      <Script src="/research/htb-log.js" strategy="afterInteractive" />
      <Script src="/research/hotel-tech-brands-explorer.js" strategy="afterInteractive" />

      <section className="htb-key" aria-labelledby="key-findings">
        <div className="wrap">
          <h2 id="key-findings">Key findings</h2>
          <ol className="htb-findings">{findings.map((x, i) => <li key={i}>{x}</li>)}</ol>
          <p className="htb-fine"><a href={COMP_PATH}>See every company&apos;s homepage messaging, side by side, in the competition analysis &rarr;</a></p>
        </div>
      </section>

      <ReportBand on="explorer" />

      <section className="htb-data" aria-labelledby="the-data">
        <div className="wrap">
          <h2 id="the-data">The data behind the explorer</h2>
          <p className="lead">{`All figures come from the first screen of the ${f.n} hospitality tech homepages our team has read so far (updated ${monthYear(d.meta.generated)}). The counting is done with AI tools.`}</p>
          <div className="htb-tables">
            <details open><summary>Companies by product category</summary>
              <T caption="Hotel tech companies by main product category" head={["Category", "Companies", "Share"]} rows={f.cats.map((c) => [c.label, c.n, `${c.share}%`])} /></details>
            <details><summary>Results companies promise</summary>
              <T caption="Homepages making each promise, main or secondary (headline, subheadline and hero text)" head={["Promise", "Homepages", "Share"]} rows={f.benefits.map((b) => [b.label, b.n, `${b.share}%`])} /></details>
            <details><summary>What headlines lead with</summary>
              <T caption="What the headline and subheadline lead with " head={["Headline leads with", "Headlines"]} rows={f.leads.map((l) => [l.label, `${l.share}%`])} /></details>
            <details><summary>Where AI appears on the homepage</summary>
              <T caption="Where the word AI appears on the first screen" head={["Placement", "Homepages"]} rows={[["In the main headline", `${f.ai.headline}%`], ["Elsewhere on the first screen", `${f.ai.hero}%`], ["Not mentioned there", `${f.ai.none}%`]]} /></details>
            <details><summary>Most repeated phrases</summary>
              <T caption="Phrases in headlines and hero text; all-in-one is also counted in titles, descriptions and other categories" head={["Phrase", "Companies using it", "Total uses"]} rows={f.phrases.map((p) => [p.phrase, p.companies, p.uses])} /></details>
            <details><summary>Customers they name</summary>
              <T caption="Share of homepages naming each type of property" head={["Customer type", "Companies naming it"]} rows={f.segments.map((s) => [s.label, `${s.share}%`])} /></details>
            <details><summary>First button next to the headline</summary>
              <T caption="The main call to action next to the headline" head={["Button", "Homepages"]} rows={f.buttons.map((b) => [b.label, `${b.share}%`])} /></details>
            <details><summary>Categories that sound most alike</summary>
              <T caption="Overlap of headline and hero wording within a category, compared with two random companies (1.0×)" head={["Category", "Sameness"]} rows={f.alike.map((a) => [a.label, `${a.x}×`])} /></details>
          </div>
        </div>
      </section>

      <section className="htb-faq" aria-labelledby="faq">
        <div className="wrap">
          <h2 id="faq">Questions about this research</h2>
          <div className="htb-faqs">{faq.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
          <p className="htb-fine">Spotted something wrong about your company? <a href="mailto:teamstacknarrative@gmail.com?subject=Correction%20request:%20State%20of%20Hotel%20Tech%20Brands">Request a correction</a>.</p>
        </div>
      </section>
    </>
  );
}
