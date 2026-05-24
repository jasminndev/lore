"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { clearSession } from "@/lib/auth";
import { useUser } from "@/hooks/useUser";
import { useXp } from "@/hooks/useXp";
import {
  LayoutDashboard,
  Bot,
  Flame,
  Map,
  BookOpen,
  Sword,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

const INTERN_NAV = [
  { label: "Learn", items: [
    { href: "/dashboard",  icon: LayoutDashboard, label: "Dashboard" },
    { href: "/tutor",      icon: Bot,             label: "AI Tutor",        badge: 3 },
    { href: "/incidents",  icon: Flame,           label: "Incident library" },
    { href: "/plan",       icon: Map,             label: "My learning plan" },
  ]},
  { label: "Company", items: [
    { href: "/knowledge",  icon: BookOpen, label: "Knowledge base" },
    { href: "/challenges", icon: Sword,   label: "Challenges", badge: 1 },
  ]},
];

const SENIOR_NAV = [
  { label: "Overview", items: [
    { href: "/senior-dashboard", icon: BarChart3,       label: "Intern intelligence" },
    { href: "/incidents",        icon: Flame,           label: "Incident library" },
    { href: "/knowledge",        icon: BookOpen,        label: "Knowledge base" },
  ]},
  { label: "Program", items: [
    { href: "/program-setup", icon: Settings, label: "Program setup" },
  ]},
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useUser();
  const { total, pct, level, toNext } = useXp();

  const isIntern = user?.role === "intern";
  const nav = isIntern ? INTERN_NAV : SENIOR_NAV;

  function handleLogout() {
    clearSession();
    router.push("/login");
  }

  return (
    <aside className="w-[204px] min-w-[204px] h-screen flex flex-col bg-[#111115] border-r border-white/[0.07] overflow-hidden">
      {/* Logo */}
      <div className="px-4 py-[14px] border-b border-white/[0.07] flex items-center gap-2.5">
        <div className="w-[26px] h-[26px] rounded-[6px] bg-white flex items-center justify-center flex-shrink-0">
          <span className="text-[#0a0a0c] text-[12px] font-semibold">L</span>
        </div>
        <span className="text-[14px] font-medium tracking-[0.05em] text-white">LORE</span>
      </div>

      {/* Org */}
      <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center gap-2">
        <div className="w-[22px] h-[22px] rounded-[5px] bg-[#1D9E75] flex items-center justify-center text-[10px] font-medium text-white flex-shrink-0">
          UZ
        </div>
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-white truncate">Uzum</div>
          <div className="text-[11px] text-[#4a4960]">Tashkent · 12,500 staff</div>
        </div>
      </div>

      {/* User */}
      <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center gap-2">
        <div className="w-[26px] h-[26px] rounded-full bg-[#534AB7] flex items-center justify-center text-[10px] font-medium text-white flex-shrink-0">
          {user?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2) ?? "?"}
        </div>
        <div className="min-w-0">
          <div className="text-[12px] font-medium text-white truncate">{user?.name ?? "—"}</div>
          <div className="text-[11px] text-[#4a4960] capitalize">
            {user?.role === "intern" ? "Backend intern" : "Senior Engineer"}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {nav.map((section) => (
          <div key={section.label} className="mb-1">
            <p className="px-2 pt-3 pb-1 text-[10px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">
              {section.label}
            </p>
            {section.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 px-2 py-[6px] rounded-lg text-[13px] transition-all duration-100 group",
                    active
                      ? "bg-white/[0.06] text-white font-medium"
                      : "text-[#9896b0] hover:bg-white/[0.04] hover:text-white"
                  )}
                >
                  <item.icon size={15} className="flex-shrink-0" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="text-[10px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC] rounded-full px-1.5 py-px">
                      {item.badge}
                    </span>
                  ) : null}
                  {active && (
                    <ChevronRight size={12} className="text-[#4a4960]" />
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer — XP for interns, logout for all */}
      <div className="border-t border-white/[0.07] p-3.5 space-y-3">
        {isIntern && (
          <div>
            <div className="flex justify-between text-[11px] mb-1.5">
              <span className="text-[#4a4960]">Level {level}</span>
              <span className="text-white font-medium font-mono">{total.toLocaleString()} XP</span>
            </div>
            <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-700"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] text-[#4a4960]">
              <span>Week {user?.week_current ?? 1} of 8</span>
              <span>{toNext.toLocaleString()} XP to next</span>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 w-full px-2 py-1.5 rounded-lg text-[12px] text-[#4a4960] hover:text-[#9896b0] hover:bg-white/[0.04] transition-all"
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
