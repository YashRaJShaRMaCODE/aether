import { member } from "@/lib/supabase";

export const metadata = { title: "Usage" };

const fmt = new Intl.NumberFormat("en-IN");
const day = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const monthAgo = () => new Date(Date.now() - 30 * 86_400_000);

export default async function Usage() {
  const me = (await member())!;
  const since = monthAgo();
  const [{ data: rows, error }, { data: keys }] = await Promise.all([
    me.sb.from("usage").select("key_id, source, model, prompt_tokens, completion_tokens, created_at").gte("created_at", since.toISOString()).order("created_at", { ascending: false }).limit(5000),
    me.sb.from("api_keys").select("id, name"),
  ]);
  if (error) throw error;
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
        <h1 className="display">Usage</h1>
        <p className="lede">The last 30 days: every request from chat and from your API keys. Aether is free to use, so this is for curiosity and keeping an eye on your apps.</p>

        <div className="card stats">
          <div className="stat"><span className="note">Requests</span><b>{fmt.format(list.length)}</b></div>
          <div className="stat"><span className="note">Tokens</span><b>{fmt.format(tokens)}</b></div>
          <div className="stat"><span className="note">Via API</span><b>{fmt.format(list.filter((r) => r.source === "api").length)}</b></div>
        </div>

        {list.length > 0 && (
          <figure className="card chart">
            <figcaption className="note"><span>Requests per day</span><span>Busiest day: {fmt.format(peak)}</span></figcaption>
            <div aria-label={`Requests per day for 30 days. Busiest day: ${peak}.`} className="bars" role="img">
              {[...perDay].map(([d, n]) => <span key={d} style={{ height: `${(n / peak) * 100}%` }} title={`${day(d)}: ${n}`} />)}
            </div>
            <div className="note chart-ends"><span>{day(days[0])}</span><span>{day(days[29])}</span></div>
          </figure>
        )}

        <h2 className="page-h2">By source</h2>
        <div className="rows" style={{ marginBottom: 40 }}>
          {bySource.size === 0 && <p className="note" style={{ padding: "20px 0" }}>Nothing yet. Start a chat or call the API.</p>}
          {[...bySource].map(([k, v]) => (
            <div className="row" key={k} style={{ gridTemplateColumns: "1fr auto auto" }}><span>{k}</span><span className="sub">{fmt.format(v.n)} {v.n === 1 ? "request" : "requests"}</span><span className="sub mono">{fmt.format(v.t)} tokens</span></div>
          ))}
        </div>

        {topModels.length > 0 && <>
          <h2 className="page-h2">Models that answered</h2>
          <div className="rows">
            {topModels.map(([m, n]) => <div className="row" key={m} style={{ gridTemplateColumns: "1fr auto" }}><span className="mono" style={{ fontSize: 13 }}>{m}</span><span className="sub">{fmt.format(n)}</span></div>)}
          </div>
        </>}
      </div>
    </div>
  );
}
