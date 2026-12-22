"use client";

import { AuthForm, type Credentials } from "@/components/auth-form";
import { authClient } from "@/lib/auth-client";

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

export default function SignInPage() {
  return (
    <main className="page-center">
      <AuthForm authenticate={authenticate} />
    </main>
  );
}
