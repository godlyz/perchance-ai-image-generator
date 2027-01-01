import type { ReactNode } from "react";
import type { SiteConfig } from "@/lib/site-config";
import type { PageContent, PageSection } from "@/lib/content";
import { Closing, Faq, Section, inline } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";

export type NativePageProps = { route: SiteConfig["routes"][number]; content: PageContent; config: SiteConfig; language?: string };

export function useStrings(language: string) {
  return uiStringsFor(language || "en");
}

/** One page: skip link, header, the single main, footer. */
export function PageShell({ config, language, children }: { config: SiteConfig; language?: string; children: ReactNode }) {
  const t = useStrings(language ?? "en");
  return (
    <>
      <a className="ss-skip" href="#main">{t.skipToContent}</a>
      <SiteHeader config={config} />
      <main id="main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}

/** Paragraphs of a body, split on blank lines, with the copy's own links. */
export function Body({ text }: { text: string | undefined }) {
  const parts = (text ?? "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  if (!parts.length) return null;
  return <>{parts.map((p, i) => <p key={i}>{inline(p)}</p>)}</>;
}

/** The page's own title: the h1 and, beside it on a desktop, its one-line intro. */
export function PageTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="pc-pagehead">
      <h1 className="pc-title">{title}</h1>
      {intro ? <p className="pc-intro">{inline(intro)}</p> : null}
    </header>
  );
}

function DataTable({ section }: { section: PageSection }) {
  const table = section.table;
  if (!table) return null;
  return (
    <div className="ss-scroll pc-tablewrap">
      {table.lastCheckedAt ? (
        <p className="pc-checked"><time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time></p>
      ) : null}
      <table className="pc-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead><tr><th scope="col">{table.columns.length ? "" : null}</th>{table.columns.map((c, i) => <th scope="col" key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>{row.cells.map((cell, j) => j === 0 ? <th scope="row" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type SectionListProps = {
  sections: readonly PageSection[];
  faq?: PageContent["faq"];
  /** What the closing action is called, in the tool's own verb. */
  actionLabel: string;
  /** Rendered under a section's lead, by its id. */
  extra?: (id: string) => ReactNode;
  /** Rendered halfway down a section's items list, by its id. */
  extraMid?: (id: string) => ReactNode;
};

/** The page's sections in their approved order, each answered once. */
export function SectionList({ sections, faq, actionLabel, extra, extraMid }: SectionListProps) {
  return (
    <>
      {sections.map((section, index) => {
        if (section.id === "faq") {
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body} band={index % 2 === 1}>
              <Faq items={faq ?? []} />
              <DataTable section={section} />
            </Section>
          );
        }
        if (section.id === "start-now") {
          return (
            <Closing key={section.id} id={section.id} title={section.title} line={section.body}
              action={<a className="ss-button ss-button-primary" href="#tool">{actionLabel}</a>} />
          );
        }
        const steps = (section.steps ?? []).map((s) => ({ title: s.title, text: s.body ?? "" }));
        const items = (section.items ?? []).map((s) => ({ title: s.title, text: s.body ?? "" }));
        return (
          <Section key={section.id} id={section.id} title={section.title} band={index % 2 === 1}>
            <Body text={section.body} />
            {steps.length ? <ol className="pc-steps">{steps.map((s, i) => <li key={i}><strong>{inline(s.title)}</strong>{s.text ? <span> {inline(s.text)}</span> : null}</li>)}</ol> : null}
            {items.length ? (() => {
              const mid = extraMid?.(section.id) ?? null;
              const list = (slice: typeof items) => (
                <ul className="pc-list">{slice.map((s, i) => <li key={i}><strong>{inline(s.title)}</strong>{s.text ? <span> {inline(s.text)}</span> : null}</li>)}</ul>
              );
              if (!mid || items.length < 2) return list(items);
              const splitAt = Math.ceil(items.length / 2);
              return <>{list(items.slice(0, splitAt))}{mid}{list(items.slice(splitAt))}</>;
            })() : null}
            <DataTable section={section} />
            {extra?.(section.id)}
          </Section>
        );
      })}
    </>
  );
}
