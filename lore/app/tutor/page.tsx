"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { saveMessage, fetchMessages } from "@/lib/tutor";
import { n8nAskTutor } from "@/lib/n8n";
import { useUser } from "@/hooks/useUser";
import type { TutorMessage } from "@/types";
import { Bot, ArrowUp, FileText, Sparkles, ExternalLink } from "lucide-react";

const SESSION_ID = (): string => {
  if (typeof window === "undefined") return "s1";
  let s = sessionStorage.getItem("lore_session");
  if (!s) {
    s = `session-${Date.now()}`;
    sessionStorage.setItem("lore_session", s);
  }
  return s;
};

const SUGGESTED = [
  "What caused the BNPL deadlock?",
  "How does the payment flow work end to end?",
  "Explain circuit breakers with Uzum examples",
  "How do we handle idempotency in payments?",
];

export default function TutorPage() {
  const { user } = useUser();
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [sources, setSources]   = useState<string[]>([]);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const sessionId  = useRef(SESSION_ID());
  const internId   = user?.id ?? "00000000-0000-0000-0000-000000000002";

  // Load previous messages from Supabase on mount
  useEffect(() => {
    if (!user) return;
    fetchMessages(internId, sessionId.current)
      .then(setMessages)
      .catch(console.error);
  }, [user]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function send(text?: string) {
    const content = (text ?? input).trim();
    if (!content || loading) return;

    const userMsg: TutorMessage = {
      id: Date.now().toString(),
      intern_id: internId,
      session_id: sessionId.current,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    setSources([]);

    // Persist user message to Supabase
    saveMessage({
      intern_id:  internId,
      session_id: sessionId.current,
      role:       "user",
      content,
    }).catch(console.error);

    try {
      // ── n8n webhook: POST /ask-tutor ──────────────────────
      const history = messages.slice(-10).map((m) => ({
        role:    m.role as "user" | "assistant",
        content: m.content,
      }));

      const data = await n8nAskTutor({
        intern_id:  internId,
        question:   content,
        session_id: sessionId.current,
        history,
      });

      const aiMsg: TutorMessage = {
        id:         Date.now().toString() + "_ai",
        intern_id:  internId,
        session_id: sessionId.current,
        role:       "assistant",
        content:    data.answer,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      setSources(data.sources ?? []);

      // Persist assistant reply to Supabase
      saveMessage({
        intern_id:  internId,
        session_id: sessionId.current,
        role:       "assistant",
        content:    data.answer,
      }).catch(console.error);
    } catch (err) {
      console.error("n8n /ask-tutor error:", err);
      const errMsg: TutorMessage = {
        id:         Date.now().toString() + "_err",
        intern_id:  internId,
        session_id: sessionId.current,
        role:       "assistant",
        content:    "I'm having trouble connecting right now. Please check that the n8n webhook is active and try again.",
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  const initials =
    user?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2) ?? "AN";

  return (
    <AppShell requiredRole="intern">
      <div className="flex flex-col h-full max-w-[760px] mx-auto px-6">

        {/* Header */}
        <div className="py-5 border-b border-white/[0.07] flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-[18px] font-medium text-white mb-0.5">AI Tutor</h1>
            <p className="text-[12px] text-[#4a4960]">
              Strictly grounded in Uzum&apos;s engineering documentation
            </p>
          </div>
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#EAF3DE] text-[#3B6D11] border border-[#97C459]">
            <FileText size={11} /> Knowledge base active
          </span>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-6 space-y-5">

          {/* Empty state */}
          {messages.length === 0 && !loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full gap-5 text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#EEEDFE] flex items-center justify-center">
                <Bot size={22} className="text-[#534AB7]" />
              </div>
              <div>
                <p className="text-[15px] font-medium text-white mb-1.5">
                  Ask me anything about Uzum&apos;s systems
                </p>
                <p className="text-[13px] text-[#4a4960]">
                  I&apos;m grounded in the knowledge base — deadlocks, Kafka, payments, and more.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {SUGGESTED.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="px-3 py-1.5 rounded-full text-[12px] border border-white/[0.08] text-[#9896b0] hover:text-white hover:border-white/[0.18] transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Messages list */}
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
              >
                {/* Avatar */}
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-medium ${
                    msg.role === "user"
                      ? "bg-[#534AB7] text-white"
                      : "bg-white/[0.06] border border-white/[0.1] text-[#9896b0]"
                  }`}
                >
                  {msg.role === "user" ? initials : <Bot size={14} />}
                </div>

                {/* Bubble */}
                <div
                  className={`max-w-[78%] px-4 py-3 rounded-2xl text-[13px] leading-relaxed ${
                    msg.role === "user"
                      ? "bg-[#534AB7] text-white rounded-tr-sm"
                      : "bg-[#111115] border border-white/[0.07] text-[#d0cfe8] rounded-tl-sm"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex gap-3"
            >
              <div className="w-7 h-7 rounded-full flex items-center justify-center bg-white/[0.06] border border-white/[0.1] text-[#9896b0]">
                <Bot size={14} />
              </div>
              <div className="bg-[#111115] border border-white/[0.07] rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2">
                <Sparkles size={13} className="text-[#7c6fff] animate-pulse" />
                <span className="text-[12px] text-[#4a4960]">Thinking…</span>
              </div>
            </motion.div>
          )}

          {/* Sources citation */}
          {sources.length > 0 && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 flex-wrap pl-10"
            >
              <span className="text-[11px] text-[#4a4960]">Sources:</span>
              {sources.map((src) => (
                <span
                  key={src}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] bg-[#EEEDFE] text-[#534AB7] border border-[#AFA9EC]"
                >
                  <FileText size={10} />
                  {src}
                </span>
              ))}
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="py-4 border-t border-white/[0.07] flex gap-3 flex-shrink-0">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            placeholder="Ask anything about Uzum's systems, incidents, or architecture… (Enter to send)"
            className="flex-1 px-4 py-3 rounded-xl bg-[#111115] border border-white/[0.07] text-[13px] text-white placeholder:text-[#4a4960] focus:outline-none focus:border-white/[0.15] resize-none leading-relaxed transition-colors"
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || loading}
            className="w-10 h-10 mt-auto rounded-xl bg-white text-[#0a0a0c] flex items-center justify-center disabled:opacity-30 hover:opacity-90 transition-opacity"
          >
            <ArrowUp size={16} />
          </button>
        </div>

      </div>
    </AppShell>
  );
}
