import Link from "next/link";
import Chrome from "@/components/chrome";
import { Mark } from "@/components/mark";
import { InView, Rise } from "@/components/reveal";
import { member } from "@/lib/supabase";

const pillars = [
  { n: "01", t: "Every model, one place", b: "Gemini, DeepSeek, Llama, Qwen, Mistral, GPT-OSS and dozens more, reached through a single conversation." },
  { n: "02", t: "Never a dead end", b: "When one provider is busy or out of quota, Aether moves to the next in the same breath. You only see the answer." },
  { n: "03", t: "Your own API", b: "Mint a key, point any OpenAI SDK at Aether, and power your own products without a monthly bill." },
];

const sample = `from openai import OpenAI

client = OpenAI(
    base_url="https://aether-yrs.vercel.app/v1",
    api_key="ae-…",
)

reply = client.chat.completions.create(
    model="aether",
    messages=[{"role": "user", "content": "Hello"}],
)`;

export default async function Home() {
  const me = await member().catch(() => null);
  return (
    <main className="land">
      <Chrome className="land-chrome" />
      <div className="land-veil" />

      <nav aria-label="Main" className="land-nav">
        <Link className="mark" href="/"><Mark /> Aether</Link>
        <span style={{ display: "flex", gap: 8 }}>
          <a className="btn btn-sm" href="/aether.apk" download>Android app</a>
          <Link className="btn btn-sm hide-sm" href="/astra">Astra voice</Link>
          <Link className="btn btn-sm" href={me ? "/chat" : "/login"}>{me ? "Open Aether" : "Sign in"}</Link>
        </span>
      </nav>

      <section className="land-hero">
        <Rise><p className="eyebrow">Private · By invitation</p></Rise>
        <Rise delay={0.08}><h1 className="display chrome-text">Aether</h1></Rise>
        <Rise delay={0.18}>
          <p className="lede">The world&apos;s best AI models, behind one quiet interface and one key. Ask, write, code, read an image. It simply answers.</p>
          <div className="land-row">
            <Link className="btn btn-solid" href={me ? "/chat" : "/login"}>{me ? "Continue" : "Enter Aether"}</Link>
            <a className="btn" href="#api">For developers</a>
          </div>
        </Rise>
      </section>

      <section aria-label="What Aether does" className="land-strip">
        {pillars.map((p, i) => (
          <InView delay={i * 0.08} key={p.n}>
            <span className="eyebrow">{p.n}</span>
            <h3>{p.t}</h3>
            <p>{p.b}</p>
          </InView>
        ))}
      </section>

      <section className="land-code" id="api">
        <InView>
          <p className="eyebrow">API</p>
          <h2 className="display">Drop-in.<br />No bill.</h2>
          <p className="note" style={{ maxWidth: "42ch", fontSize: 15 }}>OpenAI-compatible. Change the base URL and the key; keep the rest of your code. Usage is tracked per key.</p>
        </InView>
        <InView className="card" delay={0.1}>
          <pre><code>{sample}</code></pre>
        </InView>
      </section>

      <footer className="land-foot">
        <span>© {new Date().getFullYear()} Aether</span>
        <a href="https://yashrajsharma.is-a.dev" rel="noreferrer" target="_blank">Made by Yash Raj Sharma</a>
      </footer>
    </main>
  );
}
