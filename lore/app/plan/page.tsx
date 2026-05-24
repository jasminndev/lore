"use client";

import { motion } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { useUser } from "@/hooks/useUser";
import { Check, Lock, Map } from "lucide-react";

const WEEKS = [
  { week: 1, title: "Codebase orientation", status: "done" as const,
    tasks: [
      { label: "Read the engineering handbook and team norms", done: true, diff: "Easy" },
      { label: "Clone all repos and run services locally", done: true, diff: "Easy" },
      { label: "Attend 3 team syncs and document decisions", done: true, diff: "Easy" },
    ]},
  { week: 2, title: "Core services deep-dive", status: "done" as const,
    tasks: [
      { label: "Trace an end-to-end payment request in Datadog", done: true, diff: "Medium" },
      { label: "Study the auth service — read JWT implementation", done: true, diff: "Medium" },
      { label: "INC-2023-041 — gateway timeout case study", done: true, diff: "Medium" },
    ]},
  { week: 3, title: "Payment service architecture", status: "active" as const,
    tasks: [
      { label: "Read BNPL runbook and payment schema", done: true, diff: "Medium" },
      { label: "Study the August deadlock postmortem with AI Tutor", done: false, diff: "Medium" },
      { label: "Complete BNPL deadlock simulation incident", done: false, diff: "Hard" },
    ]},
  { week: 4, title: "System design & scaling", status: "locked" as const,
    tasks: [
      { label: "Design a rate-limiter for the payment API", done: false, diff: "Hard" },
      { label: "Review the Elasticsearch incident and propose fix", done: false, diff: "Hard" },
    ]},
  { week: 5, title: "Observability & on-call", status: "locked" as const,
    tasks: [
      { label: "Set up Datadog dashboards for payment service", done: false, diff: "Medium" },
      { label: "Shadow an on-call rotation", done: false, diff: "Hard" },
    ]},
];

const DIFF_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  Easy:   { bg: "#EAF3DE", color: "#3B6D11", border: "#97C459" },
  Medium: { bg: "#FAEEDA", color: "#854F0B", border: "#EF9F27" },
  Hard:   { bg: "#FCEBEB", color: "#A32D2D", border: "#F09595" },
};

export default function PlanPage() {
  const { user } = useUser();
  const currentWeek = user?.week_current ?? 3;

  return (
    <AppShell requiredRole="intern">
      <div className="max-w-[760px] mx-auto px-6 py-7 space-y-5">
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between">
          <div>
            <h1 className="text-[20px] font-medium text-white mb-1">My learning plan</h1>
            <p className="text-[13px] text-[#9896b0]">Backend engineering track · 8 weeks · Assigned by {user?.mentor ?? "Timur K."}</p>
          </div>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC]">
            <Map size={11} /> Week {currentWeek} of 8
          </span>
        </motion.div>

        {WEEKS.map((w, i) => (
          <motion.div key={w.week} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className={`bg-[#111115] border rounded-xl overflow-hidden transition-all ${
              w.status === "active" ? "border-white/[0.15]" :
              w.status === "locked" ? "border-white/[0.05] opacity-55" : "border-white/[0.07]"
            }`}>
            {/* Week header */}
            <div className={`px-5 py-3 border-b border-white/[0.07] flex items-center gap-3 ${w.status === "active" ? "bg-white/[0.03]" : "bg-white/[0.01]"}`}>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960]">Week {w.week}</span>
              <span className="text-[13px] font-medium text-white">{w.title}</span>
              <div className="ml-auto">
                {w.status === "done" && <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">Complete</span>}
                {w.status === "active" && <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC]">In progress</span>}
                {w.status === "locked" && <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-[#4a4960] border border-white/[0.08]">Locked</span>}
              </div>
            </div>
            {/* Tasks */}
            <div className="px-5 py-4 space-y-3">
              {w.tasks.map((task, j) => {
                const dc = DIFF_COLORS[task.diff];
                return (
                  <div key={j} className="flex items-center gap-3">
                    <div className={`w-[18px] h-[18px] rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-medium border ${
                      task.done
                        ? "bg-[#EAF3DE] border-[#97C459] text-[#3B6D11]"
                        : w.status === "locked"
                        ? "bg-white/[0.04] border-white/[0.08] text-[#4a4960]"
                        : w.status === "active" && j === w.tasks.findIndex(t => !t.done)
                        ? "bg-[#EEEDFE] border-[#AFA9EC] text-[#534AB7]"
                        : "bg-white/[0.04] border-white/[0.08] text-[#4a4960]"
                    }`}>
                      {task.done ? <Check size={10} /> : w.status === "locked" ? <Lock size={9} /> : j + 1}
                    </div>
                    <span className={`flex-1 text-[13px] ${task.done ? "text-[#4a4960] line-through" : "text-[#9896b0]"}`}>{task.label}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full border font-medium"
                      style={{ background: dc.bg, color: dc.color, borderColor: dc.border }}>{task.diff}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>
    </AppShell>
  );
}
