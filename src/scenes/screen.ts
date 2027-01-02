import type { Job } from "@/lib/ask";

/** What the laptop shows. `said` is the answer to her question, if she asked one. */
export type View = { job: Job; before?: Job; from: number; to: number; said?: "haan" | "nahi" };

export const W = 1024, H = 640;
const INK = "#f3ece0", DIM = "#a9b0b8", COPPER = "#e0a672", CARD = "#12181f";
const ease = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;

/** Draws the screen `k` seconds into a job. Returns true while something on it is still moving. */
export function drawScreen(g: CanvasRenderingContext2D, v: View, k: number, font: string): boolean {
  const type = (px: number, weight = 500) => { g.font = `${weight} ${px}px ${font}`; };
  const fit = (s: string, max: number) => { while (s.length > 2 && g.measureText(s).width > max) s = `${s.replace(/…$/, "").slice(0, -1).trimEnd()}…`; return s; };
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const put = (s: string, x: number, y: number, fill = INK) => { g.fillStyle = fill; g.fillText(s, x, y); };
  g.textBaseline = "alphabetic"; g.textAlign = "left"; g.globalAlpha = 1;

  // Night over dunes
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#142233"); sky.addColorStop(0.55, "#3b3f48"); sky.addColorStop(1, "#8a5f3d");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = "#f3dfc0"; g.beginPath(); g.arc(770, 170, 46, 0, 7); g.fill();
  [["#6d4a31", 400, 70, 0.006, 0], ["#4a3324", 470, 54, 0.008, 2], ["#271c16", 550, 40, 0.007, 4]].forEach(([c, y, a, f, o]) => {
    g.fillStyle = c as string; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, +y + Math.sin(x * +f + +o) * +a * 0.6 + Math.abs(Math.sin(x * +f * 0.5 + +o)) * +a * 0.5);
    g.lineTo(W, H); g.fill();
  });

  const { job, said } = v, open = ease(k / 0.45);
  /** A window that rises into place. */
  const sheet = (w: number, h: number, fill = CARD) => {
    const x = (W - w) / 2, y = (H - h) / 2 + (1 - open) * 60;
    g.globalAlpha = open; g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 50; g.shadowOffsetY = 20;
    box(x, y, w, h, 22, fill); g.shadowColor = "transparent"; g.shadowBlur = 0; g.shadowOffsetY = 0;
    return [x, y];
  };

  switch (job.kind) {
    case "music": {
      const [x, y] = sheet(900, 520);
      type(30); put("Playing on YouTube", x + 50, y + 76, DIM);
      type(64, 600); put(fit(job.text, 800), x + 50, y + 156);
      for (let i = 0; i < 34; i++) {
        const a = 30 + 170 * Math.abs(Math.sin(k * (1.6 + (i % 5) * 0.5) + i * 1.3) * Math.sin(i * 0.36 + 0.4));
        box(x + 50 + i * 23.6, y + 410 - a, 13, a, 6, i < k * 1.2 ? INK : COPPER);
      }
      box(x + 50, y + 452, 800, 8, 4, "#2b343e"); box(x + 50, y + 452, Math.min(800, 20 + k * 9), 8, 4, INK);
      g.globalAlpha = 1;
      return true;
    }
    case "note": {
      const [x, y] = sheet(760, 500, "#efe4cc");
      type(28); put("astra_notes.md", x + 54, y + 72, "#6b5b43");
      g.fillStyle = "rgba(60,45,25,.16)"; for (let i = 0; i < 4; i++) g.fillRect(x + 54, y + 190 + i * 84, 652, 2);
      type(54, 600);
      const t = fit(job.text, 640), n = Math.floor((k - 0.4) * 22);
      put(t.slice(0, Math.max(0, n)), x + 54, y + 172, "#1c160c");
      g.globalAlpha = 1;
      return n <= t.length;
    }
    case "volume": {
      const at = v.from + (v.to - v.from) * ease((k - 0.5) / 0.9), [x, y] = sheet(760, 300);
      type(34); put("Volume", x + 54, y + 92, DIM);
      type(104, 600); g.textAlign = "right"; put(String(Math.round(at)), x + 706, y + 126); g.textAlign = "left";
      box(x + 54, y + 196, 652, 28, 14, "#2b343e"); box(x + 54, y + 196, 6.52 * at, 28, 14, COPPER);
      g.globalAlpha = 1;
      return k < 1.6;
    }
    case "remind": {
      const [x, y] = sheet(800, 380);
      type(34); put("Reminder set", x + 54, y + 84, DIM);
      type(132, 600); put(job.at, x + 50, y + 218);
      type(46); put(fit(job.text, 690), x + 54, y + 312, COPPER);
      g.globalAlpha = 1;
      return k < 0.6;
    }
    case "calc": {
      const [x, y] = sheet(800, 360);
      type(44); put(fit(job.sum, 690), x + 54, y + 104, DIM);
      type(job.answer.length > 9 ? 88 : 150, 600); put(fit(job.answer, 690), x + 50, y + 268);
      g.globalAlpha = 1;
      return k < 0.6;
    }
    case "message": {
      const [x, y] = sheet(820, 520);
      type(42, 600); put(fit(job.who, 700), x + 54, y + 88);
      g.fillStyle = "#2b343e"; g.fillRect(x, y + 124, 820, 2);
      const gone = said === "nahi";
      type(46);
      const t = fit(job.text, 560), w = g.measureText(t).width + 76;
      if (!gone || k < 0.5) {
        g.globalAlpha = open * (gone ? 1 - k * 2 : 1);
        g.beginPath(); g.roundRect(x + 766 - w, y + 190, w, 112, 30);
        if (said === "haan") { g.fillStyle = "#2f6b50"; g.fill(); } else { g.strokeStyle = COPPER; g.lineWidth = 4; g.setLineDash([14, 12]); g.stroke(); g.setLineDash([]); }
        put(t, x + 804 - w, y + 262);
      }
      g.globalAlpha = open; type(34); g.textAlign = "right";
      put(said === "haan" ? "Sent" : gone ? "Not sent" : "Waiting for your haan", x + 766, y + 372, said ? DIM : COPPER);
      g.textAlign = "left"; g.globalAlpha = 1;
      return k < 0.7;
    }
    case "off": {
      if (said === "haan") { g.globalAlpha = Math.min(1, k * 1.1); g.fillStyle = "#020304"; g.fillRect(0, 0, W, H); g.globalAlpha = 1; return k < 1; }
      if (said !== "nahi") {
        const [x, y] = sheet(800, 340);
        type(76, 600); put("Shut down?", x + 54, y + 152);
        type(38); put("Waiting for your haan", x + 54, y + 232, COPPER);
        g.globalAlpha = 1;
      }
      return k < 0.6;
    }
    case "look": {
      if (v.before) drawScreen(g, { ...v, job: v.before, before: undefined, said: v.said }, 9, font);
      const y = ((k * 0.55) % 1) * H;
      if (k < 1.9) { g.fillStyle = "rgba(255,217,168,.16)"; g.fillRect(0, y - 90, W, 90); g.fillStyle = "#ffd9a8"; g.fillRect(0, y, W, 4); }
      return k < 2;
    }
    default: {
      const d = new Date();
      type(150, 600); put(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}`, 64, 196);
      type(40); put(d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }), 70, 258, "#dfe3e6");
      return false;
    }
  }
}
