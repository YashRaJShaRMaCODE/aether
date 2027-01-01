"use client";
import { useState } from "react";
import CopyButton from "@/components/copy-button";

const URL = "https://aether-yrs.vercel.app/v1";
const CODE = {
  Python: `from openai import OpenAI

client = OpenAI(
    base_url="${URL}",
    api_key="ae-…",
)

reply = client.chat.completions.create(
    model="aether",
    messages=[{"role": "user", "content": "Hello"}],
)
print(reply.choices[0].message.content)`,
  JavaScript: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${URL}",
  apiKey: "ae-…",
});

const reply = await client.chat.completions.create({
  model: "aether",
  messages: [{ role: "user", content: "Hello" }],
});
console.log(reply.choices[0].message.content);`,
  curl: `curl ${URL}/chat/completions \\
  -H "Authorization: Bearer ae-…" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"aether","messages":[{"role":"user","content":"Hello"}]}'`,
};
type Lang = keyof typeof CODE;

export default function Snippets() {
  const [lang, setLang] = useState<Lang>("Python");
  return (
    <div className="term">
      <div className="term-bar">
        <span aria-label="Language" role="group">{(Object.keys(CODE) as Lang[]).map((k) => <button aria-pressed={k === lang} key={k} onClick={() => setLang(k)} type="button">{k}</button>)}</span>
        <CopyButton label="Copy" text={CODE[lang]} />
      </div>
      <pre tabIndex={0}><code>{CODE[lang].split("\n").map((l, i) => <span className={/aether-yrs|ae-…/.test(l) ? "new" : undefined} key={i}>{l}{"\n"}</span>)}</code></pre>
    </div>
  );
}
