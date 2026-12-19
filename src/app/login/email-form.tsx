"use client";

import { useActionState } from "react";
import { signInWithEmail } from "../actions";

export default function EmailForm() {
  const [state, act, pending] = useActionState(signInWithEmail, null);
  if (state && "sent" in state) return <p className="note ok" role="status">Check {state.sent} for a sign-in link.</p>;
  return (
    <form action={act} style={{ display: "grid", gap: 10 }}>
      <label className="sr-only" htmlFor="email">Email</label>
      <input autoComplete="email" className="field" id="email" name="email" placeholder="you@example.com" required type="email" />
      <button className="btn" disabled={pending} type="submit">{pending ? "Sending…" : "Email me a link"}</button>
      {state && "error" in state && <p className="note err" role="alert">{state.error}</p>}
    </form>
  );
}
