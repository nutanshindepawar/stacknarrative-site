import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/shared";
import Competition from "@/components/research/competition";
import { COMP_PATH, HTB_PATH, catList, catSlug, cosN, loadCompanies, monthYear, slugToCat } from "@/lib/htb";
import { HTB_LOG_ENDPOINT, SITE_URL } from "@/lib/site";
import "../../../htb.css";
import "../../../competition.css";

// One crawlable page per category: every company's homepage title, description, headline, hero text,
// button, buzzwords, promises and customers, rendered into the HTML at build time.
type P = { params: Promise<{ category: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return catList(loadCompanies()).map((c) => ({ category: catSlug(c.key) }));
}

const get = async (params: P["params"]) => {
  const { category } = await params;
  const d = loadCompanies();
  const key = slugToCat(category);
  const label = d.cats[key];
  if (!label) return null;
  const rows = d.companies.filter((c) => c.cat === key);
  return { d, key, label, rows, slug: category };
};

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const x = await get(params);
  if (!x) return {};
  const names = x.rows.slice(0, 6).map((c) => c.name).join(", ");
  const title = `${x.label} companies: homepage messaging compared (${x.rows.length})`;
  const desc = !x.rows.length ? `${x.label} companies will appear here as we read their homepages.` : `What ${cosN(x.rows.length)} in ${x.label} say on their homepages, side by side: ${names}${x.rows.length > 6 ? " and more" : ""}. Page titles, headlines, hero text, buttons, buzzwords and promises.`;
  const url = `${COMP_PATH}/${x.slug}`;
  return {
    title, description: desc, alternates: { canonical: url },
    ...(x.rows.length ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title, description: desc, type: "website", url: `${SITE_URL}${url}` },
    ...(HTB_LOG_ENDPOINT ? { other: { "htb-log": HTB_LOG_ENDPOINT } } : {}),
  };
}

export default async function Page({ params }: P) {
  const x = await get(params);
  if (!x) notFound();
  const { d, key, label, rows, slug } = x;
  const cats = catList(d);
  const url = `${SITE_URL}${COMP_PATH}/${slug}`;
  const asOf = monthYear(d.generated);
  return (
    <>
      <JsonLd data={[
        {
          "@context": "https://schema.org", "@type": "ItemList", name: `${label} companies`, url, numberOfItems: rows.length,
          itemListElement: rows.map((c, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "Organization", name: c.name, ...(c.url ? { url: c.url } : {}), description: c.meta || c.headline } })),
        },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "State of Hotel Tech Brands 2027", item: `${SITE_URL}${HTB_PATH}` },
          { "@type": "ListItem", position: 3, name: "Competition analysis", item: `${SITE_URL}${COMP_PATH}` },
          { "@type": "ListItem", position: 4, name: label, item: url },
        ] },
      ]} />
      <section className="page-hero ca-hero">
        <div className="wrap">
          <a className="crumb" href={COMP_PATH}>&larr; Competition analysis</a>
          <h1>{label}: homepage messaging compared</h1>
          <p className="ca-lead">{rows.length ? `What ${cosN(rows.length)} in ${label} say at the top of their homepages. Add your competitors to pin them first.` : `No ${label} companies yet. They will appear here as we read their homepages.`}</p>
          <p className="htb-facts"><span><b>{rows.length}</b> {rows.length === 1 ? "company" : "companies"}</span>{rows.length > 0 && <span>Updated <b>{asOf}</b></span>}<span><a href={`${HTB_PATH}#htb-explorer`}>See {label} charts in the explorer</a></span></p>
        </div>
      </section>
      <div className="wrap">
        <Competition base={COMP_PATH} cats={cats} current={key} companies={rows} />
        <p className="ca-foot">Text is copied from each company&apos;s public homepage as it was when we read it, and may have changed since. Our team read and recorded each homepage by hand. Promises and positioning are our team's analysis, made with AI and a formula built by our founder; see <a href={HTB_PATH}>State of Hotel Tech Brands 2027</a>. Something wrong about your company? <a href="mailto:teamstacknarrative@gmail.com?subject=Correction%20request:%20State%20of%20Hotel%20Tech%20Brands">Request a correction</a>.</p>
        <nav className="ca-other" aria-label="Other categories"><b>Other categories:</b> {cats.filter((c) => c.key !== key).map((c) => <a key={c.key} href={`${COMP_PATH}/${catSlug(c.key)}`}>{c.label}</a>)}</nav>
      </div>
      <Script src="/research/htb-log.js" strategy="afterInteractive" />
    </>
  );
}
