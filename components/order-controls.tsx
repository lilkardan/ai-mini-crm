"use client";

import { useState, useTransition } from "react";
import { addOrder, deleteOrder, resetToSampleData, updateStatus } from "@/app/dashboard/actions";
import { STATUSES, STATUS_LABEL, type Status } from "@/lib/types";

export function StatusSelect({ id, status, className }: { id: string; status: Status; className: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => start(() => updateStatus(id, e.target.value as Status))}
      className={`cursor-pointer rounded-full border-0 px-2.5 py-1 text-xs font-medium outline-none ${className}`}
      aria-label="Order status"
    >
      {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
    </select>
  );
}

export function DeleteButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => deleteOrder(id))}
      disabled={pending}
      className="rounded px-2 py-1 text-zinc-400 hover:bg-red-50 hover:text-red-600"
      aria-label="Delete order"
      title="Delete"
    >
      ✕
    </button>
  );
}

export function ResetButton() {
  const [pending, start] = useTransition();
  const [armed, setArmed] = useState(false);
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!armed) { setArmed(true); setTimeout(() => setArmed(false), 3000); return; }
        setArmed(false);
        start(() => resetToSampleData());
      }}
      className="btn-ghost"
    >
      {pending ? "Loading…" : armed ? "Replace all orders? Click again" : "Load sample data"}
    </button>
  );
}

export function AddOrderForm() {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  if (!open) return <button onClick={() => setOpen(true)} className="btn-primary">+ New order</button>;
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/30 p-4" onClick={() => setOpen(false)}>
      <form
        onClick={(e) => e.stopPropagation()}
        action={(fd) => start(async () => { await addOrder(fd); setOpen(false); })}
        className="card w-full max-w-md space-y-3 p-6"
      >
        <h3 className="text-lg font-semibold">New order</h3>
        <input name="customer" required placeholder="Customer" className="input" autoFocus />
        <input name="product" required placeholder="Product / service" className="input" />
        <div className="grid grid-cols-2 gap-3">
          <input name="amount" type="number" min="0" step="0.01" required placeholder="Amount, USD" className="input" />
          <select name="status" className="input" defaultValue="new">
            {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
        </div>
        <label className="block text-xs text-zinc-500">Due date
          <input name="due_date" type="date" className="input mt-1" />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setOpen(false)} className="btn-ghost">Cancel</button>
          <button disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
