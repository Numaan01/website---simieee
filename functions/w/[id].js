// simieeee: opens a saved template page at /w/<id>.
// Needs a KV binding named WISHES.

export async function onRequestGet({ params, env }) {
  const id = String(params.id || "");
  const notFound = () =>
    new Response("This page was not found.", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });

  if (!env.WISHES || !/^[a-z0-9]{6,16}$/.test(id)) return notFound();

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
