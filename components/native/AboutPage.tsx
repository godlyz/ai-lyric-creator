import { Container, Section, Points, Faq, inline, type Point } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type Cta = { label: string; href: string; primary?: boolean };
type AboutContent = PageContent & { ctas?: Cta[] };

type Props = { content: PageContent; config: SiteConfig };

export default function AboutPage({ content, config }: Props) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const ctas = (content as AboutContent).ctas ?? [];
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath="/about/" />
      <main id="main">
        <header className="al-page-head">
          <Container>
            <h1>{inline(content.h1)}</h1>
            <p>{inline(content.heroText)}</p>
            {ctas.length ? (
              <p>
                {ctas.map((c, i) => (
                  <span key={c.href}>
                    {i > 0 ? " " : null}
                    <a className={c.primary ? "ss-primary" : "ss-secondary"} href={c.href}>{c.label}</a>
                  </span>
                ))}
              </p>
            ) : null}
          </Container>
        </header>
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}>
            {s.body ? inline(s.body) : null}
            {s.items?.length ? <Points items={s.items as Point[]} /> : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title={t.faqTitle} band>
            <Faq items={faq.map((f) => ({ question: f.question, answer: f.answer }))} />
          </Section>
        ) : null}
        <Section id="start">
          <p><a className="ss-primary al-closing-link" href="/">{t.closingAction}</a></p>
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
