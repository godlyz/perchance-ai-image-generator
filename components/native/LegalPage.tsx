import type { NativePageProps } from "./page-kit";
import { PageShell, Body } from "./page-kit";
import { Section, inline } from "@/components/Layout";

/** A legal page: its policy as reading text, nothing to operate. */
export function LegalPage({ content, config, language }: NativePageProps) {
  return (
    <PageShell config={config} language={language ?? "en"}>
      <header className="pc-pagehead ss-container">
        <h1 className="pc-title">{content.h1}</h1>
      </header>
      {content.sections.map((section, index) => (
        <Section key={section.id} id={section.id} title={section.title} band={index % 2 === 1}>
          <Body text={section.body} />
          {(section.items ?? []).length ? (
            <ul className="pc-list">{(section.items ?? []).map((item, i) => <li key={i}><strong>{item.title}</strong>{item.body ? <span> {inline(item.body)}</span> : null}</li>)}</ul>
          ) : null}
        </Section>
      ))}
    </PageShell>
  );
}
