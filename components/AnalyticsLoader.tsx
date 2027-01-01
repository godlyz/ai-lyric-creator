"use client";

import { useEffect } from "react";

export type AnalyticsTags = {
  ga4?: string;
  gtm?: string;
  clarity?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};

/**
 * Loads the owner's analytics tags from lib/site-config.json on the production
 * build only. Renders nothing: the vendors' bootstraps run in this effect and
 * each tag's script element is appended to <head> once (no duplicates).
 */
export default function AnalyticsLoader({ tags }: { tags?: AnalyticsTags }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (!tags) return;
    if (document.head.querySelector("script[data-shipsite-analytics]")) return;

    const add = (attrs: Record<string, string>) => {
      const s = document.createElement("script");
      s.async = true;
      s.setAttribute("data-shipsite-analytics", "");
      for (const [k, v] of Object.entries(attrs)) {
        if (v) s.setAttribute(k, v);
      }
      document.head.appendChild(s);
    };

    const w = window as unknown as {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: (...args: unknown[]) => void;
    };

    if (tags.ga4) {
      w.dataLayer = w.dataLayer || [];
      // gtag must push its arguments object itself. A rest parameter pushes a
      // plain array, which gtag.js ignores — the script loads but GA4 records
      // nothing (BPM Finder, 2026-12-07).
      w.gtag = function () {
        w.dataLayer!.push(arguments);
      };
      w.gtag("js", new Date());
      w.gtag("config", tags.ga4);
      add({ src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tags.ga4)}` });
    }

    if (tags.gtm) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      add({ src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(tags.gtm)}` });
    }

    if (tags.clarity) {
      w.clarity =
        w.clarity ||
        function () {
          const fn = w.clarity as ((...a: unknown[]) => void) & { q?: unknown[] };
          fn.q = fn.q || [];
          fn.q.push(arguments);
        };
      add({ src: `https://www.clarity.ms/tag/${encodeURIComponent(tags.clarity)}` });
    }

    if (tags.cloudflare) {
      add({
        src: "https://static.cloudflareinsights.com/beacon.min.js",
        "data-cf-beacon": JSON.stringify({ token: tags.cloudflare }),
      });
    }

    if (tags.plausible?.src) {
      try {
        if (new URL(tags.plausible.src).protocol === "https:") {
          add({
            src: tags.plausible.src,
            ...(tags.plausible.domain ? { "data-domain": tags.plausible.domain } : {}),
          });
        }
      } catch {
        // An unparseable or non-https plausible URL is skipped, never loaded.
      }
    }
  }, [tags]);

  return null;
}
