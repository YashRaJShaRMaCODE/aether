import { headers } from "next/headers";
import { member } from "@/lib/supabase";
import { revokeKey } from "@/app/actions";
import ConfirmButton from "@/components/confirm-button";
import CopyButton from "@/components/copy-button";
import NewKey from "./new-key";

export const metadata = { title: "API keys" };

const when = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const used = (d: string | null, start = false) => `${start ? (d ? "Last" : "Never") : d ? "last" : "never"} used${d ? ` ${when(d)}` : ""}`;

function Sample({ code }: { code: string }) {
  return <div className="code-wrap"><pre className="card codeblock">{code}</pre><CopyButton className="icon-btn code-copy" name="Copy code" text={code} /></div>;
}

export default async function Keys() {
  const me = (await member())!;
  const h = await headers();
  const base = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/v1`;
  const { data: keys, error } = await me.sb.from("api_keys").select("id, name, prefix, created_at, last_used_at, revoked_at").order("created_at", { ascending: false });
  if (error) throw error;
  const live = (keys ?? []).filter((k) => !k.revoked_at);

  return (
    <div className="page">
      <div className="page-inner">
        <h1 className="display">API keys</h1>
        <p className="lede">Use Aether from your own apps with any OpenAI SDK. Keys are shown once and stored only as a fingerprint, so keep them somewhere safe.</p>

        <NewKey />

        <div className="rows">
          {live.length === 0 && <p className="note" style={{ padding: "20px 0" }}>No keys yet. Name one above to get started.</p>}
          {live.map((k) => (
            <div className="row" key={k.id}>
              <div><div>{k.name}</div><div className="sub mono">{k.prefix}…</div><div className="sub only-sm">Created {when(k.created_at)}, {used(k.last_used_at)}</div></div>
              <div className="sub hide-sm">Created {when(k.created_at)}</div>
              <div className="sub hide-sm">{used(k.last_used_at, true)}</div>
              <form action={revokeKey}>
                <input name="id" type="hidden" value={k.id} />
                <ConfirmButton ask="Revoke for good?" label={`Revoke ${k.name}`}>Revoke</ConfirmButton>
              </form>
            </div>
          ))}
        </div>

        <h2 className="page-h2">Quick start</h2>
        <Sample code={`curl ${base}/chat/completions \\
  -H "Authorization: Bearer $AETHER_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"aether","messages":[{"role":"user","content":"Hello"}]}'`} />
        <Sample code={`// JavaScript / TypeScript
import OpenAI from "openai";
const ai = new OpenAI({ baseURL: "${base}", apiKey: process.env.AETHER_KEY });
const r = await ai.chat.completions.create({ model: "aether", messages: [{ role: "user", content: "Hello" }] });`} />
        <p className="note">Models: <span className="mono">aether</span>, <span className="mono">aether-think</span>, <span className="mono">aether-code</span>, <span className="mono">aether-swift</span>, <span className="mono">aether-vision</span>, or any id from <span className="mono">GET /v1/models</span>. Streaming, tools and images work as in OpenAI&apos;s API.</p>
      </div>
    </div>
  );
}
