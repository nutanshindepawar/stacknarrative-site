// "Download the report" band: used on the homepage and on the explorer page.
// The PDF and cover live in /public; the numbers are the fixed figures printed in the PDF (264 homepages).
export const REPORT_PDF = "/research/State-of-Hotel-Tech-Brands-2027-Report.pdf";
const EXPLORER = "/research/state-of-hotel-tech-brands";

const STATS = [
  { n: "63%", t: "lead with the same three promises" },
  { n: "72%", t: "show no numbers near the top" },
  { n: "5%", t: "open with the buyer's problem" },
];

export default function ReportBand({ on }: { on: "home" | "explorer" }) {
  const home = on === "home";
  return (
    <section className={`rpt rpt-${on}`} aria-labelledby={`rpt-h-${on}`}>
      <div className="wrap rpt-grid">
        <a className="rpt-cover rv" href={REPORT_PDF} target="_blank" rel="noopener" aria-label="Open the State of Hotel Tech Brands 2027 report (PDF)">
          <img src="/img/htb-report-cover.jpg" alt="Cover of the State of Hotel Tech Brands 2027 report" width={993} height={1404} loading="lazy" />
          <span className="rpt-badge">Free PDF · 11 pages</span>
        </a>
        <div className="rpt-copy rv">
          <span className="eyebrow">{home ? "Get the free research report" : "The report"}</span>
          <h2 id={`rpt-h-${on}`}>{home ? "State of Hotel Tech Brands 2027" : "Read the full report"}</h2>
          <p className="lead">
            {home
              ? "We read 264 hotel tech homepages across 15 categories. One question: can buyers tell you apart from your competitors?"
              : "The findings from 264 homepages in 11 easy pages: what the market promises, where it sounds the same and how to stand out."}
          </p>
          <ul className="rpt-stats">
            {STATS.map((s) => <li key={s.n}><b>{s.n}</b><span>{s.t}</span></li>)}
          </ul>
          <div className="rpt-actions">
            <a className="btn btn-primary" href={REPORT_PDF} download>{home ? "Download the report (PDF)" : "Download the free report"}</a>
            {home && <a className="btn btn-green" href={EXPLORER}>Explore the data &rarr;</a>}
          </div>
        </div>
      </div>
    </section>
  );
}
