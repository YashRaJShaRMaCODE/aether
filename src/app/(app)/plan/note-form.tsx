"use client";

import { useActionState } from "react";
import { planNote } from "@/app/actions";

export default function NoteForm({ kind, sent, text }: { kind: "upgrade" | "why_not"; sent: boolean; text?: string }) {
  const [state, act, pending] = useActionState(planNote, null);
  const done = sent || state?.ok;
  return (
    <form action={act} className="plan-form">
      <input name="kind" type="hidden" value={kind} />
      {kind === "why_not" && <textarea aria-label="What stops you from taking Pro" className="field" defaultValue={text} maxLength={500} name="text" placeholder="Price, a missing feature, something that broke" required rows={3} />}
      {kind === "upgrade" && done
        ? <p className="note ok" role="status">Asked. We will write to you.</p>
        : <button className={kind === "upgrade" ? "btn btn-solid" : "btn"} disabled={pending} type="submit">{pending ? "Sending…" : kind === "upgrade" ? "Ask for Pro" : done ? "Change my answer" : "Send"}</button>}
      {kind === "why_not" && state?.ok && <p className="note ok" role="status">Thank you. Saved.</p>}
      {state?.error && <p className="note err" role="alert">{state.error}</p>}
    </form>
  );
}
