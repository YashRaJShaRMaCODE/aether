"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import CopyButton from "@/components/copy-button";
import Switchboard from "@/components/switchboard";
import { CALLS, LINES, points } from "@/lib/exchange";

const names = LINES.map((l) => l.name), SHIFT = 60, none = names.map(() => false);
const shuffled = () => CALLS.map((_, i) => i).sort(() => Math.random() - 0.5);
type Game = { state: "ready" | "on" | "over"; left: number; score: number; through: number; order: number[]; at: number; busyFor: number[]; plugged: number | null; said: string };
const fresh: Game = { state: "ready", left: SHIFT, score: 0, through: 0, order: [], at: 0, busyFor: names.map(() => 0), plugged: null, said: "" };

export default function Shift({ beat }: { beat: number }) {
  const [g, setG] = useState(fresh), [before, setBefore] = useState(0);

  useEffect(() => {
    if (g.state !== "on") return;
    const id = setInterval(() => setG((s) => {
      if (s.left <= 1) return { ...s, left: 0, state: "over", plugged: null, busyFor: names.map(() => 0) };
      const busyFor = s.busyFor.map((b) => Math.max(0, b - 1));
      // Every few seconds a specialist line gets someone else's call
      if (s.left % 4 === 0) { const i = 1 + Math.floor(Math.random() * 4); busyFor[i] = Math.max(busyFor[i], 4); }
      return { ...s, left: s.left - 1, busyFor };
    }), 1000);
    return () => clearInterval(id);
  }, [g.state]);

  const best = Math.max(before, g.score);
  useEffect(() => {
    if (g.state === "over") try { localStorage.setItem("night-best", String(best)); } catch { /* private window: the score lasts for this visit */ }
  }, [g.state, best]);

  const line = useCallback((i: number) => setG((s) => {
    if (s.state !== "on") return s;
    if (s.busyFor[i]) return { ...s, said: `${names[i]} is busy. Use another line.` };
    const got = points(i, CALLS[s.order[s.at]][1]), busyFor = [...s.busyFor];
    busyFor[i] = i === 0 ? 5 : 2;
    return {
      ...s, busyFor, plugged: i, at: (s.at + 1) % s.order.length, score: s.score + got, through: s.through + (got ? 1 : 0),
      said: got === 2 ? "Right line. 2 points." : got === 1 ? "Aether took it. 1 point." : `Wrong line. They wanted ${names[CALLS[s.order[s.at]][1]]}.`,
    };
  }), []);

  const on = g.state === "on";
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => { const i = Number(e.key) - 1; if (i >= 0 && i < names.length && !e.repeat) line(i); };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [on, line]);

  const start = () => {
    let kept = 0;
    try { kept = Number(localStorage.getItem("night-best")) || 0; } catch { /* nothing kept */ }
    setBefore(Math.max(kept, best));
    setG({ ...fresh, state: "on", order: shuffled() });
  };
  const link = `https://aether-yrs.vercel.app/night?beat=${g.score}`;
  const text = `I scored ${g.score} on the night shift, ${g.through} callers put through in a minute. Your turn: ${link}`;
  const busy = on ? g.busyFor.map((b) => b > 0) : none;

  return (
    <section className="room">
      <Switchboard busy={busy} label="The switchboard. Five lines, and a white cord you control." light="#ffb08a" names={names} night="#0e0605" onLine={line} plugged={g.plugged} progress={0.5} say={(i) => `Put through to ${names[i]}${busy[i] ? ", busy" : ""}`} />
      <div className="room-text">
        {g.state === "ready" && <>
          <h1>Night shift.</h1>
          <p>{beat ? `Someone scored ${beat}. You have sixty seconds to beat it.` : "You have the board for sixty seconds. Put each caller through to the line that suits them."}</p>
          <ul className="rules">
            <li><b>2</b> the right line</li>
            <li><b>1</b> Aether, which takes anyone but stays busy longer</li>
            <li><b>0</b> the wrong line</li>
          </ul>
          <div className="acts"><button className="btn btn-solid" onClick={start} type="button">Start the shift</button></div>
          <p className="small keys">Tap the plates, or press 1 to 5.</p>
        </>}
        {on && <>
          <p className="clock"><b>{g.left}</b> seconds <b>{g.score}</b> points</p>
          <h1 aria-live="polite" className="caller">{CALLS[g.order[g.at]][0]}</h1>
          <p aria-live="polite" className="said">{g.said || "Who should take this?"}</p>
        </>}
        {g.state === "over" && <>
          <h1>{g.score} points.</h1>
          <p>{g.through} callers put through in a minute. {beat > 0 && (g.score > beat ? `You beat ${beat}. ` : `${beat} still stands. `)}{best > g.score ? `Your best is ${best}.` : "That is your best so far."}</p>
          <div className="acts">
            <a className="btn btn-solid" href={`https://wa.me/?text=${encodeURIComponent(text)}`} rel="noreferrer" target="_blank">Dare a friend on WhatsApp</a>
            <CopyButton className="btn" label="Copy the dare" text={text} />
            <button className="btn" onClick={start} type="button">Another shift</button>
          </div>
          <p className="small">Aether does this job every time you ask it something. <Link href="/chat">Let it</Link></p>
        </>}
      </div>
    </section>
  );
}
