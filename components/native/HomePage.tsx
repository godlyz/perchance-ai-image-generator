import type { ReactNode } from "react";
import type { NativePageProps } from "./page-kit";
import { PageShell, SectionList, useStrings } from "./page-kit";
import { HeroTool } from "@/components/Layout";
import { SetupTool } from "./SetupTool";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

/** What stays on the device, then the one paste that leaves it. */
function PathMap({ t }: { t: UiStrings }) {
  return (
    <figure className="pc-map">
      <div className="pc-map-row">
        <div className="pc-map-box">
          <strong>{t.mapOnDevice}</strong>
          <ul>
            <li>{t.promptLabel}</li>
            <li>{t.styleLabel}</li>
            <li>{t.sizeValue}</li>
            <li>{t.seedLabel}</li>
            <li>{t.mapWordCount}</li>
          </ul>
          <p>{t.mapFreeNote}</p>
        </div>
        <span className="pc-map-link">→ {t.mapPaste} →</span>
        <div className="pc-map-box">
          <strong>{t.mapInGenerator}</strong>
          <p>{t.fullPrompt} → {t.mapPicture}</p>
        </div>
      </div>
      <figcaption>{t.mapCaption}</figcaption>
    </figure>
  );
}

/** A too-short prompt against one the card is ready for. */
function PromptMap({ t }: { t: UiStrings }) {
  return (
    <figure className="pc-map">
      <div className="pc-map-row">
        <div className="pc-map-box">
          <strong>{t.mapWeakTitle}</strong>
          <p>a barn</p>
        </div>
        <span className="pc-map-link" aria-hidden="true">→</span>
        <div className="pc-map-box">
          <strong>{t.mapReadyTitle}</strong>
          <p>{t.promptPlaceholder}</p>
        </div>
      </div>
      <figcaption>{t.mapTipCaption}</figcaption>
    </figure>
  );
}

/** Home: the setup tool first, then what a visitor asks about it, back to the tool. */
export default function HomePage({ content, config, language }: NativePageProps) {
  const t = useStrings(language ?? "en");
  const lead = t.startEmpty;
  const extraMid = (id: string): ReactNode =>
    id === "free-and-terms" ? <PathMap t={t} /> : null;
  const extra = (id: string): ReactNode =>
    id === "prompt-tips" ? <PromptMap t={t} /> : null;
  return (
    <PageShell config={config} language={language ?? "en"}>
      <HeroTool id="tool" title={content.h1} intro={content.heroText}>
        <SetupTool t={t} />
      </HeroTool>
      <SectionList sections={content.sections} faq={content.faq} actionLabel={lead} extra={extra} extraMid={extraMid} />
    </PageShell>
  );
}
