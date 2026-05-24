"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { useUser } from "@/hooks/useUser";
import { useXp } from "@/hooks/useXp";
import { n8nGetInternDashboard } from "@/lib/n8n";
import type { N8nInternDashboard } from "@/lib/n8n";
import { domainLabel } from "@/lib/utils";
import {
  TrendingUp, LockOpen, ArrowUp, ArrowRight,
  Bot, Sword, RefreshCw,
} from "lucide-react";

// ── Fallback data used while loading or on error ──────────────
const FALLBACK: N8nInternDashboard = {
  intern: { name: "Aziz Nazarov", domain: "uzum_bank", mentor: "Timur Karimov", week_current: 3, total_weeks: 8 },
  stats:  { xp: 1240, incidents_solved: 7, trust_score: 82, plan_pct: 34 },
  focus:  { title: "Payment service architecture", description: "Learn how Uzum's payment microservice handles 17M users across Uzum Bank, Uzum Nasiya (BNPL), and Click integration.", status: "In progress", assigned_by: "Timur K." },
  skill_radar: [
    { name: "React & components", pct: 82 },
    { name: "Testing & QA",       pct: 54 },
    { name: "Git & version ctrl", pct: 91 },
    { name: "System design",      pct: 38 },
    { name: "Async JavaScript",   pct: 61 },
  ],
  leaderboard: [
    { rank: 1, name: "Intern A", xp: 1410, is_you: false },
    { rank: 2, name: "You",      xp: 1240, is_you: true  },
    { rank: 3, name: "Intern C", xp: 980,  is_you: false },
    { rank: 4, name: "Intern D", xp: 760,  is_you: false },
  ],
  mentor_message: {
    from: "Timur Karimov",
    role: "Senior Backend Eng · Uzum Market",
    text: "Aziz, after you finish the payment service module, tackle Challenge #4 — the BNPL transaction deadlock from August. Read the incident doc first. Don't skip context.",
    time_ago: "2 days ago",
  },
  ai_insight: "AI noticed you're weak in Testing & QA — tomorrow's tasks will prioritize that.",
};

const SKILL_COLORS: Record<number, string> = {};
function skillColor(pct: number) {
  if (pct >= 80) return "#534AB7";
  if (pct >= 65) return "#185FA5";
  if (pct >= 50) return "#BA7517";
  return "#A32D2D";
}

function StatCard({ label, value, delta, icon, color, delay }: {
  label: string; value: string; delta: string;
  icon: React.ReactNode; color: string; delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 hover:border-white/[0.12] transition-colors"
    >
      <div className="text-[12px] text-[#9896b0] mb-1">{label}</div>
      <div className="text-[28px] font-medium font-mono text-white leading-none mb-2">{value}</div>
      <div className={`text-[11px] flex items-center gap-1 font-medium ${color}`}>{icon}{delta}</div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user } = useUser();
  const { total: liveXp } = useXp();
  const [data, setData]     = useState<N8nInternDashboard>(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(false);

  const internId = user?.id ?? "00000000-0000-0000-0000-000000000002";

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      // ── n8n webhook: GET /dashboard?view=intern ───────────
      const dash = await n8nGetInternDashboard(internId);
      setData(dash);
    } catch (err) {
      console.error("n8n /dashboard intern error:", err);
      setError(true);
      // keep FALLBACK data visible
    } finally {
      setLoading(false);
    }
  }

  const d = data;
  const firstName = d.intern.name.split(" ")[0];

  return (
    <AppShell requiredRole="intern">
      <div className="max-w-[900px] mx-auto px-6 py-7 space-y-6">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between">
          <div>
            <h1 className="text-[20px] font-medium text-white mb-1">Dashboard</h1>
            <p className="text-[13px] text-[#9896b0]">
              {loading
                ? "Loading your dashboard…"
                : `Good morning, ${firstName} — you're on track for week ${d.intern.week_current}.`}
            </p>
          </div>
          {error && (
            <button onClick={load}
              className="flex items-center gap-1.5 text-[12px] text-[#9896b0] hover:text-white transition-colors">
              <RefreshCw size={13} /> Retry
            </button>
          )}
        </motion.div>

        {/* Stat cards — use live XP from localStorage for "your" XP */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Total XP"         value={liveXp.toLocaleString()}
            delta={`${d.stats.plan_pct}% plan complete`} icon={<TrendingUp size={12} />}
            color="text-[#7c6fff]" delay={0.05} />
          <StatCard label="Incidents solved"  value={String(d.stats.incidents_solved)}
            delta="+3 unlocked" icon={<LockOpen size={12} />}
            color="text-[#60a5fa]" delay={0.08} />
          <StatCard label="Trust score"       value={String(d.stats.trust_score)}
            delta="+6 from challenges" icon={<ArrowUp size={12} />}
            color="text-[#2dd4a0]" delay={0.11} />
        </div>

        {/* Focus card */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl overflow-hidden">
          <div className="p-5 border-l-2 border-white">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-2.5">
              Up next — week {d.intern.week_current} focus
            </p>
            <div className="flex items-start justify-between gap-4 mb-1.5">
              <h2 className="text-[16px] font-medium text-white">{d.focus.title}</h2>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC] whitespace-nowrap flex-shrink-0">
                {d.focus.status}
              </span>
            </div>
            <p className="text-[12px] text-[#4a4960] mb-2.5">
              {domainLabel(d.intern.domain)} · Assigned by {d.focus.assigned_by}
            </p>
            <p className="text-[13px] text-[#9896b0] leading-relaxed mb-4">
              {d.focus.description}
            </p>
            <Link href="/tutor"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity">
              Continue with AI Tutor <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>

        {/* Two col: skills + leaderboard/mentor */}
        <div className="grid grid-cols-2 gap-4">

          {/* Skill radar */}
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}
            className="bg-[#111115] border border-white/[0.07] rounded-xl p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-4">
              Skill radar this week
            </p>
            <div className="space-y-3">
              {d.skill_radar.map((s) => (
                <div key={s.name} className="flex items-center gap-3">
                  <span className="text-[12px] text-[#9896b0] w-[130px] flex-shrink-0 truncate">{s.name}</span>
                  <div className="flex-1 h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${s.pct}%` }}
                      transition={{ duration: 0.7, delay: 0.35 }}
                      className="h-full rounded-full"
                      style={{ background: skillColor(s.pct) }}
                    />
                  </div>
                  <span className="text-[11px] font-mono w-8 text-right"
                    style={{ color: s.pct < 50 ? "#f06060" : s.pct < 70 ? "#f59e2a" : "#9896b0" }}>
                    {s.pct}%
                  </span>
                </div>
              ))}
            </div>
            {d.ai_insight && (
              <div className="mt-4 p-2.5 bg-[#E6F1FB]/10 border border-[#85B7EB]/20 rounded-lg flex items-start gap-2">
                <Bot size={13} className="text-[#60a5fa] mt-0.5 flex-shrink-0" />
                <p className="text-[12px] text-[#60a5fa] leading-relaxed">{d.ai_insight}</p>
              </div>
            )}
          </motion.div>

          <div className="space-y-4">
            {/* Leaderboard */}
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}
              className="bg-[#111115] border border-white/[0.07] rounded-xl p-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-3">
                Anonymous peer ranking
              </p>
              {d.leaderboard.map((row) => (
                <div key={row.rank}
                  className="flex items-center gap-3 py-2 border-b border-white/[0.05] last:border-0">
                  <span className={`w-4 text-center text-[12px] font-medium ${row.is_you ? "text-[#7c6fff]" : "text-[#4a4960]"}`}>
                    {row.rank}
                  </span>
                  <span className={`flex-1 text-[12px] ${row.is_you ? "text-[#7c6fff] font-medium" : "text-[#9896b0]"}`}>
                    {row.name}
                  </span>
                  <span className={`text-[11px] font-mono ${row.is_you ? "text-[#7c6fff] font-medium" : "text-[#4a4960]"}`}>
                    {/* Show live XP for own row */}
                    {row.is_you ? liveXp.toLocaleString() : row.xp.toLocaleString()} XP
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Mentor message */}
            {d.mentor_message && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.21 }}
                className="bg-[#111115] border border-white/[0.07] rounded-xl p-4">
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-8 h-8 rounded-full bg-[#c9a227] flex items-center justify-center text-[11px] font-medium text-white flex-shrink-0">
                    {d.mentor_message.from.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-white">{d.mentor_message.from}</div>
                    <div className="text-[11px] text-[#4a4960]">{d.mentor_message.role}</div>
                  </div>
                  <div className="text-[11px] text-[#4a4960]">{d.mentor_message.time_ago}</div>
                </div>
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3">
                  <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{d.mentor_message.text}</p>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Quick link to challenges */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 flex items-center gap-4">
          <div className="w-9 h-9 rounded-lg bg-[#FCEBEB] flex items-center justify-center flex-shrink-0">
            <Sword size={16} className="text-[#A32D2D]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] text-[#4a4960] mb-0.5">Mentor-assigned challenge</p>
            <p className="text-[13px] font-medium text-white">BNPL transaction deadlock — solve it to earn 250 XP</p>
          </div>
          <Link href="/challenges"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-white/[0.08] text-[#9896b0] hover:text-white hover:border-white/[0.15] transition-all whitespace-nowrap">
            Open <ArrowRight size={12} />
          </Link>
        </motion.div>

      </div>
    </AppShell>
  );
}
