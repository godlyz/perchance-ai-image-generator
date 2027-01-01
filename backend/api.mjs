const plans = [
 {
  "id": "free",
  "name": "Free",
  "price_usd": 0,
  "billing_period": "none",
  "checkout": "disabled",
  "limits": {
   "metered_units_per_month": 0,
   "max_resolution_px": 512,
   "concurrent_generations": 1
  }
 },
 {
  "id": "pro",
  "name": "Pro",
  "price_usd": 10,
  "billing_period": "month",
  "limits": {
   "metered_units_per_month": 120,
   "max_resolution_px": 1024,
   "concurrent_generations": 1,
   "saved_days": 30
  }
 },
 {
  "id": "pro-annual",
  "name": "Pro",
  "price_usd": 96,
  "billing_period": "year",
  "limits": {
   "metered_units_per_month": 120,
   "max_resolution_px": 1024,
   "concurrent_generations": 1,
   "saved_days": 30
  }
 },
 {
  "id": "studio",
  "name": "Studio",
  "price_usd": 20,
  "billing_period": "month",
  "limits": {
   "metered_units_per_month": 260,
   "max_resolution_px": 1024,
   "concurrent_generations": 3,
   "saved_days": 90
  }
 },
 {
  "id": "studio-annual",
  "name": "Studio",
  "price_usd": 180,
  "billing_period": "year",
  "limits": {
   "metered_units_per_month": 260,
   "max_resolution_px": 1024,
   "concurrent_generations": 3,
   "saved_days": 90
  }
 },
 {
  "id": "week-pass",
  "price_usd": 7,
  "billing_period": "none",
  "limits": {
   "metered_units_per_month": 100,
   "max_resolution_px": 1024,
   "concurrent_generations": 1,
   "saved_days": 30
  }
 }
];
// The site's own API. Sales are closed and no model key is bound yet, so every
// route answers honestly with the state it is in; nothing is faked.
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });

const RATE = new Map(); // ip -> timestamps of contact posts
function limited(ip, now) {
  const hits = (RATE.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (hits.length >= 20) return true;
  hits.push(now);
  RATE.set(ip, hits);
  return false;
}

const EMAIL = /^[^\s@]{1,120}@[^\s@]{1,120}\.[^\s@]{1,60}$/;

export async function handleApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const method = request.method;

  if (path === "/api/_site/events" && method === "POST") {
    let body = null;
    try { body = await request.json(); } catch { return json({ ok: false, error: "bad_json" }, 400); }
    if (!body || typeof body.name !== "string" || !body.name.trim() || body.name.length > 80) return json({ ok: false, error: "bad_event" }, 400);
    const store = async () => {
      if (!env.DB) return;
      try {
        await env.DB.prepare("INSERT INTO shipsite_events (name, path, props, sid, created_at) VALUES (?, ?, ?, ?, ?)")
          .bind(body.name, String(body.path ?? url.pathname).slice(0, 300), JSON.stringify(body.props ?? {}).slice(0, 8000), typeof body.sid === "string" ? body.sid.slice(0, 64) : null, Date.now()).run();
      } catch (error) { console.error("events-store-failed:", error?.message); }
    };
    if (ctx?.waitUntil) ctx.waitUntil(store()); else await store();
    return json({ ok: true });
  }

  if (path === "/api/_site/contact") {
    if (method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
    if (!env.DB) return json({ ok: false, error: "contact_unavailable" }, 503);
    if (limited(request.headers.get("CF-Connecting-IP") ?? "local", Date.now())) return json({ ok: false, error: "rate_limited" }, 429);
    let body;
    try { body = await request.json(); } catch { return json({ ok: false, error: "bad_json" }, 400); }
    const email = String(body?.email ?? "").trim();
    const message = String(body?.message ?? "").trim();
    if (!EMAIL.test(email) || message.length < 2 || message.length > 5000) return json({ ok: false, error: "invalid_message" }, 400);
    await env.DB.prepare("INSERT INTO shipsite_contact_messages (email, message, page, created_at) VALUES (?, ?, ?, ?)")
      .bind(email, message, String(body?.page ?? "/contact/").slice(0, 200), Date.now()).run();
    return json({ ok: true });
  }

  if (path === "/api/pay/plan" && method === "GET") return json({ plans, selling: false });
  if (path === "/api/pay/status" && method === "GET") return json({ keysBound: false, mode: "setup", ready: false });

  // Payments: no keys are bound, so no checkout can start.
  if (path.startsWith("/api/pay/")) return json({ ok: false, error: "sales_closed" }, 503);

  if (path === "/api/generate/cloud") {
    if (method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
    if (!env.REPLICATE_API_TOKEN) return json({ ok: false, error: "replicate_not_connected" }, 503);
    return json({ ok: false, error: "not_signed_in" }, 401);
  }
  if (path === "/api/usage" || path === "/api/generations") {
    if (method !== "GET") return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "GET" });
    return json({ ok: false, error: "not_signed_in" }, 401);
  }

  return json({ ok: false, error: "not_found" }, 404);
}
