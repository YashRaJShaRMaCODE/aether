import { keyOwner, recordApi } from "@/lib/keys";
import { modes, relay, upstream } from "@/lib/omni";
import { isLimited } from "@/lib/limit";

export const maxDuration = 300;

const err = (status: number, message: string) => Response.json({ error: { message, type: "invalid_request_error" } }, { status });

/** OpenAI-compatible endpoint. Any OpenAI SDK works: base URL https://<site>/v1, key ae-… */
export async function POST(req: Request) {
  const owner = await keyOwner(req.headers.get("authorization"));
  if (!owner) return err(401, "Missing or invalid Aether key. Create one at /keys.");

  const body = await req.json().catch(() => null);
  if (!body?.messages) return err(400, "Body must include messages.");
  // "aether" and friendly names map onto the router's auto combos; anything else passes through.
  const alias = Object.fromEntries(modes.map((m) => [m.label.toLowerCase().replace(" ", "-"), m.id]));
  const model = alias[String(body.model ?? "aether").toLowerCase()] ?? body.model ?? modes[0].id;

  const stream = body.stream === true;
  const up = await upstream("/v1/chat/completions", {
    body: { ...body, model, ...(stream ? { stream_options: { include_usage: true, ...body.stream_options } } : {}) },
    signal: req.signal,
  }).catch(() => null);
  if (!up) return err(502, "Model router unreachable.");
  if (!up.ok || !up.body) {
    const detail = await up.text().catch(() => "");
    // Every provider exhausted: answer the way OpenAI SDKs expect, so client retry/backoff logic just works.
    if (isLimited(up.status, detail)) {
      return Response.json({ error: { message: "Token limit reached on every free provider. Retry later.", type: "rate_limit_error", code: "rate_limit_exceeded" } }, { status: 429, headers: { "Retry-After": "300" } });
    }
    return err(up.status >= 500 ? 502 : up.status, "Upstream model error. Try again or pick another model.");
  }

  if (stream) {
    const out = relay(up.body, ({ model: used, usage }) => recordApi(owner.hash, used ?? model, usage));
    return new Response(out, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" } });
  }
  const json = await up.json();
  await recordApi(owner.hash, json.model ?? model, json.usage);
  return Response.json(json);
}
