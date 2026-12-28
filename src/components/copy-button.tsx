"use client";

import { useState } from "react";
import { Check, Copy } from "@phosphor-icons/react";

/** Copies `text` and says so. Icon only, unless a `label` is given. */
export default function CopyButton({ text, label, name = "Copy", className = label ? "btn btn-sm" : "icon-btn" }: { text: string; label?: string; name?: string; className?: string }) {
  const [state, setState] = useState<"" | "Copied" | "Copy failed">("");
  async function copy() {
    setState(await navigator.clipboard.writeText(text).then(() => "Copied" as const, () => "Copy failed" as const));
    setTimeout(() => setState(""), 1600);
  }
  return (
    <button aria-label={state || label || name} className={className} onClick={copy} title={state || name} type="button">
      {state === "Copied" ? <Check size={15} /> : <Copy size={15} />}{label && ` ${state || label}`}
    </button>
  );
}
