import type { NativeRouteProps } from "./registry";

import { HeroTool } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PageSections } from "@/components/site/PageSections";
import LyricCreatorTool from "./LyricCreatorTool";
import { uiStringsFor } from "@/lib/ui-strings";

const SAMPLE = { topic: "Missing the last bus home", genre: "Pop", details: "a rainy Tuesday, an unread text" };

export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="ss-skip" href="#main">{t.skip}</a>
      <SiteHeader config={config} currentPath="/" />
      <main id="main">
        <HeroTool id="tool" title={content.h1} intro={content.heroText}>
          <LyricCreatorTool t={t} sample={SAMPLE} freeAccount={true} />
        </HeroTool>
        <PageSections content={content} t={t} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
