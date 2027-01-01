// AI Lyric Creator's own API: the three business routes (generate, rewrite,
// export), the payment paths and the contact form. Metered routes serve signed-in
// buyers only; the free tools run in the visitor's browser and never call these.
import { countSyllables } from "../lib/lyrics/syllables.ts";

const TIERS = { songwriter: { monthly: 400 }, studio: { monthly: 1000 } };
const RATE = { "/api/generate": 60, "/api/rewrite": 60, "/api/export": 120 };
const GENRES = new Set(["Pop", "Country", "Rap", "Rock"]);
const TARGETS = { Pop: 8, Country: 8, Rap: 11, Rock: 9 };

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

async function readJson(request) {
  try { return await request.json(); } catch { return null; }
}

async function sha256(text) {
  const data = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(data)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The signed-in account behind a request, or null. */
export async function sessionAccount(request, env) {
  const cookie = (request.headers.get("Cookie") ?? "").split(/;\s*/).find((c) => c.startsWith("shipsite_session="));
  const token = cookie ? decodeURIComponent(cookie.slice("shipsite_session=".length)) : "";
  if (!token || !env.DB) return null;
  try {
    const row = await env.DB.prepare("SELECT user_sub, user_email FROM shipsite_sessions WHERE token_hash=? AND expires_at > ? LIMIT 1")
      .bind(await sha256(token), new Date().toISOString()).first();
    return row?.user_sub ? { accountId: "usr_" + row.user_sub, email: row.user_email } : null;
  } catch { return null; }
}

async function planOf(env, accountId) {
  const sub = await env.DB.prepare("SELECT tier_id, status, pack_credits FROM subscriptions WHERE account_id=?").bind(accountId).first();
  const paid = Boolean(sub && sub.status === "active" && (TIERS[sub.tier_id] || sub.pack_credits > 0));
  return { sub, paid, tierId: paid ? (TIERS[sub.tier_id] ? sub.tier_id : "pack") : "free", limit: paid ? (TIERS[sub.tier_id]?.monthly ?? 0) + (sub.pack_credits ?? 0) : 0 };
}

/** Metered and rate-limited calls: inserts first, so a failed call still counts against the rate limit. */
async function takeAllowance(env, accountId, route) {
  const { sub, paid, tierId, limit } = await planOf(env, accountId);
  if (!paid) return { ok: false, response: json({ error: "no_paid_allowance", tier: "free", upgrade: "Songwriter", price: "$3.99" }, 402) };
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  const hour = now.toISOString().slice(0, 13);
  const since = new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);
  const db = env.DB;
  await db.batch([
    db.prepare("INSERT INTO rate_hits (account_id, hour, route, count) VALUES (?,?,?,1) ON CONFLICT(account_id,hour,route) DO UPDATE SET count=count+1").bind(accountId, hour, route),
    db.prepare("INSERT INTO usage_counts (account_id, day, route, count) VALUES (?,?,?,1) ON CONFLICT(account_id,day,route) DO UPDATE SET count=count+1").bind(accountId, day, route),
  ]);
  const hourRow = await db.prepare("SELECT count FROM rate_hits WHERE account_id=? AND hour=? AND route=?").bind(accountId, hour, route).first();
  if ((hourRow?.count ?? 0) > RATE[route]) {
    await db.prepare("UPDATE usage_counts SET count=count-1 WHERE account_id=? AND day=? AND route=?").bind(accountId, day, route).run();
    return { ok: false, response: json({ error: "rate_limited" }, 429) };
  }
  const usedRow = await db.prepare("SELECT SUM(count) AS n FROM usage_counts WHERE account_id=? AND day>=? AND route IN ('/api/generate','/api/rewrite')").bind(accountId, since).first();
  const used = usedRow?.n ?? 0;
  if (used > limit) {
    await db.prepare("UPDATE usage_counts SET count=count-1 WHERE account_id=? AND day=? AND route=?").bind(accountId, day, route).run();
    return { ok: false, response: json({ error: "no_paid_allowance", tier: tierId, remaining: 0, upgrade: "Studio", resetDay: sub?.reset_day ?? null }, 402) };
  }
  return { ok: true, remaining: limit - used, tierId };
}

async function gemini(env, prompt) {
  if (!env.GEMINI_API_KEY) throw Object.assign(new Error("gemini_not_connected"), { status: 503, code: "gemini_not_connected" });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL || "gemini-2.5-flash"}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.9, responseMimeType: "application/json" },
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 429) throw Object.assign(new Error("rate_limited"), { status: 429, code: "rate_limited" });
  if (!response.ok) throw Object.assign(new Error("gemini_error"), { status: 502, code: "gemini_error" });
  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  try { return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { throw Object.assign(new Error("gemini_bad_output"), { status: 502, code: "gemini_error" }); }
}

function markLines(lines, genre) {
  const target = TARGETS[genre] ?? 8;
  const rhymeOf = new Map();
  let letter = 65;
  return (Array.isArray(lines) ? lines : []).filter((l) => typeof l?.text === "string" && l.text.trim()).slice(0, 24).map((l) => {
    const text = l.text.trim().slice(0, 200);
    const syllables = countSyllables(text);
    const key = (text.toLowerCase().match(/[a-z']+/g) ?? []).slice(-2).join(" ").replace(/^(un|in|re)/, "");
    if (!rhymeOf.has(key)) rhymeOf.set(key, String.fromCharCode(Math.min(letter++, 90)));
    const diff = syllables - target;
    return { text, syllables, rhyme: rhymeOf.get(key), flag: diff === 0 ? null : `${Math.abs(diff)} ${diff > 0 ? "over" : "short"}` };
  });
}

const SYS = "You are a hit songwriter. Write original, concrete, singable lyrics in plain everyday language. Return only JSON.";

async function handleGenerate(env, body, accountId) {
  const topic = String(body?.topic ?? "").trim(), genre = String(body?.genre ?? ""), details = String(body?.details ?? "").trim();
  if (!topic || topic.length > 200 || !GENRES.has(genre) || details.length > 200) return json({ error: "invalid_request" }, 400);
  const took = await takeAllowance(env, accountId, "/api/generate");
  if (!took.ok) return took.response;
  try {
    const out = await gemini(env, `${SYS} Song topic: "${topic}". Genre: ${genre}${details ? `. Details to use: "${details}"` : ""}. Target syllables per line: ${TARGETS[genre]}. Write sections tagged [Verse 1], [Chorus], [Verse 2], [Chorus]; each with exactly 4 lines, the chorus rhyming AABB. Shape: {"sections":[{"tag":"[Verse 1]","lines":[{"text":"..."}]}]}.`);
    return json({ remaining: took.remaining, sections: (Array.isArray(out?.sections) ? out.sections : []).map((s) => ({ tag: String(s?.tag ?? "[Verse]"), lines: markLines(s?.lines, genre) })).filter((s) => s.lines.length) });
  } catch (error) {
    return json({ error: error.code || "generation_failed" }, error.status || 500);
  }
}

async function handleRewrite(env, body, accountId) {
  const line = String(body?.line ?? "").trim(), genre = String(body?.genre ?? ""), context = String(body?.context ?? "").trim();
  if (!line || line.length > 200 || !GENRES.has(genre) || context.length > 400) return json({ error: "invalid_request" }, 400);
  const took = await takeAllowance(env, accountId, "/api/rewrite");
  if (!took.ok) return took.response;
  try {
    const out = await gemini(env, `${SYS} Genre: ${genre}. Rewrite this lyric line three ways, each keeping its meaning and its final (rhyme) word, each as near ${TARGETS[genre]} syllables as natural:${context ? ` Song context: "${context}".` : ""} Line: "${line}". Shape: {"alternatives":[{"text":"..."}]}.`);
    return json({ remaining: took.remaining, alternatives: markLines(out?.alternatives, genre) });
  } catch (error) {
    return json({ error: error.code || "rewrite_failed" }, error.status || 500);
  }
}

function assemble(lines, format) {
  const out = [];
  for (const l of Array.isArray(lines) ? lines : []) {
    if (typeof l?.text !== "string" || !l.text.trim()) continue;
    if (l.tag && typeof l.tag === "string") out.push(l.tag);
    out.push(l.text.trim());
    if (format === "suno") out.push("");
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n") + "\n";
}

async function handleExport(request, env, body, accountId) {
  const format = String(body?.format ?? "");
  if (!["text", "suno", "udio"].includes(format)) return json({ error: "invalid_format" }, 400);
  const hour = new Date().toISOString().slice(0, 13);
  const db = env.DB;
  await db.prepare("INSERT INTO rate_hits (account_id, hour, route, count) VALUES (?,?,?,1) ON CONFLICT(account_id,hour,route) DO UPDATE SET count=count+1").bind(accountId, hour, "/api/export").run();
  const hit = await db.prepare("SELECT count FROM rate_hits WHERE account_id=? AND hour=? AND route='/api/export'").bind(accountId, hour).first();
  if ((hit?.count ?? 0) > RATE["/api/export"]) return json({ error: "rate_limited" }, 429);
  const text = assemble(body?.lines, format);
  if (!text.trim()) return json({ error: "invalid_request" }, 400);
  const exportId = "exp_" + (await sha256(accountId + Date.now() + text)).slice(0, 10);
  await db.prepare("INSERT INTO exports (id, account_id, format, text, created_at) VALUES (?,?,?,?,?)").bind(exportId, accountId, format, text, new Date().toISOString()).run();
  return json({ exportId, format, text });
}

// First-party measurement storage: one row per delivered browser event.
// Server-only names (checkout/purchase/refund settlement, trial_task) are the
// server's own writes with evs_ ids — a page may never claim them, so they are
// refused here rather than stored under a browser-supplied name.
const SERVER_ONLY_EVENTS = new Set(["checkout_started", "checkout_completed", "checkout_error", "purchase", "refund", "paid_task", "trial_task"]);
const EVENT_NAME = /^[a-z][a-z0-9_]{0,39}$/;

async function handleEvent(request, env) {
  const body = await readJson(request);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!EVENT_NAME.test(name)) return json({ ok: false, error: "invalid_event" }, 400);
  if (SERVER_ONLY_EVENTS.has(name)) return json({ ok: false, error: "server_only_event" }, 400);
  if (!env.DB) return json({ ok: false, error: "not_connected" }, 503);
  const eventPath = typeof body?.path === "string" && body.path ? body.path.slice(0, 200) : "/";
  let props = "{}";
  if (body?.props && typeof body.props === "object" && !Array.isArray(body.props)) {
    try { props = JSON.stringify(body.props).slice(0, 2000); } catch { props = "{}"; }
  }
  const sid = typeof body?.sid === "string" ? body.sid.slice(0, 64) : "";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const id = "evt_" + Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
  try {
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?,?,?,?,?,?)")
      .bind(id, name, eventPath, props, new Date().toISOString(), sid).run();
  } catch (error) {
    console.warn("event_not_stored", String(error?.message ?? error).slice(0, 120));
    return json({ ok: false, error: "not_stored" }, 503);
  }
  return json({ ok: true, id }, 202);
}

async function handleContact(request, env) {
  const body = await readJson(request);
  const email = String(body?.email ?? "").trim(), message = String(body?.message ?? "").trim();
  const name = String(body?.name ?? "").trim().slice(0, 120), path = String(body?.path ?? new URL(request.url).pathname).slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200 || !message || message.length > 5000) return json({ ok: false, error: "invalid_message" }, 400);
  if (!env.DB) return json({ ok: false, error: "not_connected" }, 503);
  try {
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, name, email, message) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), path, name || null, email, message).run();
  } catch { return json({ ok: false, error: "not_stored" }, 503); }
  return json({ ok: true });
}

/** Returns a Response when the request is one of the site's API calls, else null. */
export async function handleSiteApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (!path.startsWith("/api/")) return null;
  const method = request.method;
  const sameOrigin = (request.headers.get("Origin") ?? url.origin) === url.origin || (request.headers.get("Sec-Fetch-Site") ?? "same-origin") === "same-origin" || (request.headers.get("Sec-Fetch-Site") ?? "") === "none";
  if (method === "POST" && !sameOrigin) return json({ error: "cross_site_refused" }, 403);

  if (path === "/api/_site/events" && method === "POST") return handleEvent(request, env);
  if (path === "/api/_site/contact" && method === "POST") return handleContact(request, env);

  if (path === "/api/generate" || path === "/api/rewrite" || path === "/api/export") {
    if (method !== "POST") return json({ error: "method_not_allowed" }, 405);
    const account = await sessionAccount(request, env);
    if (!account) return json({ error: "unauthenticated" }, 401);
    const body = await readJson(request);
    if (!body) return json({ error: "invalid_request" }, 400);
    if (path === "/api/export") return handleExport(request, env, body, account.accountId);
    try {
      return path === "/api/generate" ? await handleGenerate(env, body, account.accountId) : await handleRewrite(env, body, account.accountId);
    } catch (error) {
      if (error?.message === "gemini_not_connected") return json({ error: "gemini_not_connected" }, 503);
      console.warn("lyric_api_failed", path, String(error?.message ?? error).slice(0, 120));
      return json({ error: "service_unavailable" }, 503);
    }
  }

  if (path.startsWith("/api/pay/")) {
    // Sales are closed and no payment platform is connected: nothing can be bought.
    if (path === "/api/pay/status" && (method === "GET" || method === "HEAD")) return json({ keysBound: false, mode: "setup", ready: false, project: env.SHIPSITE_PROJECT_ID ?? null, products: {} });
    if (path === "/api/pay/plan") {
      if (method !== "GET") return json({ error: "method_not_allowed" }, 405);
      const account = await sessionAccount(request, env);
      if (!account) return json({ signedIn: false, paid: false, tier: "free", plan: "free", remaining: null });
      let plan;
      try { plan = await planOf(env, account.accountId); } catch { plan = { paid: false, tierId: "free", limit: 0 }; }
      return json({ signedIn: true, paid: plan.paid, tier: plan.tierId, plan: plan.tierId, remaining: plan.paid ? plan.limit : null });
    }
    if (path === "/api/pay/checkout") return Response.redirect(new URL("/pricing/", url.origin).toString(), 302);
    if (path === "/api/pay/return") return Response.redirect(new URL("/pricing/", url.origin).toString(), 302);
    if (path === "/api/pay/webhook") return json({ error: "webhook_not_configured" }, method === "POST" ? 400 : 405);
    if (path === "/api/pay/portal") return json({ error: "billing_not_connected" }, 403);
    return json({ error: "not_found" }, 404);
  }
  return null;
}
