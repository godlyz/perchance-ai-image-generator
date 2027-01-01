"use client";

// The site's own analytics loader. Shipsite keeps lib/site-config.json's
// analyticsTags current; this component renders nothing and, on the
// production build only, appends each configured tag's bootstrap and script
// to document.head. Every URL in this file is one of the vendors below —
// it names no other address. Tags are never duplicated: a script that is
// already in the head (by src, or by this loader's marker) is skipped.
import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

const MARKER = "data-shipsite-analytics";

function scriptAlreadyLoaded(src: string): boolean {
  return Array.from(document.head.querySelectorAll("script")).some(
    (node) => typeof node.src === "string" && node.src === src,
  );
}

function appendScript(src: string, attrs?: Record<string, string>): void {
  if (scriptAlreadyLoaded(src)) return;
  const script = document.createElement("script");
  script.src = src;
  script.async = true;
  script.setAttribute(MARKER, "");
  if (attrs) {
    for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
  }
  document.head.appendChild(script);
}

export default function AnalyticsLoader() {
  useEffect(() => {
    // The workflow compiles with NEXT_PUBLIC_BUILD_ENV=production only for
    // the live site; previews and dev builds leave this a no-op.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = (siteConfig as unknown as { analyticsTags?: AnalyticsTags }).analyticsTags;
    if (!tags || typeof tags !== "object") return;

    // Google Analytics 4
    if (typeof tags.ga4 === "string" && tags.ga4) {
      const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag() { w.dataLayer!.push(arguments); };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`);
    }

    // Google Tag Manager
    if (typeof tags.gtm === "string" && tags.gtm) {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`);
    }

    // Microsoft Clarity
    if (typeof tags.clarity === "string" && tags.clarity) {
      const w = window as unknown as { clarity?: ((...args: unknown[]) => void) & { q?: unknown[] } };
      w.clarity =
        w.clarity ||
        function clarity(...args: unknown[]) {
          (w.clarity!.q = w.clarity!.q || []).push(args);
        };
      appendScript(`https://www.clarity.ms/tag/${tags.clarity}`);
    }

    // Cloudflare Web Analytics (beacon token)
    if (typeof tags.cloudflare === "string" && tags.cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    // Plausible (src and domain both read from the config, never written here)
    if (tags.plausible && typeof tags.plausible.src === "string" && tags.plausible.src) {
      try {
        const url = new URL(tags.plausible.src);
        if (url.protocol === "https:") {
          appendScript(tags.plausible.src, {
            "data-domain": typeof tags.plausible.domain === "string" ? tags.plausible.domain : "",
          });
        }
      } catch {
        // invalid src in the config: skip this tag
      }
    }
  }, []);

  return null;
}
