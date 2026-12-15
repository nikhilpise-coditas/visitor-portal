"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Role } from "@/db/schema";
import { can, ROLE_LABELS, type Permission } from "@/lib/permissions";

type NavItem = { href: string; label: string; icon: string; permission?: Permission };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Day View", icon: "▤" },
  { href: "/calendar", label: "Calendar", icon: "▦" },
  { href: "/interviews/new", label: "Schedule Interview", icon: "+", permission: "interview:create" },
  { href: "/admin/users", label: "Users", icon: "☺", permission: "user:manage" },
  { href: "/admin/audit", label: "Activity Log", icon: "≡", permission: "audit:view" },
  { href: "/account", label: "My Account", icon: "⚙" },
];

export function Sidebar({ user }: { user: { fullName: string; username: string; role: Role } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((i) => !i.permission || can(user.role, i.permission));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <>
      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 text-white lg:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="https://coditas-brand-assets.web.app/logos/lite.png" alt="Coditas" className="h-6" />
        <button className="rounded-md px-3 py-1 text-sm ring-1 ring-white/30" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <aside
        className={`${open ? "block" : "hidden"} fixed inset-y-0 left-0 z-20 w-64 flex-col bg-ink px-4 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen`}
      >
        <div className="mb-8 hidden px-2 lg:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://coditas-brand-assets.web.app/logos/lite.png" alt="Coditas" className="h-8" />
          <p className="mt-2 text-xs uppercase tracking-widest text-white/50">Visitor Portal</p>
        </div>

        <nav className="mt-14 flex flex-1 flex-col gap-1 lg:mt-0">
          {items.map((item) => {
            const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                  active ? "bg-violet text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-4 text-center" aria-hidden>
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-white/10 px-2 pt-4">
          <p className="truncate text-sm font-semibold">{user.fullName}</p>
          <p className="truncate text-xs text-white/50">
            @{user.username} · {ROLE_LABELS[user.role]}
          </p>
          <button onClick={logout} className="mt-3 w-full rounded-md px-3 py-2 text-left text-sm text-white/70 ring-1 ring-white/20 hover:bg-torch hover:text-white hover:ring-torch">
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
