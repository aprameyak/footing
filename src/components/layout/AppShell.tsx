import Link from "next/link";
import { auth, signOut } from "@/lib/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { Navigation } from "./Navigation";

export async function AppShell({ children, context }: {
  children: React.ReactNode;
  context?: React.ReactNode;
}) {
  const session = await auth();
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="border-b lg:border-b-0 lg:border-r bg-[var(--bg-panel)]">
        <div className="lg:sticky lg:top-0 flex flex-col px-4 py-4 lg:min-h-screen gap-5">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center gap-2 text-xl font-bold tracking-tight text-[var(--text)]">
              <span className="mono rounded-lg bg-[var(--accent)] text-[var(--bg)] text-sm px-2 py-1">/x</span> OSSX
            </Link>
            <ThemeToggle />
          </div>
          <Navigation />
          <div className="flex items-center justify-between gap-2 text-xs lg:mt-auto">
            <Link href="/profile" className="mono truncate">@{session?.user?.login}</Link>
            <form action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}>
              <button className="text-[var(--text-muted)] whitespace-nowrap">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 mx-auto w-full max-w-6xl px-4 py-6 md:p-9">
        {context && <aside className="mb-5">{context}</aside>}
        {children}
      </main>
    </div>
  );
}
