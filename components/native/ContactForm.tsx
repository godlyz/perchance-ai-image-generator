"use client";

import { useState, type FormEvent } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

/** The contact form, posted to the site's own Worker; the status line says whether the message was stored. */
export function ContactForm({ language }: { language?: string }) {
  const t = uiStringsFor(language || "en");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 2) {
      setStatus(t.contactInvalid);
      return;
    }
    setBusy(true);
    setStatus(t.sending);
    let next = t.sendFailed;
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message, page: "/contact/" }),
      });
      if (res.ok) next = t.sent;
      else if (res.status === 503) next = t.contactUnavailable;
    } catch {
      next = t.sendFailed;
    }
    setStatus(next);
    setBusy(false);
  };

  return (
    <form className="pc-form" data-shipsite-contact onSubmit={submit}>
      <label htmlFor="c-email">{t.emailLabel}</label>
      <input id="c-email" type="email" name="email" autoComplete="email" required />
      <label htmlFor="c-message">{t.messageLabel}</label>
      <textarea id="c-message" name="message" rows={6} placeholder={t.messagePlaceholder} required />
      <p className="pc-fieldhint">{t.contactPrivacy}</p>
      <button className="ss-button ss-button-primary" type="submit" aria-busy={busy} disabled={busy}>
        {busy ? t.sending : t.send}
      </button>
      <p data-shipsite-status role="status" aria-live="polite">
        {status}
      </p>
    </form>
  );
}

export default ContactForm;
