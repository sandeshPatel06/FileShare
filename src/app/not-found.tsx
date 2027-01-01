import Link from "next/link";
import { Share2, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col items-center justify-center p-4">
      <div className="glass-layer-2 relative text-center animate-fade-in rounded-2xl p-8 max-w-md w-full">
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-primary)] flex items-center justify-center shadow-md">
            <Share2 size={28} className="text-white" />
          </div>
        </div>

        <h1 className="text-4xl font-extrabold text-[var(--text-main)] mb-2">404</h1>
        <p className="text-xl text-[var(--text-muted)] mb-2 font-medium">This space doesn&apos;t exist</p>
        <p className="text-sm text-[var(--text-subtle)] dark:text-[var(--text-muted)] mb-8 font-medium">The slug may have been renamed or never created.</p>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-2 min-h-12 rounded-xl
            bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white text-sm font-bold
            transition-all duration-200 shadow-md active:scale-[0.97]"
        >
          <ArrowLeft size={16} />
          Create your own space
        </Link>
      </div>
    </div>
  );
}
