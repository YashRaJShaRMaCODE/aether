import { redirect } from "next/navigation";
import { member } from "@/lib/supabase";
import Sidebar from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await member();
  if (!me) redirect("/login");
  const { data } = await me.sb.from("conversations").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(200);
  return (
    <div className="shell">
      <Sidebar conversations={data ?? []} me={{ name: me.name, email: me.email, avatar: me.avatar, isAdmin: me.isAdmin }} />
      <main className="main">{children}</main>
    </div>
  );
}
