"use client";

import { useActionState, useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";
import { createKey } from "@/app/actions";

export default function NewKey() {
  const [state, act, pending] = useActionState(createKey, null);
  const [copied, setCopied] = useState(false);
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
          <button className="btn btn-sm" onClick={() => { navigator.clipboard.writeText(state.key!); setCopied(true); }} type="button">
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {state && "key" in state && <p className="note" style={{ marginTop: -16, marginBottom: 28 }}>Copy it now. You won&apos;t see this key again.</p>}
      {state && "error" in state && <p className="note err" role="alert" style={{ marginBottom: 20 }}>{state.error}</p>}
    </>
  );
}
