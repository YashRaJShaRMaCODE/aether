"use client";
import { useEffect, useRef, useState } from "react";

/** How far the page has scrolled through an element, 0 to 1, in steps small enough to look smooth. */
export function useProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null), [p, set] = useState(0);
  useEffect(() => {
    const read = () => {
      const r = ref.current!.getBoundingClientRect(), far = r.height - innerHeight;
      set(far > 0 ? Math.round(Math.min(1, Math.max(0, -r.top / far)) * 200) / 200 : 0);
    };
    read();
    addEventListener("scroll", read, { passive: true }); addEventListener("resize", read);
    return () => { removeEventListener("scroll", read); removeEventListener("resize", read); };
  }, []);
  return [ref, p] as const;
}
