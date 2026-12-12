"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const back = (msg: string) => redirect(`/login?message=${encodeURIComponent(msg)}`);

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) back(error.message);
  redirect("/dashboard");
}

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) back(error.message);
  if (!data.session) back("Check your inbox to confirm your email, then sign in.");
  redirect("/dashboard");
}

export async function demoSignIn() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) back("The demo account is not configured yet.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: email!, password: password! });
  if (error) back("Demo sign-in failed: " + error.message);
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
