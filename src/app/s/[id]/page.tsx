import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Msg } from "@/components/chat";
import { anon } from "@/lib/supabase";

const text = (c: Msg["content"]) => typeof c === "string" ? c : c.map((p) => p.type === "text" ? p.text : "").join("\n");

/** Read-only view of a chat its owner shared. */
export default async function Shared({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sb = anon();
  const [{ data: conv }, { data: msgs }] = await Promise.all([
    sb.from("conversations").select("title").eq("id", id).eq("shared", true).maybeSingle(),
    sb.from("messages").select("role, content").eq("conversation_id", id).order("created_at"),
  ]);
  if (!conv) notFound();
  return (
    <main className="thread" style={{ minHeight: "100dvh" }}>
      <div className="thread-inner">
        <p className="eyebrow"><Link href="/">Aether</Link> · shared chat</p>
        <h1 className="display" style={{ fontSize: 28, margin: "8px 0 24px" }}>{conv.title}</h1>
        {((msgs ?? []) as Msg[]).map((m, i) => m.role === "user"
          ? <div className="msg-user" key={i}>{text(m.content)}</div>
          : <div className="msg-ai" key={i}><span className="orb" /><div className="prose" style={{ minWidth: 0 }}><ReactMarkdown remarkPlugins={[remarkGfm]}>{text(m.content)}</ReactMarkdown></div></div>)}
      </div>
    </main>
  );
}
