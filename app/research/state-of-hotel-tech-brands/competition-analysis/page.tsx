import type { Metadata } from "next";
import Script from "next/script";
import { JsonLd } from "@/components/shared";
import Competition from "@/components/research/competition";
import { COMP_PATH, HTB_PATH, catList, catSlug, loadCompanies, monthYear } from "@/lib/htb";
import { HTB_LOG_ENDPOINT, SITE_URL } from "@/lib/site";
import "../../htb.css";
import "../../competition.css";

// Competition analysis landing page: every category, with links to a crawlable page per category.
const TITLE = "Hotel tech competition analysis";

export function generateMetadata(): Metadata {
  const d = loadCompanies();
  const desc = `Compare the homepage messaging of ${d.companies.length} hotel tech companies side by side: page titles, headlines, hero text, buttons, buzzwords and promises, by category. Add your competitors and see what they say.`;
  return {
    title: `${TITLE}: homepage messaging of ${d.companies.length} companies`,
    description: desc,
    alternates: { canonical: COMP_PATH },
    openGraph: { title: TITLE, description: desc, type: "website", url: `${SITE_URL}${COMP_PATH}` },
    ...(HTB_LOG_ENDPOINT ? { other: { "htb-log": HTB_LOG_ENDPOINT } } : {}),
  };
}

export default function Page() {
  const d = loadCompanies();
  const cats = catList(d);
  const asOf = monthYear(d.generated);
  return (
    <>
      <JsonLd data={[
        {
          "@context": "https://schema.org", "@type": "CollectionPage", name: TITLE, url: `${SITE_URL}${COMP_PATH}`,
          description: `Homepage messaging of ${d.companies.length} hospitality technology companies in ${cats.length} categories.`,
          hasPart: cats.map((c) => ({ "@type": "WebPage", name: `${c.label} companies: homepage messaging compared`, url: `${SITE_URL}${COMP_PATH}/${catSlug(c.key)}` })),
        },
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "State of Hotel Tech Brands 2027", item: `${SITE_URL}${HTB_PATH}` },
          { "@type": "ListItem", position: 3, name: TITLE, item: `${SITE_URL}${COMP_PATH}` },
        ] },
      ]} />
      <section className="page-hero ca-hero">
        <div className="wrap">
          <a className="crumb" href={HTB_PATH}>&larr; State of Hotel Tech Brands 2027</a>
          <h1>Competition analysis</h1>
          <p className="ca-lead">Pick your category. See what every competitor says on their homepage, side by side.</p>
          <p className="htb-facts"><span><b>{d.companies.length}</b> companies</span><span><b>{cats.length}</b> categories</span><span>Updated <b>{asOf}</b></span></p>
        </div>
      </section>
      <div className="wrap">
        <Competition base={COMP_PATH} cats={cats} companies={[]} />
        <p className="ca-foot">Text is copied from each company&apos;s public homepage as it was when we read it, and may have changed since. Our team read and recorded each homepage by hand. Promises and positioning are our team's analysis, made with AI and a formula built by our founder; see <a href={HTB_PATH}>State of Hotel Tech Brands 2027</a>. Something wrong about your company? <a href="mailto:teamstacknarrative@gmail.com?subject=Correction%20request:%20State%20of%20Hotel%20Tech%20Brands">Request a correction</a>.</p>
      </div>
      <Script src="/research/htb-log.js" strategy="afterInteractive" />
    </>
  );
}
