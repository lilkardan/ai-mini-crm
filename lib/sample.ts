import type { Status } from "./types";

const customers = [
  "Northwind Bakery", "Blue Harbor Cafe", "Kraus Elektro", "Lumen Studio", "Oak & Iron Furniture",
  "Peak Fitness", "Sunrise Dental", "Vela Cosmetics", "Greenleaf Market", "Atlas Logistics",
];
const products: [string, number][] = [
  ["Website redesign", 2400], ["Logo package", 450], ["Monthly SEO", 600], ["Online shop setup", 3200],
  ["Booking system", 1800], ["Email automation", 900], ["Product photos", 350], ["AI chatbot", 1500],
];

/** Deterministic pseudo-random so every demo reset looks the same. */
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function sampleOrders(count = 36) {
  const r = rng(42);
  const now = Date.now();
  const day = 86_400_000;
  return Array.from({ length: count }, (_, i) => {
    const [product, base] = products[Math.floor(r() * products.length)];
    const ageDays = Math.floor(r() * 170);
    const created = new Date(now - ageDays * day);
    const due = new Date(created.getTime() + (7 + Math.floor(r() * 30)) * day);
    let status: Status;
    if (ageDays > 60) status = r() < 0.85 ? "completed" : "cancelled";
    else if (ageDays > 25) status = (["completed", "shipped", "in_progress"] as Status[])[Math.floor(r() * 3)];
    else status = (["new", "in_progress", "shipped"] as Status[])[Math.floor(r() * 3)];
    return {
      customer: customers[(i * 7 + Math.floor(r() * 3)) % customers.length],
      product,
      amount: Math.round(base * (0.8 + r() * 0.5)),
      status,
      due_date: due.toISOString().slice(0, 10),
      notes: null,
      created_at: created.toISOString(),
    };
  });
}
