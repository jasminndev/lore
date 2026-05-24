import { cn } from "@/lib/utils";

type Variant = "purple" | "green" | "amber" | "red" | "blue" | "gray";

const VARIANTS: Record<Variant, string> = {
  purple: "bg-[#EEEDFE] text-[#534AB7] border-[#AFA9EC]",
  green:  "bg-[#EAF3DE] text-[#3B6D11] border-[#97C459]",
  amber:  "bg-[#FAEEDA] text-[#854F0B] border-[#EF9F27]",
  red:    "bg-[#FCEBEB] text-[#A32D2D] border-[#F09595]",
  blue:   "bg-[#E6F1FB] text-[#185FA5] border-[#85B7EB]",
  gray:   "bg-white/[0.06] text-[#9896b0] border-white/[0.1]",
};

interface Props {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}

export default function Badge({ children, variant = "gray", className }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap",
        VARIANTS[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
