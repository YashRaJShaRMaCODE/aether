"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowClockwise, ArrowUp, CaretDown, Link as LinkIcon, Microphone, Paperclip, PencilSimple, Square, Trash, UserGear, Waveform, X } from "@phosphor-icons/react";
import { deleteConversation, shareConversation } from "@/app/actions";
import ConfirmButton from "./confirm-button";
import CopyButton from "./copy-button";
import { Answer, Question, textOf, type Msg, type Part } from "./message";

type Mode = { id: string; label: string; note: string };
type Attachment = { name: string; part: Part; preview?: string };

const suggestions = [
  { t: "Explain simply", p: "Explain how credit card interest works, in simple Hindi and English." },
  { t: "Plan a week", p: "Plan healthy vegetarian dinners for a family of four this week, with a shopping list." },
  { t: "Write for me", p: "Write a polite email asking my landlord to fix the water heater." },
  { t: "Debug code", p: "Why does my React useEffect run twice in development?" },
];

const TEXT_EXT = /\.(txt|md|csv|json|js|ts|tsx|jsx|py|java|c|cpp|go|rs|html|css|sql|yml|yaml|xml|log)$/i;

/** Shrinks a photo to at most 1600px on its long side so uploads stay small. */
async function shrink(file: File) {
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s);
  c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.86);
}

type Rec = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

/** Reads an answer aloud in an Indian voice, without the Markdown symbols. */
function speak(text: string, then: () => void) {
  const u = new SpeechSynthesisUtterance(text.replace(/```[\s\S]*?```/g, " code ").replace(/[#*_`>|~-]+/g, " ").slice(0, 1200));
  const voices = speechSynthesis.getVoices();
  u.voice = voices.find((v) => v.lang === "hi-IN") ?? voices.find((v) => v.lang === "en-IN") ?? null;
  u.lang = u.voice?.lang ?? "hi-IN";
  u.onend = then;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export default function Chat({ conversationId, initial = [], initialModel, models, modes, title }: {
  conversationId?: string; initial?: Msg[]; initialModel?: string; models: string[]; modes: Mode[]; title?: string;
}) {
  const router = useRouter();
  const [id, setId] = useState(conversationId);
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [input, setInput] = useState("");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [model, setModel] = useState(initialModel ?? modes[0].id);
  const [menu, setMenu] = useState(false);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shared, setShared] = useState(false);
  const pickerBtn = useRef<HTMLButtonElement>(null);
  const abort = useRef<AbortController | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const pinned = useRef(true);
  const [talk, setTalk] = useState(false);
  const [editing, setEditing] = useState(false);
  const [about, setAbout] = useState(""); // custom instructions, kept on this device
  const [aboutOpen, setAboutOpen] = useState(false);
  const talking = useRef(false);
  const [phase, setPhase] = useState<"listen" | "think" | "speak">("listen");
  const rec = useRef<Rec | null>(null);

  /** Voice mode: listen, send what was said, read the answer aloud, listen again until turned off. */
  function listen() {
    const R = (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec });
    const Ctor = R.SpeechRecognition ?? R.webkitSpeechRecognition;
    if (!Ctor) { setError("Voice works in Chrome, Edge and Safari."); return stopTalk(); }
    const r = new Ctor();
    r.lang = "hi-IN";
    r.interimResults = true;
    let heard = "";
    r.onresult = (e) => { heard = Array.from(e.results).map((x) => x[0].transcript).join(""); setInput(heard); };
    r.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") { setError("Microphone is blocked. Allow it in the address bar."); stopTalk(); } };
    r.onend = async () => {
      if (!talking.current) return;
      if (!heard.trim()) return listen();
      setPhase("think");
      const reply = await sendRef.current(heard); // latest send, so the conversation id is current
      if (talking.current && reply) { setPhase("speak"); speak(reply, () => talking.current && listen()); }
      else if (talking.current) listen();
    };
    rec.current = r;
    setPhase("listen");
    r.start();
  }
  function stopTalk() {
    talking.current = false;
    setTalk(false);
    rec.current?.stop();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }
  function toggleTalk() {
    if (talking.current) return stopTalk();
    talking.current = true;
    setTalk(true);
    setError("");
    listen();
  }
  useEffect(() => () => { talking.current = false; rec.current?.stop(); }, []);

  const label = modes.find((m) => m.id === model)?.label ?? model.split("/").pop();

  useEffect(() => {
    const el = scroller.current;
    if (el && pinned.current) el.scrollTop = el.scrollHeight;
  }, [msgs]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [input]);

  async function addFiles(list: FileList | File[]) {
    setError("");
    for (const f of Array.from(list)) {
      if (f.size > 20 * 1024 * 1024) { setError(`${f.name} is over 20 MB.`); continue; }
      if (f.type.startsWith("image/")) {
        const url = await shrink(f);
        setFiles((a) => [...a, { name: f.name, part: { type: "image_url", image_url: { url } }, preview: url }]);
      } else if (f.type.startsWith("text/") || TEXT_EXT.test(f.name)) {
        const text = (await f.text()).slice(0, 120_000);
        setFiles((a) => [...a, { name: f.name, part: { type: "text", text: `File: ${f.name}\n\`\`\`\n${text}\n\`\`\`` } }]);
      } else {
        setError(`${f.name}: images and text or code files work today.`);
      }
    }
  }

  async function send(text = input, retry = editing) {
    const t = text.trim();
    if ((!retry && !t && !files.length) || busy) return "";
    let reply = "";
    const content: Part[] = [...files.map((f) => f.part), ...(t ? [{ type: "text" as const, text: t }] : [])];
    const edit = retry && !!t;
    setMsgs((m) => retry
      ? [...m.slice(0, m.findLastIndex((x) => x.role === "user") + (edit ? 0 : 1)), ...(edit ? [{ role: "user" as const, content }] : []), { role: "assistant", content: "" }]
      : [...m, { role: "user", content }, { role: "assistant", content: "" }]);
    if (!retry || edit) { setInput(""); setFiles([]); setEditing(false); }
    setError(""); setBusy(true);
    pinned.current = true;
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(retry ? { conversationId: id, model, about: localStorage.getItem("aether-about") ?? "", retry, ...(edit && { content }) } : { conversationId: id, model, about: localStorage.getItem("aether-about") ?? "", content }), signal: ctl.signal });
      const newId = res.headers.get("X-Conversation-Id") ?? (res.ok ? null : (await res.clone().json().catch(() => ({}))).conversationId);
      if (newId && !id) { setId(newId); window.history.replaceState(null, "", `/chat/${newId}`); }
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Something went wrong.");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "", out = "", used: string | undefined;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const d = line.slice(5).trim();
          if (!d || d === "[DONE]") continue;
          try {
            const j = JSON.parse(d);
            used = j.model ?? used;
            out += j.choices?.[0]?.delta?.content ?? "";
          } catch {}
        }
        setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: out, model: used }]);
      }
      if (!out) throw new Error("No answer came back. The free limit may be used up for now; try again shortly or pick another model.");
      reply = out;
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
      setMsgs((m) => (m.at(-1)?.role === "assistant" && !textOf(m.at(-1)!.content) ? m.slice(0, -1) : m));
    } finally {
      setBusy(false);
      abort.current = null;
      router.refresh();
    }
    return reply;
  }

  function closeMenu() {
    setMenu(false);
    setFilter("");
    pickerBtn.current?.focus();
  }
  function pick(m: string) { setModel(m); closeMenu(); }

  /** Puts a sent message back in the composer, with its files as attachments again. */
  function edit(parts: Part[]) {
    const isFile = (p: Part) => p.type === "image_url" || p.text.startsWith("File: ");
    setFiles(parts.filter(isFile).map((part) => part.type === "image_url" ? { name: "Picture", part, preview: part.image_url.url } : { name: part.text.split("\n")[0].slice(6), part }));
    setInput(textOf(parts.filter((p) => !isFile(p))));
    setEditing(true);
    box.current?.focus();
  }

  async function share() {
    if (!id || !(await shareConversation(id))) return setError("Could not share this chat.");
    const url = `${location.origin}/s/${id}`;
    await navigator.clipboard.writeText(url).then(() => { setShared(true); setTimeout(() => setShared(false), 2500); }, () => setError(`Shared. Copy the link yourself: ${url}`));
  }

  const sendRef = useRef(send);
  useEffect(() => { sendRef.current = send; });

  const shown = modes.filter((m) => !filter || m.label.toLowerCase().includes(filter.toLowerCase()));
  const extra = filter ? models.filter((m) => m.toLowerCase().includes(filter.toLowerCase())).slice(0, 60) : [];

  return (
    <>
      <header className="chat-head">
        <div className="picker" onKeyDown={(e) => e.key === "Escape" && menu && closeMenu()}>
          <button aria-expanded={menu} aria-label={`Model: ${label}`} className="picker-btn" onClick={() => (menu ? closeMenu() : setMenu(true))} ref={pickerBtn} type="button">
            <span>{label}</span> <CaretDown size={13} />
          </button>
          {menu && <div className="scrim" onClick={closeMenu} />}
          {menu && (
            <div className="picker-menu">
              <input aria-label="Find a model" autoFocus className="field side-search" onChange={(e) => setFilter(e.target.value)} placeholder={models.length ? `Search ${models.length} models` : "Search models"} style={{ marginBottom: 6 }} value={filter} />
              {shown.map((m) => (
                <button aria-pressed={m.id === model} className="picker-opt" key={m.id} onClick={() => pick(m.id)} type="button">
                  {m.label}<small>{m.note}</small>
                </button>
              ))}
              {extra.length > 0 && <div className="picker-sep">Specific models</div>}
              {extra.map((m) => (
                <button aria-pressed={m === model} className="picker-opt mono" key={m} onClick={() => pick(m)} style={{ fontSize: 12.5 }} type="button">{m}</button>
              ))}
              {filter && !shown.length && !extra.length && <p className="note" role="status" style={{ padding: "8px 12px" }}>No model matches “{filter}”.</p>}
              {!filter && models.length > 0 && <p className="note" style={{ padding: "8px 12px", fontSize: 12 }}>Type to search every model by name.</p>}
            </div>
          )}
        </div>
        {id && (
          <form action={deleteConversation} className="chat-actions">
            {shared && <span className="note ok" role="status">Link copied</span>}
            <button aria-label="Share chat" className="icon-btn" onClick={share} title="Share: copy a read-only link" type="button"><LinkIcon size={16} /></button>
            <input name="id" type="hidden" value={id} />
            <ConfirmButton ask="Delete?" className="icon-btn" label={`Delete “${title ?? "chat"}”`}><Trash size={16} /></ConfirmButton>
          </form>
        )}
      </header>

      {talk && (
        <div aria-label="Voice chat" aria-modal="true" className="voice-stage" data-phase={phase} onClick={stopTalk} onKeyDown={(e) => e.key === "Escape" && stopTalk()} role="dialog">
          <div className="voice-orb" />
          <p role="status">{phase === "listen" ? "Listening" : phase === "think" ? "Thinking" : "Speaking"}</p>
          <p className="note voice-heard">{phase === "listen" ? input || "Say something in Hindi or English" : ""}</p>
          <button autoFocus className="btn" type="button">Stop</button>
        </div>
      )}
      {msgs.length === 0 ? (
        <div className="empty">
          <div>
            <h1 className="display chrome-text">What&apos;s on your mind?</h1>
            <p className="note">Ask anything. Paste a photo. Drop in a file.</p>
            <div className="suggest">
              {suggestions.map((s) => <button key={s.t} onClick={() => send(s.p)} type="button"><b>{s.t}</b>{s.p}</button>)}
            </div>
          </div>
        </div>
      ) : (
        <div className="thread" onScroll={(e) => { const el = e.currentTarget; pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} ref={scroller}>
          <div className="thread-inner">
            {msgs.map((m, i) => m.role === "user" ? (
              <div className="msg-user" key={i}>
                <Question content={m.content} />
                {i === msgs.findLastIndex((x) => x.role === "user") && id && !busy && typeof m.content !== "string" && <button aria-label="Edit message" className="icon-btn msg-edit" onClick={() => edit(m.content as Part[])} title="Edit" type="button"><PencilSimple size={14} /></button>}
              </div>
            ) : (
              <div className="msg-ai" key={i}>
                <span className="orb" data-live={busy && i === msgs.length - 1} />
                <div style={{ minWidth: 0 }}>
                  <Answer text={textOf(m.content)} />
                  {busy && i === msgs.length - 1 ? !textOf(m.content) && <p className="note">Thinking…</p> : (
                    <div className="msg-meta">
                      <CopyButton name="Copy answer" text={textOf(m.content)} />
                      {i === msgs.length - 1 && id && <button aria-label="Try again" className="icon-btn" onClick={() => send("", true)} title="Try again" type="button"><ArrowClockwise size={15} /></button>}
                      {m.model && <span className="mono">{m.model}</span>}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="sr-only" role="status">{busy ? "Aether is answering" : msgs.at(-1)?.role === "assistant" ? "Answer ready" : ""}</p>
      <div className="composer-wrap">
        <form className="composer" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }} onSubmit={(e) => { e.preventDefault(); send(); }}>
          {editing && <p className="note">Editing your last message. <button className="link-btn" onClick={() => { setEditing(false); setInput(""); setFiles([]); }} type="button">Cancel</button></p>}
          {files.length > 0 && (
            <div className="attach-row">
              {files.map((f, i) => (
                <span className="chip" key={i}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                  {f.preview && <img alt="" src={f.preview} />}
                  <span>{f.name}</span>
                  <button aria-label={`Remove ${f.name}`} className="icon-btn" onClick={() => setFiles((a) => a.filter((_, k) => k !== i))} style={{ width: 24, height: 24 }} type="button"><X size={12} /></button>
                </span>
              ))}
            </div>
          )}
          {aboutOpen && (
            <div className="about-box">
              <label className="note" htmlFor="about">What should Aether know about you and how should it reply?</label>
              <textarea id="about" maxLength={1500} onChange={(e) => { setAbout(e.target.value); localStorage.setItem("aether-about", e.target.value); }} placeholder="I'm a student in Jaipur. Reply in short Hinglish." rows={3} value={about} />
              <p className="note">Saved on this device as you type.</p>
            </div>
          )}
          <label className="sr-only" htmlFor="prompt">Message</label>
          <textarea
            id="prompt"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
            onPaste={(e) => { const imgs = Array.from(e.clipboardData.files); if (imgs.length) { e.preventDefault(); addFiles(imgs); } }}
            placeholder="Message Aether"
            ref={box}
            rows={1}
            value={input}
          />
          <div className="composer-row">
            <label aria-label="Attach files" className="icon-btn" style={{ cursor: "pointer" }} title="Attach images or files">
              <Paperclip size={18} />
              <input hidden multiple onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }} type="file" />
            </label>
            <button aria-expanded={aboutOpen} aria-label="Custom instructions" className="icon-btn" onClick={() => { setAbout(localStorage.getItem("aether-about") ?? ""); setAboutOpen((o) => !o); }} title="Custom instructions" type="button"><UserGear size={18} /></button>
            <button aria-label={talk ? "Stop talking" : "Talk"} aria-pressed={talk} className="icon-btn" data-live={talk} onClick={toggleTalk} style={{ marginLeft: "auto", marginRight: 6, color: talk ? "var(--accent, currentColor)" : undefined }} title={talk ? "Voice on: tap to stop" : "Talk to Aether"} type="button">
              {talk ? <Waveform size={18} weight="bold" /> : <Microphone size={18} />}
            </button>
            {busy
              ? <button aria-label="Stop" className="send" onClick={() => abort.current?.abort()} type="button"><Square size={14} weight="fill" /></button>
              : <button aria-label="Send" className="send" disabled={!input.trim() && !files.length} type="submit"><ArrowUp size={18} weight="bold" /></button>}
          </div>
        </form>
        {error ? <p className="hint note err" role="alert">{error}{id && !busy && msgs.at(-1)?.role === "user" && <> <button className="link-btn" onClick={() => send("", true)} type="button">Try again</button></>}</p> : <p className="hint">Aether can be wrong. Check anything important.</p>}
      </div>
    </>
  );
}
