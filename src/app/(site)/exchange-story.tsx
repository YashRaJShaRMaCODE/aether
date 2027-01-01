"use client";
import Link from "next/link";
import { useState } from "react";
import Switchboard from "@/components/switchboard";
import { useProgress } from "@/components/use-progress";
import { nextFree } from "@/lib/exchange";

const MODELS = ["Gemini", "DeepSeek", "Llama", "Qwen", "Mistral", "GPT-OSS"];

export default function ExchangeStory() {
  const [ref, p] = useProgress<HTMLDivElement>();
  const [tapped, setTapped] = useState<boolean[]>(MODELS.map(() => false));
  // Scrolling tells the same story: first one line goes busy, then all of them
  const step = p > 0.78 ? 2 : p > 0.3 ? 1 : 0;
  const busy = tapped.map((b, i) => b || step === 2 || (step === 1 && i < 2));
  const on = nextFree(0, busy);
  return (
    <div className="story" ref={ref}>
      <div className="pin">
        <Switchboard
          busy={busy} label="A telephone switchboard at night. One white cord, your question, is plugged into a line."
          names={MODELS} plugged={on} progress={p}
          onLine={(i) => setTapped(tapped.map((b, j) => (j === i ? !b : b)))}
          say={(i) => (busy[i] ? `${MODELS[i]} is busy. Free it` : `Make ${MODELS[i]} busy`)}
        />
        <p aria-live="polite" className="ticket">
          <b>{on === null ? "Every line is busy" : `Your question is on ${MODELS[on]}`}</b>
          <span>{on === null ? "Free one and it goes through." : "Tap a line to make it busy."}</span>
        </p>
      </div>
      <section className="beat">
        <h1>Ask once. The next free line answers.</h1>
        <p>Aether connects your question to the leading AI models. When one is busy, the wire moves to another.</p>
        <div className="acts">
          <Link className="btn btn-solid" href="/chat">Open Aether</Link>
          <Link className="btn" href="/night">Work the night shift</Link>
        </div>
      </section>
      <section className="beat">
        <h2>Two lines just went busy.</h2>
        <p>Models run out of quota, slow down and go offline. Your question has already moved. You did nothing.</p>
      </section>
      <section className="beat">
        <h2>If nobody is free, we say so.</h2>
        <p>You get a plain message and can try again in a few minutes. No endless spinner, no made-up answer.</p>
      </section>
    </div>
  );
}
