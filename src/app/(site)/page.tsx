import Image from "next/image";
import Link from "next/link";
import { InView } from "@/components/reveal";
import { LINES } from "@/lib/exchange";
import ExchangeStory from "./exchange-story";

export default function Home() {
  return (
    <div className="site amber">
      <ExchangeStory />

      <section className="wide desk">
        <InView>
          <h2>This is the room you sit in.</h2>
          <p>One conversation, your history down the side, and a menu to choose a line yourself when you want to.</p>
        </InView>
        <InView className="shot"><Image alt="A conversation in Aether, with past chats listed on the left" height={900} sizes="(max-width: 900px) 100vw, 1100px" src="/stills/chat.webp" width={1440} /></InView>
      </section>

      <div className="paper"><section className="wide split">
        <InView>
          <h2>Five lines, one switchboard.</h2>
          <p>Leave it on Aether and it chooses. Or pick a line by the job.</p>
          <Link className="btn" href="/modes">Find the right line</Link>
        </InView>
        <ul className="plates">
          {LINES.map((l) => <li key={l.api}><b>{l.name}</b><span>{l.job}</span></li>)}
        </ul>
      </section></div>

      <section className="wide doors">
        <Link className="door door-blue" href="/developers"><pre aria-hidden="true">{`base_url="https://aether-yrs.vercel.app/v1"\napi_key="ae-..."`}</pre><h2>Take the wire home</h2><p>Use the same lines in your own code. Change two lines and keep the rest.</p></Link>
        <Link className="door door-copper" href="/astra"><h2>Or just say it</h2><p>Astra is the voice on your Windows laptop. She uses the same key.</p></Link>
      </section>
    </div>
  );
}
