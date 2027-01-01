"use client";
import { useEffect, useRef } from "react";
import Scene from "./scene";
import type { Exchange } from "@/scenes/exchange";

/** The 3D board with a real button over every named line. Without 3D the buttons are a plain row. */
export default function Switchboard({ names, busy, plugged, onLine, say, night, light, progress = 0, label }: {
  names: string[]; busy: boolean[]; plugged: number | null; onLine: (i: number) => void;
  /** What pressing line i does, for screen readers. */
  say: (i: number) => string;
  night?: string; light?: string; progress?: number; label: string;
}) {
  const api = useRef<Exchange>(null), redraw = useRef<() => void>(null), row = useRef<HTMLDivElement>(null);
  const now = useRef({ busy, plugged, progress });
  const push = () => {
    const a = api.current, n = now.current;
    a?.busy(n.busy); a?.plug(n.plugged); a?.scroll(n.progress);
  };
  useEffect(() => { now.current = { busy, plugged, progress }; push(); redraw.current?.(); }, [busy, plugged, progress]);
  return (
    <div className="board">
      <Scene<Exchange>
        label={label} poster="/stills/exchange.webp"
        load={() => import("@/scenes/exchange").then((m) => m.makeExchange(names, night, light))}
        onReady={(a, again) => {
          api.current = a; redraw.current = again; push();
          row.current!.dataset.over = "true";
          const b = [...row.current!.children] as HTMLElement[];
          a.onPlace = (i, x, y, w, h) => { b[i].style.cssText = `transform:translate(${x}px,${y}px);width:${w}px;height:${h}px`; };
        }}
      />
      <div aria-label="Lines" className="lines" ref={row} role="group">
        {names.map((n, i) => (
          <button aria-label={say(i)} data-busy={busy[i]} data-on={plugged === i} key={n} onClick={() => onLine(i)} type="button">{n}</button>
        ))}
      </div>
    </div>
  );
}
