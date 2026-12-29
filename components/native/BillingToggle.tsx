"use client";

import { useState, type ReactNode } from "react";
import { PlanCard, Section } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

import type { Plan } from "./plans";

export function BillingToggle({ plans, language }: { plans: Plan[]; language: string }) {
  const t = uiStringsFor(language || "en");
  const [period, setPeriod] = useState<"month" | "year">("month");
  const free = plans.filter((p) => p.price === "$0");
  const shown = [...free, ...plans.filter((p) => p.price !== "$0" && (period === "month" ? p.billing === "month" && !p.once || p.once : p.billing === "year"))];
  return (
    <div className="pc-plans">
      <div className="pc-toggle" role="group" aria-label={t.billingPeriod}>
        {(["month", "year"] as const).map((p) => (
          <button key={p} type="button" className="pc-toggle-button" aria-pressed={period === p} onClick={() => setPeriod(p)}>{p === "month" ? t.monthly : t.yearly}</button>
        ))}
      </div>
      <div className="ss-cards">
        {shown.map((plan) => (
          <PlanCard key={plan.name} name={plan.name} price={plan.price} period={plan.period} terms={plan.terms} billing={plan.billing} featured={plan.featured}
           
            action={plan.price === "$0"
              ? <a className="ss-button ss-button-primary" href="/">{plan.action}</a>
              : <span className="pc-soon">{t.comingSoon}</span>}>
            <p>{plan.description}</p>
          </PlanCard>
        ))}
      </div>
    </div>
  );
}
