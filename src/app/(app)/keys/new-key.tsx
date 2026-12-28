"use client";

import { useActionState } from "react";
import CopyButton from "@/components/copy-button";
import { createKey } from "@/app/actions";

export default function NewKey() {
  const [state, act, pending] = useActionState(createKey, null);
  return (
    <>
      <form action={act} className="form-inline">
        <label className="sr-only" htmlFor="kname">Key name</label>
        <input className="field" id="kname" maxLength={40} name="name" placeholder="Name this key, e.g. founder-site" />
        <button className="btn btn-solid" disabled={pending} type="submit">{pending ? "Creating…" : "Create key"}</button>
      </form>
      {state && "key" in state && (
        <div className="secret" role="status">
          <code>{state.key}</code>
          <CopyButton key={state.key} label="Copy" text={state.key!} />
        </div>
      )}
      {state && "key" in state && <p className="note" style={{ marginTop: -16, marginBottom: 28 }}>Copy it now. You won&apos;t see this key again.</p>}
      {state && "error" in state && <p className="note err" role="alert" style={{ marginBottom: 20 }}>{state.error}</p>}
    </>
  );
}
