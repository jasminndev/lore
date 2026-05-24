"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { IncidentWithMeta } from "@/types";
import { cn, domainLabel, DIFFICULTY_CONFIG } from "@/lib/utils";
import DifficultyBadge from "./DifficultyBadge";
import { Star, Clock, Lock, CheckCircle, ChevronDown, ChevronUp, Sword, RotateCcw } from "lucide-react";

interface Props {
  incident: IncidentWithMeta & { _locked?: boolean };
  onStart: (incident: IncidentWithMeta) => void;
  index: number;
}

const SEVERITY_COLORS: Record<string, string> = {
  p0: "text-[#f06060]",
  p1: "text-[#f59e2a]",
  p2: "text-[#60a5fa]",
};

export default function IncidentCard({ incident, onStart, index }: Props) {
  const [expanded, setExpanded] = useState(false);
  const solved = !!incident.submission?.is_correct || (incident.submission?.ai_score ?? 0) > 0;
  const score = incident.submission?.ai_score ?? null;
  const xpEarned = incident.submission
    ? Math.round(incident.xp * ((incident.submission.ai_score ?? 0) / 100))
    : null;
  const locked = (incident as any)._locked;
  const cfg = DIFFICULTY_CONFIG[incident.difficulty];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      className={cn(
        "bg-[#111115] border rounded-xl overflow-hidden transition-colors duration-150",
        locked ? "opacity-55 border-white/[0.07]" : solved
          ? "border-[#3B6D11]/40 hover:border-[#3B6D11]/70"
          : "border-white/[0.07] hover:border-white/[0.13]"
      )}
    >
      {/* Main content */}
      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <h3 className="text-[14px] font-medium text-white leading-snug flex-1">
            {incident.title}
          </h3>
          <div className="flex items-center gap-2 flex-shrink-0">
            {solved ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">
                <CheckCircle size={10} /> Solved
              </span>
            ) : locked ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-[#4a4960] border border-white/[0.08]">
                <Lock size={10} /> Locked
              </span>
            ) : incident.submission ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FAEEDA] text-[#854F0B] border border-[#EF9F27]">
                In progress
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-[#9896b0] border border-white/[0.08]">
                Unsolved
              </span>
            )}
          </div>
        </div>

        {/* Meta */}
        <div className="text-[11px] text-[#4a4960] mb-2.5 flex items-center gap-2 flex-wrap">
          <span>{domainLabel(incident.domain)}</span>
          <span>·</span>
          {incident.severity && (
            <span className={cn("font-medium", SEVERITY_COLORS[incident.severity])}>
              {incident.severity.toUpperCase()}
            </span>
          )}
          {incident.created_at && (
            <>
              <span>·</span>
              <span>{new Date(incident.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}</span>
            </>
          )}
        </div>

        {/* Description */}
        <p className={cn(
          "text-[12.5px] text-[#9896b0] leading-relaxed mb-3",
          expanded ? "" : "line-clamp-2"
        )}>
          {incident.description}
        </p>

        {/* Tags + meta row */}
        <div className="flex items-center gap-2 flex-wrap">
          <DifficultyBadge difficulty={incident.difficulty} />

          <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960] bg-white/[0.04] border border-white/[0.06] rounded-full px-2 py-0.5">
            <Star size={11} className="text-[#f59e2a]" />
            {incident.xp} XP
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960]">
            <Clock size={11} />
            {incident.estimated_time}
          </span>

          {incident.tags?.map((tag) => (
            <span
              key={tag}
              className="text-[11px] text-[#4a4960] bg-white/[0.04] border border-white/[0.06] rounded-full px-2 py-0.5"
            >
              {tag}
            </span>
          ))}

          {/* Expand toggle */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="ml-auto text-[11px] text-[#4a4960] hover:text-[#9896b0] flex items-center gap-1 transition-colors"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? "Less" : "More"}
          </button>
        </div>

        {/* Expanded: feedback */}
        {expanded && incident.submission?.ai_feedback && (
          <div className="mt-3 p-3 bg-white/[0.03] border border-white/[0.06] rounded-lg">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-1.5">
              AI feedback
            </p>
            <p className="text-[12.5px] text-[#9896b0] leading-relaxed">
              {incident.submission.ai_feedback}
            </p>
          </div>
        )}
      </div>

      {/* Action bar */}
      <div className="px-4 py-2.5 bg-white/[0.02] border-t border-white/[0.05] flex items-center gap-3">
        {solved ? (
          <>
            <div className="flex-1">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="flex items-center gap-1 text-[#3B6D11] font-medium">
                  <CheckCircle size={11} /> Score: {score}%
                </span>
                <span className="text-[#534AB7] font-mono font-medium">
                  +{xpEarned} XP earned
                </span>
              </div>
              <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3B6D11]"
                  style={{ width: `${score}%` }}
                />
              </div>
            </div>
            <button
              onClick={() => onStart(incident)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-white/[0.06] border border-white/[0.08] text-[#9896b0] hover:text-white hover:bg-white/[0.08] transition-all"
            >
              <RotateCcw size={12} /> Retry
            </button>
          </>
        ) : locked ? (
          <span className="flex items-center gap-1.5 text-[12px] text-[#4a4960]">
            <Lock size={13} /> Unlock at week {incident.unlock_week}
          </span>
        ) : (
          <>
            <div className="flex-1">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-[#4a4960]">
                  {incident.submission ? "Continue where you left off" : "Not started"}
                </span>
                <span className="text-[#4a4960]">{incident.xp} XP available</span>
              </div>
              <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-[#534AB7]" style={{ width: "0%" }} />
              </div>
            </div>
            <button
              onClick={() => onStart(incident)}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[12px] font-medium bg-white text-[#0a0a0c] hover:opacity-90 transition-all"
            >
              <Sword size={12} />
              {incident.submission ? "Continue" : "Start"}
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}
