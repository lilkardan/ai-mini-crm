"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { sampleOrders } from "@/lib/sample";
import { isStatus, type Status } from "@/lib/types";

async function requireUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return supabase;
}

export async function addOrder(formData: FormData) {
  const supabase = await requireUser();
  const status = formData.get("status");
  const { error } = await supabase.from("orders").insert({
    customer: String(formData.get("customer") ?? "").trim(),
    product: String(formData.get("product") ?? "").trim(),
    amount: Number(formData.get("amount") ?? 0) || 0,
    status: isStatus(status) ? status : "new",
    due_date: String(formData.get("due_date") ?? "") || null,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}

export async function updateStatus(id: string, status: Status) {
  if (!isStatus(status)) throw new Error("Bad status");
  const supabase = await requireUser();
  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}

export async function deleteOrder(id: string) {
  const supabase = await requireUser();
  const { error } = await supabase.from("orders").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}

export type ImportRow = {
  customer: string; product: string; amount: number;
  status?: string; due_date?: string; created_at?: string; notes?: string;
};

export async function importOrders(rows: ImportRow[]): Promise<{ inserted: number }> {
  const supabase = await requireUser();
  const clean = rows
    .slice(0, 2000)
    .filter((r) => r.customer?.trim() && r.product?.trim())
    .map((r) => {
      const created = r.created_at && !isNaN(Date.parse(r.created_at)) ? new Date(r.created_at).toISOString() : undefined;
      const due = r.due_date && !isNaN(Date.parse(r.due_date)) ? new Date(r.due_date).toISOString().slice(0, 10) : null;
      const status = r.status?.trim().toLowerCase().replace(/\s+/g, "_");
      return {
        customer: r.customer.trim(),
        product: r.product.trim(),
        amount: Number.isFinite(r.amount) && r.amount >= 0 ? r.amount : 0,
        status: isStatus(status) ? status : "new",
        due_date: due,
        notes: r.notes?.trim() || null,
        ...(created ? { created_at: created } : {}),
      };
    });
  if (!clean.length) return { inserted: 0 };
  const { error } = await supabase.from("orders").insert(clean);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  return { inserted: clean.length };
}

/** Replaces all of the current user's orders with sample data. */
export async function resetToSampleData() {
  const supabase = await requireUser();
  const { data: { user } } = await supabase.auth.getUser();
  const del = await supabase.from("orders").delete().eq("user_id", user!.id);
  if (del.error) throw new Error(del.error.message);
  const ins = await supabase.from("orders").insert(sampleOrders());
  if (ins.error) throw new Error(ins.error.message);
  revalidatePath("/dashboard");
}
