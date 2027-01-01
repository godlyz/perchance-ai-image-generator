// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; a tool's labels, buttons, states and the
// chrome's own words come from here, by key.

/** Every string the site's code uses, in the primary language. */
const primary = {
  // Header and footer
  menuLabel: "Menu",
  accountLabel: "Account",
  freePlanNote: "Free plan",
  madeWith: "Made with",

  // Tool: labels
  toolLabel: "Image generation setup",
  promptLabel: "Describe your picture",
  promptPlaceholder: "A red barn at golden hour, long shadows, a dusty lane",
  styleLabel: "Style",
  styleNone: "None",
  ratioLabel: "Aspect ratio",
  seedLabel: "Seed",
  seedNew: "New seed",
  seedPlaceholder: "Optional",
  seedHint: "Blank gives a random seed; the same seed and prompt give the same picture again.",
  moreOptions: "More options",
  sizeLabel: "Size",
  sizeValue: "Long edge 512 px",

  // Tool: states
  startEmpty: "Write a prompt first",
  startReady: "Build my prompt",
  startHint: "Add a prompt, then press to build the setup.",
  startAgain: "Update setup",
  errorEmpty: "Write a prompt first: one line about what should be in the picture.",
  promptHint: "One to two sentences. Say the subject, the light and the mood.",

  // Tool: result
  resultTitle: "Your setup",
  fullPrompt: "Full prompt",
  pixelSize: "Pixel size",
  seed: "Seed",
  words: "words",
  inPrompt: "in your prompt",
  copy: "Copy prompt",
  copied: "Copied",
  copyFailed: "Copy failed: select the prompt text and copy it by hand.",
  undo: "Undo sample",
  sampleLoaded: "Sample loaded. Undo brings back your own text.",

  // Samples
  samplesTitle: "See what a setup looks like",
  sample: "sample",
  before: "What you type",
  result: "What you get",
  tryIt: "Try this sample",
  tryExample: "Use an example prompt",

  // Page chrome
  skipToContent: "Skip to content",
  salesClosed: "Checkout is not open yet, so nothing can be bought today. The plans are listed here as they will be sold.",
  monthly: "Monthly",
  yearly: "Yearly",
  billingPeriod: "Billing period",
  perMonth: "per month",
  comingSoon: "Coming soon",

  // Contact form
  emailLabel: "Email for the reply",
  messageLabel: "Your message",
  messagePlaceholder: "What went wrong, or what do you need?",
  send: "Send message",
  sending: "Sending…",
  sent: "Your message is stored. We reply to the email you gave.",
  sendFailed: "The message was not stored. Check both fields and send again.",
  contactInvalid: "Add an email address and a message.",
  contactUnavailable: "The contact form is not connected at the moment. Please try again later.",
  copyPrompt: "Copy prompt",
  generateFree: "Generate an image free",

  // Figures on the home page, drawn in code
  mapOnDevice: "On this page, on your device",
  mapInGenerator: "In your image generator",
  mapCaption: "Your words leave your device only in the line you paste.",
  mapFreeNote: "$0 · no account · no daily count · no ads",
  mapPaste: "copy & paste",
  mapWordCount: "Word count",
  mapPicture: "Your picture",
  mapWeakTitle: "Too little to go on",
  mapReadyTitle: "Ready for the card",
  mapTipCaption: "Name the subject, add the light, keep near twenty words.",
  contactPrivacy: "Only your email and message are stored, to reply to you.",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots. */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it. */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it. */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
