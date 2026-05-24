"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { n8nGetHRDashboard } from "@/lib/n8n";
import type { N8nHRDashboard } from "@/lib/n8n";
import { Download, AlertTriangle, TrendingUp, Users, CheckCircle, RefreshCw } from "lucide-react";

// ── Fallback used while loading / on error ────────────────────
const FALLBACK: N8nHRDashboard = {
  stats: { active_interns: 6, tasks_completed: 34, avg_quiz_score: 87, need_attention: 2 },
  cohort: [
    { id: "1", name: "Amir Karimov",   domain: "uzum_bank",   week_current: 3, progress_pct: 72, potential: 72, status: "On track",       last_active: "2h ago"     },
    { id: "2", name: "Zara Novak",     domain: "uzum_market", week_current: 5, progress_pct: 88, potential: 88, status: "Ahead",           last_active: "4h ago"     },
    { id: "3", name: "Ben Torres",     domain: "uzum_bank",   week_current: 2, progress_pct: 41, potential: 58, status: "Falling behind",  last_active: "1 day ago"  },
    { id: "4", name: "Lena Müller",    domain: "tezkor",      week_current: 1, progress_pct: 28, potential: 28, status: "At risk",         last_active: "3 days ago" },
    { id: "5", name: "Pablo Okafor",   domain: "uzum_bank",   week_current: 3, progress_pct: 61, potential: 61, status: "On track",        last_active: "5h ago"     },
  ],
  seniors: [],
  knowledge_gaps: [
    { skill: "React & components", pct: 78 },
    { skill: "Testing & QA",       pct: 49 },
    { skill: "Async JavaScript",   pct: 43 },
    { skill: "Git & branching",    pct: 85 },
  ],
  alerts: [
    { type: "danger",  text: "Lena Müller hasn't logged in for 3 days. AI recommends immediate outreach — she's at risk of dropping out.", time: "6 hours ago", action: "Draft message" },
    { type: "warning", text: "Ben Torres missed 50% of tasks this week. AI suggests reassigning some tasks to reduce overload.",           time: "1 hour ago",  action: "Review plan"   },
    { type: "success", text: "Zara Novak is 1.5 weeks ahead. AI has unlocked stretch tasks — system design and postmortem analysis.",      time: "Today",       action: "View tasks"    },
  ],
  ai_insight: "AI will auto-weight next week's tasks toward Testing and Async JS for the whole cohort.",
};

const STATUS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  "On track":       { bg: "#EAF3DE", color: "#3B6D11", border: "#97C459" },
  "Ahead":          { bg: "#E6F1FB", color: "#185FA5", border: "#85B7EB" },
  "Falling behind": { bg: "#FAEEDA", color: "#854F0B", border: "#EF9F27" },
  "At risk":        { bg: "#FCEBEB", color: "#A32D2D", border: "#F09595" },
  "Stuck":          { bg: "#FCEBEB", color: "#A32D2D", border: "#F09595" },
};

const ALERT_COLORS = {
  danger:  { dot: "#E24B4A", border: "#F09595" },
  warning: { dot: "#BA7517", border: "#EF9F27" },
  success: { dot: "#3B6D11", border: "#97C459" },
};

const AVATAR_COLORS = ["#534AB7","#1D9E75","#BA7517","#A32D2D","#185FA5","#c9a227"];

export default function SeniorDashboardPage() {
  const [data, setData]     = useState<N8nHRDashboard>(FALLBACK);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      // ── n8n webhook: GET /dashboard?view=hr ───────────────
      const hr = await n8nGetHRDashboard();
      setData(hr);
    } catch (err) {
      console.error("n8n /dashboard hr error:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const d = data;

  return (
    <AppShell requiredRole="senior">
      <div className="max-w-[960px] mx-auto px-6 py-7 space-y-6">

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between">
          <div>
            <h1 className="text-[20px] font-medium text-white mb-1">Intern intelligence</h1>
            <p className="text-[13px] text-[#9896b0]">
              {loading ? "Loading cohort data…" : `${d.stats.active_interns} active interns · Updated live`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {error && (
              <button onClick={load} className="flex items-center gap-1.5 text-[12px] text-[#9896b0] hover:text-white transition-colors">
                <RefreshCw size={13} /> Retry
              </button>
            )}
            <button className="flex items-center gap-2 px-4 py-2 rounded-lg text-[12px] font-medium bg-[#111115] border border-white/[0.1] text-[#9896b0] hover:text-white transition-colors">
              <Download size={13} /> Export report
            </button>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "Active interns",  value: String(d.stats.active_interns),                   sub: "3 domains",       icon: <Users size={12} />,         color: "text-[#60a5fa]" },
            { label: "Tasks completed", value: String(d.stats.tasks_completed),                   sub: "+8 this week",    icon: <TrendingUp size={12} />,    color: "text-[#2dd4a0]" },
            { label: "Avg quiz score",  value: `${d.stats.avg_quiz_score}%`,                      sub: "+3% vs last week", icon: <TrendingUp size={12} />,   color: "text-[#2dd4a0]" },
            { label: "Need attention",  value: String(d.stats.need_attention),                    sub: "Review now",      icon: <AlertTriangle size={12} />, color: "text-[#f06060]" },
          ].map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 hover:border-white/[0.12] transition-colors">
              <div className="text-[12px] text-[#9896b0] mb-1">{s.label}</div>
              <div className={`text-[28px] font-medium font-mono leading-none mb-1.5 ${i === 3 ? "text-[#f06060]" : "text-white"}`}>{s.value}</div>
              <div className={`text-[11px] flex items-center gap-1 ${s.color}`}>{s.icon}{s.sub}</div>
            </motion.div>
          ))}
        </div>

        {/* Intern roster table */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-white/[0.07]">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">Intern progress overview</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.05]">
                  {["Intern","Progress","Potential","Status","Last active"].map((h) => (
                    <th key={h} className="text-left px-4 py-2.5 text-[11px] font-medium uppercase tracking-wider text-[#4a4960]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array(5).fill(null).map((_, i) => (
                      <tr key={i} className="border-b border-white/[0.05]">
                        {Array(5).fill(null).map((_, j) => (
                          <td key={j} className="px-4 py-3">
                            <div className="h-4 bg-white/[0.04] rounded animate-pulse" />
                          </td>
                        ))}
                      </tr>
                    ))
                  : d.cohort.map((intern, i) => {
                      const sc = STATUS_COLORS[intern.status] ?? STATUS_COLORS["On track"];
                      const initials = intern.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2);
                      return (
                        <tr key={intern.id} className="border-b border-white/[0.05] hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-medium text-white flex-shrink-0"
                                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                                {initials}
                              </div>
                              <div>
                                <div className="text-[13px] font-medium text-white">{intern.name}</div>
                                <div className="text-[11px] text-[#4a4960]">{intern.domain} · Wk {intern.week_current}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${intern.progress_pct}%`, background: AVATAR_COLORS[i % AVATAR_COLORS.length] }} />
                              </div>
                              <span className="text-[11px] font-mono text-[#4a4960] whitespace-nowrap">Wk {intern.week_current}/8</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-20 h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                                <div className="h-full rounded-full bg-[#3B6D11]" style={{ width: `${intern.potential}%` }} />
                              </div>
                              <span className="text-[12px] font-mono font-medium"
                                style={{ color: intern.potential > 75 ? "#2dd4a0" : "#f59e2a" }}>
                                {intern.potential}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium border"
                              style={{ background: sc.bg, color: sc.color, borderColor: sc.border }}>
                              {intern.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[12px] text-[#4a4960]">{intern.last_active}</td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* AI Alerts */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-3">
            AI alerts — needs your attention
          </p>
          <div className="space-y-2">
            {d.alerts.map((alert, i) => {
              const ac = ALERT_COLORS[alert.type];
              return (
                <div key={i} className="bg-[#111115] rounded-xl p-4 flex items-start gap-3 border"
                  style={{ borderColor: ac.border + "55" }}>
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: ac.dot }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{alert.text}</p>
                    <p className="text-[11px] text-[#4a4960] mt-1">{alert.time}</p>
                  </div>
                  <button className="flex-shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-white/[0.04] border border-white/[0.08] text-[#9896b0] hover:text-white transition-colors whitespace-nowrap">
                    {alert.action}
                  </button>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Cohort skill gaps */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-4">
            Cohort skill gaps — AI analysis
          </p>
          <div className="space-y-3">
            {d.knowledge_gaps.map((s) => (
              <div key={s.skill} className="flex items-center gap-3">
                <span className="text-[12px] text-[#9896b0] w-[140px] flex-shrink-0">{s.skill}</span>
                <div className="flex-1 h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${s.pct}%` }}
                    transition={{ duration: 0.7, delay: 0.4 }}
                    className="h-full rounded-full"
                    style={{ background: s.pct < 50 ? "#A32D2D" : s.pct < 65 ? "#BA7517" : "#534AB7" }} />
                </div>
                <span className="text-[11px] font-mono w-8 text-right"
                  style={{ color: s.pct < 50 ? "#f06060" : "#9896b0" }}>{s.pct}%</span>
              </div>
            ))}
          </div>
          {d.ai_insight && (
            <div className="mt-4 p-3 bg-[#E6F1FB]/10 border border-[#85B7EB]/20 rounded-lg flex items-start gap-2">
              <CheckCircle size={13} className="text-[#60a5fa] mt-0.5 flex-shrink-0" />
              <p className="text-[12px] text-[#60a5fa]">{d.ai_insight}</p>
            </div>
          )}
        </motion.div>

      </div>
    </AppShell>
  );
}
