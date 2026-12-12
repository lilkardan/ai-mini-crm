"use client";

import { useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "Who are my top 3 customers by revenue?",
  "Which orders are overdue and what should I do first?",
  "How did revenue change over the last 3 months?",
  "Which service brings the most money?",
];

/** Tiny markdown renderer: paragraphs, bullet/numbered lists, **bold** and simple tables. */
function Markdown({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
  const blocks: React.ReactNode[] = [];
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim().startsWith("|")) {
      const tbl: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) tbl.push(cells);
        i++;
      }
      i--;
      blocks.push(
        <table key={i} className="my-2 w-full text-xs">
          <tbody>{tbl.map((r, ri) => (
            <tr key={ri} className={ri === 0 ? "font-semibold" : "border-t border-zinc-200"}>
              {r.map((c, ci) => <td key={ci} className="py-1 pr-2">{inline(c)}</td>)}
            </tr>
          ))}</tbody>
        </table>
      );
    } else if (/^\s*([-*]|\d+\.)\s/.test(line)) {
      blocks.push(<div key={i} className="flex gap-2 pl-1"><span className="text-zinc-400">•</span><span>{inline(line.replace(/^\s*([-*]|\d+\.)\s/, ""))}</span></div>);
    } else if (/^#{1,4}\s/.test(line)) {
      blocks.push(<p key={i} className="mt-2 font-semibold">{inline(line.replace(/^#+\s/, ""))}</p>);
    } else if (line.trim()) {
      blocks.push(<p key={i} className="my-1">{inline(line)}</p>);
    }
  }
  return <div className="text-sm leading-relaxed">{blocks}</div>;
}

export function AskAI() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  async function ask(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const next: Msg[] = [...messages, { role: "user", content: question }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok || !res.body) throw new Error(await res.text() || res.statusText);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: answer }]);
        bottom.current?.scrollIntoView({ block: "end" });
      }
    } catch (e) {
      setMessages([...next, { role: "assistant", content: `Error: ${e instanceof Error ? e.message : "request failed"}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card flex max-h-[calc(100vh-3rem)] min-h-[420px] flex-col">
      <div className="border-b border-zinc-200 p-4">
        <h2 className="font-semibold">✦ Ask AI about your orders</h2>
        <p className="text-xs text-zinc-500">Claude reads only your data. Ask in any language.</p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.length === 0 && (
          <div className="space-y-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => ask(s)} className="block w-full rounded-lg border border-zinc-200 px-3 py-2 text-left text-sm hover:bg-zinc-50">{s}</button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-8 rounded-xl bg-zinc-900 px-3 py-2 text-sm text-white">{m.content}</div>
          ) : (
            <div key={i} className="mr-4 rounded-xl bg-zinc-100 px-3 py-2">
              {m.content ? <Markdown text={m.content} /> : <span className="animate-pulse text-sm text-zinc-500">Thinking…</span>}
            </div>
          )
        )}
        <div ref={bottom} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); ask(input); }} className="flex gap-2 border-t border-zinc-200 p-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="e.g. Which customers haven't ordered in 2 months?" className="input" disabled={busy} />
        <button disabled={busy || !input.trim()} className="btn-primary">Ask</button>
      </form>
    </section>
  );
}
