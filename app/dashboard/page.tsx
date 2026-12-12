import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../login/actions";
import { STATUSES, STATUS_LABEL, STATUS_STYLE, isOverdue, isStatus, money, type Order } from "@/lib/types";
import { AddOrderForm, DeleteButton, ResetButton, StatusSelect } from "@/components/order-controls";
import { ImportCsv } from "@/components/import-csv";
import { AskAI } from "@/components/ask-ai";

export const dynamic = "force-dynamic";

function monthlyRevenue(orders: Order[], months = 6) {
  const now = new Date();
  const buckets = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-US", { month: "short" }), total: 0 };
  });
  for (const o of orders) {
    if (o.status !== "completed" && o.status !== "shipped") continue;
    const b = buckets.find((x) => x.key === o.created_at.slice(0, 7));
    if (b) b.total += Number(o.amount);
  }
  return buckets;
}

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = isStatus(status) ? status : null;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from("orders")
    .select("id,customer,product,amount,status,due_date,notes,created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  const orders = (data ?? []).map((o) => ({ ...o, amount: Number(o.amount) })) as Order[];

  const revenueOrders = orders.filter((o) => o.status === "completed" || o.status === "shipped");
  const revenue = revenueOrders.reduce((s, o) => s + o.amount, 0);
  const aov = revenueOrders.length ? revenue / revenueOrders.length : 0;
  const open = orders.filter((o) => ["new", "in_progress", "shipped"].includes(o.status)).length;
  const overdue = orders.filter((o) => isOverdue(o)).length;
  const months = monthlyRevenue(orders);
  const maxMonth = Math.max(1, ...months.map((m) => m.total));
  const counts = Object.fromEntries(STATUSES.map((s) => [s, orders.filter((o) => o.status === s).length]));
  const shown = filter ? orders.filter((o) => o.status === filter) : orders;

  const kpis = [
    ["Revenue", money(revenue), "completed + shipped"],
    ["Orders", String(orders.length), "all time"],
    ["Avg. order value", money(aov), "completed + shipped"],
    ["Open / overdue", `${open} / ${overdue}`, overdue ? "needs attention" : "all on track"],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="text-lg font-semibold">AI Mini-CRM</Link>
        <div className="flex items-center gap-3 text-sm text-zinc-500">
          <span className="hidden sm:inline">{user?.email}</span>
          <form action={signOut}><button className="btn-ghost">Sign out</button></form>
        </div>
      </header>

      {error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">Database error: {error.message}. Did you run supabase/schema.sql?</p>}

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([label, value, hint]) => (
          <div key={label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            <p className={`mt-1 text-xs ${label.startsWith("Open") && overdue ? "text-red-600" : "text-zinc-400"}`}>{hint}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="font-semibold">Revenue by month</h2>
            <div className="mt-4 flex h-40 items-end gap-3">
              {months.map((m) => (
                <div key={m.key} className="flex h-full flex-1 flex-col items-center gap-1">
                  <span className="text-[11px] tabular-nums text-zinc-500">{m.total ? money(m.total) : ""}</span>
                  <div className="flex w-full flex-1 items-end">
                    <div className="w-full rounded-t-md bg-emerald-500/80" style={{ height: `${(m.total / maxMonth) * 100}%`, minHeight: m.total ? 4 : 1 }} />
                  </div>
                  <span className="text-xs text-zinc-500">{m.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-semibold">Orders</h2>
              <div className="flex flex-wrap gap-2">
                <AddOrderForm />
                <ImportCsv />
                <ResetButton />
              </div>
            </div>

            <nav className="mt-4 flex flex-wrap gap-2 text-sm">
              <Link href="/dashboard" className={`rounded-full px-3 py-1 ${!filter ? "bg-zinc-900 text-white" : "bg-zinc-100 hover:bg-zinc-200"}`}>All {orders.length}</Link>
              {STATUSES.map((s) => (
                <Link key={s} href={`/dashboard?status=${s}`} className={`rounded-full px-3 py-1 ${filter === s ? "bg-zinc-900 text-white" : "bg-zinc-100 hover:bg-zinc-200"}`}>
                  {STATUS_LABEL[s]} {counts[s]}
                </Link>
              ))}
            </nav>

            {orders.length === 0 ? (
              <div className="mt-8 rounded-xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
                No orders yet. Add one, import a CSV, or click <b>Load sample data</b>.
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase tracking-wide text-zinc-500">
                    <tr className="border-b border-zinc-200">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">Customer</th>
                      <th className="py-2 pr-3 font-medium">Product</th>
                      <th className="py-2 pr-3 text-right font-medium">Amount</th>
                      <th className="py-2 pr-3 font-medium">Status</th>
                      <th className="py-2 pr-3 font-medium">Due</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((o) => (
                      <tr key={o.id} className="border-b border-zinc-100 last:border-0">
                        <td className="py-2 pr-3 text-zinc-500 tabular-nums">{o.created_at.slice(0, 10)}</td>
                        <td className="py-2 pr-3 font-medium">{o.customer}</td>
                        <td className="py-2 pr-3">{o.product}</td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money(o.amount)}</td>
                        <td className="py-2 pr-3"><StatusSelect id={o.id} status={o.status} className={STATUS_STYLE[o.status]} /></td>
                        <td className={`py-2 pr-3 tabular-nums ${isOverdue(o) ? "font-medium text-red-600" : "text-zinc-500"}`}>
                          {o.due_date ?? "—"}{isOverdue(o) && " · overdue"}
                        </td>
                        <td className="py-2 text-right"><DeleteButton id={o.id} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <AskAI />
        </aside>
      </div>
    </div>
  );
}
