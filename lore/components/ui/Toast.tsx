"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToastProps {
  message: string;
  xp?: number;
  visible: boolean;
  onHide: () => void;
}

export default function Toast({ message, xp, visible, onHide }: ToastProps) {
  useEffect(() => {
    if (visible) {
      const t = setTimeout(onHide, 3000);
      return () => clearTimeout(t);
    }
  }, [visible, onHide]);

  return (
    <div
      className={cn(
        "fixed top-4 left-1/2 z-50 flex items-center gap-2.5",
        "bg-[#111115] border border-white/[0.12] rounded-xl px-4 py-2.5 shadow-lg",
        "text-[13px] font-medium text-white whitespace-nowrap",
        "transition-all duration-300",
        visible
          ? "opacity-100 -translate-x-1/2 translate-y-0"
          : "opacity-0 -translate-x-1/2 -translate-y-3 pointer-events-none"
      )}
    >
      <Sparkles size={14} className="text-[#f59e2a]" />
      {xp && (
        <span className="font-mono text-[#7c6fff] font-semibold">
          +{xp} XP
        </span>
      )}
      <span className="text-[#9896b0]">{message}</span>
    </div>
  );
}

// hook
export function useToast() {
  const [state, setState] = useState<{ message: string; xp?: number; visible: boolean }>({
    message: "",
    visible: false,
  });

  function show(message: string, xp?: number) {
    setState({ message, xp, visible: true });
  }

  function hide() {
    setState((s) => ({ ...s, visible: false }));
  }

  return { toast: state, show, hide };
}
