import type { NativePageProps } from "./page-kit";
import { PageShell, PageTitle, SectionList, Body } from "./page-kit";
import { uiStringsFor } from "@/lib/ui-strings";
import { ContactForm } from "./ContactForm";

/** Contact: the form where the eye lands, what to send beside it. */
export default function ContactPage({ content, config, language }: NativePageProps) {
  const t = uiStringsFor(language || "en");
  const first = content.sections[0];
  const rest = content.sections.slice(1);
  const actionLabel = content.ctas?.[0]?.label ?? t.generateFree;
  return (
    <PageShell config={config} language={language ?? "en"}>
      <PageTitle title={content.h1} intro={content.heroText} />
      <div className="ss-lines">
        <div className="ss-container pc-contact">
          <ContactForm language={language ?? "en"} />
          {first ? (
            <section className="pc-contact-aside" id={first.id} data-section>
              <h2>{first.title}</h2>
              <Body text={first.body} />
            </section>
          ) : null}
        </div>
      </div>
      <SectionList sections={rest} faq={content.faq} actionLabel={actionLabel} />
    </PageShell>
  );
}
