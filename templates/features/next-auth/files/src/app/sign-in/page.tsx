import { signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import { oauthProviders } from "@/lib/oauth";

export default function SignInPage() {
  return (
    <main className="page-center">
      <h1 className="title">Sign in</h1>
      {oauthProviders.map(({ id, label }) => (
        <form
          key={id}
          action={async () => {
            "use server";
            await signIn(id, { redirectTo: "/dashboard" });
          }}
        >
          <Button type="submit" variant="outline">
            Continue with {label}
          </Button>
        </form>
      ))}
    </main>
  );
}
