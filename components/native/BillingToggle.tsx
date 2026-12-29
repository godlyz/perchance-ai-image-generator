import type { ReactNode } from "react";
import { PlanCard, Plans } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

import type { Plan } from "./plans";

/** The tiers side by side with the kit's monthly/yearly switch. Both sets are in the page; the switch shows one. */
export function BillingToggle({ plans, language }: { plans: Plan[]; language: string }) {
  const t = uiStringsFor(language || "en");
  const paid = plans.some((p) => p.billing === "year");
  const periods = paid ? ({ month: t.monthly, year: t.yearly } satisfies Record<"month" | "year", ReactNode>) : undefined;
  return (
    <Plans periods={periods}>
      {plans.map((plan) => (
        <PlanCard
          key={`${plan.billing}-${plan.name}`}
          name={plan.name}
          price={plan.price}
          period={plan.period}
          terms={plan.terms}
          billing={plan.billing}
          featured={plan.featured}
          action={plan.price === "$0"
            ? <a className="ss-button ss-button-primary" href="/">{plan.action}</a>
            : <span className="pc-soon">{t.comingSoon}</span>}
        >
          <p>{plan.description}</p>
        </PlanCard>
      ))}
    </Plans>
  );
}
