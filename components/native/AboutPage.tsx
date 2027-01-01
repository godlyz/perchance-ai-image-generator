import type { NativePageProps } from "./page-kit";
import { PageShell, PageTitle, SectionList } from "./page-kit";
import { uiStringsFor } from "@/lib/ui-strings";

/** About: who runs it and what it stands on, each stated once, ending at the tool. */
export default function AboutPage({ content, config, language }: NativePageProps) {
  const t = uiStringsFor(language || "en");
  const actionLabel = content.ctas?.[0]?.label ?? t.generateFree;
  return (
    <PageShell config={config} language={language ?? "en"}>
      <PageTitle title={content.h1} intro={content.heroText} />
      <SectionList sections={content.sections} faq={content.faq} actionLabel={actionLabel} />
    </PageShell>
  );
}
