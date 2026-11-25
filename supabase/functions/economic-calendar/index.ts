// The economic calendar proxy. The browser cannot read Myfxbook's RSS or Forex Factory's JSON
// itself (no CORS), and Forex Factory answers 429 when asked too often. This function asks them
// from the server, passes the answer on, and remembers it for 5 minutes, so the sources are asked
// at most a few times an hour however many tabs are open.
//
//   GET /functions/v1/economic-calendar?source=myfxbook      -> the RSS as XML
//   GET /functions/v1/economic-calendar?source=forexfactory  -> the weekly JSON
//
// Deploy:  supabase functions deploy economic-calendar
// (It checks the caller's JWT like any function: the app sends its anon key.)

const SOURCES = {
  myfxbook: {
    url: "https://www.myfxbook.com/rss/forex-economic-calendar-events",
    type: "application/xml; charset=utf-8",
    accept: "application/rss+xml, application/xml, text/xml, */*",
  },
  forexfactory: {
    url: "https://nfs.faireconomy.media/ff_calendar_thisweek.json",
    type: "application/json; charset=utf-8",
    accept: "application/json",
  },
} as const;

type Source = keyof typeof SOURCES;

const KEEP_MS = 5 * 60_000;

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, x-client-info, content-type",
  "access-control-allow-methods": "GET, OPTIONS",
};

const saved = new Map<Source, { at: number; body: string }>();

const reply = (body: string, type: string, status = 200) =>
  new Response(body, {
    status,
    headers: { ...cors, "content-type": type, "cache-control": "public, max-age=60" },
  });

const fail = (status: number, message: string) =>
  reply(JSON.stringify({ error: message }), "application/json", status);

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  if (request.method !== "GET") return fail(405, "Method not allowed");

  const name = new URL(request.url).searchParams.get("source") ?? "myfxbook";
  if (name !== "myfxbook" && name !== "forexfactory") return fail(400, "Unknown source");
  const source = SOURCES[name];

  const now = Date.now();
  const kept = saved.get(name);
  if (kept !== undefined && now - kept.at < KEEP_MS) return reply(kept.body, source.type);

  try {
    const upstream = await fetch(source.url, {
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; VSX-EconomicCalendar/1.0)",
        accept: source.accept,
      },
      signal: AbortSignal.timeout(10_000),
    });
    if (!upstream.ok) throw new Error(`upstream ${upstream.status}`);
    const body = await upstream.text();
    if (name === "forexfactory") JSON.parse(body); // never keep or pass on something that is not JSON
    saved.set(name, { at: now, body });
    return reply(body, source.type);
  } catch (error) {
    // Better the last good copy than an error.
    if (kept !== undefined) return reply(kept.body, source.type);
    const message = error instanceof Error ? error.message : String(error);
    return fail(message.endsWith("429") ? 429 : 502, `${name} is not answering (${message})`);
  }
});
