/** Short rise on load. CSS only, so the text is there before any script runs. */
export function Rise({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  return <div className={`rise ${className}`} style={{ animationDelay: `${delay}s` }}>{children}</div>;
}

/** Rises as it scrolls into view, where the browser supports it; plain and visible everywhere else. */
export function InView({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`in-view ${className}`}>{children}</div>;
}
