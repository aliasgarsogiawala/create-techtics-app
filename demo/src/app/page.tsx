import { site } from "@/lib/site";

export default function Home() {
  return (
    <main className="page">
      <h1 className="title">{site.name}</h1>
      <p className="muted">
        Your project is running. Edit <code>src/app/page.tsx</code> to start,
        and check the README for the services left to connect.
      </p>
    </main>
  );
}
