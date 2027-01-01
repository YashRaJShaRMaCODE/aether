"use client";
import { useEffect, useRef, useState } from "react";
import Scene from "@/components/scene";
import { useProgress } from "@/components/use-progress";
import { toneOf } from "@/lib/tone";
import type { Sand } from "@/scenes/sand";

const SAID = ["Astra, Arijit ke gaane chalao", "Take a screenshot", "Remind me at six", "Volume thoda kam karo", "Open my notes"];

export default function Plate({ children }: { children: React.ReactNode }) {
  const [ref, p] = useProgress<HTMLDivElement>();
  const api = useRef<Sand>(null), redraw = useRef<() => void>(null), stop = useRef<() => void>(null);
  const [said, setSaid] = useState(0), [mic, setMic] = useState<"off" | "on" | "no">("off");

  useEffect(() => { api.current?.scroll(p); redraw.current?.(); }, [p]);
  useEffect(() => () => stop.current?.(), []);

  function speak(i: number) {
    setSaid(i);
    api.current?.tone(...toneOf(SAID[i])); api.current?.shake(1); redraw.current?.();
    setTimeout(() => api.current?.shake(0.35), 1100);
  }

  /** The sound stays on this page: it only moves the sand. */
  async function listen() {
    if (stop.current) { stop.current(); return; }
    const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) { setMic("no"); return; }
    const ctx = new AudioContext(), ear = ctx.createAnalyser(), bins = new Uint8Array(ear.frequencyBinCount);
    ctx.createMediaStreamSource(stream).connect(ear);
    let raf = 0, held = 0;
    const hear = (t: number) => {
      ear.getByteFrequencyData(bins);
      let top = 0, loud = 0;
      for (let i = 2; i < 90; i++) { if (bins[i] > bins[top]) top = i; loud += bins[i]; }
      loud /= 88 * 255;
      api.current?.shake(Math.min(1, loud * 3.2));
      if (loud > 0.12 && t - held > 420) { held = t; api.current?.tone(...toneOf(`${top}`)); }
      raf = requestAnimationFrame(hear);
    };
    raf = requestAnimationFrame(hear);
    setMic("on");
    stop.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); void ctx.close(); stop.current = null; api.current?.shake(0.35); setMic("off"); };
  }

  return (
    <div className="story story-2" ref={ref}>
      <div className="pin">
        <Scene<Sand>
          label="Sand on a steel plate, settling into a pattern" load={() => import("@/scenes/sand").then((m) => m.makeSand)}
          onReady={(a, again) => { api.current = a; redraw.current = again; a.tone(...toneOf(SAID[0])); a.shake(0.35); }} poster="/stills/sand.webp"
        />
        <div className="says">
          <div aria-label="Things to say" className="chips" role="group">{SAID.map((s, i) => <button aria-pressed={said === i && mic !== "on"} key={s} onClick={() => speak(i)} type="button">{s}</button>)}</div>
          <button className="btn btn-sm" onClick={listen} type="button">{mic === "on" ? "Stop the microphone" : "Use my own voice"}</button>
          <p aria-live="polite" className="small">{mic === "no" ? "No microphone here. The phrases still work." : mic === "on" ? "Speak or hum. Nothing is recorded or sent." : "Each sentence shakes the plate its own way."}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
