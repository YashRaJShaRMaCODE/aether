import Link from "next/link";
import Chrome from "@/components/chrome";
import { Mark } from "@/components/mark";
import { InView, Rise } from "@/components/reveal";

export const metadata = { title: "Astra", description: "A voice agent for your Windows laptop. Say Astra and she does it." };

const install = "irm https://raw.githubusercontent.com/YashRaJShaRMaCODE/astra/main/install.ps1 | iex";

const pillars = [
  { n: "01", t: "Say it, done", b: "\"Astra, Arijit ke gaane chalao.\" Apps, sites, music, typing, screenshots, notes, reminders, PowerShell: she does the whole job." },
  { n: "02", t: "Speaks your language", b: "Hindi, English or Hinglish, the way you actually talk. She answers in the same language, out loud." },
  { n: "03", t: "One account, works offline", b: "Astra thinks with your Aether key, so voice and chat share one usage page. No internet? She falls back to models on your laptop." },
];

const steps = [
  { t: "Make a key", b: <>Sign in to Aether and create an API key on the <Link href="/keys">keys page</Link>.</> },
  { t: "Run one line", b: <>Open PowerShell, paste the command below and press Enter. Paste your key when it asks.</> },
  { t: "Talk", b: <>She starts with Windows. Say <b>&ldquo;Astra&rdquo;</b> or press <b>Ctrl+Alt+N</b>. <b>Ctrl+Alt+A</b> turns her off or on.</> },
];

export default function Astra() {
  return (
    <main className="land">
      <Chrome className="land-chrome" />
      <div className="land-veil" />

      <nav aria-label="Main" className="land-nav">
        <Link className="mark" href="/"><Mark /> Aether</Link>
        <Link className="btn btn-sm" href="/chat">Talk in the browser</Link>
      </nav>

      <section className="land-hero">
        <Rise><p className="eyebrow">Voice agent · Windows</p></Rise>
        <Rise delay={0.08}><h1 className="display chrome-text">Astra</h1></Rise>
        <Rise delay={0.18}>
          <p className="lede">Say her name, say what you want. Astra lives on your laptop, listens in Hinglish, and does the work while you keep going.</p>
          <div className="land-row">
            <a className="btn btn-solid" href="/astra-setup.exe" download>Download for Windows</a>
            <a className="btn" href="#install">Install with PowerShell</a>
            <a className="btn" href="/aether.apk" download>Android app</a>
            <a className="btn" href="https://github.com/YashRaJShaRMaCODE/astra" rel="noreferrer" target="_blank">Source</a>
          </div>
        </Rise>
      </section>

      <section aria-label="What Astra does" className="land-strip">
        {pillars.map((p, i) => (
          <InView delay={i * 0.08} key={p.n}>
            <span className="eyebrow">{p.n}</span>
            <h3>{p.t}</h3>
            <p>{p.b}</p>
          </InView>
        ))}
      </section>

      <section className="land-code" id="install">
        <InView>
          <p className="eyebrow">Install</p>
          <h2 className="display">Three steps.<br />Two minutes.</h2>
          <ol className="note" style={{ maxWidth: "46ch", fontSize: 15, paddingLeft: 18, display: "grid", gap: 10 }}>
            {steps.map((s) => <li key={s.t}><b>{s.t}.</b> {s.b}</li>)}
          </ol>
        </InView>
        <InView className="card" delay={0.1}>
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-all" }}><code>{`# PowerShell (Windows 10 or 11)\n${install}`}</code></pre>
          <p className="note" style={{ padding: "0 24px 20px", fontSize: 13 }}>Needs a microphone and about 1.5 GB of disk. Uninstall by deleting %LOCALAPPDATA%\Astra and the Astra shortcuts.</p>
        </InView>
      </section>

      <footer className="land-foot">
        <span>© {new Date().getFullYear()} Aether</span>
        <a href="https://yashrajsharma.is-a.dev" rel="noreferrer" target="_blank">Made by Yash Raj Sharma</a>
      </footer>
    </main>
  );
}
