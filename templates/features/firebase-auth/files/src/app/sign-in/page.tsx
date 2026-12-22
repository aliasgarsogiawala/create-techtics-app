"use client";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { AuthForm, type Credentials } from "@/components/auth-form";
import { clientAuth } from "@/lib/firebase/client";

async function authenticate({ mode, email, password }: Credentials) {
  const submit =
    mode === "sign-in"
      ? signInWithEmailAndPassword
      : createUserWithEmailAndPassword;
  const { user } = await submit(clientAuth(), email, password);

  const response = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: await user.getIdToken() }),
  });
  return response.ok ? null : "Could not start a session.";
}

export default function SignInPage() {
  return (
    <main className="page-center">
      <AuthForm authenticate={authenticate} />
    </main>
  );
}
