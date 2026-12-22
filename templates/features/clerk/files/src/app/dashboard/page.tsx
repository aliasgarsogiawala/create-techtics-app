import { currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  // Reading the request keeps this page out of the static build.
  await headers();
  if (!process.env.CLERK_SECRET_KEY) redirect("/sign-in");

  const user = await currentUser();
  if (!user) redirect("/sign-in");

  return (
    <main className="page-center">
      <p>Signed in as {user.primaryEmailAddress?.emailAddress}</p>
    </main>
  );
}
