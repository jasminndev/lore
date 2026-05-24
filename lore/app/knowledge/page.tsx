"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { fetchKnowledgeBase } from "@/lib/knowledge";
import { supabase } from "@/lib/supabase";
import {
  n8nProcessKnowledgeFile,
  n8nGenerateContent,
} from "@/lib/n8n";
import type {
  QuizItem,
  FlashcardItem,
  N8nProcessFileResponse,
} from "@/lib/n8n";
import type { KnowledgeBase } from "@/types";
import { useUser } from "@/hooks/useUser";
import { domainLabel } from "@/lib/utils";
import {
  FileText, Database, Search, Upload, BookOpen,
  Sparkles, Brain, ChevronDown, ChevronUp,
  CheckCircle, XCircle, RotateCcw, ArrowRight,
  ArrowLeft, Loader2, X, AlertCircle,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────
type Tab = "sources" | "quiz" | "flashcards";
type UploadStatus = "idle" | "uploading" | "processing" | "done" | "error";
type Difficulty = "easy" | "medium" | "hard";

const DOMAINS = [
  { value: "uzum_bank",   label: "Uzum Bank"    },
  { value: "uzum_market", label: "Uzum Market"  },
  { value: "tezkor",      label: "Uzum Tezkor"  },
  { value: "nasiya",      label: "Uzum Nasiya"  },
];

// ── Helpers ───────────────────────────────────────────────────
function fileIcon(tags: string[] = []) {
  if (tags.some((t) => ["postgresql", "redis", "sql"].includes(t)))
    return <Database size={16} />;
  return <FileText size={16} />;
}

// ─────────────────────────────────────────────────────────────
// Quiz mode component
// ─────────────────────────────────────────────────────────────
function QuizMode({
                    items,
                    onRetry,
                  }: {
  items: QuizItem[];
  onRetry: () => void;
}) {
  const [idx, setIdx]       = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [score, setScore]   = useState(0);
  const [done, setDone]     = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  const q = items[idx];
  if (!q) return null;

  function choose(opt: string) {
    if (chosen) return;
    setChosen(opt);
    setAnswers((prev) => ({ ...prev, [idx]: opt }));
    if (opt === q.correct) setScore((s) => s + 1);
  }

  function next() {
    if (idx < items.length - 1) {
      setIdx((i) => i + 1);
      setChosen(null);
    } else {
      setDone(true);
    }
  }

  if (done) {
    const pct = Math.round((score / items.length) * 100);
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-6 py-8"
        >
          <div
              className={`w-16 h-16 rounded-2xl flex items-center justify-center ${
                  pct >= 70 ? "bg-[#EAF3DE]" : "bg-[#FAEEDA]"
              }`}
          >
            <Brain
                size={28}
                className={pct >= 70 ? "text-[#3B6D11]" : "text-[#854F0B]"}
            />
          </div>
          <div className="text-center">
            <div
                className="text-[42px] font-medium font-mono leading-none mb-1"
                style={{ color: pct >= 80 ? "#2dd4a0" : pct >= 60 ? "#f59e2a" : "#f06060" }}
            >
              {pct}%
            </div>
            <p className="text-[14px] text-white font-medium mb-1">
              {score} / {items.length} correct
            </p>
            <p className="text-[13px] text-[#4a4960]">
              {pct >= 80 ? "Excellent — you know this material well." : pct >= 60 ? "Good effort — review the sources you missed." : "Keep studying — try the flashcards first."}
            </p>
          </div>
          {/* Per-question review */}
          <div className="w-full space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {items.map((item, i) => {
              const userAns = answers[i];
              const correct = userAns === item.correct;
              return (
                  <div
                      key={item.id}
                      className={`p-3 rounded-xl border text-[12px] ${
                          correct
                              ? "bg-[#EAF3DE]/10 border-[#97C459]/30"
                              : "bg-[#FCEBEB]/10 border-[#F09595]/30"
                      }`}
                  >
                    <div className="flex items-start gap-2">
                      {correct ? (
                          <CheckCircle size={13} className="text-[#3B6D11] mt-0.5 flex-shrink-0" />
                      ) : (
                          <XCircle size={13} className="text-[#A32D2D] mt-0.5 flex-shrink-0" />
                      )}
                      <div>
                        <p className="text-[#9896b0] leading-relaxed mb-1">{item.question}</p>
                        {!correct && (
                            <p className="text-[11px] text-[#3B6D11]">
                              Correct: {item.correct}. {item.options[item.correct]}
                            </p>
                        )}
                        <p className="text-[11px] text-[#4a4960] mt-1 italic">{item.explanation}</p>
                      </div>
                    </div>
                  </div>
              );
            })}
          </div>
          <button
              onClick={onRetry}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity"
          >
            <RotateCcw size={14} /> New quiz
          </button>
        </motion.div>
    );
  }

  return (
      <motion.div
          key={idx}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
      >
        {/* Progress */}
        <div>
          <div className="flex justify-between text-[11px] text-[#4a4960] mb-2">
            <span>Question {idx + 1} of {items.length}</span>
            <span className="text-[#7c6fff]">{score} correct</span>
          </div>
          <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
            <div
                className="h-full bg-[#534AB7] rounded-full transition-all duration-300"
                style={{ width: `${((idx) / items.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question */}
        <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4">
          <p className="text-[14px] text-white leading-relaxed font-medium">{q.question}</p>
          <p className="text-[11px] text-[#4a4960] mt-1.5 flex items-center gap-1">
            <FileText size={10} /> {q.source}
          </p>
        </div>

        {/* Options */}
        <div className="space-y-2.5">
          {(["A", "B", "C", "D"] as const).map((opt) => {
            const text = q.options[opt];
            const isChosen  = chosen === opt;
            const isCorrect = opt === q.correct;
            const revealed  = chosen !== null;

            let cls = "border-white/[0.08] bg-white/[0.02] text-[#9896b0]";
            if (revealed && isCorrect)  cls = "border-[#97C459]/50 bg-[#EAF3DE]/10 text-white";
            else if (revealed && isChosen) cls = "border-[#F09595]/40 bg-[#FCEBEB]/10 text-[#9896b0]";
            else if (isChosen) cls = "border-[#AFA9EC]/50 bg-[#EEEDFE]/10 text-white";

            return (
                <button
                    key={opt}
                    onClick={() => choose(opt)}
                    disabled={!!chosen}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 disabled:cursor-default flex items-start gap-3 ${cls}`}
                >
              <span className={`w-5 h-5 rounded-full border flex items-center justify-center flex-shrink-0 text-[10px] font-medium mt-0.5 transition-all ${
                  revealed && isCorrect ? "bg-[#3B6D11] border-[#3B6D11] text-white" :
                      revealed && isChosen  ? "bg-[#A32D2D] border-[#A32D2D] text-white" :
                          "border-white/[0.15] text-[#4a4960]"
              }`}>
                {revealed && isCorrect ? <CheckCircle size={10} /> : revealed && isChosen ? <XCircle size={10} /> : opt}
              </span>
                  <span className="text-[13px] leading-relaxed">{text}</span>
                </button>
            );
          })}
        </div>

        {chosen && (
            <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
              {chosen !== q.correct && (
                  <div className="bg-[#FAEEDA]/10 border border-[#EF9F27]/20 rounded-lg p-3 mb-3 text-[12px] text-[#9896b0] leading-relaxed">
                    <span className="text-[#854F0B] font-medium">Correct answer: {q.correct}. </span>
                    {q.explanation}
                  </div>
              )}
              <button
                  onClick={next}
                  className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                {idx < items.length - 1 ? <>Next <ArrowRight size={14} /></> : <>See results</>}
              </button>
            </motion.div>
        )}
      </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
// Flashcard mode component
// ─────────────────────────────────────────────────────────────
function FlashcardMode({
                         items,
                         onRetry,
                       }: {
  items: FlashcardItem[];
  onRetry: () => void;
}) {
  const [idx, setIdx]     = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<string>>(new Set());

  const card = items[idx];
  if (!card) return null;

  function markKnown() {
    setKnown((prev) => new Set([...prev, card.id]));
    next();
  }

  function next() {
    setFlipped(false);
    setTimeout(() => setIdx((i) => Math.min(i + 1, items.length - 1)), 80);
  }

  function prev() {
    setFlipped(false);
    setTimeout(() => setIdx((i) => Math.max(i - 1, 0)), 80);
  }

  const allDone = idx === items.length - 1 && flipped;

  return (
      <div className="space-y-5">
        {/* Progress */}
        <div>
          <div className="flex justify-between text-[11px] text-[#4a4960] mb-2">
            <span>Card {idx + 1} of {items.length}</span>
            <span className="text-[#2dd4a0]">{known.size} known</span>
          </div>
          <div className="h-[3px] bg-white/[0.06] rounded-full overflow-hidden">
            <div
                className="h-full bg-[#2dd4a0] rounded-full transition-all duration-300"
                style={{ width: `${(known.size / items.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Card */}
        <motion.div
            key={card.id + flipped}
            initial={{ opacity: 0, rotateY: flipped ? -90 : 90 }}
            animate={{ opacity: 1, rotateY: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setFlipped((f) => !f)}
            className="bg-[#111115] border border-white/[0.1] rounded-2xl p-6 min-h-[180px] flex flex-col items-center justify-center text-center cursor-pointer hover:border-white/[0.18] transition-colors select-none"
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-[#4a4960] mb-4">
            {flipped ? "Answer" : "Question — tap to reveal"}
          </p>
          <p className="text-[15px] text-white leading-relaxed font-medium">
            {flipped ? card.back : card.front}
          </p>
          {flipped && card.source && (
              <p className="text-[11px] text-[#4a4960] mt-4 flex items-center gap-1">
                <FileText size={10} /> {card.source}
              </p>
          )}
          {flipped && card.tags?.length > 0 && (
              <div className="flex gap-1.5 flex-wrap justify-center mt-3">
                {card.tags.map((t) => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/[0.08] text-[#4a4960]">{t}</span>
                ))}
              </div>
          )}
        </motion.div>

        {/* Controls */}
        {flipped ? (
            <div className="flex gap-2">
              <button
                  onClick={() => { setFlipped(false); next(); }}
                  className="flex-1 h-10 rounded-lg border border-white/[0.08] text-[13px] text-[#9896b0] hover:text-white hover:border-white/[0.15] transition-all flex items-center justify-center gap-2"
              >
                <XCircle size={14} className="text-[#f06060]" /> Still learning
              </button>
              <button
                  onClick={markKnown}
                  className="flex-1 h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                <CheckCircle size={14} /> Got it
              </button>
            </div>
        ) : (
            <div className="flex gap-2">
              <button
                  onClick={prev}
                  disabled={idx === 0}
                  className="flex-1 h-10 rounded-lg border border-white/[0.08] text-[13px] text-[#9896b0] hover:text-white hover:border-white/[0.15] transition-all disabled:opacity-30 flex items-center justify-center gap-2"
              >
                <ArrowLeft size={14} /> Prev
              </button>
              <button
                  onClick={() => setFlipped(true)}
                  className="flex-1 h-10 rounded-lg bg-[#111115] border border-white/[0.1] text-[13px] text-white hover:border-white/[0.2] transition-all flex items-center justify-center gap-2"
              >
                Reveal answer
              </button>
              <button
                  onClick={next}
                  disabled={idx === items.length - 1}
                  className="flex-1 h-10 rounded-lg border border-white/[0.08] text-[13px] text-[#9896b0] hover:text-white hover:border-white/[0.15] transition-all disabled:opacity-30 flex items-center justify-center gap-2"
              >
                Next <ArrowRight size={14} />
              </button>
            </div>
        )}

        {known.size === items.length && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        className="text-center">
              <p className="text-[13px] text-[#2dd4a0] mb-3">You know all {items.length} cards! 🎉</p>
              <button onClick={onRetry}
                      className="flex items-center gap-2 mx-auto px-4 py-2 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium hover:opacity-90 transition-opacity">
                <RotateCcw size={13} /> New set
              </button>
            </motion.div>
        )}
      </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main knowledge page
// ─────────────────────────────────────────────────────────────
export default function KnowledgePage() {
  const { user } = useUser();
  const fileRef  = useRef<HTMLInputElement>(null);

  // Sources
  const [sources, setSources]   = useState<KnowledgeBase[]>([]);
  const [loading, setLoading]   = useState(true);
  const [query, setQuery]       = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  // Upload
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>("idle");
  const [uploadDomain, setUploadDomain] = useState("uzum_bank");
  const [uploadResult, setUploadResult] = useState<N8nProcessFileResponse | null>(null);
  const [uploadError, setUploadError]   = useState<string | null>(null);
  const [dragOver, setDragOver]         = useState(false);

  // Tabs
  const [tab, setTab] = useState<Tab>("sources");

  // Quiz
  const [quizItems,     setQuizItems]     = useState<QuizItem[]>([]);
  const [quizLoading,   setQuizLoading]   = useState(false);
  const [quizDifficulty, setQuizDifficulty] = useState<Difficulty>("medium");
  const [quizDomain,    setQuizDomain]    = useState("uzum_bank");

  // Flashcards
  const [flashItems,     setFlashItems]     = useState<FlashcardItem[]>([]);
  const [flashLoading,   setFlashLoading]   = useState(false);
  const [flashDifficulty, setFlashDifficulty] = useState<Difficulty>("medium");

  const internId = user?.id ?? "00000000-0000-0000-0000-000000000002";

  useEffect(() => {
    fetchKnowledgeBase()
        .then(setSources)
        .catch(console.error)
        .finally(() => setLoading(false));
  }, []);

  const filtered = sources.filter(
      (i) =>
          !query ||
          i.title.toLowerCase().includes(query.toLowerCase()) ||
          i.content.toLowerCase().includes(query.toLowerCase())
  );

  // ── Upload handler ─────────────────────────────────────────
  async function handleUpload(file: File) {
    setUploadStatus("uploading");
    setUploadError(null);
    setUploadResult(null);

    try {
      const ext  = file.name.split(".").pop() ?? "txt";
      const path = `${uploadDomain}/${Date.now()}_${file.name}`;

      // Step 1 — Supabase Storage
      const { data: storageData, error: storageError } = await supabase.storage
          .from("knowledge-files")
          .upload(path, file, { contentType: file.type, upsert: false });

      if (storageError) throw new Error("Storage upload failed: " + storageError.message);

      setUploadStatus("processing");

      // Step 2 — n8n webhook: POST /process-knowledge-file
      const result = await n8nProcessKnowledgeFile({
        storage_path: storageData.path,
        file_name:    file.name,
        file_type:    ext,
        domain:       uploadDomain,
        uploaded_by:  user?.name ?? "senior",
      });

      setUploadResult(result);
      setUploadStatus("done");

      // Refresh sources list
      fetchKnowledgeBase().then(setSources).catch(console.error);
    } catch (err: any) {
      console.error("Upload error:", err);
      setUploadError(err.message ?? "Upload failed");
      setUploadStatus("error");
    }
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  }

  // ── Quiz generator ─────────────────────────────────────────
  async function generateQuiz() {
    setQuizLoading(true);
    setQuizItems([]);
    try {
      // n8n webhook: POST /generate-content { type: 'quiz', ... }
      const data = await n8nGenerateContent({
        type:       "quiz",
        difficulty: quizDifficulty,
        domain:     quizDomain,
        count:      5,
        intern_id:  internId,
      });
      setQuizItems(data.items as QuizItem[]);
    } catch (err) {
      console.error("n8n /generate-content (quiz) error:", err);
    } finally {
      setQuizLoading(false);
    }
  }

  // ── Flashcard generator ────────────────────────────────────
  async function generateFlashcards() {
    setFlashLoading(true);
    setFlashItems([]);
    try {
      // n8n webhook: POST /generate-content { type: 'flashcards', ... }
      const data = await n8nGenerateContent({
        type:       "flashcards",
        difficulty: flashDifficulty,
        count:      8,
        intern_id:  internId,
      });
      setFlashItems(data.items as FlashcardItem[]);
    } catch (err) {
      console.error("n8n /generate-content (flashcards) error:", err);
    } finally {
      setFlashLoading(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────
  return (
      <AppShell>
        <div className="max-w-[900px] mx-auto px-6 py-7 space-y-6">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="flex items-start justify-between">
            <div>
              <h1 className="text-[20px] font-medium text-white mb-1">Knowledge base</h1>
              <p className="text-[13px] text-[#9896b0]">
                {sources.length} sources ingested · AI-powered quizzes and flashcards
              </p>
            </div>
            <button
                onClick={() => { setTab("sources"); fileRef.current?.click(); }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12px] font-medium bg-white text-[#0a0a0c] hover:opacity-90 transition-opacity"
            >
              <Upload size={13} /> + Upload
            </button>
            <input ref={fileRef} type="file" className="hidden"
                   accept=".md,.txt,.sql,.json,.yaml,.yml,.csv"
                   onChange={onFileChange} />
          </motion.div>

          {/* Tabs */}
          <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}
                      className="flex gap-1 bg-white/[0.04] border border-white/[0.07] rounded-xl p-1 w-fit">
            {[
              { id: "sources",    label: "Sources",    icon: <BookOpen size={13} /> },
              { id: "quiz",       label: "Quiz",       icon: <Brain size={13} />    },
              { id: "flashcards", label: "Flashcards", icon: <Sparkles size={13} /> },
            ].map((t) => (
                <button key={t.id} onClick={() => setTab(t.id as Tab)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] transition-all ${
                            tab === t.id
                                ? "bg-[#111115] text-white font-medium border border-white/[0.08]"
                                : "text-[#9896b0] hover:text-white"
                        }`}>
                  {t.icon}{t.label}
                </button>
            ))}
          </motion.div>

          {/* ══ SOURCES TAB ══════════════════════════════════════ */}
          <AnimatePresence mode="wait">
            {tab === "sources" && (
                <motion.div key="sources" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }} className="space-y-4">

                  {/* Upload zone — visible to all, functional for all */}
                  <div
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={() => setDragOver(false)}
                      onDrop={onDrop}
                      onClick={() =>
                          uploadStatus === "idle" || uploadStatus === "error" || uploadStatus === "done"
                              ? fileRef.current?.click()
                              : undefined
                      }
                      className={`border border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
                          dragOver
                              ? "border-white/[0.3] bg-white/[0.04]"
                              : "border-white/[0.1] bg-[#111115] hover:border-white/[0.18] hover:bg-white/[0.02]"
                      }`}
                  >
                    {uploadStatus === "idle" || uploadStatus === "error" ? (
                        <>
                          <Upload size={22} className="text-[#4a4960] mx-auto mb-2.5" />
                          <p className="text-[13px] font-medium text-white mb-1">
                            {dragOver ? "Drop to upload" : "Drop a file or click to browse"}
                          </p>
                          <p className="text-[12px] text-[#4a4960] mb-4">
                            Supports .md, .txt, .sql, .json, .yaml, .csv — max 20 MB
                          </p>
                          <div className="flex items-center justify-center gap-2 flex-wrap">
                            <select
                                value={uploadDomain}
                                onChange={(e) => setUploadDomain(e.target.value)}
                                onClick={(e) => e.stopPropagation()}
                                className="h-8 px-2.5 rounded-lg bg-[#18181e] border border-white/[0.08] text-[12px] text-white focus:outline-none"
                            >
                              {DOMAINS.map((d) => (
                                  <option key={d.value} value={d.value}>{d.label}</option>
                              ))}
                            </select>
                            <span className="text-[11px] text-[#4a4960]">domain</span>
                          </div>
                          {uploadStatus === "error" && uploadError && (
                              <p className="mt-3 text-[12px] text-[#f06060] flex items-center justify-center gap-1">
                                <AlertCircle size={12} /> {uploadError}
                              </p>
                          )}
                        </>
                    ) : uploadStatus === "uploading" ? (
                        <div className="flex flex-col items-center gap-3 py-2">
                          <Loader2 size={22} className="text-[#7c6fff] animate-spin" />
                          <p className="text-[13px] text-[#9896b0]">Uploading to Supabase storage…</p>
                        </div>
                    ) : uploadStatus === "processing" ? (
                        <div className="flex flex-col items-center gap-3 py-2">
                          <div className="flex items-center gap-2">
                            <Loader2 size={18} className="text-[#7c6fff] animate-spin" />
                            <Sparkles size={16} className="text-[#f59e2a] animate-pulse" />
                          </div>
                          <p className="text-[13px] text-[#9896b0]">AI is extracting & indexing knowledge…</p>
                          <p className="text-[11px] text-[#4a4960]">n8n is processing your file</p>
                        </div>
                    ) : uploadStatus === "done" && uploadResult ? (
                        <div className="flex flex-col items-center gap-3 py-1">
                          <div className="w-10 h-10 rounded-full bg-[#EAF3DE] flex items-center justify-center">
                            <CheckCircle size={20} className="text-[#3B6D11]" />
                          </div>
                          <div>
                            <p className="text-[14px] font-medium text-white mb-1">{uploadResult.title}</p>
                            <div className="flex items-center justify-center gap-3 text-[11px] text-[#4a4960]">
                              <span>{uploadResult.word_count?.toLocaleString()} words</span>
                              <span>·</span>
                              <span>{uploadResult.tags?.slice(0, 3).join(", ")}</span>
                            </div>
                          </div>
                          <button
                              onClick={(e) => { e.stopPropagation(); setUploadStatus("idle"); setUploadResult(null); }}
                              className="flex items-center gap-1.5 text-[12px] text-[#4a4960] hover:text-[#9896b0] transition-colors"
                          >
                            <X size={12} /> Upload another
                          </button>
                        </div>
                    ) : null}
                  </div>

                  {/* Search */}
                  <div className="relative">
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4a4960]" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search knowledge base…"
                        className="w-full h-10 pl-9 pr-4 rounded-xl bg-[#111115] border border-white/[0.07] text-[13px] text-white placeholder:text-[#4a4960] focus:outline-none focus:border-white/[0.15] transition-colors"
                    />
                  </div>

                  {/* Source list */}
                  <div className="space-y-2">
                    {loading
                        ? Array(5).fill(null).map((_, i) => (
                            <div key={i} className="bg-[#111115] border border-white/[0.07] rounded-xl p-4 flex items-center gap-3 animate-pulse">
                              <div className="w-9 h-9 bg-white/[0.04] rounded-lg" />
                              <div className="flex-1 space-y-2">
                                <div className="h-4 bg-white/[0.04] rounded w-1/2" />
                                <div className="h-3 bg-white/[0.04] rounded w-1/3" />
                              </div>
                            </div>
                        ))
                        : filtered.map((item, i) => (
                            <motion.div
                                key={item.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.03 }}
                                className="bg-[#111115] border border-white/[0.07] rounded-xl overflow-hidden hover:border-white/[0.12] transition-colors"
                            >
                              <div
                                  className="p-4 flex items-center gap-3 cursor-pointer"
                                  onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                              >
                                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center flex-shrink-0 text-[#9896b0]">
                                  {fileIcon(item.tags)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13px] font-medium text-white mb-0.5 truncate">{item.title}</div>
                                  <div className="text-[11px] text-[#4a4960]">
                                    {domainLabel(item.domain)} · {item.tags?.slice(0, 3).join(", ")}
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459] mr-2">
                          Active
                        </span>
                                {expanded === item.id
                                    ? <ChevronUp size={14} className="text-[#4a4960]" />
                                    : <ChevronDown size={14} className="text-[#4a4960]" />}
                              </div>
                              {expanded === item.id && (
                                  <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: "auto" }}
                                      exit={{ opacity: 0, height: 0 }}
                                      className="px-4 pb-4 border-t border-white/[0.06] pt-3"
                                  >
                                    <p className="text-[12.5px] text-[#9896b0] leading-relaxed">{item.content}</p>
                                  </motion.div>
                              )}
                            </motion.div>
                        ))}
                  </div>
                </motion.div>
            )}

            {/* ══ QUIZ TAB ════════════════════════════════════════ */}
            {tab === "quiz" && (
                <motion.div key="quiz" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }} className="space-y-5">

                  {quizItems.length === 0 && !quizLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-6 space-y-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#EEEDFE] flex items-center justify-center">
                            <Brain size={20} className="text-[#534AB7]" />
                          </div>
                          <div>
                            <p className="text-[14px] font-medium text-white">Generate a quiz</p>
                            <p className="text-[12px] text-[#4a4960]">AI creates questions grounded in your knowledge base</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-1.5 block">Domain</label>
                            <select value={quizDomain} onChange={(e) => setQuizDomain(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-white/[0.15] transition-colors">
                              {DOMAINS.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-1.5 block">Difficulty</label>
                            <select value={quizDifficulty} onChange={(e) => setQuizDifficulty(e.target.value as Difficulty)}
                                    className="w-full h-9 px-3 rounded-lg bg-[#18181e] border border-white/[0.08] text-[13px] text-white focus:outline-none focus:border-white/[0.15] transition-colors">
                              <option value="easy">Easy</option>
                              <option value="medium">Medium</option>
                              <option value="hard">Hard</option>
                            </select>
                          </div>
                        </div>

                        <button onClick={generateQuiz}
                                className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                          <Sparkles size={14} /> Generate 5 questions
                        </button>
                      </div>
                  )}

                  {quizLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-10 flex flex-col items-center gap-4">
                        <div className="w-11 h-11 rounded-full bg-[#EEEDFE] flex items-center justify-center">
                          <Loader2 size={20} className="text-[#534AB7] animate-spin" />
                        </div>
                        <p className="text-[13px] text-[#9896b0]">Generating quiz from knowledge base…</p>
                      </div>
                  )}

                  {quizItems.length > 0 && !quizLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-5">
                        <QuizMode items={quizItems} onRetry={() => { setQuizItems([]); }} />
                      </div>
                  )}
                </motion.div>
            )}

            {/* ══ FLASHCARDS TAB ══════════════════════════════════ */}
            {tab === "flashcards" && (
                <motion.div key="flashcards" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }} className="space-y-5">

                  {flashItems.length === 0 && !flashLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-6 space-y-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#FAEEDA] flex items-center justify-center">
                            <Sparkles size={20} className="text-[#854F0B]" />
                          </div>
                          <div>
                            <p className="text-[14px] font-medium text-white">Study with flashcards</p>
                            <p className="text-[12px] text-[#4a4960]">AI generates front/back cards from your knowledge base</p>
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] font-medium uppercase tracking-wider text-[#4a4960] mb-1.5 block">Difficulty</label>
                          <div className="flex gap-2">
                            {(["easy","medium","hard"] as Difficulty[]).map((d) => (
                                <button key={d} onClick={() => setFlashDifficulty(d)}
                                        className={`flex-1 py-2 rounded-lg text-[12px] border transition-all capitalize ${
                                            flashDifficulty === d
                                                ? "bg-[#EEEDFE] text-[#534AB7] border-[#AFA9EC] font-medium"
                                                : "border-white/[0.08] text-[#9896b0] hover:text-white hover:border-white/[0.15]"
                                        }`}>{d}</button>
                            ))}
                          </div>
                        </div>

                        <button onClick={generateFlashcards}
                                className="w-full h-10 rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium flex items-center justify-center gap-2 hover:opacity-90 transition-opacity">
                          <Brain size={14} /> Generate 8 flashcards
                        </button>
                      </div>
                  )}

                  {flashLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-10 flex flex-col items-center gap-4">
                        <div className="w-11 h-11 rounded-full bg-[#FAEEDA] flex items-center justify-center">
                          <Loader2 size={20} className="text-[#854F0B] animate-spin" />
                        </div>
                        <p className="text-[13px] text-[#9896b0]">Generating flashcards from knowledge base…</p>
                      </div>
                  )}

                  {flashItems.length > 0 && !flashLoading && (
                      <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-5">
                        <FlashcardMode items={flashItems} onRetry={() => { setFlashItems([]); }} />
                      </div>
                  )}
                </motion.div>
            )}
          </AnimatePresence>

        </div>
      </AppShell>
  );
}