"use client";

import {
  createUserWithEmailAndPassword,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  type User,
} from "firebase/auth";
import { AuthForm, type Credentials } from "@/components/auth-form";
import { OAuthButtons } from "@/components/oauth-buttons";
import { clientAuth } from "@/lib/firebase/client";
import type { OAuthProvider } from "@/lib/oauth";

async function startSession(user: User) {
  const response = await fetch("/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: await user.getIdToken() }),
  });
  return response.ok ? null : "Could not start a session.";
}

async function authenticate({ mode, email, password }: Credentials) {
  const submit =
    mode === "sign-in"
      ? signInWithEmailAndPassword
      : createUserWithEmailAndPassword;
  const { user } = await submit(clientAuth(), email, password);
  return startSession(user);
}

async function oauthSignIn(provider: OAuthProvider) {
  const { user } = await signInWithPopup(
    clientAuth(),
    provider === "google"
      ? new GoogleAuthProvider()
      : new GithubAuthProvider(),
  );
  return startSession(user);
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
