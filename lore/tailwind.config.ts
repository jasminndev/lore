import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      colors: {
        bg: {
          DEFAULT: "#0a0a0c",
          surface: "#111115",
          elevated: "#18181e",
          border: "rgba(255,255,255,0.07)",
          "border-hover": "rgba(255,255,255,0.13)",
        },
        accent: {
          DEFAULT: "#7c6fff",
          dim: "rgba(124,111,255,0.12)",
          hover: "#6a5eee",
        },
        lore: {
          text: "#f0efff",
          muted: "#9896b0",
          faint: "#4a4960",
          green: "#2dd4a0",
          "green-dim": "rgba(45,212,160,0.12)",
          amber: "#f59e2a",
          "amber-dim": "rgba(245,158,42,0.12)",
          red: "#f06060",
          "red-dim": "rgba(240,96,96,0.12)",
          blue: "#60a5fa",
          "blue-dim": "rgba(96,165,250,0.10)",
          purple: "#534AB7",
          "purple-dim": "#EEEDFE",
        },
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "12px",
        xl: "16px",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
        "toast-in": {
          "0%": { opacity: "0", transform: "translateY(-12px) translateX(-50%)" },
          "100%": { opacity: "1", transform: "translateY(0) translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "xp-fill": {
          "0%": { width: "var(--from)" },
          "100%": { width: "var(--to)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.3s ease both",
        "fade-in": "fade-in 0.2s ease both",
        "toast-in": "toast-in 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
        shimmer: "shimmer 2s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
