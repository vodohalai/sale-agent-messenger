const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
}

function textResponse(text, status = 200, headers = {}) {
  return new Response(text, { status, headers });
}

function getBearerToken(request) {
  const h = request.headers.get("Authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
}

function nowUnix() {
  return Math.floor(Date.now() / 1000);
}

async function sha256Hex(input) {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(secret, dataBytes) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, dataBytes);
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function parseProductsFromText(text) {
  const ids = [];
  const re = /【([^】]+)】/g;
  let m;
  while ((m = re.exec(text)) !== null) ids.push(m[1]);
  return ids;
}

async function deepseekChat(env, messages, language, shopLabel) {
  const apiKey = env.DEEPSEEK_API_KEY || "";
  if (!apiKey) {
    return language === "en"
      ? "AI is not configured yet."
      : "AI chưa được cấu hình.";
  }

  const sys =
    language === "en"
      ? `You are a professional sales assistant for "${shopLabel}". Reply in English. When recommending products use 【product_id】Name - Price.`
      : `Bạn là trợ lý tư vấn bán hàng của "${shopLabel}". Trả lời bằng tiếng Việt. Khi giới thiệu sản phẩm dùng 【product_id】Tên - Giá.`;

  const payload = {
    model: "deepseek-chat",
    messages: [{ role: "system", content: sys }, ...messages],
    temperature: 0.7,
    max_tokens: 900,
  };

  const res = await fetch("https://api.deepseek.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) return language === "en" ? "Sorry, I cannot answer right now." : "Xin lỗi, tôi không thể trả lời lúc này.";
  const data = await res.json();
  return data?.choices?.[0]?.message?.content || (language === "en" ? "Sorry, I cannot answer right now." : "Xin lỗi, tôi không thể trả lời lúc này.");
}

async function verifyAdmin(env, request) {
  const t = getBearerToken(request);
  if (!t) return null;
  const r = await env.DB.prepare("SELECT token, user_id, expires_at FROM admin_sessions WHERE token=?1").bind(t).first();
  if (!r) return null;
  if (Number(r.expires_at) < nowUnix()) return null;
  return { token: t, user_id: r.user_id };
}

async function handleApi(env, request, url) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS });
  }

  if (url.pathname === "/api/health" && request.method === "GET") {
    return jsonResponse({ status: "ok" }, 200, CORS);
  }

  if (url.pathname === "/api/products" && request.method === "GET") {
    const r = await env.DB.prepare("SELECT * FROM products ORDER BY created_at DESC").all();
    return jsonResponse({ products: r?.results || [] }, 200, CORS);
  }

  if (url.pathname.startsWith("/api/products/") && request.method === "GET") {
    const productId = url.pathname.split("/").pop();
    const p = await env.DB.prepare("SELECT * FROM products WHERE id=?1").bind(productId).first();
    if (!p) return jsonResponse({ error: "Product not found" }, 404, CORS);
    return jsonResponse({ product: p }, 200, CORS);
  }

  if (url.pathname === "/api/chat" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    if (!body?.message || !body?.platform || !body?.platform_user_id) {
      return jsonResponse({ error: "Invalid request" }, 400, CORS);
    }

    const language = body.language === "en" ? "en" : "vi";
    const shopLabel = body.platform === "facebook" ? "Facebook" : "Webchat";
    const convId = `${body.platform}_${body.platform_user_id}`;

    const convExists = await env.DB.prepare("SELECT id FROM conversations WHERE id=?1").bind(convId).first();
    if (!convExists) {
      await env.DB.prepare("INSERT INTO conversations (id,platform,platform_user_id,language,status,created_at,updated_at) VALUES (?1,?2,?3,?4,'active',datetime('now'),datetime('now'))")
        .bind(convId, body.platform, body.platform_user_id, language)
        .run();
    } else {
      await env.DB.prepare("UPDATE conversations SET updated_at=datetime('now'), language=?2 WHERE id=?1").bind(convId, language).run();
    }

    await env.DB.prepare("INSERT INTO messages (id,conversation_id,role,content,products_shared,created_at) VALUES (?1,?2,'user',?3,NULL,datetime('now'))")
      .bind(crypto.randomUUID(), convId, body.message)
      .run();

    const histRows = await env.DB.prepare("SELECT role,content FROM messages WHERE conversation_id=?1 ORDER BY created_at DESC LIMIT 10").bind(convId).all();
    const history = (histRows?.results || []).reverse().map((m) => ({ role: m.role, content: m.content }));

    const answer = await deepseekChat(env, history, language, shopLabel);
    const productIds = parseProductsFromText(answer);

    await env.DB.prepare("INSERT INTO messages (id,conversation_id,role,content,products_shared,created_at) VALUES (?1,?2,'assistant',?3,?4,datetime('now'))")
      .bind(crypto.randomUUID(), convId, answer, productIds.length ? JSON.stringify(productIds) : null)
      .run();

    let products = [];
    if (productIds.length) {
      const placeholders = productIds.map((_, i) => `?${i + 1}`).join(",");
      const r = await env.DB.prepare(`SELECT * FROM products WHERE id IN (${placeholders})`).bind(...productIds).all();
      products = r?.results || [];
    }

    return jsonResponse({ response: answer, conversation_id: convId, products_shared: products }, 200, CORS);
  }

  if (url.pathname === "/api/admin/login" && request.method === "POST") {
    const body = await request.json().catch(() => null);
    if (!body?.username || !body?.password) return jsonResponse({ error: "Invalid request" }, 400, CORS);

    const user = await env.DB.prepare("SELECT id,username,password_hash,role FROM admin_users WHERE username=?1").bind(body.username).first();
    if (!user) return jsonResponse({ error: "Invalid credentials" }, 401, CORS);

    const hashed = await sha256Hex(body.password);
    if (hashed !== user.password_hash) return jsonResponse({ error: "Invalid credentials" }, 401, CORS);

    const t = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO admin_sessions (token,user_id,expires_at) VALUES (?1,?2,?3)").bind(t, user.id, nowUnix() + 7 * 24 * 3600).run();
    return jsonResponse({ token: t, user: { id: user.id, username: user.username, role: user.role } }, 200, CORS);
  }

  if (url.pathname === "/api/admin/stats" && request.method === "GET") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);

    const convCount = await env.DB.prepare("SELECT COUNT(*) as c FROM conversations").first();
    const msgCount = await env.DB.prepare("SELECT COUNT(*) as c FROM messages").first();
    const prodCount = await env.DB.prepare("SELECT COUNT(*) as c FROM products").first();
    const productsShared = await env.DB.prepare("SELECT COUNT(*) as c FROM messages WHERE products_shared IS NOT NULL AND products_shared <> ''").first();
    const activeUsers = await env.DB.prepare("SELECT COUNT(DISTINCT platform_user_id) as c FROM conversations WHERE status='active'").first();

    return jsonResponse(
      {
        total_conversations: Number(convCount?.c || 0),
        total_messages: Number(msgCount?.c || 0),
        products_shared: Number(productsShared?.c || 0),
        active_users: Number(activeUsers?.c || 0),
        total_products: Number(prodCount?.c || 0),
      },
      200,
      CORS
    );
  }

  if (url.pathname === "/api/admin/products" && request.method === "GET") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const r = await env.DB.prepare("SELECT * FROM products ORDER BY created_at DESC").all();
    return jsonResponse({ products: r?.results || [] }, 200, CORS);
  }

  if (url.pathname === "/api/admin/products" && request.method === "POST") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const body = await request.json().catch(() => null);
    if (!body?.name_vi || !body?.name_en || typeof body?.price !== "number") return jsonResponse({ error: "Invalid request" }, 400, CORS);

    const id = `prod_${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;
    await env.DB.prepare("INSERT INTO products (id,name_vi,name_en,description_vi,description_en,price,currency,category,image_url,stock,created_at,updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,datetime('now'),datetime('now'))")
      .bind(id, body.name_vi, body.name_en, body.description_vi || null, body.description_en || null, body.price, body.currency || "VND", body.category || null, body.image_url || null, Number.isFinite(body.stock) ? body.stock : 0)
      .run();
    const created = await env.DB.prepare("SELECT * FROM products WHERE id=?1").bind(id).first();
    return jsonResponse({ product: created }, 200, CORS);
  }

  if (url.pathname.startsWith("/api/admin/products/") && request.method === "PUT") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const productId = url.pathname.split("/").pop();
    const body = await request.json().catch(() => null);
    const existing = await env.DB.prepare("SELECT id FROM products WHERE id=?1").bind(productId).first();
    if (!existing) return jsonResponse({ error: "Product not found" }, 404, CORS);

    const allowed = ["name_vi","name_en","description_vi","description_en","price","currency","category","image_url","stock"];
    const fields = [];
    const values = [];
    for (const k of allowed) {
      if (body && Object.prototype.hasOwnProperty.call(body, k)) {
        fields.push(`${k}=?${values.length + 1}`);
        values.push(body[k]);
      }
    }
    fields.push("updated_at=datetime('now')");
    await env.DB.prepare(`UPDATE products SET ${fields.join(",")} WHERE id=?${values.length + 1}`).bind(...values, productId).run();
    const updated = await env.DB.prepare("SELECT * FROM products WHERE id=?1").bind(productId).first();
    return jsonResponse({ product: updated }, 200, CORS);
  }

  if (url.pathname.startsWith("/api/admin/products/") && request.method === "DELETE") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const productId = url.pathname.split("/").pop();
    await env.DB.prepare("DELETE FROM products WHERE id=?1").bind(productId).run();
    return jsonResponse({ status: "ok" }, 200, CORS);
  }

  if (url.pathname === "/api/admin/conversations" && request.method === "GET") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const platform = url.searchParams.get("platform");
    const q = platform
      ? env.DB.prepare("SELECT * FROM conversations WHERE platform=?1 ORDER BY updated_at DESC").bind(platform)
      : env.DB.prepare("SELECT * FROM conversations ORDER BY updated_at DESC");
    const r = await q.all();
    return jsonResponse({ conversations: r?.results || [] }, 200, CORS);
  }

  if (url.pathname.startsWith("/api/admin/conversations/") && request.method === "GET") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const conversationId = url.pathname.split("/").pop();
    const r = await env.DB.prepare("SELECT * FROM messages WHERE conversation_id=?1 ORDER BY created_at ASC").bind(conversationId).all();
    return jsonResponse({ messages: r?.results || [] }, 200, CORS);
  }

  if (url.pathname === "/api/admin/facebook/pages" && request.method === "GET") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const r = await env.DB.prepare("SELECT page_id,page_name,created_at,updated_at FROM fb_pages ORDER BY updated_at DESC").all();
    return jsonResponse({ pages: r?.results || [] }, 200, CORS);
  }

  if (url.pathname === "/api/admin/facebook/pages" && request.method === "POST") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const body = await request.json().catch(() => null);
    if (!body?.page_id || !body?.access_token) return jsonResponse({ error: "Invalid request" }, 400, CORS);
    await env.DB.prepare("INSERT INTO fb_pages (page_id,page_name,access_token,created_at,updated_at) VALUES (?1,?2,?3,datetime('now'),datetime('now')) ON CONFLICT(page_id) DO UPDATE SET page_name=excluded.page_name, access_token=excluded.access_token, updated_at=datetime('now')")
      .bind(body.page_id, body.page_name || null, body.access_token)
      .run();
    return jsonResponse({ status: "ok" }, 200, CORS);
  }

  if (url.pathname.startsWith("/api/admin/facebook/pages/") && request.method === "DELETE") {
    const a = await verifyAdmin(env, request);
    if (!a) return jsonResponse({ error: "Unauthorized" }, 401, CORS);
    const pageId = url.pathname.split("/").pop();
    await env.DB.prepare("DELETE FROM fb_pages WHERE page_id=?1").bind(pageId).run();
    return jsonResponse({ status: "ok" }, 200, CORS);
  }

  return jsonResponse({ error: "Not found" }, 404, CORS);
}

async function sendFacebookText(pageToken, recipientId, text) {
  const payload = { recipient: { id: recipientId }, message: { text } };
  const res = await fetch(`https://graph.facebook.com/v18.0/me/messages?access_token=${encodeURIComponent(pageToken)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

async function handleFacebookWebhook(env, request, url) {
  if (request.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token && env.FB_VERIFY_TOKEN && token === env.FB_VERIFY_TOKEN) {
      return textResponse(challenge || "", 200, { "Content-Type": "text/plain; charset=utf-8" });
    }
    return textResponse("Forbidden", 403, { "Content-Type": "text/plain; charset=utf-8" });
  }

  if (request.method !== "POST") return textResponse("Method Not Allowed", 405);

  const bodyBytes = await request.arrayBuffer();
  const appSecret = env.FACEBOOK_APP_SECRET || "";
  if (appSecret) {
    const signature = request.headers.get("x-hub-signature-256") || request.headers.get("X-Hub-Signature-256");
    if (!signature) return textResponse("Forbidden", 403, { "Content-Type": "text/plain; charset=utf-8" });
    const expected = await hmacSha256Hex(appSecret, bodyBytes);
    if (signature !== `sha256=${expected}`) return textResponse("Forbidden", 403, { "Content-Type": "text/plain; charset=utf-8" });
  }

  const body = JSON.parse(new TextDecoder().decode(bodyBytes));
  if (!body?.entry) return jsonResponse({ status: "ok" });

  for (const entry of body.entry) {
    const pageId = entry.id;
    const pageRow = await env.DB.prepare("SELECT access_token,page_name FROM fb_pages WHERE page_id=?1").bind(pageId).first();
    if (!pageRow?.access_token) continue;
    const shopLabel = pageRow.page_name || `Page ${pageId}`;

    const events = entry.messaging || [];
    for (const e of events) {
      const senderId = e?.sender?.id;
      const text = e?.message?.text;
      if (!senderId || !text) continue;

      const convId = `facebook_${pageId}_${senderId}`;
      const convExists = await env.DB.prepare("SELECT id FROM conversations WHERE id=?1").bind(convId).first();
      if (!convExists) {
        await env.DB.prepare("INSERT INTO conversations (id,platform,page_id,platform_user_id,language,status,created_at,updated_at) VALUES (?1,'facebook',?2,?3,'vi','active',datetime('now'),datetime('now'))")
          .bind(convId, pageId, senderId)
          .run();
      } else {
        await env.DB.prepare("UPDATE conversations SET updated_at=datetime('now') WHERE id=?1").bind(convId).run();
      }

      await env.DB.prepare("INSERT INTO messages (id,conversation_id,role,content,products_shared,created_at) VALUES (?1,?2,'user',?3,NULL,datetime('now'))")
        .bind(crypto.randomUUID(), convId, text)
        .run();

      const histRows = await env.DB.prepare("SELECT role,content FROM messages WHERE conversation_id=?1 ORDER BY created_at DESC LIMIT 10").bind(convId).all();
      const history = (histRows?.results || []).reverse().map((m) => ({ role: m.role, content: m.content }));
      const answer = await deepseekChat(env, history, "vi", shopLabel);
      const productIds = parseProductsFromText(answer);

      await env.DB.prepare("INSERT INTO messages (id,conversation_id,role,content,products_shared,created_at) VALUES (?1,?2,'assistant',?3,?4,datetime('now'))")
        .bind(crypto.randomUUID(), convId, answer, productIds.length ? JSON.stringify(productIds) : null)
        .run();

      await sendFacebookText(pageRow.access_token, senderId, answer);
    }
  }

  return jsonResponse({ status: "ok" });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      return handleApi(env, request, url);
    }

    if (url.pathname.startsWith("/webhook/facebook")) {
      return handleFacebookWebhook(env, request, url);
    }

    return textResponse("OK", 200, { "Content-Type": "text/plain; charset=utf-8" });
  },
};
