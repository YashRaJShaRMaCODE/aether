import Link from "next/link";
import { notFound } from "next/navigation";
import { Mark } from "@/components/mark";
import { Answer, Question, textOf, type Msg } from "@/components/message";
import { anon } from "@/lib/supabase";

export const metadata = { title: "Shared chat", robots: { index: false } };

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
        <nav aria-label="Main" className="shared-nav"><Link className="mark" href="/"><Mark size={20} /> Aether</Link><span className="note">Shared chat, read only</span></nav>
        <h1 className="display" style={{ fontSize: 28, margin: 0 }}>{conv.title}</h1>
        {((msgs ?? []) as Msg[]).map((m, i) => m.role === "user"
          ? <div className="msg-user" key={i}><Question content={m.content} /></div>
          : <div className="msg-ai" key={i}><span className="orb" /><Answer text={textOf(m.content)} /></div>)}
      </div>
    </main>
  );
}
