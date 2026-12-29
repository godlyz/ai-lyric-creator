import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections } from "@/components/site/PageSections";
import SyllableCounterTool from "@/components/native/SyllableCounterTool";
import { HeroTool } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type Props = { content: PageContent; config: SiteConfig };

const SAMPLE =
  "[Chorus]\nI hold the night inside my hands\nEvery street light knows my name\nRunning till the morning comes\nCarry me home again\n";

export default function SyllableCounterPage({ content, config }: Props) {
  const t = uiStringsFor("en");
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath="/syllable-counter/" />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <SyllableCounterTool t={t} initial="" initialGenre="" sample={SAMPLE} />
        </HeroTool>
        <PageSections content={content} t={t} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
