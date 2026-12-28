import type { ReactElement, ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import CopyButton from "./copy-button";

export type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
export type Msg = { id?: string; role: "user" | "assistant"; content: string | Part[]; model?: string | null };

export function textOf(c: Msg["content"]) {
  return typeof c === "string" ? c : c.filter((p): p is Extract<Part, { type: "text" }> => p.type === "text").map((p) => p.text).join("\n");
}

/** What the person sent: pictures, file names (not their contents) and text. */
export function Question({ content }: { content: Msg["content"] }) {
  if (typeof content === "string") return content;
  return content.map((p, i) => p.type === "image_url"
    // eslint-disable-next-line @next/next/no-img-element -- user-pasted data URL
    ? <img alt="Attached picture" key={i} src={p.image_url.url} />
    : <div key={i}>{p.text.startsWith("File: ") ? `Attached: ${p.text.split("\n")[0].slice(6)}` : p.text}</div>);
}

/** Code blocks get their own copy button, like every chat app. */
const md = {
  pre: ({ children }: { children?: ReactNode }) => (
    <div className="code-wrap">
      <pre>{children}</pre>
      <CopyButton className="icon-btn code-copy" name="Copy code" text={String((children as ReactElement<{ children?: ReactNode }>)?.props?.children ?? "")} />
    </div>
  ),
};

export function Answer({ text }: { text: string }) {
  return <div className="prose"><ReactMarkdown components={md} remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown></div>;
}
