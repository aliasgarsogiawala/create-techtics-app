"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export type Credentials = {
  mode: "sign-in" | "sign-up";
  email: string;
  password: string;
};

/** `authenticate` returns an error message, or null when it worked. */
export function AuthForm({
  authenticate,
}: {
  authenticate: (credentials: Credentials) => Promise<string | null>;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Credentials["mode"]>("sign-in");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);
    try {
      const message = await authenticate({
        mode,
        email: String(form.get("email")),
        password: String(form.get("password")),
      });
      if (message) return setError(message);
      router.push("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="form">
      <label className="form-label">
        Email
        <input
          className="field"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>
      <label className="form-label">
        Password
        <input
          className="field"
          name="password"
          type="password"
          autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
          minLength={8}
          required
        />
      </label>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {mode === "sign-in" ? "Sign in" : "Create account"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        onClick={() => setMode(mode === "sign-in" ? "sign-up" : "sign-in")}
      >
        {mode === "sign-in"
          ? "No account? Create one"
          : "Have an account? Sign in"}
      </Button>
    </form>
  );
}
