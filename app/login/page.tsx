import Link from "next/link";
import { demoSignIn, signIn, signUp } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">← Back</Link>
      <h1 className="mt-4 text-2xl font-semibold">Sign in to AI Mini-CRM</h1>
      {message && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}
      <form className="card mt-6 space-y-3 p-6">
        <input name="email" type="email" required placeholder="Email" className="input" autoComplete="email" />
        <input name="password" type="password" required minLength={6} placeholder="Password" className="input" autoComplete="current-password" />
        <div className="flex gap-2 pt-1">
          <button formAction={signIn} className="btn-primary flex-1">Sign in</button>
          <button formAction={signUp} className="btn-ghost flex-1">Sign up</button>
        </div>
      </form>
      <form action={demoSignIn} className="mt-4">
        <button className="btn-ghost w-full">Just look around → use demo account</button>
      </form>
    </main>
  );
}
