import { ContentPage } from "@/components/site/ContentPage";
import { uiStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type Props = { content: PageContent; config: SiteConfig };

export default function PrivacyPage({ content, config }: Props) {
  return <ContentPage content={content} config={config} t={uiStringsFor("en")} path="/privacy/" toolHref="/" />;
}
