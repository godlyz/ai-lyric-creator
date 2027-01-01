import { Container, Section, Plans, PlanCard, Faq, inline } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent, PageSection } from "@/lib/content";

type Props = { content: PageContent; config: SiteConfig };

// The prices the pricing contract sets for each plan item, in content order.
// Monthly first; the yearly cards carry data-billing="year" so the toggle shows one set at a time.
const PRICES: { price: string; period: string; before?: string; billing?: "month" | "year"; featured?: boolean }[] = [
  { price: "$0", period: "forever" },
  { price: "$3.99", period: "first month", before: "$7.99", billing: "month", featured: true },
  { price: "$6.66", period: "a month", billing: "year" },
  { price: "$14.99", period: "a month", billing: "month" },
  { price: "$12.49", period: "a month", billing: "year" },
  { price: "$4.99", period: "once" },
];

export default function PricingPage({ content, config }: Props) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath="/pricing/" />
      <main id="main">
        <header className="al-page-head">
          <Container>
            <h1>{inline(content.h1)}</h1>
            <p>{inline(content.heroText)}</p>
          </Container>
        </header>
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}>
            {s.body ? inline(s.body) : null}
            {s.id === "plans" ? <PlanGrid items={s.items ?? []} t={t} /> : null}
            {s.table ? <Comparison table={s.table} /> : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title={t.faqTitle} band>
            <Faq items={faq.map((f) => ({ question: f.question, answer: f.answer }))} />
          </Section>
        ) : null}
        <Section id="about">
          <p>Who builds this tool, and how it checks every line before you hear a problem: that story is on the <a href="/about/">about page</a>.</p>
        </Section>
        <Section id="start">
          <p><a className="ss-primary al-closing-link" href="/">{t.closingAction}</a></p>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

function PlanGrid({ items, t }: { items: NonNullable<PageSection["items"]>; t: ReturnType<typeof uiStringsFor> }) {
  return (
    <Plans periods={{ month: t.billingMonth, year: t.billingYear }} className="al-plans">
      {items.map((item, i) => {
        const p = PRICES[i] ?? { price: "", period: "" };
        return (
          <PlanCard
            key={item.title}
            name={item.title}
            price={p.price}
            period={p.period}
            terms={item.body}
            featured={p.featured}
            billing={p.billing}
            action={i === 0 ? <a className="ss-primary" href="/">{t.freePlanAction}</a> : <span className="al-plan-closed">{t.checkoutClosed}</span>}
          />
        );
      })}
    </Plans>
  );
}

function Comparison({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <div className="ss-scroll">
      <table className="al-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead><tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={i}>{r.cells.map((c, j) => (j === 0 ? <th scope="row" key={j}>{c}</th> : <td key={j}>{c}</td>))}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
