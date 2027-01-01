"use client";
import { useState } from "react";
import { KeyRound, Lock, Unlock, Eye, EyeOff } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { showToast } from "@/components/ui/Toast";

interface PasswordModalProps {
  open:        boolean;
  onClose:     () => void;
  slug:        string;
  isProtected: boolean;
  token:       string | null;
  onSuccess:   (newProtected: boolean, newToken?: string) => void;
}

export function PasswordModal({ open, onClose, slug, isProtected, token, onSuccess }: PasswordModalProps) {
  const [password,  setPassword]  = useState("");
  const [confirm,   setConfirm]   = useState("");
  const [showPw,    setShowPw]    = useState(false);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");

  function reset() { setPassword(""); setConfirm(""); setError(""); setShowPw(false); }

  function handleClose() {
    if (loading) return;
    reset();
    onClose();
  }

  async function handleSet(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (password.length < 6) { setError("Password must be at least 6 characters"); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }

    setLoading(true);
    try {
      const res = await fetch(`/api/pages/${slug}/password`, {
        method:  "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error ?? "Failed"); return; }

      // Issue an active session token for the newly configured passphrase
      const verifyRes = await fetch(`/api/pages/${slug}/verify`, {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ password }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !verifyData?.token) {
        showToast("Password saved; re-enter passphrase to unlock", "info");
        onSuccess(true);
        reset();
        onClose();
        return;
      }

      showToast("Password set successfully", "success");
      onSuccess(true, verifyData.token);
      reset(); onClose();
    } catch { setError("Connection error"); }
    finally { setLoading(false); }
  }

  async function handleRemove() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/pages/${slug}/password`, {
        method:  "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ password: null }),
      });
      if (!res.ok) { setError("Failed to remove password"); return; }
      showToast("Password removed", "info");
      onSuccess(false);
      reset(); onClose();
    } catch { setError("Connection error"); }
    finally { setLoading(false); }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isProtected ? "Change Password" : "Set Password"}
      maxWidth="max-w-sm sm:max-w-md"
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 w-full">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={loading}
            onClick={handleClose}
            className="font-bold w-full sm:w-auto"
          >
            Cancel
          </Button>
          {isProtected && (
            <Button
              type="button"
              size="md"
              variant="danger"
              icon={<Unlock size={16} />}
              loading={loading}
              onClick={handleRemove}
              className="font-bold w-full sm:w-auto"
            >
              Remove Password
            </Button>
          )}
          <Button
            type="submit"
            form="password-modal-form"
            size="md"
            variant="primary"
            icon={<KeyRound size={16} />}
            loading={loading}
            className="font-bold w-full sm:w-auto"
          >
            {isProtected ? "Update Password" : "Set Password"}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 pt-2 min-w-0 max-w-full overflow-x-hidden">
        {isProtected && (
          <div className="p-3 rounded-xl bg-[var(--badge-bg)] border border-[var(--badge-border)] flex items-center gap-2 min-w-0 max-w-full">
            <Lock size={16} className="text-[var(--accent-indigo)] shrink-0" />
            <span className="text-xs font-bold text-[var(--badge-text)] min-w-0 break-words">
              This space is currently password-protected.
            </span>
          </div>
        )}

        <form id="password-modal-form" onSubmit={handleSet} className="space-y-4 min-w-0 max-w-full">
          <div>
            <label htmlFor="new-password-input" className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2 font-mono">
              New Password
            </label>
            <div className="relative">
              <input
                autoFocus
                id="new-password-input"
                name="newPassword"
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="glass-input w-full rounded-xl px-4 py-2 pr-12 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] dark:placeholder-[var(--text-muted)] outline-none font-mono font-bold min-h-11 sm:min-h-10"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] transition-colors cursor-pointer p-2 rounded-lg min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="confirm-password-input" className="block text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2 font-mono">
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirm-password-input"
                name="confirmPassword"
                type={showPw ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="glass-input w-full rounded-xl px-4 py-2 pr-12 text-sm text-[var(--text-main)] placeholder-[var(--text-subtle)] dark:placeholder-[var(--text-muted)] outline-none font-mono font-bold min-h-11 sm:min-h-10"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                aria-label={showPw ? "Hide password" : "Show password"}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] transition-colors cursor-pointer p-2 rounded-lg min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center"
              >
                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-bold text-[var(--status-danger-text)] flex items-center gap-2 pt-1 break-words min-w-0 max-w-full">
              {error}
            </p>
          )}
        </form>
      </div>
    </Modal>
  );
}
