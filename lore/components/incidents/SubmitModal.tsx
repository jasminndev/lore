"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { IncidentWithMeta } from "@/types";
import { DIFFICULTY_CONFIG } from "@/lib/utils";
import DifficultyBadge from "./DifficultyBadge";
import { n8nSubmitSolution } from "@/lib/n8n";
import { Star, X, Loader2, Sparkles, CheckCircle, AlertCircle } from "lucide-react";

interface Props {
  incident: IncidentWithMeta | null;
  internId: string;
  onClose: () => void;
  onSubmitted: (incidentId: string, score: number, feedback: string, xpEarned: number) => void;
}

type Step = "write" | "grading" | "result";

function calcXp(baseXp: number, score: number): number {
  return Math.round(baseXp * (0.4 + (score / 100) * 0.6));
}

export default function SubmitModal({ incident, internId, onClose, onSubmitted }: Props) {
  const [answer, setAnswer]   = useState("");
  const [step, setStep]       = useState<Step>("write");
  const [score, setScore]     = useState(0);
  const [feedback, setFeedback]       = useState("");
  const [gotRight, setGotRight]       = useState("");
  const [missed, setMissed]           = useState("");
  const [xpEarned, setXpEarned]       = useState(0);

  if (!incident) return null;
  const cfg = DIFFICULTY_CONFIG[incident.difficulty];

  async function handleSubmit() {
    if (answer.trim().length < 20) return;
    setStep("grading");

    try {
      // ── n8n webhook: POST /submit-solution ────────────────
      const data = await n8nSubmitSolution({
        intern_id:   internId,
        incident_id: incident!.id,
        answer,
      });

      const earned = calcXp(incident!.xp, data.score);
      setScore(data.score);
      setFeedback(data.feedback);
      setGotRight(data.what_they_got_right ?? "");
      setMissed(data.what_they_missed ?? "");
      setXpEarned(earned);
      setStep("result");
      onSubmitted(incident!.id, data.score, data.feedback, earned);
    } catch (err) {
      console.error("n8n /submit-solution error:", err);
      // Graceful fallback — still record locally
      const fallbackScore = answer.length > 200 ? 65 : 45;
      const earned = calcXp(incident!.xp, fallbackScore);
      setScore(fallbackScore);
      setFeedback("Your answer has been recorded. The AI grading service is temporarily unavailable — score is estimated.");
      setGotRight("Answer recorded.");
      setMissed("Could not evaluate — retry when grading service is back.");
      setXpEarned(earned);
      setStep("result");
      onSubmitted(incident!.id, fallbackScore, "Recorded (offline).", earned);
    }
  }

  const scoreColor =
    score >= 80 ? "#2dd4a0" : score >= 60 ? "#f59e2a" : "#f06060";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={step !== "grading" ? onClose : undefined}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        />

        {/* Panel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-[540px] bg-[#111115] border border-white/[0.1] rounded-2xl overflow-hidden shadow-2xl"
        >
          {/* Close */}
          {step !== "grading" && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-[#4a4960] hover:text-[#9896b0] transition-colors z-10"
            >
              <X size={16} />
            </button>
          )}

          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-white/[0.07]">
            <div className="flex items-start gap-3 pr-6">
              <div className="flex-1">
                <h2 className="text-[15px] font-medium text-white mb-1.5 leading-snug">
                  {incident.title}
                </h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <DifficultyBadge difficulty={incident.difficulty} size="sm" />
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#4a4960]">
                    <Star size={10} className="text-[#f59e2a]" />
                    {incident.xp} XP
                  </span>
                  <span className="text-[11px] text-[#4a4960]">{incident.estimated_time}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-5">

            {/* ── WRITE STEP ─────────────────────────────────── */}
            {step === "write" && (
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-2">
                    Scenario
                  </p>
                  <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3.5">
                    <p className="text-[13px] text-[#9896b0] leading-relaxed">
                      {incident.description}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-2">
                    Your diagnosis & solution
                  </p>
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Explain what is happening, why, and exactly how you would fix it. Be specific — mention services, tables, commands, or config changes you would make."
                    rows={7}
                    className="w-full bg-[#18181e] border border-white/[0.08] rounded-lg px-3.5 py-3 text-[13px] text-white placeholder:text-[#4a4960] focus:outline-none focus:border-[#7c6fff]/50 resize-none leading-relaxed transition-colors hover:border-white/[0.13]"
                  />
                  <p className="text-[11px] text-[#4a4960] mt-1.5">
                    {answer.length} chars · min 20 to submit
                  </p>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={answer.trim().length < 20}
                  className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium flex items-center justify-center gap-2 disabled:opacity-40 hover:opacity-90 transition-opacity"
                >
                  <Sparkles size={14} />
                  Submit for AI grading
                </button>
              </div>
            )}

            {/* ── GRADING STEP ───────────────────────────────── */}
            {step === "grading" && (
              <div className="py-10 flex flex-col items-center gap-4">
                <div className="w-11 h-11 rounded-full bg-[#EEEDFE] flex items-center justify-center">
                  <Loader2 size={20} className="text-[#534AB7] animate-spin" />
                </div>
                <div className="text-center">
                  <p className="text-[14px] font-medium text-white mb-1">
                    Grading your answer…
                  </p>
                  <p className="text-[12px] text-[#4a4960]">
                    AI is comparing your solution to the real postmortem
                  </p>
                </div>
              </div>
            )}

            {/* ── RESULT STEP ────────────────────────────────── */}
            {step === "result" && (
              <div className="space-y-4">
                {/* Score + XP row */}
                <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span
                        className="text-[34px] font-medium font-mono leading-none"
                        style={{ color: scoreColor }}
                      >
                        {score}
                      </span>
                      <span className="text-[16px] text-[#4a4960]">/ 100</span>
                    </div>
                    <p className="text-[11px] text-[#4a4960]">AI score</p>
                  </div>
                  <div className="text-right">
                    <div className="text-[30px] font-medium font-mono text-[#7c6fff] leading-none">
                      +{xpEarned}
                    </div>
                    <p className="text-[11px] text-[#4a4960]">XP earned</p>
                  </div>
                </div>

                {/* Score bar */}
                <div className="h-[4px] bg-white/[0.06] rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${score}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ background: scoreColor }}
                  />
                </div>

                {/* What they got right */}
                {gotRight && (
                  <div className="bg-[#EAF3DE]/10 border border-[#97C459]/20 rounded-lg p-3.5 flex items-start gap-2.5">
                    <CheckCircle size={14} className="text-[#3B6D11] mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[11px] font-medium text-[#3B6D11] uppercase tracking-wider mb-1">
                        What you got right
                      </p>
                      <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{gotRight}</p>
                    </div>
                  </div>
                )}

                {/* What they missed */}
                {missed && (
                  <div className="bg-[#FAEEDA]/10 border border-[#EF9F27]/20 rounded-lg p-3.5 flex items-start gap-2.5">
                    <AlertCircle size={14} className="text-[#854F0B] mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[11px] font-medium text-[#854F0B] uppercase tracking-wider mb-1">
                        What you missed
                      </p>
                      <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{missed}</p>
                    </div>
                  </div>
                )}

                {/* General feedback */}
                {feedback && (
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-2">
                      Overall feedback
                    </p>
                    <div className="bg-white/[0.03] border border-white/[0.06] rounded-lg p-3.5">
                      <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{feedback}</p>
                    </div>
                  </div>
                )}

                <button
                  onClick={onClose}
                  className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity"
                >
                  Done — claim {xpEarned} XP
                </button>
              </div>
            )}

          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
