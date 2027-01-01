import type { NativePageProps } from "./page-kit";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageShell, PageTitle, SectionList, Body } from "./page-kit";
import { Section } from "@/components/Layout";
import { BillingToggle } from "./BillingToggle";
import { plansFrom } from "./plans";

/** Pricing: the tiers side by side, one comparison table, then the billing questions. */
export default function PricingPage({ content, config, language }: NativePageProps) {
  const t = uiStringsFor(language || "en");
  const plansSection = content.sections.find((s) => s.id === "plans");
  const plans = plansFrom(plansSection, language ?? "en");
  const rest = content.sections.filter((s) => s.id !== "plans");
  const actionLabel = content.ctas?.[0]?.label ?? t.generateFree;
  return (
    <PageShell config={config} language={language ?? "en"}>
      <PageTitle title={content.h1} intro={content.heroText} />
      <Section id="plans" title={plansSection?.title}>
        <Body text={plansSection?.body} />
        <BillingToggle plans={plans} language={language ?? "en"} />
        <p className="pc-note">{t.salesClosed}</p>
        <p className="pc-note">Comparing free and paid tools across the market? Read <a href="/ai-image-generator-pricing-how/">how AI image generator pricing works</a>.</p>
      </Section>
      <SectionList sections={rest} faq={content.faq} actionLabel={actionLabel} />
    </PageShell>
  );
}
