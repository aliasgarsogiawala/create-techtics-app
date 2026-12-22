import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/firebase/session";

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  return (
    <main className="page-center">
      <p>Signed in as {user.email}</p>
    </main>
  );
}
