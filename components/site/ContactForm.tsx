"use client";

import { useState } from "react";
import type { ContactStrings } from "@/lib/ui-strings";

/** The site's contact form: posted to the site's own Worker, which keeps it in its inbox. */
export function ContactForm({ t, path }: { t: ContactStrings; path: string }) {
  const [status, setStatus] = useState<"" | "sending" | "sent" | "failed">("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (status === "sending") return;
    setStatus("sending");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path,
          name: String(new FormData(form).get("name") ?? ""),
          email: String(new FormData(form).get("email") ?? ""),
          message: String(new FormData(form).get("message") ?? ""),
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("failed");
    }
  }
  return (
    <form className="al-form" data-shipsite-contact onSubmit={submit}>
      <div className="al-form-row">
        <label htmlFor="c-name">{t.name}</label>
        <input id="c-name" name="name" type="text" autoComplete="name" />
      </div>
      <div className="al-form-row">
        <label htmlFor="c-email">{t.email}</label>
        <input id="c-email" name="email" type="email" autoComplete="email" required aria-describedby="c-status" />
      </div>
      <div className="al-form-row">
        <label htmlFor="c-message">{t.message}</label>
        <textarea id="c-message" name="message" rows={7} required aria-describedby="c-status" />
      </div>
      <button className="ss-primary al-form-send" type="submit" aria-busy={status === "sending"}>
        {status === "sending" ? t.sending : t.send}
      </button>
      <p className="al-form-status" data-shipsite-status role="status" aria-live="polite">
        {status === "sent" ? t.sent : status === "failed" ? t.failed : status === "sending" ? t.sending : ""}
      </p>
    </form>
  );
}
