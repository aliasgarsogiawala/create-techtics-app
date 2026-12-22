"use client";

import { AuthForm, type Credentials } from "@/components/auth-form";
import { OAuthButtons } from "@/components/oauth-buttons";
import { authClient } from "@/lib/auth-client";
import type { OAuthProvider } from "@/lib/oauth";

async function authenticate({ mode, email, password }: Credentials) {
  const { error } =
    mode === "sign-in"
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({
          email,
          password,
          name: email.split("@")[0],
        });
  return error ? (error.message ?? "Sign in failed") : null;
}

async function oauthSignIn(provider: OAuthProvider) {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: "/dashboard",
  });
  if (error) return error.message ?? "Sign in failed";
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
