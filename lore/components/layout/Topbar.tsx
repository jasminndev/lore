"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { cn } from "@/lib/utils";
import { HelpCircle } from "lucide-react";

const VIEW_TABS = [
  { label: "Intern view",       href: "/dashboard",        role: "intern" },
  { label: "Senior dashboard",  href: "/senior-dashboard", role: "senior" },
  { label: "Program setup",     href: "/program-setup",    role: "senior" },
];

export default function Topbar() {
  const pathname = usePathname();
  const { user } = useUser();

  const tabs =
    user?.role === "intern"
      ? VIEW_TABS.filter((t) => t.role === "intern")
      : VIEW_TABS.filter((t) => t.role === "senior");

  return (
    <header className="h-[46px] flex-shrink-0 flex items-center gap-3 px-5 bg-[#111115] border-b border-white/[0.07]">
      {/* View tabs */}
      <div className="flex gap-0.5 bg-white/[0.04] border border-white/[0.07] rounded-lg p-[3px]">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "px-3 py-1 rounded-md text-[12px] transition-all",
                active
                  ? "bg-[#18181e] text-white font-medium border border-white/[0.07]"
                  : "text-[#9896b0] hover:text-white"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <div className="ml-auto flex items-center gap-2">
        <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] text-[#9896b0] border border-white/[0.07] hover:text-white hover:border-white/[0.13] transition-all">
          <HelpCircle size={13} />
          Help
        </button>
      </div>
    </header>
  );
}
