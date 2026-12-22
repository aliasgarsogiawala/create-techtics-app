"use client";

import { AuthForm, type Credentials } from "@/components/auth-form";
import { OAuthButtons } from "@/components/oauth-buttons";
import type { OAuthProvider } from "@/lib/oauth";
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

async function oauthSignIn(provider: OAuthProvider) {
  const { error } = await createClient().auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${location.origin}/auth/callback` },
  });
  if (error) return error.message;
  // The browser is on its way to the provider, so stay on this page.
  return new Promise<null>(() => {});
}

export default function SignInPage() {
  return (
    <main className="page-center">
      <AuthForm authenticate={authenticate} />
      <div className="form">
        <OAuthButtons signIn={oauthSignIn} />
      </div>
    </main>
  );
}
