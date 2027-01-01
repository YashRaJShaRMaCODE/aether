"use client";
import { useEffect, useRef } from "react";
import type { Make, SceneApi } from "@/scenes/types";

/**
 * Runs a 3D scene behind the page. The still picture under it shows first, and stays if the
 * browser has no 3D. With reduced motion the scene is drawn only when something changes.
 */
export default function Scene<T extends SceneApi>({ load, onReady, poster, label }: {
  load: () => Promise<Make<T>>; onReady?: (api: T, redraw: () => void) => void; poster: string; label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const args = useRef({ load, onReady });
  useEffect(() => {
    const canvas = ref.current!, calm = matchMedia("(prefers-reduced-motion: reduce)");
    let api: T | undefined, raf = 0, last = 0, t = 4, seen = true, dead = false;
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now; t += dt;
      api?.frame(t, dt);
      if (seen && !calm.matches && !document.hidden) raf = requestAnimationFrame(tick);
    };
    const wake = () => { if (!raf && api) { last = 0; raf = requestAnimationFrame(tick); } };
    const settle = () => { if (calm.matches && api) for (let i = 0; i < 90; i++) api.frame(t, 0.033); else wake(); };
    const fit = new ResizeObserver(() => { api?.resize(canvas.clientWidth, canvas.clientHeight); settle(); });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); });
    document.addEventListener("visibilitychange", wake);
    args.current.load().then((make) => {
      if (dead) return;
      api = make(canvas, innerWidth < 760);
      api.resize(canvas.clientWidth, canvas.clientHeight);
      args.current.onReady?.(api, settle);
      settle();
      canvas.dataset.on = "true";
      fit.observe(canvas); io.observe(canvas);
    }).catch(() => {}); // no 3D here: the still picture stays
    return () => { dead = true; cancelAnimationFrame(raf); fit.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", wake); api?.dispose(); };
  }, []);
  return (
    <div aria-label={label} className="scene" role="img" style={{ backgroundImage: `url(${poster})` }}>
      <canvas ref={ref} />
    </div>
  );
}
