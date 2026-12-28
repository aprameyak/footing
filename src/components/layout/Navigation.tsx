"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["/dashboard", "Dashboard"],
  ["/feed", "Find issues"],
  ["/search", "Search"],
  ["/saved", "Saved"],
  ["/contributions", "Contributions"],
  ["/app", "Repository triage"],
  ["/setup", "GitHub App"],
  ["/profile", "Profile"],
];

export function Navigation() {
  const path = usePathname();
  return (
    <nav aria-label="Workspace" className="flex gap-1 overflow-auto lg:flex-col">
      {links.map(([href, label]) => (
        <Link key={href} href={href} prefetch={false}
          aria-current={path === href || path.startsWith(href + "/") ? "page" : undefined}
          className="rounded-lg px-3 py-2.5 text-sm whitespace-nowrap text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] aria-[current=page]:bg-[var(--bg-elevated)] aria-[current=page]:text-[var(--accent)]">
          {label}
        </Link>
      ))}
    </nav>
  );
}
