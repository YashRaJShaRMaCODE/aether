import Link from "next/link";
import { InView } from "@/components/reveal";
import { LINES } from "@/lib/exchange";
import Snippets from "./snippets";

export const metadata = { title: "Developers", description: "An OpenAI-compatible endpoint. Change the base URL and the key, keep the rest of your code." };

const REPLIES = [
  ["200", "The answer, in the same shape OpenAI sends. Streaming works too."],
  ["400", "The body has no messages."],
  ["401", "The key is missing or wrong."],
  ["429", "Every provider is out of quota. Retry-After says 300 seconds."],
  ["502", "The router or a model failed. Try again or name another model."],
];

export default function Developers() {
  return (
    <div className="site blue">
      <section className="wide code-hero">
        <div>
          <h1>Change two lines. Keep your code.</h1>
          <p>Aether speaks the OpenAI format, so the SDK you already use works as it is.</p>
          <div className="acts"><Link className="btn btn-solid" href="/keys">Make a key</Link></div>
        </div>
        <Snippets />
      </section>
      <section className="wide split">
        <InView><h2>Ask for a line by name.</h2><p>Send one of these as the model. A full model id from <code>/v1/models</code> works as well.</p></InView>
        <ul className="plates">{LINES.map((l) => <li key={l.api}><code>{l.api}</code><span>{l.job}</span></li>)}</ul>
      </section>
      <section className="wide split">
        <InView><h2>What comes back.</h2><p>When every line is busy you get a 429, so the retry logic in your SDK just works.</p></InView>
        <ul className="plates">{REPLIES.map(([c, t]) => <li key={c}><code>{c}</code><span>{t}</span></li>)}</ul>
      </section>
      <section className="wide end"><h2>Keys are for members. Usage is counted per key.</h2><Link className="btn" href="/night">Now try running the board yourself</Link></section>
    </div>
  );
}
