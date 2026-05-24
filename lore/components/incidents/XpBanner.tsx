"use client";

import { useXp } from "@/hooks/useXp";
import { useUser } from "@/hooks/useUser";

export default function XpBanner({ solvedCount }: { solvedCount: number }) {
  const { user } = useUser();
  const { total, pct, level, toNext } = useXp();

  const initials =
    user?.name
      ?.split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2) ?? "?";

  return (
    <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 flex items-center gap-4">
      {/* Avatar */}
      <div className="w-10 h-10 rounded-full bg-[#534AB7] flex items-center justify-center text-[13px] font-medium text-white flex-shrink-0">
        {initials}
      </div>

      {/* Info + bar */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-[14px] font-medium text-white">{user?.name}</span>
          <span className="text-[11px] text-[#4a4960]">Level {level}</span>
        </div>
        <div className="flex justify-between text-[11px] text-[#4a4960] mb-1.5">
          <span>
            <span className="text-white font-medium font-mono">
              {total.toLocaleString()}
            </span>{" "}
            XP earned
          </span>
          <span>{toNext.toLocaleString()} XP to next level</span>
        </div>
        <div className="h-[4px] bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#534AB7] rounded-full transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="w-px h-10 bg-white/[0.07] flex-shrink-0" />

      {/* Solved count */}
      <div className="text-right flex-shrink-0">
        <div className="text-[22px] font-medium font-mono text-[#534AB7] leading-none">
          {solvedCount}
        </div>
        <div className="text-[11px] text-[#4a4960] mt-0.5">solved</div>
      </div>
    </div>
  );
}
