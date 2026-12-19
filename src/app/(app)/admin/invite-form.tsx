"use client";

import { useActionState } from "react";
import { invite } from "@/app/actions";

export default function InviteForm() {
  const [state, act, pending] = useActionState(invite, null);
  return (
    <>
      <form action={act} className="form-inline" style={{ alignItems: "center" }}>
        <label className="sr-only" htmlFor="iemail">Email to invite</label>
        <input className="field" id="iemail" name="email" placeholder="mum@gmail.com" required type="email" />
        <label className="note" style={{ display: "inline-flex", gap: 8, alignItems: "center" }}><input name="admin" type="checkbox" /> Admin</label>
        <button className="btn btn-solid" disabled={pending} type="submit">{pending ? "Adding…" : "Invite"}</button>
      </form>
      {state && "ok" in state && <p className="note ok" role="status" style={{ marginTop: -16, marginBottom: 24 }}>{state.ok} can now sign in.</p>}
      {state && "error" in state && <p className="note err" role="alert" style={{ marginTop: -16, marginBottom: 24 }}>{state.error}</p>}
    </>
  );
}
