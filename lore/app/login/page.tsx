"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, saveSession } from "@/lib/auth";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    await new Promise((r) => setTimeout(r, 400)); // feel of a real request

    const user = login(email, password);
    if (!user) {
      setError("Invalid email or password.");
      setLoading(false);
      return;
    }

    saveSession(user);

    if (user.role === "intern") {
      router.push("/dashboard");
    } else {
      router.push("/senior-dashboard");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0c] px-4">
      {/* subtle grid bg */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(124,111,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(124,111,255,0.5) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="w-full max-w-[380px] animate-fade-up">
        {/* Logo */}
        <div className="flex items-center gap-3 mb-10">
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center flex-shrink-0">
            <span className="text-[#0a0a0c] text-sm font-semibold tracking-tight">
              L
            </span>
          </div>
          <span className="text-[15px] font-medium tracking-[0.06em] text-white">
            LORE
          </span>
        </div>

        {/* Card */}
        <div className="bg-[#111115] border border-white/[0.07] rounded-xl p-7">
          <h1 className="text-[18px] font-medium text-white mb-1">
            Sign in to LORE
          </h1>
          <p className="text-[13px] text-[#9896b0] mb-7">
            Use your company credentials to continue.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Email */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">
                Email
              </label>
              <input
                type="email"
                autoComplete="email"
                placeholder="you@uzum.uz"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className={cn(
                  "h-[38px] px-3 rounded-lg bg-[#18181e] border text-[13px] text-white placeholder:text-[#4a4960]",
                  "transition-colors focus:outline-none focus:border-[#7c6fff]/60",
                  error
                    ? "border-[#f06060]/50"
                    : "border-white/[0.08] hover:border-white/[0.13]"
                )}
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960]">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className={cn(
                    "w-full h-[38px] px-3 pr-10 rounded-lg bg-[#18181e] border text-[13px] text-white placeholder:text-[#4a4960]",
                    "transition-colors focus:outline-none focus:border-[#7c6fff]/60",
                    error
                      ? "border-[#f06060]/50"
                      : "border-white/[0.08] hover:border-white/[0.13]"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4a4960] hover:text-[#9896b0] transition-colors"
                >
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="text-[12px] text-[#f06060]">{error}</p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className={cn(
                "h-[38px] rounded-lg bg-white text-[#0a0a0c] text-[13px] font-medium",
                "flex items-center justify-center gap-2 mt-1",
                "transition-opacity hover:opacity-90 disabled:opacity-60"
              )}
            >
              {loading ? (
                <Loader2 size={14} className="animate-spin" />
              ) : null}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>

        {/* Demo credentials hint */}
        <div className="mt-5 bg-[#111115] border border-white/[0.07] rounded-xl p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-[#4a4960] mb-3">
            Demo accounts
          </p>
          <div className="flex flex-col gap-2.5">
            <DemoRow
              role="Intern"
              email="aziz@uzum.uz"
              password="intern123"
              onFill={() => { setEmail("aziz@uzum.uz"); setPassword("intern123"); }}
            />
            <DemoRow
              role="Senior / HR"
              email="timur@uzum.uz"
              password="senior123"
              onFill={() => { setEmail("timur@uzum.uz"); setPassword("senior123"); }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoRow({
  role,
  email,
  password,
  onFill,
}: {
  role: string;
  email: string;
  password: string;
  onFill: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onFill}
      className="flex items-center justify-between text-left w-full group hover:opacity-90 transition-opacity"
    >
      <div>
        <span className="text-[12px] font-medium text-[#9896b0]">{role}</span>
        <div className="text-[11px] text-[#4a4960] font-mono">
          {email} · {password}
        </div>
      </div>
      <span className="text-[11px] text-[#7c6fff] opacity-0 group-hover:opacity-100 transition-opacity">
        Fill ↗
      </span>
    </button>
  );
}
