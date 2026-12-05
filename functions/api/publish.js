// simieeee: saves a finished template page and gives back a short id.
// Needs: a KV binding named WISHES and a secret named ADMIN_KEY.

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

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_KEY || !env.WISHES) {
    return json({ error: "Setup is not finished (WISHES or ADMIN_KEY missing)." }, 500);
  }
  if ((request.headers.get("x-admin-key") || "") !== env.ADMIN_KEY) {
    return json({ error: "Wrong key." }, 401);
  }
  const html = await request.text();
  if (html.length < 200 || html.length > 20 * 1024 * 1024 || !html.startsWith("<!DOCTYPE html>")) {
    return json({ error: "That does not look like a simieeee page, or it is too big." }, 400);
  }
  const id = makeId();
  await env.WISHES.put("w:" + id, html);
  return json({ id });
}
