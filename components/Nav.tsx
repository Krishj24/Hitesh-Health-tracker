"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import ThemeToggle from "@/components/ThemeToggle";

const TABS = [
  { href: "/", label: "Today", icon: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10" },
  { href: "/meds", label: "Medicines", icon: "M8.5 15.5 15.5 8.5M6.4 17.6a4.5 4.5 0 0 1 0-6.4l4.8-4.8a4.5 4.5 0 0 1 6.4 6.4l-4.8 4.8a4.5 4.5 0 0 1-6.4 0Z" },
  { href: "/log", label: "Log", icon: "M12 5v14M5 12h14" },
  { href: "/history", label: "History", icon: "M4 17l5-6 4 4 6.5-8" },
];

export default function Nav() {
  const pathname = usePathname();
  if (pathname === "/login") return null;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 px-3"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 0.75rem)" }}
    >
      <div
        className="mx-auto flex max-w-md items-center rounded-[30px] bg-white/85 p-1.5 ring-1 ring-black/5
                   backdrop-blur-xl dark:bg-slate-900/85 dark:ring-white/10"
        style={{ boxShadow: "0 12px 40px -12px rgba(15,23,42,0.28)" }}
      >
        {TABS.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const isLog = tab.href === "/log";
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`press flex flex-1 flex-col items-center gap-1 rounded-3xl py-2 text-[11px] font-medium ${
                active
                  ? "bg-slate-100 text-teal-700 dark:bg-slate-800 dark:text-teal-300"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-500 dark:hover:text-slate-300"
              }`}
            >
              <span
                className={
                  isLog
                    ? "flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-white shadow-sm"
                    : `flex h-7 w-7 items-center justify-center transition-transform duration-300 ${
                        active ? "scale-110" : ""
                      }`
                }
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={isLog ? 2.5 : 2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                >
                  <path d={tab.icon} />
                </svg>
              </span>
              {tab.label}
            </Link>
          );
        })}
        <div className="flex items-center pl-1">
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
