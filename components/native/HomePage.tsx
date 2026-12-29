import type { NativePageProps } from "./page-kit";
import { PageShell, SectionList } from "./page-kit";
import { HeroTool } from "@/components/Layout";
import { SetupTool } from "./SetupTool";
import { useStrings } from "./page-kit";
import { uiStringsFor } from "@/lib/ui-strings";

/** Home: the setup tool first, then what a visitor asks about it, back to the tool. */
export default function HomePage({ content, config, language }: NativePageProps) {
  const t = useStrings(language ?? "en");
  const lead = (content.ctas ?? [])[0]?.label ?? t.copyPrompt;
  return (
    <PageShell config={config} language={language ?? "en"}>
      <HeroTool id="tool" title={content.h1} intro={content.heroText}>
        <SetupTool t={t} />
      </HeroTool>
      <SectionList sections={content.sections} faq={content.faq} actionLabel={lead} />
    </PageShell>
  );
}
