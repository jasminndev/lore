"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { Sparkles, Eye } from "lucide-react";

const ALL_SKILLS = ["React","TypeScript","Git & version control","Testing & QA","Node.js","REST APIs","SQL basics","CI/CD pipelines","Code review etiquette","System design basics","Docker","Agile / Scrum","Documentation","GraphQL"];

export default function ProgramSetupPage() {
  const [selected, setSelected] = useState(new Set(["React","TypeScript","Git & version control","Testing & QA","Code review etiquette"]));

  function toggle(s: string) {
    setSelected((prev) => { const n = new Set(prev); n.has(s) ? n.delete(s) : n.add(s); return n; });
  }

  return (
    <AppShell requiredRole="senior">
      <div className="max-w-[860px] mx-auto px-6 py-7 space-y-6">
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-[20px] font-medium text-white mb-1">Program setup</h1>
          <p className="text-[13px] text-[#9896b0]">Configure once — AI handles task generation, pacing, and weekly recalibration automatically.</p>
        </motion.div>

        <div className="grid grid-cols-2 gap-4">
          {/* Company & Track */}
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="bg-[#111115] border border-white/[0.07] rounded-xl p-5 space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">Company & track</p>
            {[
              { label: "Company name", type: "input", value: "Acme Corp" },
              { label: "Internship duration", type: "select", options: ["8 weeks","12 weeks","16 weeks"] },
              { label: "Engineering track", type: "select", options: ["Frontend engineering","Backend engineering","DevOps","Data / Analytics"] },
            ].map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">{f.label}</label>
                {f.type === "input" ? (
                  <input defaultValue={f.value} className="h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-[#7c6fff]/50 hover:border-white/[0.13] transition-colors" />
                ) : (
                  <select className="h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-[#7c6fff]/50 transition-colors">
                    {f.options!.map((o) => <option key={o}>{o}</option>)}
                  </select>
                )}
              </div>
            ))}
          </motion.div>

          {/* Difficulty curve */}
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
            className="bg-[#111115] border border-white/[0.07] rounded-xl p-5 space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">Task difficulty curve</p>
            {[
              { label: "Week 1 difficulty", options: ["Easy — onboarding tasks","Medium","Hard"] },
              { label: "Ramp-up speed",      options: ["Standard (1 week)","Fast (3 days)","Gradual (2 weeks)"] },
              { label: "Stretch tasks for fast learners", options: ["Auto-unlock when ahead","Manual unlock only","Disabled"] },
            ].map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">{f.label}</label>
                <select className="h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-[#7c6fff]/50 transition-colors">
                  {f.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Skills */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.11 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl p-5">
          <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-4">Skills to cover — select all that apply</p>
          <div className="flex flex-wrap gap-2">
            {ALL_SKILLS.map((s) => (
              <button key={s} onClick={() => toggle(s)}
                className={`px-3 py-1.5 rounded-full text-[12px] border transition-all ${
                  selected.has(s)
                    ? "bg-[#EEEDFE] text-[#534AB7] border-[#AFA9EC] font-medium"
                    : "bg-transparent text-[#9896b0] border-white/[0.08] hover:text-white hover:border-white/[0.15]"
                }`}>{s}</button>
            ))}
          </div>
        </motion.div>

        {/* Senior + AI settings */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
            className="bg-[#111115] border border-white/[0.07] rounded-xl p-5 space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">Senior reviewer settings</p>
            {[
              { label: "Digest frequency", options: ["Weekly digest","Daily digest","Real-time alerts"] },
              { label: "Alert threshold",  options: ["Flag if <50% progress by mid-week","Flag if <70% progress by mid-week","Flag if no activity for 2 days"] },
            ].map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">{f.label}</label>
                <select className="h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-[#7c6fff]/50 transition-colors">
                  {f.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            ))}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}
            className="bg-[#111115] border border-white/[0.07] rounded-xl p-5 space-y-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">AI behaviour</p>
            {[
              { label: "Task regeneration", options: ["Auto every morning","Manual only","On intern request"] },
              { label: "Message drafting",  options: ["AI pre-drafts, you approve","AI sends automatically","Manual only"] },
            ].map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">{f.label}</label>
                <select className="h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-[#7c6fff]/50 transition-colors">
                  {f.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Actions */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="flex gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity">
            <Sparkles size={14} /> Generate curriculum
          </button>
          <button className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#111115] border border-white/[0.1] text-[13px] font-medium text-[#9896b0] hover:text-white transition-colors">
            <Eye size={14} /> Preview a task
          </button>
        </motion.div>
      </div>
    </AppShell>
  );
}
