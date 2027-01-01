"use client";
import { useEffect, useRef, useState } from "react";
import { toneOf, wave } from "@/lib/tone";

const S = 1080;

/** Sand as seen from straight above, settled along the quiet lines of the plate. */
function paint(c: HTMLCanvasElement, words: string, part: number) {
  const g = c.getContext("2d")!, [n, m, mix] = toneOf(words);
  g.fillStyle = "#1b1f24"; g.fillRect(0, 0, S, S);
  const sheen = g.createLinearGradient(0, 0, S, S);
  sheen.addColorStop(0, "rgba(255,225,185,.16)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)"); sheen.addColorStop(1, "rgba(120,160,200,.12)");
  g.fillStyle = sheen; g.fillRect(0, 0, S, S);
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90000; i++) {
    let x = rnd(), y = rnd();
    const x0 = x, y0 = y;
    // Walk downhill to where the plate does not move
    for (let k = 0; k < 7; k++) {
      const v = wave(x, y, n, m, mix), e = 0.002, gx = (wave(x + e, y, n, m, mix) - v) / e, gy = (wave(x, y + e, n, m, mix) - v) / e, q = gx * gx + gy * gy + 6;
      x -= (v * gx) / q; y -= (v * gy) / q;
    }
    const f = part * (0.94 + rnd() * 0.05);
    x = x0 + (x - x0) * f + (rnd() - 0.5) * 0.007; y = y0 + (y - y0) * f + (rnd() - 0.5) * 0.007;
    const t = rnd(), r = 1 + t * 1.5;
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x * S + 1.5, y * S + 1.8, r, r);
    g.fillStyle = t > 0.93 ? "#fff6e2" : t > 0.5 ? "#e3bd84" : "#b88850"; g.fillRect(x * S, y * S, r, r);
  }
}

export default function Say({ first }: { first: string }) {
  const [words, setWords] = useState(first || "Astra"), ref = useRef<HTMLCanvasElement>(null);
  const shown = words.trim() || "Astra";

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, k = calm ? 6 : 0;
    const go = () => { paint(ref.current!, shown, Math.min(1, ++k / 7)); if (k < 7) raf = requestAnimationFrame(go); };
    const wait = setTimeout(go, 160);
    return () => { clearTimeout(wait); cancelAnimationFrame(raf); };
  }, [shown]);

  const link = `https://aether-yrs.vercel.app/astra/say?w=${encodeURIComponent(shown)}`;
  function save() {
    ref.current!.toBlob((b) => {
      if (!b) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b); a.download = "sand.png"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
  }
  return (
    <section className="say">
      <div>
        <h1>{first ? "Someone drew this for you." : "Your name, in sand."}</h1>
        <p>Every sentence shakes the plate its own way, and the sand settles where the metal is still. The same words always draw the same pattern.</p>
        <label htmlFor="words">Type a name or a few words</label>
        <input autoComplete="off" id="words" maxLength={40} onChange={(e) => setWords(e.target.value)} value={words} />
        <div className="acts">
          <a className="btn btn-solid" href={`https://wa.me/?text=${encodeURIComponent(`This is “${shown}” in sand: ${link}`)}`} rel="noreferrer" target="_blank">Send on WhatsApp</a>
          <button className="btn" onClick={save} type="button">Save the picture</button>
        </div>
      </div>
      <figure><canvas aria-label={`The sand pattern for ${shown}`} height={S} ref={ref} role="img" width={S} /></figure>
    </section>
  );
}
