import type { ReactNode } from "react";
import { Section, Points, Closing, Faq, inline, type Point } from "@/components/Layout";
import type { PageContent } from "@/lib/content";
import type { UiStrings } from "@/lib/ui-strings";

/** The page's sections in their array order, then its FAQ, then the closing action back to the tool. */
export function PageSections({ content, t, before, toolHref = "#tool" }: { content: PageContent; t: UiStrings; before?: (id: string) => ReactNode; toolHref?: string }) {
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const start = sections.find((s) => s.id === "start");
  const rest = sections.filter((s) => s !== start);
  return (
    <>
      {rest.map((s, i) => (
        <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}>
          {before?.(s.id)}
          {s.body ? inline(s.body) : null}
          {s.steps?.length ? <Points ordered items={s.steps as Point[]} /> : null}
          {s.items?.length ? <Points items={s.items as Point[]} /> : null}
          {s.table ? <PageTable table={s.table} /> : null}
        </Section>
      ))}
      {faq.length ? (
        <Section id="faq" title={t.faqTitle} band>
          <Faq items={faq.map((f) => ({ question: f.question, answer: f.answer }))} />
        </Section>
      ) : null}
      <Closing id="start" title={start?.title ?? t.closingFallbackTitle} line={start?.body ? inline(start.body) : undefined} action={
        <a className="ss-primary al-closing-link" href={toolHref}>{t.closingAction}</a>
      } />
    </>
  );
}

function PageTable({ table }: { table: NonNullable<PageContent["sections"]>[number]["table"] }) {
  if (!table) return null;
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
