import type { ReactNode } from "react";
import type { PageSection } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";

export type Plan = { name: string; price: string; period: string; terms?: string; billing: "month" | "year"; description: ReactNode; action: string; featured?: boolean; once?: boolean };

/** The plans as the approved copy states them, read from the pricing page's own "plans" section. */
export function plansFrom(section: PageSection | undefined, language: string): Plan[] {
  const t = uiStringsFor(language || "en");
  return (section?.items ?? []).map((item, index) => {
    const body = item.body ?? "";
    const amount = /\$(\d+)/.exec(body)?.[1] ?? "0";
    const button = /Button:\s*([^.]+?)\.?\s*$/.exec(body)?.[1]?.trim() ?? "";
    const yearly = /yearly/i.test(item.title ?? "");
    const once = !/month/.test(item.title ?? "") && /once/i.test(body);
    const sentences = body.replace(/\s*Button:[^.]+\.\s*$/, "").split(/(?<=\.)\s+/);
    return {
      name: item.title ?? "",
      price: `$${amount}`,
      period: once ? "" : t.perMonth,
      terms: yearly ? (/\$\d+ a year/.exec(body)?.[0] ?? undefined) : undefined,
      billing: yearly ? "year" : "month",
      description: sentences.slice(0, 2).join(" "),
      action: button,
      featured: index === 1,
      once,
    } as Plan;
  });
}
