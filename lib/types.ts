export const STATUSES = ["new", "in_progress", "shipped", "completed", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  in_progress: "In progress",
  shipped: "Shipped",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const STATUS_STYLE: Record<Status, string> = {
  new: "bg-sky-100 text-sky-800",
  in_progress: "bg-amber-100 text-amber-800",
  shipped: "bg-violet-100 text-violet-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-zinc-200 text-zinc-700",
};

export type Order = {
  id: string;
  customer: string;
  product: string;
  amount: number;
  status: Status;
  due_date: string | null;
  notes: string | null;
  created_at: string;
};

export const isStatus = (s: unknown): s is Status =>
  typeof s === "string" && (STATUSES as readonly string[]).includes(s);

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

/** Orders that are not finished and whose due date has passed. */
export const isOverdue = (o: Order, today = new Date().toISOString().slice(0, 10)) =>
  !!o.due_date && o.due_date < today && o.status !== "completed" && o.status !== "cancelled";
