import Link from "next/link";
import { ArrowLeft, LogIn, Sparkles } from "lucide-react";
import KaamSetuApp from "@/components/KaamSetuApp";

export default function DemoPage() {
  return (
    <div>
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white border-b border-slate-700/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-full shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Demo
            </span>
            <p className="text-xs sm:text-sm text-slate-200 leading-snug flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 hidden sm:inline" />
              <span>
                Explore <strong className="text-white">Customer</strong> &amp;{" "}
                <strong className="text-white">Technician</strong> portals in one view
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <Link
              href="/"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Portfolio
            </Link>
            <Link
              href="/auth"
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white shadow-xs transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In / Register
            </Link>
          </div>
        </div>
      </div>
      <KaamSetuApp />
    </div>
  );
}
