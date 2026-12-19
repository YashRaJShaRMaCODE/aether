import { member } from "@/lib/supabase";
import { modes, relay, upstream } from "@/lib/omni";
import { isLimited } from "@/lib/limit";

export const maxDuration = 300;

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
const MAX_BYTES = 8 * 1024 * 1024;
const LIMIT_MSG = "Today's free limit is used up across every model. It refreshes on its own; try again in a little while.";
const SYSTEM = "You are Aether, a warm, precise personal assistant. Answer in the language and script the user writes in (Hindi, Hinglish or English). Be clear and concise; use Markdown for structure and code.";

/** Chat for signed-in members. History is read from the database, so the browser only sends the new turn. */
export async function POST(req: Request) {
  const me = await member();
  if (!me) return Response.json({ error: "Sign in first." }, { status: 401 });

  const raw = await req.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: "That message is too large. Keep attachments under 6 MB." }, { status: 413 });
  const { conversationId, model, retry, about, ...body } = JSON.parse(raw) as { conversationId?: string; model?: string; about?: string; content?: Part[]; retry?: boolean };
  let content = body.content ?? [];
  if (!retry && (!Array.isArray(content) || !content.length)) return Response.json({ error: "Empty message." }, { status: 400 });
  if (retry && !conversationId) return Response.json({ error: "Nothing to retry." }, { status: 400 });

  // Retry: drop the answers after the last question and ask it again.
  let history: { role: string; content: unknown }[] = [];
  if (conversationId) {
    const { data } = await me.sb.from("messages").select("id, role, content").eq("conversation_id", conversationId).order("created_at");
    const rows = data ?? [];
    const last = rows.findLastIndex((m) => m.role === "user");
    if (retry) {
      if (last < 0) return Response.json({ error: "Nothing to retry." }, { status: 400 });
      const stale = rows.slice(last + 1).map((m) => m.id);
      if (stale.length) await me.sb.from("messages").delete().in("id", stale);
      if (content.length) await me.sb.from("messages").update({ content }).eq("id", rows[last].id); // edited question
      else content = rows[last].content as Part[];
      history = rows.slice(0, last).map(({ role, content }) => ({ role, content }));
    } else {
      history = rows.map(({ role, content }) => ({ role, content }));
    }
  }
  if (typeof content === "string") content = [{ type: "text", text: content }];

  const hasImage = content.some((p) => p.type === "image_url");
  const chosen = modes.some((m) => m.id === model) || (model && !model.startsWith("auto/")) ? model! : modes[0].id;
  const routed = hasImage && chosen === modes[0].id ? "auto/best-vision" : chosen;

  let id = conversationId;
  if (!id) {
    const first = content.find((p) => p.type === "text")?.text ?? "Image";
    const { data, error } = await me.sb.from("conversations").insert({ user_id: me.id, title: first.slice(0, 60), model: chosen }).select("id").single();
    if (error) return Response.json({ error: "Could not start the chat." }, { status: 500 });
    id = data.id as string;
  }

  if (!retry) await me.sb.from("messages").insert({ conversation_id: id, user_id: me.id, role: "user", content });

  const up = await upstream("/v1/chat/completions", {
    body: { model: routed, stream: true, stream_options: { include_usage: true }, messages: [{ role: "system", content: about?.trim() ? `${SYSTEM}\n\nThe user wrote this about themselves and how to reply:\n${about.slice(0, 1500)}` : SYSTEM }, ...history, { role: "user", content }] },
    signal: req.signal,
  }).catch(() => null);
  if (!up?.ok || !up.body) {
    const detail = up ? await up.text().catch(() => "") : "";
    console.error("upstream", up?.status, detail.slice(0, 300));
    const limited = isLimited(up?.status, detail);
    return Response.json({
      error: limited ? LIMIT_MSG : "Models are busy right now. Please try again in a moment.",
      limited, conversationId: id,
    }, { status: limited ? 429 : 502 });
  }

  const stream = relay(up.body, async ({ text, model: used, usage }) => {
    if (text) await me.sb.from("messages").insert({ conversation_id: id, user_id: me.id, role: "assistant", content: text, model: used ?? routed });
    await me.sb.from("conversations").update({ updated_at: new Date().toISOString() }).eq("id", id);
    await me.sb.from("usage").insert({ user_id: me.id, source: "chat", model: used ?? routed, prompt_tokens: usage?.prompt_tokens ?? 0, completion_tokens: usage?.completion_tokens ?? 0 });
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "X-Conversation-Id": id } });
}
