import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user) redirect("/sign-in");

  return (
    <main className="page-center">
      <p>Signed in as {session.user.email ?? session.user.name}</p>
    </main>
  );
}
