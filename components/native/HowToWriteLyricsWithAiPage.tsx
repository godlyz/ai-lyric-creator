import { Container, Section, Points, Faq, inline } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import { Fragment } from "react";

type Props = { content: PageContent; config: SiteConfig };

const PARAGRAPH_BREAK = /\r?\n(?:[ \t]*\r?\n)+/;

// Prose with its authored paragraph breaks kept. A block that holds single
// newlines (the lyric blocks) keeps its lines: lyric verse lines are the copy.
function paragraphs(text: string, keepLines = false) {
  return text
    .split(PARAGRAPH_BREAK)
    .filter((block) => block.trim())
    .map((block, index) => (
      <p key={index} style={keepLines || block.includes("\n") ? { whiteSpace: "pre-line" } : undefined}>
        {inline(block)}
      </p>
    ));
}

export default function HowToWriteLyricsWithAiPage({ content, config }: Props) {
  const t = uiStringsFor("en");
  const sections = content.sections ?? [];
  const faq = content.faq ?? [];
  const ctas = content.ctas ?? [];
  const primary = ctas.find((c) => c.primary) ?? ctas[0];
  const secondary = ctas.find((c) => c !== primary);
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath="/how-to-write-lyrics-with-ai/" />
      <main id="main">
        <header className="al-page-head">
          <Container>
            <h1>{inline(content.h1)}</h1>
          </Container>
        </header>
        {content.heroText ? (
          <Container>
            <div className="ss-hero-intro ss-flow">{paragraphs(content.heroText)}</div>
          </Container>
        ) : null}
        {sections.map((s, i) => (
          <Section key={s.id} id={s.id} title={s.title} band={i % 2 === 1}>
            {s.body ? <Fragment>{paragraphs(s.body)}</Fragment> : null}
            {s.items?.length ? (
              <Points
                items={s.items.map((item) => ({
                  title: inline(item.title),
                  body: <Fragment>{paragraphs(item.body, true)}</Fragment>,
                }))}
              />
            ) : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title={t.faqTitle} band>
            <Faq items={faq.map((f) => ({ question: f.question, answer: f.answer }))} />
          </Section>
        ) : null}
        <Section id="start">
          {primary ? <p><a className="ss-primary al-closing-link" href={primary.href}>{primary.label}</a></p> : null}
          {secondary ? <p><a href={secondary.href}>{secondary.label}</a></p> : null}
        </Section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
