"use client";
import Link from "next/link";
import { useState } from "react";
import CopyButton from "@/components/copy-button";
import Switchboard from "@/components/switchboard";
import { LINES } from "@/lib/exchange";

const PROMPTS = [
  "Explain this to me as if I have ten minutes and no background: ",
  "Here is a decision I have to make. List what I have not considered, then tell me which way you lean and what would change your mind: ",
  "Here is a function and the error it gives. Find the cause first, then show the smallest fix: ",
  "Answer in one line, no explanation: ",
  "Read everything written in this image, then put it in a table. Mark anything you could not read clearly: ",
];
const NEEDS: [string, number][] = [
  ["Just ask something", 0], ["Weigh a decision", 1], ["Fix a bug", 2], ["Get a quick word", 3], ["Read a photo", 4],
  ["Check a sum", 1], ["Write a script", 2], ["Translate a line", 3],
];
const names = LINES.map((l) => l.name), none = names.map(() => false);

export default function Sorter() {
  const [need, setNeed] = useState(0);
  const line = NEEDS[need][1], l = LINES[line];
  return (
    <section className="room">
      <Switchboard
        busy={none} label="The switchboard with Aether's five lines" light="#d9f0c4" names={names} night="#08110d"
        onLine={(i) => setNeed(NEEDS.findIndex((n) => n[1] === i))} plugged={line} progress={0.5} say={(i) => `Choose ${names[i]}`}
      />
      <div className="room-text">
        <h1>What do you need?</h1>
        <div aria-label="What you need" className="chips" role="group">
          {NEEDS.map(([t], i) => <button aria-pressed={need === i} key={t} onClick={() => setNeed(i)} type="button">{t}</button>)}
        </div>
        <div aria-live="polite" className="slip">
          <h2>{line === 0 ? "Aether" : `Aether ${l.name}`}</h2>
          <p>{l.job}. {l.when}</p>
          <p className="prompt">{PROMPTS[line]}<i>your words here</i></p>
          <div className="acts"><CopyButton label="Copy this prompt" text={PROMPTS[line]} /><Link className="btn btn-sm" href="/chat">Open Aether</Link></div>
        </div>
      </div>
    </section>
  );
}
