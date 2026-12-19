import { member } from "@/lib/supabase";

export const metadata = { title: "Usage" };

const fmt = new Intl.NumberFormat("en-IN");
const monthAgo = () => new Date(Date.now() - 30 * 86_400_000);

export default async function Usage() {
  const me = (await member())!;
  const since = monthAgo();
  const [{ data: rows }, { data: keys }] = await Promise.all([
    me.sb.from("usage").select("key_id, source, model, prompt_tokens, completion_tokens, created_at").gte("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(5000),
    me.sb.from("api_keys").select("id, name"),
  ]);
  const list = rows ?? [];
  const tokens = list.reduce((s, r) => s + r.prompt_tokens + r.completion_tokens, 0);

  const days = Array.from({ length: 30 }, (_, i) => new Date(since.getTime() + (i + 1) * 86_400_000).toISOString().slice(0, 10));
  const perDay = new Map(days.map((d) => [d, 0]));
  for (const r of list) { const d = r.created_at.slice(0, 10); if (perDay.has(d)) perDay.set(d, perDay.get(d)! + 1); }
  const peak = Math.max(1, ...perDay.values());

  const names = new Map((keys ?? []).map((k) => [k.id, k.name]));
  const bySource = new Map<string, { n: number; t: number }>();
  const byModel = new Map<string, number>();
  for (const r of list) {
    const k = r.source === "chat" ? "Chat" : `Key: ${names.get(r.key_id) ?? "revoked"}`;
    const v = bySource.get(k) ?? { n: 0, t: 0 };
    bySource.set(k, { n: v.n + 1, t: v.t + r.prompt_tokens + r.completion_tokens });
    if (r.model) byModel.set(r.model, (byModel.get(r.model) ?? 0) + 1);
  }
  const topModels = [...byModel].sort((a, b) => b[1] - a[1]).slice(0, 8);

  return (
    <div className="page">
      <div className="page-inner">
        <p className="eyebrow">Last 30 days</p>
        <h1 className="display">Usage</h1>
        <p className="lede">Every request from chat and from your API keys. Aether is free to use, so this is for curiosity and keeping an eye on your apps.</p>

        <div className="stats">
          <div className="card stat"><span className="eyebrow">Requests</span><b>{fmt.format(list.length)}</b></div>
          <div className="card stat"><span className="eyebrow">Tokens</span><b>{fmt.format(tokens)}</b></div>
          <div className="card stat"><span className="eyebrow">Via API</span><b>{fmt.format(list.filter((r) => r.source === "api").length)}</b></div>
        </div>

        <div aria-label="Requests per day" className="card bars" role="img">
          {[...perDay].map(([d, n]) => <span key={d} style={{ height: `${(n / peak) * 100}%` }} title={`${d}: ${n}`} />)}
        </div>

        <p className="eyebrow" style={{ marginBottom: 12 }}>By source</p>
        <div className="rows" style={{ marginBottom: 40 }}>
          {bySource.size === 0 && <p className="note" style={{ padding: "20px 0" }}>Nothing yet. Start a chat or call the API.</p>}
          {[...bySource].map(([k, v]) => (
            <div className="row" key={k} style={{ gridTemplateColumns: "1fr auto auto" }}><span>{k}</span><span className="sub">{fmt.format(v.n)} requests</span><span className="sub mono">{fmt.format(v.t)} tok</span></div>
          ))}
        </div>

        {topModels.length > 0 && <>
          <p className="eyebrow" style={{ marginBottom: 12 }}>Models that answered</p>
          <div className="rows">
            {topModels.map(([m, n]) => <div className="row" key={m} style={{ gridTemplateColumns: "1fr auto" }}><span className="mono" style={{ fontSize: 13 }}>{m}</span><span className="sub">{fmt.format(n)}</span></div>)}
          </div>
        </>}
      </div>
    </div>
  );
}
