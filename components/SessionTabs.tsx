"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "", label: "War room" },
  { href: "/reports", label: "Agent reports" },
  { href: "/debate", label: "Debate" },
  { href: "/decision", label: "Decision" },
];

export function SessionTabs({ id }: { id: string }) {
  const pathname = usePathname();
  const base = `/session/${id}`;
  return (
    <nav aria-label="Analysis sections" className="flex gap-1 overflow-x-auto">
      {TABS.map((t) => {
        const href = base + t.href;
        const active = pathname === href;
        return (
          <Link
            key={t.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-t-lg border-b-2 px-4 py-2 text-sm font-medium ${
              active ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
