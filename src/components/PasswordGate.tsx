"use client";
import { useState } from "react";
import { ShieldAlert, KeyRound, ArrowRight, Eye, EyeOff, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SquashToggle } from "@/components/ui/SquashToggle";

interface PasswordGateProps {
  slug:       string;
  onUnlocked: (token: string, rememberDevice?: boolean) => void;
}

export function PasswordGate({ slug, onUnlocked }: PasswordGateProps) {
  const [password, setPassword]             = useState("");
  const [showPw, setShowPw]                 = useState(false);
  const [rememberDevice, setRememberDevice] = useState(true);
  const [error, setError]                   = useState("");
  const [loading, setLoading]               = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/pages/${slug}/verify`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Invalid password");
        return;
      }

      onUnlocked(data.token, rememberDevice);
    } catch {
      setError("Connection failed. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      id="workspace-shell"
      className="h-screen h-dvh max-h-dvh min-h-0 w-full max-w-full bg-transparent text-[var(--text-main)] flex flex-col items-center justify-center p-4 relative overflow-hidden overscroll-none transition-colors duration-200"
    >
      <div className="w-full max-w-[min(28rem,calc(100vw-2rem))] animate-fade-in relative z-10 min-h-0 min-w-0">
        <div className="glass-layer-2 rounded-2xl p-6 sm:p-8 text-center min-w-0 max-w-full max-h-[calc(100dvh-2rem)] overflow-y-auto overflow-x-hidden overscroll-contain">
          {/* Cyber Lock Icon */}
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent-primary)] border border-[var(--badge-border)] flex items-center justify-center mx-auto mb-4 shadow-md">
            <Lock size={24} className="text-white" />
          </div>

          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-main)]">Protected Space</h2>
          <p title={`/s/${slug}`} className="text-xs font-mono text-[var(--accent-indigo)] font-bold mt-2 mb-4 truncate max-w-full px-2">/s/{slug}</p>

          <p className="text-sm text-[var(--text-muted)] mb-6 font-medium">
            This space is encrypted with a security passphrase. Enter password to view notes and files.
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <label htmlFor="password-gate-input" className="sr-only">
                Workspace Passphrase
              </label>
              <input
                autoFocus
                id="password-gate-input"
                name="password"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password..."
                aria-label="Workspace password"
                className="glass-input w-full rounded-2xl px-4 py-3 pr-12 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] dark:placeholder-[var(--text-muted)] outline-none font-mono min-h-12"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer p-2 min-h-12 min-w-12 flex items-center justify-center rounded-xl transition-colors"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* Remember Unlock on this Device (Toggle Squash) */}
            <div className="flex items-center justify-between gap-3 text-xs text-[var(--text-muted)] select-none text-left px-1 min-h-12">
              <label htmlFor="remember-device-toggle" className="cursor-pointer font-medium">
                Remember unlock on this device
              </label>
              <SquashToggle
                id="remember-device-toggle"
                checked={rememberDevice}
                onChange={setRememberDevice}
                ariaLabel="Remember unlock on this device"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[var(--status-danger-bg)] border border-[var(--status-danger-border)] text-xs text-[var(--status-danger-text)] font-bold flex items-center gap-2 min-w-0 max-w-full text-left">
                <ShieldAlert size={16} className="shrink-0 text-[var(--status-danger-text)]" />
                <span className="min-w-0 break-words">{error}</span>
              </div>
            )}

            <Button
              type="submit"
              size="lg"
              variant="glow"
              loading={loading}
              icon={<KeyRound size={18} />}
              iconRight={<ArrowRight size={18} />}
              disabled={!password}
              className="w-full py-3 text-sm font-bold tracking-wide min-h-12 rounded-2xl"
            >
              Unlock Workspace
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
