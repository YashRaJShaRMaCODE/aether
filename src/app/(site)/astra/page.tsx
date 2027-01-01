import Link from "next/link";
import CopyButton from "@/components/copy-button";
import { InView } from "@/components/reveal";
import Plate from "./plate";

export const metadata = { title: "Astra", description: "A voice agent for your Windows laptop. Say Astra and she does it, in Hindi, English or Hinglish." };

const install = "irm https://raw.githubusercontent.com/YashRaJShaRMaCODE/astra/main/install.ps1 | iex";

const JOBS = [
  { t: "Play and open", b: "“Arijit ke gaane chalao.” “Open YouTube and search old ghazals.”" },
  { t: "Write for me", b: "“Type: I will be ten minutes late.” “Save a note, milk and bread.”" },
  { t: "Run the laptop", b: "“Volume kam karo.” “Brightness full.” “Take a screenshot.”" },
  { t: "Find out", b: "“What is on my screen?” “Kal baarish hogi?” “18 percent of 2,450?”" },
  { t: "Remember", b: "“Remind me at six to call home.”" },
];

export default function Astra() {
  return (
    <div className="site copper">
      <Plate>
        <section className="beat">
          <h1>Say it. It moves.</h1>
          <p>Astra lives on your Windows laptop. Say her name, say what you want, in Hindi, English or both.</p>
          <div className="acts">
            <a className="btn btn-solid" download href="/astra-setup.exe">Download for Windows</a>
            <a className="btn" href="#install">How to install</a>
          </div>
        </section>
        <section className="beat">
          <h2>She waits for your “haan”.</h2>
          <p>Anything risky is read back to you first. Nothing happens until you say yes out loud.</p>
        </section>
      </Plate>

      <section className="wide split">
        <InView><h2>Things people say to her.</h2><p>“Astra so jao” puts her to sleep. “Jaag jao” wakes her.</p></InView>
        <ul className="plates talk">{JOBS.map((j) => <li key={j.t}><b>{j.t}</b><span>{j.b}</span></li>)}</ul>
      </section>

      <section className="wide facts">
        <InView><h3>Her memory stays home</h3><p>What she remembers about you is kept on your laptop.</p></InView>
        <InView><h3>No internet, still there</h3><p>She falls back to smaller models on the laptop itself.</p></InView>
        <InView><h3>One key</h3><p>She thinks through your Aether key, so voice and chat share one usage page.</p></InView>
      </section>

      <section className="wide split" id="install">
        <div>
          <h2>Three steps to hello.</h2>
          <ol className="steps3">
            <li>Make a key on the <Link href="/keys">keys page</Link>.</li>
            <li>Open PowerShell, paste this line, press Enter. It asks for the key.</li>
            <li>Say “Astra”, or press Ctrl+Alt+N. Ctrl+Alt+A turns her off and on.</li>
          </ol>
        </div>
        <div className="term">
          <pre className="wrap" tabIndex={0}><code>{install}</code></pre>
          <div className="term-foot"><CopyButton label="Copy the line" text={install} /><p>Windows 10 or 11, a microphone and about 1.5 GB. To remove her, delete %LOCALAPPDATA%\Astra and the shortcuts. <a href="https://github.com/YashRaJShaRMaCODE/astra">Read the source</a></p></div>
        </div>
      </section>

      <div className="paper"><section className="wide end"><h2>What does your name look like in sand?</h2><Link className="btn btn-solid" href="/astra/say">Draw it</Link></section></div>
    </div>
  );
}
