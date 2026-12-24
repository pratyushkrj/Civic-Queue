"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Public Feed" },
  { href: "/admin", label: "Officer Desk" },
] as const;

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-20 h-14 border-b border-zinc-200 bg-white">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-baseline gap-2.5">
          <span className="text-[15px] font-semibold tracking-tight text-zinc-900">
            CivicQueue
          </span>
          <span className="hidden border-l border-zinc-200 pl-2.5 text-xs text-zinc-500 sm:inline">
            Municipal Issue Registry
          </span>
        </Link>

        <nav className="flex h-full items-center gap-1" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex h-full items-center px-3 text-sm font-medium transition-colors ${
                  active
                    ? "text-zinc-900"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 bg-zinc-900" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
