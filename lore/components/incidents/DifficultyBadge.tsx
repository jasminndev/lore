import type { Difficulty } from "@/types";
import { DIFFICULTY_CONFIG } from "@/lib/utils";
import { CheckCircle, AlertCircle, Flame, Skull } from "lucide-react";

const ICONS = {
  easy:   CheckCircle,
  medium: AlertCircle,
  hard:   Flame,
  expert: Skull,
};

interface Props {
  difficulty: Difficulty;
  size?: "sm" | "md";
}

export default function DifficultyBadge({ difficulty, size = "md" }: Props) {
    const cfg = DIFFICULTY_CONFIG[difficulty] ?? {
        bg: "#e5e7eb",
        color: "#111",
        border: "#ccc",
        label: "unknown",
    };

    const Icon = ICONS[difficulty] ?? AlertCircle;

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full font-medium border whitespace-nowrap"
      style={{
        background: cfg.bg,
        color: cfg.color,
        borderColor: cfg.border,
        fontSize: size === "sm" ? "10px" : "11px",
        padding: size === "sm" ? "2px 7px" : "3px 9px",
      }}
    >
      <Icon size={size === "sm" ? 10 : 12} />
      {cfg.label}
    </span>
  );
}
