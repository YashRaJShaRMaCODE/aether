"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

/** Submit button for actions that cannot be undone: the first press asks, the second one does it. */
export default function ConfirmButton({ ask, label, className = "btn btn-sm btn-danger", children }: { ask: string; label?: string; className?: string; children: React.ReactNode }) {
  const [armed, setArmed] = useState(false);
  const { pending } = useFormStatus();
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  const asking = armed || pending;
  return (
    <button aria-label={asking ? undefined : label} className={asking ? "btn btn-sm btn-danger" : className} disabled={pending} onBlur={() => setArmed(false)} onClick={(e) => { if (!armed) { e.preventDefault(); setArmed(true); } }} title={label} type="submit">
      {pending ? "Working…" : armed ? ask : children}
    </button>
  );
}
