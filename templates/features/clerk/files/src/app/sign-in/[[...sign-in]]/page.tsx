import { SignIn } from "@clerk/nextjs";

export default function SignInPage() {
  return (
    <main className="page-center">
      {process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? (
        <SignIn />
      ) : (
        <p>Add your Clerk keys to .env.local to turn on sign in.</p>
      )}
    </main>
  );
}
