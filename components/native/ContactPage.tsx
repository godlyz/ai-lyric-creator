import { Container, Section } from "@/components/Layout";
import { ContentPage } from "@/components/site/ContentPage";
import { ContactForm } from "@/components/site/ContactForm";
import { uiStringsFor, contactStringsFor } from "@/lib/ui-strings";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent } from "@/lib/content";

type Props = { content: PageContent; config: SiteConfig };

export default function ContactPage({ content, config }: Props) {
  const t = uiStringsFor("en");
  return (
    <ContentPage content={content} config={config} t={t} path="/contact/" toolHref="/">
      <Section id="write" title={contactStringsFor("en").title}>
        <Container><ContactForm t={contactStringsFor("en")} path="/contact/" /></Container>
      </Section>
    </ContentPage>
  );
}
