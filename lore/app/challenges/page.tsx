"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { n8nGetIncidents, n8nSubmitSolution } from "@/lib/n8n";
import type { N8nIncident } from "@/lib/n8n";
import { useUser } from "@/hooks/useUser";
import { useXp } from "@/hooks/useXp";
import Toast, { useToast } from "@/components/ui/Toast";
import DifficultyBadge from "@/components/incidents/DifficultyBadge";
import type { IncidentWithMeta } from "@/types";
import { DIFFICULTY_CONFIG, domainLabel } from "@/lib/utils";
import {
  Sword, Star, Clock, Lock, Check, Trophy,
  ChevronRight, X, Loader2, Sparkles, ArrowRight,
  AlertTriangle, DollarSign, RotateCcw,
} from "lucide-react";

/* ─── Branching challenge simulator ─────────────────────── */
interface Step {
  id: string;
  prompt: string;
  choices: { label: string; outcome: string; correct: boolean; xpDelta: number }[];
}

function buildSteps(incident: IncidentWithMeta): Step[] {
  // Dynamically generate 3-step branching sim from incident data
  return [
    {
      id: "diagnose",
      prompt: `🔴 INCIDENT ACTIVE — ${incident.title}\n\nYou're on-call. Alerts are firing. What's your first move?`,
      choices: [
        { label: "Check monitoring dashboards & recent deploys", outcome: "Good instinct. You pull up Datadog and see the anomaly pattern clearly.", correct: true, xpDelta: 30 },
        { label: "Restart all affected services immediately", outcome: "Restarting without diagnosis risks data loss and won't fix the root cause.", correct: false, xpDelta: -10 },
        { label: "Page the entire engineering team", outcome: "You escalate before diagnosing — creates noise and slows resolution.", correct: false, xpDelta: 0 },
      ],
    },
    {
      id: "rootcause",
      prompt: `You've identified unusual patterns in the logs. The issue is in the ${incident.domain ?? "payment"} service. What's the most likely root cause based on the symptoms?`,
      choices: [
        { label: "Database lock contention / deadlock between services", outcome: "Correct analysis. You've identified the exact failure mode.", correct: true, xpDelta: 40 },
        { label: "Network partition between microservices", outcome: "Plausible but the latency profile doesn't match a network issue.", correct: false, xpDelta: 10 },
        { label: "Memory leak in the application layer", outcome: "Memory metrics are normal — this isn't the cause here.", correct: false, xpDelta: 5 },
      ],
    },
    {
      id: "fix",
      prompt: "You've confirmed the root cause. Choose your resolution strategy:",
      choices: [
        { label: "Standardize lock acquisition order + add retry with backoff", outcome: "Perfect. This eliminates the deadlock condition permanently and handles transient failures.", correct: true, xpDelta: 50 },
        { label: "Kill all long-running transactions and redeploy", outcome: "Stops the bleeding short-term but doesn't prevent recurrence.", correct: false, xpDelta: 20 },
        { label: "Add a global mutex around the critical section", outcome: "This serializes all requests — you've traded deadlock for a bottleneck.", correct: false, xpDelta: 15 },
      ],
    },
  ];
}

/* ─── Simulation modal ───────────────────────────────────── */
interface SimModalProps {
  incident: IncidentWithMeta;
  onClose: () => void;
  onComplete: (incidentId: string, xpEarned: number, score: number) => void;
}

function SimModal({ incident, onClose, onComplete }: SimModalProps) {
  const steps = buildSteps(incident);
  const [stepIdx, setStepIdx] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [history, setHistory] = useState<{ stepId: string; choiceIdx: number; correct: boolean; xpDelta: number }[]>([]);
  const [done, setDone] = useState(false);
  const [totalXp, setTotalXp] = useState(0);

  const step = steps[stepIdx];

  function choose(idx: number) {
    if (chosen !== null) return;
    setChosen(idx);
    const choice = step.choices[idx];
    const newHistory = [...history, { stepId: step.id, choiceIdx: idx, correct: choice.correct, xpDelta: choice.xpDelta }];
    setHistory(newHistory);
    const earned = newHistory.reduce((s, h) => s + Math.max(0, h.xpDelta), 0);
    setTotalXp(earned);
  }

  function next() {
    if (stepIdx < steps.length - 1) {
      setStepIdx((s) => s + 1);
      setChosen(null);
    } else {
      setDone(true);
    }
  }

  const correctCount = history.filter((h) => h.correct).length;
  const score = Math.round((correctCount / steps.length) * 100);
  const finalXp = Math.round(incident.xp * (score / 100) * 0.6 + totalXp);

  if (done) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div initial={{ opacity: 0, scale: 0.95, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative w-full max-w-[500px] bg-[#111115] border border-white/[0.1] rounded-2xl overflow-hidden shadow-2xl">
          {/* Result header */}
          <div className="px-6 pt-7 pb-5 text-center border-b border-white/[0.07]">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${score >= 70 ? "bg-[#EAF3DE]" : "bg-[#FAEEDA]"}`}>
              <Trophy size={26} className={score >= 70 ? "text-[#3B6D11]" : "text-[#854F0B]"} />
            </div>
            <h2 className="text-[18px] font-medium text-white mb-1">
              {score >= 80 ? "Excellent resolution!" : score >= 60 ? "Good effort" : "Needs more practice"}
            </h2>
            <p className="text-[13px] text-[#9896b0]">
              {correctCount} of {steps.length} decisions optimal
            </p>
          </div>

          {/* Score + XP */}
          <div className="px-6 py-5 grid grid-cols-3 gap-3">
            {[
              { label: "Score",    value: `${score}%`,          color: score >= 70 ? "#2dd4a0" : "#f59e2a" },
              { label: "XP earned", value: `+${finalXp}`,       color: "#7c6fff" },
              { label: "Rank",     value: `Top ${score >= 80 ? "20" : "40"}%`, color: "#9896b0" },
            ].map((s) => (
              <div key={s.label} className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3 text-center">
                <div className="text-[22px] font-medium font-mono leading-none mb-1" style={{ color: s.color }}>{s.value}</div>
                <div className="text-[11px] text-[#4a4960]">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Decision review */}
          <div className="px-6 pb-5 space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-3">Decision review</p>
            {history.map((h, i) => (
              <div key={i} className={`flex items-center gap-2.5 p-2.5 rounded-lg border ${h.correct ? "bg-[#EAF3DE]/20 border-[#97C459]/30" : "bg-white/[0.02] border-white/[0.06]"}`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${h.correct ? "bg-[#3B6D11] text-white" : "bg-white/[0.08] text-[#4a4960]"}`}>
                  {h.correct ? <Check size={11} /> : <X size={11} />}
                </div>
                <span className="text-[12px] text-[#9896b0] flex-1">Step {i + 1}: {steps[i].choices[h.choiceIdx].label}</span>
                <span className={`text-[11px] font-mono font-medium ${h.xpDelta > 0 ? "text-[#7c6fff]" : "text-[#4a4960]"}`}>
                  {h.xpDelta > 0 ? `+${h.xpDelta}` : h.xpDelta} XP
                </span>
              </div>
            ))}
          </div>

          <div className="px-6 pb-6">
            <button onClick={() => { onComplete(incident.id, finalXp, score); onClose(); }}
              className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity">
              Claim {finalXp} XP
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 12 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-[540px] bg-[#111115] border border-white/[0.1] rounded-2xl overflow-hidden shadow-2xl">
        {/* Progress */}
        <div className="px-6 pt-5 pb-4 border-b border-white/[0.07]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <DifficultyBadge difficulty={incident.difficulty} size="sm" />
              <span className="text-[11px] text-[#4a4960]">{incident.estimated_time}</span>
            </div>
            <button onClick={onClose} className="text-[#4a4960] hover:text-[#9896b0] transition-colors"><X size={15} /></button>
          </div>
          <div className="flex gap-1.5">
            {steps.map((s, i) => (
              <div key={s.id} className={`flex-1 h-1 rounded-full transition-all duration-300 ${
                i < stepIdx ? "bg-[#3B6D11]" : i === stepIdx ? "bg-[#534AB7]" : "bg-white/[0.08]"
              }`} />
            ))}
          </div>
          <div className="flex justify-between mt-1.5">
            <span className="text-[10px] text-[#4a4960]">Step {stepIdx + 1} of {steps.length}</span>
            <span className="text-[10px] text-[#4a4960]">{totalXp} XP so far</span>
          </div>
        </div>

        {/* Prompt */}
        <div className="px-6 py-5">
          <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 mb-5">
            <p className="text-[13px] text-[#d0cfe8] leading-relaxed whitespace-pre-line">{step.prompt}</p>
          </div>

          {/* Choices */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-3">Choose your action:</p>
            {step.choices.map((choice, idx) => {
              const isChosen = chosen === idx;
              const isRevealed = chosen !== null;
              let borderColor = "border-white/[0.08]";
              let bg = "bg-white/[0.02]";
              let textColor = "text-[#9896b0]";

              if (isRevealed) {
                if (choice.correct) { borderColor = "border-[#97C459]/50"; bg = "bg-[#EAF3DE]/10"; textColor = "text-white"; }
                else if (isChosen) { borderColor = "border-[#F09595]/40"; bg = "bg-[#FCEBEB]/10"; }
              } else if (isChosen) {
                borderColor = "border-[#7c6fff]/50"; bg = "bg-[#EEEDFE]/10"; textColor = "text-white";
              }

              return (
                <button key={idx} onClick={() => choose(idx)}
                  disabled={chosen !== null}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all duration-200 ${bg} ${borderColor} ${textColor} hover:border-white/[0.18] disabled:cursor-default`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-medium transition-all ${
                      isRevealed && choice.correct ? "bg-[#3B6D11] border-[#3B6D11] text-white" :
                      isRevealed && isChosen && !choice.correct ? "bg-[#A32D2D] border-[#A32D2D] text-white" :
                      "border-white/[0.15] text-[#4a4960]"
                    }`}>
                      {isRevealed && choice.correct ? <Check size={10} /> : isRevealed && isChosen ? <X size={10} /> : String.fromCharCode(65 + idx)}
                    </div>
                    <div className="flex-1">
                      <p className="text-[13px] leading-relaxed">{choice.label}</p>
                      {isRevealed && isChosen && (
                        <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                          className="text-[12px] text-[#9896b0] mt-2 leading-relaxed">{choice.outcome}</motion.p>
                      )}
                    </div>
                    {isRevealed && (
                      <span className={`text-[11px] font-mono font-medium flex-shrink-0 ${choice.xpDelta > 0 ? "text-[#7c6fff]" : "text-[#4a4960]"}`}>
                        {choice.xpDelta > 0 ? `+${choice.xpDelta}` : choice.xpDelta} XP
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {chosen !== null && (
            <motion.button initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
              onClick={next}
              className="w-full mt-4 h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
              {stepIdx < steps.length - 1 ? <>Next step <ArrowRight size={14} /></> : <>See results <Trophy size={14} /></>}
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ─── Challenge card ─────────────────────────────────────── */
interface ChallengeCardProps {
  incident: IncidentWithMeta & { _locked?: boolean };
  onStart: (inc: IncidentWithMeta) => void;
  index: number;
}

function ChallengeCard({ incident, onStart, index }: ChallengeCardProps) {
  const locked = !!(incident as any)._locked;
  const cfg = DIFFICULTY_CONFIG[incident.difficulty];
  const solved = incident.submission && incident.submission.ai_score !== null;
  const score = incident.submission?.ai_score ?? null;
  const xpEarned = score !== null ? Math.round(incident.xp * (score / 100)) : null;

  const costImpact: Record<string, string> = {
    p0: "$45,000+ in SLA penalties avoided",
    p1: "$12,400 in SLA penalties avoided",
    p2: "$3,200 in downtime costs avoided",
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }}
      className={`bg-[#111115] border rounded-xl overflow-hidden transition-colors ${
        locked ? "opacity-55 border-white/[0.05]" :
        solved ? "border-[#3B6D11]/35 hover:border-[#3B6D11]/60" :
        "border-white/[0.07] hover:border-white/[0.13]"
      }`}>
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-[15px] font-medium text-white leading-snug flex-1">{incident.title}</h3>
          <div className="flex items-center gap-2 flex-shrink-0">
            {solved ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">
                <Check size={10} /> Solved · {score}%
              </span>
            ) : locked ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.05] text-[#4a4960] border border-white/[0.08]">
                <Lock size={10} /> Week {incident.unlock_week}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC]">
                Unlocked
              </span>
            )}
          </div>
        </div>

        {/* Meta */}
        <p className="text-[11px] text-[#4a4960] mb-3">
          {domainLabel(incident.domain)} · {incident.severity?.toUpperCase()} ·{" "}
          {new Date(incident.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
        </p>

        {/* Description */}
        <p className="text-[13px] text-[#9896b0] leading-relaxed mb-4">{incident.description}</p>

        {/* Stats row */}
        <div className="flex items-center gap-3 flex-wrap mb-4">
          <DifficultyBadge difficulty={incident.difficulty} />
          <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960]">
            <Star size={11} className="text-[#f59e2a]" /> {incident.xp} XP
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960]">
            <Clock size={11} /> {incident.estimated_time}
          </span>
          {incident.severity && (
            <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960]">
              <DollarSign size={11} /> {costImpact[incident.severity]}
            </span>
          )}
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {incident.tags?.map((tag) => (
            <span key={tag} className="text-[11px] text-[#4a4960] bg-white/[0.04] border border-white/[0.06] rounded-full px-2 py-0.5">
              {tag}
            </span>
          ))}
        </div>

        {/* Completed feedback */}
        {solved && incident.submission?.ai_feedback && (
          <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3.5 mb-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-1.5">AI feedback</p>
            <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{incident.submission.ai_feedback}</p>
          </div>
        )}
      </div>

      {/* Action bar */}
      <div className="px-5 py-3 bg-white/[0.02] border-t border-white/[0.05] flex items-center gap-3">
        {solved ? (
          <>
            <div className="flex-1">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="flex items-center gap-1 text-[#3B6D11] font-medium">
                  <Trophy size={11} /> Score: {score}% · Top {score! >= 80 ? "20" : "40"}% of interns
                </span>
                <span className="text-[#7c6fff] font-mono font-medium">+{xpEarned} XP earned</span>
              </div>
              <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-[#3B6D11]" style={{ width: `${score}%` }} />
              </div>
            </div>
            <button onClick={() => onStart(incident)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium border border-white/[0.08] text-[#9896b0] hover:text-white hover:bg-white/[0.04] transition-all">
              <RotateCcw size={12} /> Retry
            </button>
          </>
        ) : locked ? (
          <span className="flex items-center gap-2 text-[12px] text-[#4a4960]">
            <Lock size={13} /> Complete week {incident.unlock_week - 1} to unlock
          </span>
        ) : (
          <>
            <span className="text-[12px] text-[#4a4960] flex-1">
              Branching simulation · real consequences · {incident.xp} XP at stake
            </span>
            <button onClick={() => onStart(incident)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity">
              <Sword size={13} /> Start challenge
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}

/* ─── Page ───────────────────────────────────────────────── */
export default function ChallengesPage() {
  const { user } = useUser();
  const { addXp } = useXp();
  const { toast, show: showToast, hide: hideToast } = useToast();

  const [incidents, setIncidents] = useState<N8nIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSim, setActiveSim] = useState<N8nIncident | null>(null);

  const internId = user?.id ?? "00000000-0000-0000-0000-000000000002";
  const internWeek = user?.week_current ?? 3;

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        // ── n8n webhook: GET /incidents ──────────────────────
        const data = await n8nGetIncidents(internId, internWeek);
        setIncidents(data.incidents);
      } catch (e) {
        console.error("n8n /incidents (challenges) error:", e);
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  function handleComplete(incidentId: string, xpEarned: number, score: number) {
    const feedback = score >= 80
      ? "Strong decision-making throughout the simulation. You identified the root cause quickly and chose the most robust fix."
      : "Good effort. You resolved the incident but there were more optimal choices available at key decision points.";

    // Optimistically update UI
    setIncidents((prev) => prev.map((inc) => inc.id !== incidentId ? inc : {
      ...inc,
      submission: {
        ai_score: score,
        ai_feedback: feedback,
        is_correct: score >= 70,
        submitted_at: new Date().toISOString(),
      },
    }));
    addXp(xpEarned);
    showToast("Challenge completed!", xpEarned);

    // ── n8n webhook: POST /submit-solution (async, fire-and-forget) ──
    n8nSubmitSolution({
      intern_id:   internId,
      incident_id: incidentId,
      answer:      `[Simulation] Score: ${score}/100. ${feedback}`,
    }).catch((e) => console.error("n8n /submit-solution (sim) error:", e));
  }

  const solved = incidents.filter((i) => i.submission).length;
  const available = incidents.filter((i) => !(i as any)._locked && !i.submission).length;

  return (
    <AppShell requiredRole="intern">
      <Toast message={toast.message} xp={toast.xp} visible={toast.visible} onHide={hideToast} />
      <AnimatePresence>
        {activeSim && (
          <SimModal
            key={activeSim.id}
            incident={activeSim}
            onClose={() => setActiveSim(null)}
            onComplete={(id, xp, score) => { handleComplete(id, xp, score); setActiveSim(null); }}
          />
        )}
      </AnimatePresence>

      <div className="max-w-[860px] mx-auto px-6 py-7 space-y-6">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-start justify-between">
          <div>
            <h1 className="text-[20px] font-medium text-white mb-1">Challenges</h1>
            <p className="text-[13px] text-[#9896b0]">
              Sandboxed simulations based on real Uzum production incidents. Your decisions have consequences.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">
              <Check size={11} /> {solved} solved
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC]">
              <Sword size={11} /> {available} available
            </span>
          </div>
        </motion.div>

        {/* How it works banner */}
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 flex gap-4 items-start">
          <div className="w-9 h-9 rounded-lg bg-[#EEEDFE] flex items-center justify-center flex-shrink-0 mt-0.5">
            <AlertTriangle size={17} className="text-[#534AB7]" />
          </div>
          <div>
            <p className="text-[13px] font-medium text-white mb-1">How challenges work</p>
            <p className="text-[13px] text-[#9896b0] leading-relaxed">
              Each challenge is a real Uzum incident reconstructed as a branching simulation. You make decisions at each step — 
              your choices affect the outcome, cost impact, and XP earned. The best path mirrors what senior engineers actually did.
            </p>
          </div>
        </motion.div>

        {/* Challenge list */}
        <div className="space-y-4">
          {loading
            ? Array(3).fill(null).map((_, i) => (
                <div key={i} className="bg-[#111115] border border-white/[0.07] rounded-xl p-5 space-y-3 animate-pulse">
                  <div className="flex justify-between"><div className="h-4 bg-white/[0.04] rounded w-1/2" /><div className="h-5 bg-white/[0.04] rounded-full w-20" /></div>
                  <div className="h-3 bg-white/[0.04] rounded w-1/4" />
                  <div className="h-3 bg-white/[0.04] rounded w-full" />
                  <div className="h-3 bg-white/[0.04] rounded w-4/5" />
                </div>
              ))
            : incidents.map((inc, i) => (
                <ChallengeCard key={inc.id} incident={inc} onStart={(inc) => setActiveSim(inc as unknown as N8nIncident)} index={i} />
              ))}
        </div>
      </div>
    </AppShell>
  );
}
