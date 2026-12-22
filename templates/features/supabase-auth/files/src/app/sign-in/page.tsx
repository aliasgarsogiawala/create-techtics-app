"use client";

import { AuthForm, type Credentials } from "@/components/auth-form";
import { createClient } from "@/lib/supabase/client";

async function authenticate({ mode, email, password }: Credentials) {
  const supabase = createClient();
  if (mode === "sign-in") {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return error?.message ?? null;
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${location.origin}/auth/callback` },
  });
  if (error) return error.message;
  return data.session ? null : "Check your email to confirm your account.";
}

export default function SignInPage() {
  return (
    <main className="page-center">
      <AuthForm authenticate={authenticate} />
    </main>
  );
}
