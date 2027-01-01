import type { ReactNode } from "react";
import { Container, inline } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections } from "@/components/site/PageSections";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";
import type { UiStrings } from "@/lib/ui-strings";

/**
 * A page whose first job is its words: the title and its one lede, then the
 * tool or form the page is about (when it has one), then its sections.
 */
export function ContentPage({ content, config, t, path, toolHref, children }: {
  content: PageContent; config: SiteConfig; t: UiStrings; path: string; toolHref?: string; children?: ReactNode;
}) {
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath={path} />
      <main id="main">
        <header className="al-page-head">
          <Container>
            <h1>{inline(content.h1)}</h1>
            <p>{inline(content.heroText)}</p>
          </Container>
        </header>
        {children}
        <PageSections content={content} t={t} toolHref={toolHref} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
