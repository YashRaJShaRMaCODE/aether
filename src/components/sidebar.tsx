"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import { ChartBar, Key, List, Microphone, NotePencil, SignOut, Star, UsersThree, X } from "@phosphor-icons/react";
import { signOut } from "@/app/actions";
import { Mark } from "./mark";

type Conv = { id: string; title: string; updated_at: string };

function group(at: string) {
  const days = (Date.now() - new Date(at).getTime()) / 86_400_000;
  return days < 1 ? "Today" : days < 2 ? "Yesterday" : days < 7 ? "This week" : days < 30 ? "This month" : "Earlier";
}

export default function Sidebar({ conversations, me }: { conversations: Conv[]; me: { name: string; email: string; avatar?: string; isAdmin: boolean } }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");

  const groups = useMemo(() => {
    const out = new Map<string, Conv[]>();
    for (const c of conversations) {
      if (q && !c.title.toLowerCase().includes(q.toLowerCase())) continue;
      const g = group(c.updated_at);
      out.set(g, [...(out.get(g) ?? []), c]);
    }
    return [...out];
  }, [conversations, q]);

  const nav = [
    { href: "/keys", label: "API keys", Icon: Key },
    { href: "/usage", label: "Usage", Icon: ChartBar },
    { href: "/astra", label: "Astra voice app", Icon: Microphone },
    { href: "/plan", label: "Astra plan", Icon: Star },
    ...(me.isAdmin ? [{ href: "/admin", label: "Members", Icon: UsersThree }] : []),
  ];

  return (
    <>
      <button aria-expanded={open} aria-label="Open menu" className="icon-btn burger" onClick={() => setOpen(true)} type="button"><List size={20} /></button>
      {open && <div className="scrim side-scrim" onClick={() => setOpen(false)} />}
      <aside className="side" data-open={open} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}>
        <div className="side-top">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Link className="mark" href="/"><Mark size={20} /> Aether</Link>
            {open && <button aria-label="Close menu" autoFocus className="icon-btn" onClick={() => setOpen(false)} type="button"><X size={18} /></button>}
          </div>
          <Link className="btn btn-sm side-new" href="/chat"><NotePencil size={16} /> New chat</Link>
          <input aria-label="Search chats" className="field side-search" onChange={(e) => setQ(e.target.value)} placeholder="Search chats" value={q} />
        </div>
        <nav aria-label="Chats" className="side-list">
          {groups.length === 0 && <p className="note" style={{ padding: "12px 8px" }}>{q ? "No chats match." : "Your chats will appear here."}</p>}
          {groups.map(([g, list]) => (
            <div key={g}>
              <div className="side-group">{g}</div>
              {list.map((c) => (
                <Link aria-current={path === `/chat/${c.id}` ? "page" : undefined} className="side-item" href={`/chat/${c.id}`} key={c.id} title={c.title}>{c.title}</Link>
              ))}
            </div>
          ))}
        </nav>
        <nav aria-label="Account" className="side-nav">
          {nav.map(({ href, label, Icon }) => (
            <Link aria-current={path === href ? "page" : undefined} href={href} key={href}><Icon size={16} /> {label}</Link>
          ))}
        </nav>
        <div className="side-me">
          <span className="avatar">
            {/* eslint-disable-next-line @next/next/no-img-element -- Google avatar URL, tiny */}
            {me.avatar ? <img alt="" height={28} referrerPolicy="no-referrer" src={me.avatar} width={28} /> : me.name[0]?.toUpperCase()}
          </span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{me.name}</span>
          <form action={signOut}><button aria-label="Sign out" className="icon-btn" title="Sign out" type="submit"><SignOut size={16} /></button></form>
        </div>
      </aside>
    </>
  );
}
