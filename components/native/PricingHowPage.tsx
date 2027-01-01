import type { NativePageProps } from "./page-kit";
import { PageShell, PageTitle, SectionList } from "./page-kit";
import { Closing } from "@/components/Layout";

/** Pricing guide: how free and paid image tools charge, ending at the plans. */
export default function PricingHowPage({ content, config, language }: NativePageProps) {
  const cta = content.ctas?.[0];
  const rest = content.sections.filter((s) => s.id !== "start-now");
  const closing = content.sections.find((s) => s.id === "start-now");
  return (
    <PageShell config={config} language={language ?? "en"}>
      <PageTitle title={content.h1} intro={content.heroText} />
      <SectionList sections={rest} faq={content.faq} actionLabel={cta?.label ?? "See the plans"} />
      {closing ? (
        <Closing
          id="start-now"
          title={closing.title}
          line={closing.body}
          action={
            <a className="ss-button ss-button-primary" href={cta?.href ?? "/pricing/"}>
              {cta?.label ?? "See the plans"}
            </a>
          }
        />
      ) : null}
    </PageShell>
  );
}
