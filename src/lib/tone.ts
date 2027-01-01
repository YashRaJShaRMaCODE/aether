/** Words in, two wave numbers and how they mix out: the same words always draw the same pattern in the sand. */
export function toneOf(words: string): [number, number, number] {
  let h = 2166136261;
  for (const c of words.toLowerCase().trim()) h = Math.imul(h ^ c.codePointAt(0)!, 16777619) >>> 0;
  const n = 1 + (h % 4), m = 2 + ((h >>> 8) % 5), mix = 0.25 + ((h >>> 16) % 61) / 100;
  return [n, m === n ? m + 1 : m, h >>> 31 ? mix : -mix];
}

/** Height of the plate's standing wave at x, y in 0..1. */
export const wave = (x: number, y: number, n: number, m: number, mix = 0.6) =>
  Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) + mix * Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
