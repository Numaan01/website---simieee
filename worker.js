const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function makeId(len = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  let id = "";
  for (const b of bytes) id += ALPHABET[b % ALPHABET.length];
  return id;
}

async function publish(request, env) {
  if (!env.ADMIN_KEY || !env.WISHES) {
    return json({ error: "Setup is not finished." }, 500);
  }
  if ((request.headers.get("x-admin-key") || "") !== env.ADMIN_KEY) {
    return json({ error: "Wrong key." }, 401);
  }
  const html = await request.text();
  if (html.length < 200 || html.length > 20 * 1024 * 1024 || !html.startsWith("<!DOCTYPE html>")) {
    return json({ error: "Invalid page." }, 400);
  }
  const id = makeId();
  await env.WISHES.put("w:" + id, html);
  return json({ id });
}

async function view(id, env) {
  const notFound = () =>
    new Response("This page was not found.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  if (!env.WISHES) return notFound();
  const html = await env.WISHES.get("w:" + id);
  if (!html) return notFound();
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "public, max-age=300",
      "x-robots-tag": "noindex",
    },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/publish" && request.method === "POST") return publish(request, env);
    const m = pathname.match(/^\/w\/([a-z0-9]{6,16})\/?$/);
    if (m && request.method === "GET") return view(m[1], env);
    return env.ASSETS.fetch(request);
  },
};
