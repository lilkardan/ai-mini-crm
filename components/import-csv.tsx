"use client";

import { useRef, useState, useTransition } from "react";
import { importOrders, type ImportRow } from "@/app/dashboard/actions";

/** Minimal CSV parser: quoted fields, "" escapes, and ; or , delimiters (European Excel uses ;). */
function parseCsv(text: string): string[][] {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const delim = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === delim) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((f) => f.trim()));
}

const ALIASES: Record<keyof ImportRow, string[]> = {
  customer: ["customer", "client", "kunde", "name", "company"],
  product: ["product", "item", "service", "produkt", "description"],
  amount: ["amount", "total", "price", "sum", "betrag", "value"],
  status: ["status", "state"],
  due_date: ["due_date", "due", "deadline", "due date"],
  created_at: ["created_at", "date", "order_date", "order date", "datum", "created"],
  notes: ["notes", "note", "comment"],
};

function toNumber(s: string) {
  const t = s.replace(/[^\d,.-]/g, "");
  // "1.234,50" (EU) vs "1,234.50" (US)
  const normalized = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  return Number(normalized);
}

export function ImportCsv() {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  async function onFile(file: File) {
    const rows = parseCsv((await file.text()).replace(/^﻿/, ""));
    if (rows.length < 2) return setMsg("The file looks empty.");
    const header = rows[0].map((h) => h.trim().toLowerCase());
    const col = (key: keyof ImportRow) => header.findIndex((h) => ALIASES[key].includes(h));
    const idx = Object.fromEntries((Object.keys(ALIASES) as (keyof ImportRow)[]).map((k) => [k, col(k)])) as Record<keyof ImportRow, number>;
    if (idx.customer < 0 || idx.product < 0 || idx.amount < 0) {
      return setMsg("Need at least columns: customer, product, amount.");
    }
    const get = (r: string[], k: keyof ImportRow) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
    const data: ImportRow[] = rows.slice(1).map((r) => ({
      customer: get(r, "customer"),
      product: get(r, "product"),
      amount: toNumber(get(r, "amount")),
      status: get(r, "status") || undefined,
      due_date: get(r, "due_date") || undefined,
      created_at: get(r, "created_at") || undefined,
      notes: get(r, "notes") || undefined,
    }));
    start(async () => {
      try {
        const { inserted } = await importOrders(data);
        setMsg(`Imported ${inserted} orders.`);
      } catch (e) {
        setMsg(e instanceof Error ? e.message : "Import failed.");
      }
    });
  }

  return (
    <>
      <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      <button onClick={() => input.current?.click()} disabled={pending} className="btn-ghost" title="Columns: customer, product, amount, status, due_date, date">
        {pending ? "Importing…" : "Import CSV"}
      </button>
      {msg && <span className="self-center text-xs text-zinc-500" onClick={() => setMsg(null)}>{msg}</span>}
    </>
  );
}
