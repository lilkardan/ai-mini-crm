import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import type { Order } from "@/lib/types";

export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

function toCsv(orders: Order[]) {
  const head = "created,customer,product,amount_usd,status,due_date";
  const rows = orders.map((o) =>
    [o.created_at.slice(0, 10), o.customer, o.product, o.amount, o.status, o.due_date ?? ""]
      .map((v) => `"${String(v).replace(/"/g, '""')}"`)
      .join(",")
  );
  return [head, ...rows].join("\n");
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const body = await req.json().catch(() => null);
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const history = messages
    .filter((m: { role?: string; content?: unknown }) =>
      (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-10)
    .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content.slice(0, 4000) }));
  if (!history.length || history[history.length - 1].role !== "user") {
    return new Response("Bad request", { status: 400 });
  }

  // Row-level security guarantees this only returns the signed-in user's orders.
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id,customer,product,amount,status,due_date,notes,created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) return new Response(error.message, { status: 500 });

  const system = `You are the analyst inside a small-business CRM. Today is ${new Date().toISOString().slice(0, 10)}.
Answer ONLY from the order data below. Be concise and concrete: give numbers, names and dates, use short lists or a small markdown table when helpful.
"Revenue" means completed + shipped orders unless the user says otherwise. An order is overdue if its due_date has passed and it is not completed or cancelled.
If the data cannot answer the question, say so. Reply in the user's language.

<orders count="${orders.length}">
${toCsv(orders as Order[])}
</orders>`;

  const anthropic = new Anthropic();
  const stream = anthropic.messages.stream({ model: MODEL, max_tokens: 1200, system, messages: history });

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (e) {
        controller.enqueue(encoder.encode(`\n\n[AI error: ${e instanceof Error ? e.message : "unknown"}]`));
      } finally {
        controller.close();
      }
    },
    cancel() { stream.abort(); },
  });

  return new Response(readable, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
}
