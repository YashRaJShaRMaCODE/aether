"use client";

import { useActionState } from "react";
import { grantPro } from "@/app/actions";

export default function ProForm() {
  const [state, act, pending] = useActionState(grantPro, null);
  return (
    <>
      <form action={act} className="form-inline" style={{ alignItems: "center" }}>
        <label className="sr-only" htmlFor="pemail">Member&rsquo;s email</label>
        <input className="field" id="pemail" name="email" placeholder="Member's email" required type="email" />
        <label className="sr-only" htmlFor="pdays">How long</label>
        <select className="field" defaultValue="30" id="pdays" name="days" style={{ flex: "none", width: "auto" }}><option value="30">1 month</option><option value="365">1 year</option></select>
        <button className="btn btn-solid" disabled={pending} type="submit">{pending ? "Adding…" : "Give Pro"}</button>
      </form>
      {state?.ok && <p className="note ok" role="status" style={{ marginTop: -16, marginBottom: 24 }}>{state.ok} has Pro.</p>}
      {state?.error && <p className="note err" role="alert" style={{ marginTop: -16, marginBottom: 24 }}>{state.error}</p>}
    </>
  );
}
