import { notFound } from "next/navigation";
import Chat, { type Msg } from "@/components/chat";
import { catalog, modes } from "@/lib/omni";
import { member } from "@/lib/supabase";

export default async function Conversation({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await member();
  if (!me || !/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [{ data: conv }, { data: msgs }, models] = await Promise.all([
    me.sb.from("conversations").select("id, model, title").eq("id", id).eq("user_id", me.id).maybeSingle(),
    me.sb.from("messages").select("id, role, content, model").eq("conversation_id", id).order("created_at"),
    catalog(),
  ]);
  if (!conv) notFound();
  return <Chat conversationId={conv.id} initial={(msgs ?? []) as Msg[]} initialModel={conv.model} key={conv.id} models={models} modes={[...modes]} title={conv.title} />;
}
