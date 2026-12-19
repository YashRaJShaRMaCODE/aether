import "server-only";

type Init = { method?: string; body?: unknown; signal?: AbortSignal };
const call = (base: string | undefined, key: string | undefined, path: string, init: Init) =>
  fetch(`${base}${path}`, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });

type Provider = { url: string; key: string; model: string };
const direct: Provider[] = JSON.parse(process.env.PROVIDERS || "[]");

/**
 * Every model call goes to one router (OmniRoute), which holds the provider accounts and falls back between them.
 * If the router is down or out of quota, chat calls walk the PROVIDERS list (OpenAI-compatible, in order) instead.
 */
export async function upstream(path: string, init: Init = {}) {
  let res = await call(process.env.OMNIROUTE_URL, process.env.OMNIROUTE_KEY, path, init).catch(() => null);
  if (path !== "/v1/chat/completions" || (res && res.status < 500 && res.status !== 429)) {
    if (!res) throw new Error("router unreachable");
    return res;
  }
  const body = init.body as Record<string, unknown>;
  const { stream_options, ...rest } = body;
  for (const p of direct) {
    // Gemini rejects stream_options; the others accept it, and the usage it adds is all we lose.
    const next = await fetch(p.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...rest, ...(p.url.includes("googleapis") ? {} : { stream_options }), model: p.model }),
      signal: init.signal,
    }).catch(() => null);
    if (next?.ok) return next;
    res = next ?? res;
  }
  if (!res) throw new Error("no model reachable");
  return res;
}

export type Usage = { prompt_tokens?: number; completion_tokens?: number };

/**
 * Passes an OpenAI-style SSE stream through unchanged while reading the text,
 * model and token usage out of it, then calls `done` once the stream ends.
 */
export function relay(body: ReadableStream<Uint8Array>, done: (r: { text: string; model?: string; usage?: Usage }) => unknown) {
  const decoder = new TextDecoder();
  let buf = "", text = "", model: string | undefined, usage: Usage | undefined;
  return body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, ctl) {
      ctl.enqueue(chunk);
      buf += decoder.decode(chunk, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        try {
          const j = JSON.parse(data);
          model = j.model ?? model;
          usage = j.usage ?? usage;
          text += j.choices?.[0]?.delta?.content ?? "";
        } catch {}
      }
    },
    async flush() { await done({ text, model, usage }); },
  }));
}

/** Friendly front doors onto OmniRoute's auto-routing combos. Each one falls back across every connected provider. */
export const modes = [
  { id: "auto/best-chat", label: "Aether", note: "Best answer, picks the model for you" },
  { id: "auto/best-reasoning", label: "Aether Think", note: "Slower, reasons step by step" },
  { id: "auto/best-coding", label: "Aether Code", note: "Tuned for programming" },
  { id: "auto/best-fast", label: "Aether Swift", note: "Fastest replies" },
  { id: "auto/best-vision", label: "Aether Vision", note: "Reads images and screenshots" },
] as const;

let cache: { at: number; ids: string[] } | null = null;

/** Every model the router can reach right now, cached for five minutes. */
export async function catalog() {
  if (cache && Date.now() - cache.at < 300_000) return cache.ids;
  const res = await upstream("/v1/models").catch(() => null);
  const ids: string[] = res?.ok ? ((await res.json()).data ?? []).map((m: { id: string }) => m.id) : [];
  if (ids.length) cache = { at: Date.now(), ids };
  return ids;
}
