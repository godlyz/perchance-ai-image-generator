"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Field, Fields, PrimaryAction, ToolFrame } from "@/components/Layout";
import { ToolResults } from "@/components/ToolResults";
import type { UiStrings } from "@/lib/ui-strings";

// The setup the page computes from the visitor's prompt: no picture is drawn
// here, the result is the full prompt, its pixel size, the seed and the count.

export type SetupInput = { prompt: string; style: StyleId; ratio: RatioId; seed: number };
export type Setup = { prompt: string; fullPrompt: string; width: number; height: number; seed: number; words: number };

export const STYLES = [
  { id: "none", phrase: "" },
  { id: "photo", phrase: "photorealistic photograph", label: "Photorealistic" },
  { id: "ink", phrase: "ink sketch on paper", label: "Ink sketch" },
  { id: "anime", phrase: "anime illustration", label: "Anime" },
  { id: "watercolour", phrase: "watercolour painting", label: "Watercolour" },
  { id: "render", phrase: "3D render", label: "3D render" },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];

export const RATIOS = [
  { id: "1:1", w: 512, h: 512 },
  { id: "4:3", w: 512, h: 384 },
  { id: "3:4", w: 384, h: 512 },
  { id: "16:9", w: 512, h: 288 },
  { id: "9:16", w: 288, h: 512 },
] as const;
export type RatioId = (typeof RATIOS)[number]["id"];

export const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** The pure engine: the same function for a visitor's text and for a sample. */
export function buildSetup(input: SetupInput): Setup {
  const prompt = input.prompt.trim().replace(/\s+/g, " ");
  const phrase = STYLES.find((s) => s.id === input.style)?.phrase ?? "";
  const ratio = RATIOS.find((r) => r.id === input.ratio) ?? RATIOS[0];
  const seed = Number.isFinite(input.seed) ? Math.abs(Math.floor(input.seed)) % 1_000_000 : 0;
  return { prompt, fullPrompt: phrase ? `${prompt}, ${phrase}` : prompt, width: ratio.w, height: ratio.h, seed, words: countWords(prompt) };
}

export const randomSeed = () => Math.floor(Math.random() * 1_000_000);

export const SAMPLES: { id: string; prompt: string; style: StyleId; ratio: RatioId; seed: number }[] = [
  { id: "barn", prompt: "A red barn at golden hour", style: "photo", ratio: "16:9", seed: 4172 },
  { id: "fox", prompt: "A fox curled asleep under a pine tree in light snow", style: "ink", ratio: "1:1", seed: 90210 },
  { id: "street", prompt: "A girl with a yellow umbrella waiting at a tram stop in the rain", style: "anime", ratio: "9:16", seed: 7 },
];

function SetupCard({ setup, t, live = false }: { setup: Setup; t: UiStrings; live?: boolean }) {
  return (
    <div className="pc-card" data-tool-output={live ? "" : undefined}>
      <p className="pc-card-prompt">{setup.fullPrompt}</p>
      <dl className="pc-figures">
        <div><dt>{t.pixelSize}</dt><dd>{setup.width} × {setup.height}</dd></div>
        <div><dt>{t.words}</dt><dd>{setup.words}</dd></div>
        <div><dt>{t.seed}</dt><dd className="seed">{setup.seed}</dd></div>
      </dl>
    </div>
  );
}

export function SetupTool({ t }: { t: UiStrings }) {
  const [input, setInput] = useState<SetupInput>({ prompt: "", style: "photo", ratio: "1:1", seed: 4172 });
  useEffect(() => { setInput((v) => (v.prompt ? v : { ...v, seed: randomSeed() })); }, []);
  // Once started, the result follows the controls live (a new seed or style shows at once).
  const [started, setStarted] = useState(false);
  const [state, setState] = useState<"idle" | "error" | "success">("idle");
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");
  const [notice, setNotice] = useState("");
  const undo = useRef<SetupInput | null>(null);
  const promptRef = useRef<HTMLTextAreaElement>(null);

  const ready = input.prompt.trim().length > 0;

  const start = () => {
    if (!ready) {
      setState("error");
      promptRef.current?.focus();
      return;
    }
    setStarted(true);
    setState("success");
    setCopied("idle");
  };

  const copy = async () => {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.fullPrompt);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
  };

  const trySample = (id: string) => {
    const sample = SAMPLES.find((s) => s.id === id);
    if (!sample) return;
    undo.current = { ...input };
    const next = { prompt: sample.prompt, style: sample.style, ratio: sample.ratio, seed: sample.seed };
    setInput(next);
    setStarted(true);
    setState("success");
    setCopied("idle");
    setNotice(t.sampleLoaded);
  };

  const undoSample = () => {
    if (!undo.current) return;
    const back = undo.current;
    undo.current = null;
    setInput(back);
    const ok = back.prompt.trim().length > 0;
    setStarted(ok);
    setState(ok ? "success" : "idle");
    setNotice("");
  };

  const setup = started ? buildSetup(input) : null;
  const result: ReactNode = setup ? (
    <div className="pc-result">
      <h2 className="pc-result-title">{t.resultTitle}</h2>
      <SetupCard setup={setup} t={t} live />
      <div className="pc-result-actions">
        <button type="button" className="ss-secondary pc-copy" onClick={copy}>{copied === "done" ? t.copied : t.copy}</button>
        {notice ? <button type="button" className="pc-link" onClick={undoSample}>{t.undo}</button> : null}
      </div>
      {copied === "failed" ? <p className="pc-error" role="alert">{t.copyFailed}</p> : null}
      {notice ? <p className="pc-note" role="status">{notice}</p> : null}
    </div>
  ) : null;

  return (
    <div data-capability="generate-image" data-operation="tool-spec" data-state={setup ? "success" : state === "error" ? "error" : "idle"} data-error={state === "error" ? "empty_prompt" : undefined} className="pc-capability">
    <ToolFrame
      id="tool"
      label={t.toolLabel}
      state={started ? "success" : state === "error" ? "error" : "idle"}
      error={state === "error" ? "empty_prompt" : undefined}
      input={
        <form className="pc-form pc-tool" onSubmit={(e) => { e.preventDefault(); start(); }}>
          <Field label={t.promptLabel} value={state === "error" ? t.errorEmpty : undefined}>
            <textarea className="pc-prompt" aria-describedby="pc-prompt-hint" ref={promptRef} name="prompt" rows={3} placeholder={t.promptPlaceholder} value={input.prompt}
              aria-invalid={state === "error" || undefined}
              onChange={(e) => { setInput({ ...input, prompt: e.target.value }); if (state === "error") setState("idle"); }} />
          </Field>
          {state !== "error" ? <p id="pc-prompt-hint" className="ss-hint pc-fieldhint">{t.promptHint}</p> : null}
          <Fields columns={2}>
            <Field label={t.styleLabel}>
              <select name="style" aria-label={t.styleLabel} value={input.style} onChange={(e) => setInput({ ...input, style: e.target.value as StyleId })}>
                {STYLES.map((s) => <option key={s.id} value={s.id}>{s.id === "none" ? t.styleNone : s.label}</option>)}
              </select>
            </Field>
            <Field label={t.ratioLabel}>
              <select name="ratio" aria-label={t.ratioLabel} value={input.ratio} onChange={(e) => setInput({ ...input, ratio: e.target.value as RatioId })}>
                {RATIOS.map((r) => <option key={r.id} value={r.id}>{r.id} · {r.w} × {r.h}</option>)}
              </select>
            </Field>
            <Field label={t.seedLabel}>
              <div className="pc-seed">
                <output className="seed" name="seed" data-output="seed" aria-live="polite">{input.seed}</output>
                <button type="button" className="ss-secondary pc-seed-new" onClick={() => setInput({ ...input, seed: randomSeed() })}>{t.seedNew}</button>
              </div>
            </Field>
          </Fields>
          <PrimaryAction type="submit">
            {ready ? t.startReady : t.startEmpty}
          </PrimaryAction>
          {ready ? null : <p className="pc-notready">{t.startHint}</p>}
        </form>
      }
      result={result}
      options={<p className="pc-size">{t.sizeLabel}: {t.sizeValue}</p>}
      optionsLabel={t.moreOptions}
    >
      <ToolResults title={t.samplesTitle}
        samples={SAMPLES.map((s) => ({ id: s.id, label: s.prompt,
          before: <p className="pc-before">{s.prompt}</p>, result: <SetupCard setup={buildSetup(s)} t={t} /> }))}
        labels={{ sample: t.sample, before: t.before, result: t.result, tryIt: t.tryIt }} onTry={trySample} />
    </ToolFrame>
    </div>
  );
}
