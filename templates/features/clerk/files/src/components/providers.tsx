import { ClerkProvider } from "@clerk/nextjs";

// Without a key the app still runs and builds; login turns on once it is set.
export function Providers({ children }: { children: React.ReactNode }) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return children;
  return <ClerkProvider>{children}</ClerkProvider>;
}
