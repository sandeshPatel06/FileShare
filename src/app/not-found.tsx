import Link from "next/link";
import { Share2, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col items-center justify-center p-4">
      <div className="glass-layer-2 relative text-center animate-fade-in rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-primary)] flex items-center justify-center shadow-md">
            <Share2 size={28} className="text-white" aria-hidden="true" />
          </div>
        </div>

        <h1 className="text-4xl font-extrabold text-[var(--text-main)] mb-2">404</h1>
        <p className="text-xl text-[var(--text-muted)] mb-2 font-medium">This space doesn&apos;t exist</p>
        <p className="text-sm text-[var(--text-subtle)] dark:text-[var(--text-muted)] mb-8 font-medium">This workspace link may have been changed or never existed.</p>

        <div className="flex flex-col gap-3 items-center">
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-2 min-h-12 rounded-xl
              bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white text-sm font-bold
              transition-all duration-200 shadow-md active:scale-[0.97]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Create your own space
          </Link>
          <div className="flex items-center gap-4 text-xs text-[var(--text-muted)] pt-2">
            <Link href="/guide" className="hover:text-[var(--text-main)] hover:underline">User Guide</Link>
            <span aria-hidden="true">·</span>
            <Link href="/resources" className="hover:text-[var(--text-main)] hover:underline">Resources</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
