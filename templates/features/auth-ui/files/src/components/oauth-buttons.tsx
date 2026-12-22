"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type OAuthProvider, oauthProviders } from "@/lib/oauth";

/** `signIn` returns an error message, or null when it worked. */
export function OAuthButtons({
  signIn,
}: {
  signIn: (provider: OAuthProvider) => Promise<string | null>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  async function start(provider: OAuthProvider) {
    setError(null);
    try {
      const message = await signIn(provider);
      if (message) return setError(message);
      router.push("/dashboard");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed");
    }
  }

  return (
    <>
      {oauthProviders.map(({ id, label }) => (
        <Button key={id} variant="outline" onClick={() => start(id)}>
          Continue with {label}
        </Button>
      ))}
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
    </>
  );
}
