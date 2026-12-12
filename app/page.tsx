import Link from "next/link";
import { demoSignIn } from "./login/actions";

const features = [
  ["Orders & statuses", "Add orders, move them through New → In progress → Shipped → Completed."],
  ["Live dashboard", "Revenue, average order value, open and overdue orders, revenue by month."],
  ["Excel / CSV import", "Turn a spreadsheet into a working app in one click."],
  ["Ask AI", "Claude answers questions about your own data: “Who are my top customers?”"],
];

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-20">
      <p className="text-sm font-medium text-zinc-500">Next.js · Supabase · Claude</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
        A small-business CRM that <span className="text-emerald-600">understands your data</span>.
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-zinc-600">
        Track orders, see the numbers that matter and ask questions in plain language. Every user only sees their own data
        (Postgres row-level security).
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <form action={demoSignIn}>
          <button className="btn-primary px-6 py-3 text-base">Try the live demo →</button>
        </form>
        <Link href="/login" className="btn-ghost px-6 py-3 text-base">Sign in / Sign up</Link>
      </div>
      <div className="mt-16 grid gap-4 sm:grid-cols-2">
        {features.map(([t, d]) => (
          <div key={t} className="card p-6">
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-2 text-sm text-zinc-600">{d}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
