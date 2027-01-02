"use client";
import { useEffect, useRef, useState } from "react";
import { Microphone, SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import Scene from "@/components/scene";
import { useProgress } from "@/components/use-progress";
import { ask, asks, type Job } from "@/lib/ask";
import type { Buddy, Mood } from "@/scenes/astra";

const TRY = ["Arijit ke gaane chalao", "2,450 ka 18%", "Rahul ko WhatsApp karo, 10 minute late", "Note: doodh aur bread", "20 minute baad yaad dilana, ghar call", "Volume kam karo", "Laptop band karo"];
const STAGED = TRY[2];

type Step = { job: Job; before?: Job; from: number; to: number; said?: "haan" | "nahi" };
/** What she says, what her scarf turns into, her face, and the same thing in plain words. */
function answer({ job, said, to }: Step): { clip: string; line: string; form: string | null; mood: Mood; tell: string } {
  switch (job.kind) {
    case "music": return { clip: "music", line: "Chala diya.", form: "note", mood: "done", tell: `${job.text} is playing.` };
    case "note": return { clip: "note", line: "Likh liya.", form: "lines", mood: "done", tell: `“${job.text}” is in your notes.` };
    case "volume": return { clip: job.up ? "up" : "down", line: `Awaaz ${job.up ? "badha" : "kam kar"} di.`, form: "bars", mood: "done", tell: `The volume is now ${to}.` };
    case "remind": return { clip: "remind", line: "Theek hai, yaad dila dungi.", form: job.at, mood: "done", tell: `${job.text}, ${job.at}.` };
    case "calc": return { clip: "calc", line: "Ye raha jawab.", form: job.answer, mood: "done", tell: `${job.sum} is ${job.answer}.` };
    case "message":
      if (said === "haan") return { clip: "sent", line: "Bhej diya.", form: "yes", mood: "done", tell: `${job.who} has it.` };
      if (said) return { clip: "kept", line: "Theek hai, nahi bheja.", form: "no", mood: "idle", tell: "Nothing was sent." };
      return { clip: "message", line: "Bhej doon?", form: "?", mood: "ask", tell: `To ${job.who}: “${job.text}”.` };
    case "off":
      if (said === "haan") return { clip: "slept", line: "Theek hai, shubh ratri.", form: "moon", mood: "sleep", tell: "The laptop is off." };
      if (said) return { clip: "stay", line: "Theek hai, chalu rehne deti hoon.", form: null, mood: "idle", tell: "The laptop stays on." };
      return { clip: "off", line: "Pakka, band kar doon?", form: "?", mood: "ask", tell: "She is about to shut the laptop down." };
    case "look": return { clip: "look", line: "Main dekh rahi hoon.", form: "eye", mood: "think", tell: "On your laptop she reads the screen and tells you what is there." };
    case "more": return { clip: "more", line: "Thoda aur bataiye.", form: "…", mood: "ask", tell: "She needs the rest: what, who or when." };
    case "lost": return { clip: "lost", line: "Ye main yahan nahi kar sakti.", form: null, mood: "idle", tell: "This page knows only a few jobs. On your laptop she has about forty." };
    default: return { clip: "hello", line: "Namaste, main Astra hoon. Boliye, kya karoon?", form: null, mood: "idle", tell: "Tap a line or type your own." };
  }
}

type Heard = { results: { [i: number]: { [i: number]: { transcript: string } } } };
type Ear = { lang: string; start(): void; abort(): void; onresult: (e: Heard) => void; onerror: () => void; onend: () => void };

export default function Companion({ children }: { children: React.ReactNode }) {
  const [ref, p] = useProgress<HTMLDivElement>();
  const api = useRef<Buddy>(null), redraw = useRef<() => void>(null), timer = useRef(0), ear = useRef<Ear>(null), touched = useRef(false);
  const sound = useRef<{ el: HTMLAudioElement; ctx: AudioContext; hear: AnalyserNode }>(null);
  const [now, setNow] = useState<Step>({ job: { kind: "hello" }, from: 80, to: 80 });
  const [words, setWords] = useState(""), [voice, setVoice] = useState(true), [mic, setMic] = useState<"off" | "on" | "no">("off");
  const a = answer(now), waiting = asks(now.job) && !now.said;

  useEffect(() => () => { clearTimeout(timer.current); ear.current?.abort(); sound.current?.el.pause(); void sound.current?.ctx.close(); }, []);

  /** Her own voice, made on a laptop by the same model the app uses. It moves her mouth. */
  function talk(clip: string) {
    if (!sound.current) {
      const el = new Audio(), ctx = new AudioContext(), hear = ctx.createAnalyser();
      hear.fftSize = 512;
      ctx.createMediaElementSource(el).connect(hear).connect(ctx.destination);
      sound.current = { el, ctx, hear };
    }
    const { el, ctx, hear } = sound.current, bins = new Uint8Array(hear.fftSize);
    void ctx.resume();
    el.src = `/astra/${clip}.mp3`;
    const move = () => {
      hear.getByteTimeDomainData(bins);
      let sum = 0;
      for (const b of bins) sum += ((b - 128) / 128) ** 2;
      api.current?.loud(el.ended || el.paused ? 0 : Math.min(1, Math.sqrt(sum / bins.length) * 5));
      if (!el.ended && !el.paused) requestAnimationFrame(move);
    };
    el.play().then(move, () => {});
  }

  function play(step: Step, aloud: boolean) {
    const r = answer(step);
    setNow(step);
    api.current?.show(step); api.current?.form(r.form); api.current?.mood(r.mood); redraw.current?.();
    if (aloud) talk(r.clip);
    clearTimeout(timer.current);
    if (r.mood === "done" || r.mood === "think") timer.current = window.setTimeout(() => { api.current?.mood("idle"); redraw.current?.(); }, 3600);
  }
  function say(text: string, aloud = voice) {
    const job = ask(text), level = now.to;
    play({ job, before: now.job.kind === "look" ? now.before : now.job, said: undefined, from: level, to: job.kind === "volume" ? Math.max(0, Math.min(100, level + (job.up ? 30 : -30))) : level }, aloud);
  }
  function run(text: string) { touched.current = true; setWords(text); say(text); }
  const reply = (said: "haan" | "nahi") => { touched.current = true; play({ ...now, said }, voice); };

  useEffect(() => {
    api.current?.scroll(p); redraw.current?.();
    // The second part of the story is about her asking first, so she asks, once and silently
    if (p > 0.55 && !touched.current) { touched.current = true; setWords(STAGED); say(STAGED, false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p]);

  function listen() {
    if (mic === "on") { ear.current?.abort(); return; }
    const w = window as unknown as Record<string, (new () => Ear) | undefined>, Made = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Made) { setMic("no"); return; }
    const e = new Made();
    let failed = false;
    e.lang = "hi-IN";
    e.onresult = (r) => run(r.results[0][0].transcript);
    e.onerror = () => { failed = true; };
    e.onend = () => { setMic(failed ? "no" : "off"); if (failed) api.current?.mood("idle"); };
    sound.current?.el.pause();
    ear.current = e; e.start(); setMic("on"); touched.current = true; api.current?.mood("hear"); redraw.current?.();
  }

  return (
    <div className="story story-2" ref={ref}>
      <div className="pin">
        <Scene<Buddy>
          label="Astra, a small copper figure wrapped in sand, standing beside a laptop" load={() => import("@/scenes/astra").then((m) => m.makeBuddy)}
          onReady={(x, again) => { api.current = x; redraw.current = again; x.show(now); x.form(a.form); x.mood(a.mood); x.scroll(p); }} poster="/stills/astra.webp"
        />
        <div className="says bolo">
          <div aria-live="polite" className="line"><b>{a.line}</b><span>{a.tell}</span></div>
          {waiting && <div className="acts"><button className="btn btn-solid" onClick={() => reply("haan")} type="button">Haan</button><button className="btn" onClick={() => reply("nahi")} type="button">Nahi</button></div>}
          <form onSubmit={(e) => { e.preventDefault(); if (words.trim()) run(words); }}>
            <input aria-label="Tell Astra something" autoComplete="off" maxLength={120} onChange={(e) => setWords(e.target.value)} placeholder="Astra, ..." value={words} />
            <button className="btn btn-solid" type="submit">Bolo</button>
            <button aria-label={mic === "on" ? "Stop listening" : "Speak instead"} aria-pressed={mic === "on"} className="btn" onClick={listen} type="button"><Microphone size={18} /></button>
            <button aria-label="Her voice" aria-pressed={voice} className="btn" onClick={() => { sound.current?.el.pause(); setVoice(!voice); }} type="button">{voice ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}</button>
          </form>
          <div aria-label="Things to say" className="chips" role="group">{TRY.map((s) => <button key={s} onClick={() => run(s)} type="button">{s}</button>)}</div>
          <p className="small">{mic === "no" ? "This browser could not listen. Typing works." : mic === "on" ? "Listening. Say it in Hindi, English or both." : "A demo: nothing is really sent or switched off. If you use the mic, Chrome sends your speech to Google."}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
