"use client";

import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import XpBanner from "@/components/incidents/XpBanner";
import IncidentCard from "@/components/incidents/IncidentCard";
import SubmitModal from "@/components/incidents/SubmitModal";
import Toast, { useToast } from "@/components/ui/Toast";
import { IncidentCardSkeleton } from "@/components/ui/SkeletonCard";
import { n8nGetIncidents } from "@/lib/n8n";
import type { N8nIncident } from "@/lib/n8n";
import { useUser } from "@/hooks/useUser";
import { useXp } from "@/hooks/useXp";
import type { Difficulty } from "@/types";

type Filter = "all" | Difficulty | "unsolved" | "solved";

const FILTER_OPTIONS: { label: string; value: Filter }[] = [
  { label: "All incidents", value: "all" },
  { label: "Easy",          value: "easy" },
  { label: "Medium",        value: "medium" },
  { label: "Hard",          value: "hard" },
  { label: "Expert",        value: "expert" },
  { label: "Unsolved",      value: "unsolved" },
  { label: "Solved",        value: "solved" },
];

export default function IncidentsPage() {
  const { user } = useUser();
  const { addXp } = useXp();
  const { toast, show: showToast, hide: hideToast } = useToast();

  const [incidents, setIncidents] = useState<N8nIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [activeIncident, setActiveIncident] = useState<N8nIncident | null>(null);

  const internId = user?.id ?? "00000000-0000-0000-0000-000000000002";
  const internWeek = user?.week_current ?? 3;

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      // ── n8n webhook: GET /incidents ────────────────────────
      const data = await n8nGetIncidents(internId, internWeek);
      setIncidents(data.incidents);
    } catch (err) {
      console.error("n8n /incidents error:", err);
      setError("Could not load incidents. Check the n8n webhook is active.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      const locked = inc.unlock_week > internWeek;
      if (filter === "all") return true;
      if (filter === "unsolved") return !inc.submission && !locked;
      if (filter === "solved")   return !!inc.submission;
      return inc.difficulty === filter;
    });
  }, [incidents, filter, internWeek]);

  const solvedCount = incidents.filter((i) => i.submission).length;

  function handleSubmitted(
    incidentId: string,
    score: number,
    feedback: string,
    xpEarned: number
  ) {
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id !== incidentId) return inc;
        return {
          ...inc,
          submission: {
            ai_score: score,
            ai_feedback: feedback,
            is_correct: score >= 70,
            submitted_at: new Date().toISOString(),
          },
        };
      })
    );
    addXp(xpEarned);
    const inc = incidents.find((i) => i.id === incidentId);
    showToast(
      (inc?.title?.slice(0, 38) ?? "Incident") + "…",
      xpEarned
    );
    setActiveIncident(null);
  }

  return (
    <AppShell requiredRole="intern">
      <Toast
        message={toast.message}
        xp={toast.xp}
        visible={toast.visible}
        onHide={hideToast}
      />

      <SubmitModal
        incident={activeIncident as any}
        internId={internId}
        onClose={() => setActiveIncident(null)}
        onSubmitted={handleSubmitted}
      />

      <div className="max-w-[860px] mx-auto px-6 py-7 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between"
        >
          <div>
            <h1 className="text-[20px] font-medium text-white mb-1">
              Incident library
            </h1>
            <p className="text-[13px] text-[#9896b0]">
              Real historical scenarios from Uzum&apos;s production systems. Solve them to earn XP.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">
            {solvedCount} solved
          </span>
        </motion.div>

        {/* XP Banner */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <XpBanner solvedCount={solvedCount} />
        </motion.div>

        {/* Error */}
        {error && (
          <div className="bg-[#FCEBEB]/10 border border-[#F09595]/30 rounded-xl p-4 text-[13px] text-[#f06060]">
            {error}{" "}
            <button onClick={load} className="underline ml-1 hover:opacity-80">
              Retry
            </button>
          </div>
        )}

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="flex gap-2 flex-wrap"
        >
          {FILTER_OPTIONS.map((opt, i) => (
            <button
              key={opt.value}
              onClick={() => setFilter(opt.value)}
              className={`px-3 py-1.5 rounded-full text-[12px] border transition-all ${
                i === 5 ? "ml-1" : ""
              } ${
                filter === opt.value
                  ? "bg-[#EEEDFE] text-[#534AB7] border-[#AFA9EC] font-medium"
                  : "bg-transparent text-[#9896b0] border-white/[0.08] hover:text-white hover:border-white/[0.15]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </motion.div>

        {/* Incident list */}
        <div className="space-y-3">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <IncidentCardSkeleton key={i} />
            ))
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-[#4a4960]">
              <p className="text-[14px]">No incidents match this filter.</p>
              <button
                onClick={() => setFilter("all")}
                className="mt-3 text-[12px] text-[#7c6fff] hover:underline"
              >
                Show all →
              </button>
            </div>
          ) : (
            filtered.map((inc, i) => (
              <IncidentCard
                key={inc.id}
                incident={inc as any}
                onStart={() => setActiveIncident(inc)}
                index={i}
              />
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
