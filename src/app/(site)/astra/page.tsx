import { PLANS, PRO_PRICE } from "@/lib/plan";
import Image from "next/image";
import Link from "next/link";
import CopyButton from "@/components/copy-button";
import { InView } from "@/components/reveal";
import Companion from "./companion";

export const metadata = { title: "Astra", description: "Meet Astra. She sits on your Windows laptop and does what you say, in Hindi, English or both. Try her on the page, then download her free." };

const install = "irm https://raw.githubusercontent.com/YashRaJShaRMaCODE/astra/main/install.ps1 | iex";
const share = `https://wa.me/?text=${encodeURIComponent("Laptop se Hindi mein baat karo, kaam ho jata hai. Astra ko yahin try karo: https://aether-yrs.vercel.app/astra")}`;

const DAY = [
  { img: "remind", t: "9:10", say: "20 minute baad yaad dilana, ghar call", got: "She tells you when the time is up." },
  { img: "calc", t: "11:40", say: "2,450 ka 18%", got: "The answer, without opening a calculator." },
  { img: "note", t: "2:15", say: "Note: doodh aur bread", got: "Saved in a file in your Documents." },
  { img: "message", t: "5:50", say: "Rahul ko WhatsApp karo, 10 minute late", got: "She reads it back. It goes after your haan." },
  { img: "music", t: "8:30", say: "Arijit ke gaane chalao", got: "YouTube opens and it plays." },
  { img: "off", t: "11:55", say: "Laptop band karo", got: "She asks once, then waits 30 seconds in case you change your mind." },
];

const FAQ = [
  { q: "Is she always listening?", a: "She listens for her name, and that happens on the laptop itself. Press Ctrl+Alt+A and she is fully off: no microphone, no memory used." },
  { q: "Can she do something I did not want?", a: "Sending a WhatsApp, closing an app, running a command, locking, restarting and shutting down all need your spoken haan first." },
  { q: "Where do my words go?", a: "Your speech is turned into text on the laptop. That text goes to Aether to work out the answer, or stays on the laptop if you use a local model. If you add your own Groq or Deepgram key, the sound goes to them instead." },
  { q: "What does she remember?", a: "What you tell her to. It is kept in one file on your laptop." },
  { q: "What does she cost?", a: `Nothing for what most days need. Pro is ₹${PRO_PRICE} a month and adds unlimited routines and reminders. It never renews on its own. Her source is open under the MIT licence.` },
  { q: "Does she work on a Mac or a phone?", a: "Not yet. Windows 10 and 11 only, with a microphone and about 1.5 GB of space." },
];

export default function Astra() {
  return (
    <div className="site copper">
      <Companion>
        <section className="beat">
          <h1>Bolo.<br />Ho gaya.</h1>
          <p>Meet Astra. She sits on your Windows laptop. Say it in Hindi, English or both, and she does it.</p>
          <div className="acts">
            <a className="btn btn-solid" download href="/astra-setup.exe">Download for Windows</a>
            <a className="btn" href="#install">How to install</a>
          </div>
        </section>
        <section className="beat">
          <h2>She waits for your “haan”.</h2>
          <p>Anything risky is read back to you first. Say nahi and nothing happens.</p>
        </section>
      </Companion>

      <section className="wide day">
        <InView><h2>One day, hands off the mouse.</h2></InView>
        <ol>{DAY.map((d) => (
          <li key={d.img}>
            <Image alt="" height={600} loading="lazy" sizes="(max-width: 900px) 100vw, 700px" src={`/stills/day-${d.img}.webp`} width={960} />
            <h3>“{d.say}”</h3>
            <p><time>{d.t}</time> {d.got}</p>
          </li>
        ))}</ol>
      </section>

      <section className="wide facts">
        <InView><h3>Talks the way you talk</h3><p>“Volume thoda kam karo, then open my notes.” Mixed Hindi and English is normal to her.</p></InView>
        <InView><h3>No internet, still there</h3><p>She falls back to smaller models on the laptop itself.</p></InView>
        <InView><h3>You can check</h3><p>No card to start. Every line she runs on is <a href="https://github.com/YashRaJShaRMaCODE/astra">open to read</a>.</p></InView>
      </section>

      <section className="wide split" id="pro">
        <InView>
          <h2>Say one line. She does the whole list.</h2>
          <p>“Jab main bolu kaam shuru, mail, notes aur music khol dena.” Teach her once. After that, “kaam shuru” is enough.</p>
        </InView>
        <table className="plan-table">
          <thead><tr><th scope="col"><span className="sr-only">What she does</span></th><th scope="col">Free</th><th scope="col">Pro</th></tr></thead>
          <tbody>
            {PLANS.map(([what, free, pro]) => <tr key={what}><th scope="row">{what}</th><td>{free}</td><td>{pro}</td></tr>)}
            <tr><th scope="row">Price</th><td>₹0</td><td>₹{PRO_PRICE} a month</td></tr>
          </tbody>
          <caption>Everyone starts with 14 days of Pro, no card. When they end, nothing you saved is deleted.</caption>
        </table>
      </section>

      <section className="wide split">
        <InView><h2>Fair questions.</h2></InView>
        <div className="faq">{FAQ.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
      </section>

      <section className="wide split" id="install">
        <div>
          <h2>Three steps to namaste.</h2>
          <ol className="steps3">
            <li>Make a key on the <Link href="/keys">keys page</Link>.</li>
            <li>Run the download, or paste this line in PowerShell. It asks for the key.</li>
            <li>Say “Astra”, or press Ctrl+Alt+N. Ctrl+Alt+A turns her off and on.</li>
          </ol>
        </div>
        <div className="term">
          <pre className="wrap" tabIndex={0}><code>{install}</code></pre>
          <div className="term-foot"><CopyButton label="Copy the line" text={install} /><p>To remove her, delete %LOCALAPPDATA%\Astra and the shortcuts.</p></div>
        </div>
      </section>

      <div className="paper"><section className="wide end">
        <h2>Mouse chhodo. Astra ko bolo.</h2>
        <div className="acts"><a className="btn btn-solid" download href="/astra-setup.exe">Download for Windows</a><a className="btn" href={share} rel="noreferrer" target="_blank">Send to a friend on WhatsApp</a><Link className="btn" href="/astra/say">See your name in sand</Link></div>
      </section></div>
    </div>
  );
}
