// Finds the services this Sprite may use. Keys stay with Fly.io: this computer never sees one.
type Connection = { provider?: string; display_name?: string; gateway_base_url?: string };
let list: Connection[] | undefined;

export async function connector(name: 'pinecone' | 'box' | 'deepgram'): Promise<string | undefined> {
  const fixed = process.env[`${name.toUpperCase()}_BASE`];
  if (fixed) return fixed;
  if (!list) {
    const r = await fetch('http://sprite.internal/v1/gateway/list').catch(() => undefined);
    list = r?.ok ? (((await r.json()) as { connections?: Connection[] }).connections ?? []) : [];
  }
  return list.find((c) => new RegExp(`\\b${name}\\b`, 'i').test(`${c.provider} ${c.display_name}`))?.gateway_base_url?.replace(/\/$/, '');
}
/** The gateway answers 502 now and then after a quiet spell, so try a few times. */
export async function call(method: string, url: string, body?: unknown, headers: Record<string, string> = {}): Promise<{ status: number; json: any }> {
  for (let i = 0; ; i++) {
    const form = body instanceof FormData;
    const r = await fetch(url, {
      method,
      headers: { ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers },
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
    const text = await r.text();
    if (r.status === 502 && i < 3) { await new Promise((done) => setTimeout(done, 2000 * (i + 1))); continue; }
    try { return { status: r.status, json: JSON.parse(text) }; } catch { return { status: r.status, json: { text: text.slice(0, 300) } }; }
  }
}
