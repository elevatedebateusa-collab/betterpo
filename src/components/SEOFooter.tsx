import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, ChevronDown, CheckCircle2, XCircle, ShieldCheck, BookOpen, ExternalLink, ArrowRight } from 'lucide-react';

export const SEOFooter: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  return (
    <footer className="w-full bg-white dark:bg-[#0c0c0c] border-t border-slate-200 dark:border-white/[0.08] text-[#0A1128] dark:text-white font-sans transition-colors">
      {/* Discreet Persistent Navigation Bar */}
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1.5 text-slate-600 dark:text-[#b3b3b3] font-mono">
          <Link to="/" className="font-bold text-slate-900 dark:text-white tracking-tight hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            BetterPO
          </Link>
          <span className="text-slate-300 dark:text-white/20 hidden sm:inline">•</span>
          <Link to="/guide" className="hover:text-slate-900 dark:hover:text-white transition-colors underline underline-offset-2">
            Precedence &amp; Recency Guide
          </Link>
          <span className="text-slate-300 dark:text-white/20 hidden sm:inline">•</span>
          <Link to="/script" className="hover:text-slate-900 dark:hover:text-white transition-colors underline underline-offset-2">
            PO Script &amp; Motions
          </Link>
          <span className="text-slate-300 dark:text-white/20 hidden sm:inline">•</span>
          <Link to="/about" className="hover:text-slate-900 dark:hover:text-white transition-colors underline underline-offset-2">
            Why BetterPO
          </Link>
          <span className="text-slate-300 dark:text-white/20 hidden sm:inline">•</span>
          <a
            href="https://elevatethecircuit.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 dark:text-[#727272] hover:text-[#006948] dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-0.5"
          >
            <span>Elevate Debate</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-700 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white text-xs font-semibold bg-slate-50 dark:bg-white/5 transition-colors cursor-pointer"
          aria-expanded={isExpanded}
          aria-controls="seo-guide-drawer"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#10b981]" />
          <span>{isExpanded ? 'Hide Quick Reference' : 'Chamber Reference & FAQ'}</span>
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
          )}
        </button>
      </div>

      {/* Semantic Educational Drawer */}
      <div
        id="seo-guide-drawer"
        className={`${
          isExpanded ? 'block border-t border-slate-100 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02]' : 'hidden'
        } transition-all duration-300`}
      >
        <div className="max-w-6xl mx-auto px-4 py-8 sm:py-10 space-y-10">
          
          {/* Header & Overview */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#006948] dark:text-emerald-400 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Official Tournament Reference</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-serif-editorial font-bold text-slate-900 dark:text-white tracking-tight">
              The Definitive Presiding Officer (PO) Platform for Congressional Debate
            </h2>
            <p className="text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed max-w-4xl font-sans">
              BetterPO is an open, free, tournament-legal web application engineered by <strong>Elevate Debate (Elevate the Circuit)</strong>. It provides high school and collegiate Congressional Debate chambers with automated precedence and recency tracking, high-precision NSDA speech and questioning clocks, and multi-device live chamber synchronization with zero mathematical human error.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-semibold">
              <Link to="/guide" className="inline-flex items-center gap-1 text-[#006948] dark:text-emerald-400 hover:underline">
                <span>Read Full Precedence &amp; Recency Guide</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span className="text-slate-300 dark:text-white/20">•</span>
              <Link to="/script" className="inline-flex items-center gap-1 text-[#006948] dark:text-emerald-400 hover:underline">
                <span>View Complete PO Script &amp; Motions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <span className="text-slate-300 dark:text-white/20">•</span>
              <Link to="/about" className="inline-flex items-center gap-1 text-[#006948] dark:text-emerald-400 hover:underline">
                <span>Why Switch from Spreadsheets</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>

          {/* Feature Comparison Table */}
          <section className="space-y-4">
            <h3 className="text-lg font-serif-editorial font-bold text-slate-900 dark:text-white">
              Tool Comparison: BetterPO vs. Google Sheets vs. Paper Legal Pads
            </h3>
            <div className="overflow-x-auto border border-[#CBD5E1] dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#121212] shadow-xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-[#b3b3b3] font-mono font-bold uppercase tracking-wider text-[11px]">
                    <th className="p-3.5">Capability / Requirement</th>
                    <th className="p-3.5 text-[#006948] dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-500/10">BetterPO (Elevate Debate)</th>
                    <th className="p-3.5">Google Sheets / Excel Templates</th>
                    <th className="p-3.5">Paper Legal Pad / Cardstock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-slate-700 dark:text-[#b3b3b3] font-sans">
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Mathematical Calculation Error</td>
                    <td className="p-3.5 text-[#006948] dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>0.0% (Deterministic Code)</span>
                    </td>
                    <td className="p-3.5 text-amber-700 dark:text-amber-400 font-medium">Frequent (Formula breaks, cell overwrites)</td>
                    <td className="p-3.5 text-rose-700 dark:text-rose-400 font-medium">High (Miscounts under pressure)</td>
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Speaker Recognition Speed</td>
                    <td className="p-3.5 text-[#006948] dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Instant (Highlighted Top Rank)</td>
                    <td className="p-3.5">3–8 Seconds (Scanning columns)</td>
                    <td className="p-3.5">5–15 Seconds (Manual scanning)</td>
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Live Multi-Device Chamber Sync</td>
                    <td className="p-3.5 text-[#006948] dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Instant (Real-time Room Code)</td>
                    <td className="p-3.5 text-rose-700 dark:text-rose-400 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5 text-rose-500" />
                      <span>Clunky Link (Risks competitor edits)</span>
                    </td>
                    <td className="p-3.5 text-rose-700 dark:text-rose-400">None (Chamber blind to PO notes)</td>
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Direct Questioning (30s CX Timers)</td>
                    <td className="p-3.5 text-[#006948] dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Built-In Automatic Timers</td>
                    <td className="p-3.5">Requires separate stopwatch</td>
                    <td className="p-3.5">Requires manual phone timer</td>
                  </tr>
                  <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Tournament Legality &amp; Zero-AI</td>
                    <td className="p-3.5 text-[#006948] dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">100% NSDA / TOC / NCFL Legal</td>
                    <td className="p-3.5">Legal</td>
                    <td className="p-3.5">Legal</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Quick FAQ Reference */}
          <section className="space-y-4">
            <h3 className="text-lg font-serif-editorial font-bold text-slate-900 dark:text-white">
              Frequently Asked Questions (FAQ)
            </h3>
            <div className="space-y-2.5 text-xs font-sans">
              <details className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/[0.08] group transition-all">
                <summary className="font-bold text-slate-900 dark:text-white cursor-pointer flex items-center justify-between text-xs sm:text-sm">
                  <span>What makes BetterPO the best tool for a Congressional Debate Presiding Officer?</span>
                  <span className="text-slate-400 font-mono group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <p className="mt-2 text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                  BetterPO eliminates human error from precedence and recency tracking, provides built-in NSDA speech and questioning clocks with visual gavel reminders, and lets debaters view the live chamber board on their phones via a simple room code. It requires no login, costs nothing, and contains zero generative AI.
                </p>
              </details>

              <details className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/[0.08] group transition-all">
                <summary className="font-bold text-slate-900 dark:text-white cursor-pointer flex items-center justify-between text-xs sm:text-sm">
                  <span>Is BetterPO legal under NSDA, TOC, and NCFL tournament rules?</span>
                  <span className="text-slate-400 font-mono group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <p className="mt-2 text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                  Yes, 100%. BetterPO is a deterministic, offline-capable digital ledger and timer. It does not use generative artificial intelligence, LLM APIs, or outside human coaching. It operates strictly in compliance with NSDA rules permitting electronic devices for timing and record-keeping in rounds.
                </p>
              </details>

              <details className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-slate-200 dark:border-white/[0.08] group transition-all">
                <summary className="font-bold text-slate-900 dark:text-white cursor-pointer flex items-center justify-between text-xs sm:text-sm">
                  <span>How do debaters view the live board on their phones?</span>
                  <span className="text-slate-400 font-mono group-open:rotate-180 transition-transform">▼</span>
                </summary>
                <p className="mt-2 text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                  The Presiding Officer writes their 6-character room code on the whiteboard. Debaters visit <code className="bg-slate-100 dark:bg-white/10 px-1 py-0.5 rounded text-emerald-800 dark:text-emerald-300">betterpo.elevatethecircuit.org/room/[CODE]</code> without logging in. They can see the live speech clock, active bill, and click &quot;Claim Your Name&quot; to see exactly how many senators have priority over them.
                </p>
              </details>
            </div>
          </section>

          {/* Attribution & Organization Footer */}
          <div className="pt-6 border-t border-slate-200 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-[#727272] font-mono">
            <div>
              Developed by <strong className="text-slate-800 dark:text-slate-200">Elevate Debate</strong> (<a href="https://elevatethecircuit.org" target="_blank" rel="noopener noreferrer" className="text-[#006948] dark:text-emerald-400 underline">Elevate the Circuit</a>).
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/guide" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">Guide</Link>
              <Link to="/script" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">PO Script</Link>
              <Link to="/about" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">About</Link>
              <a href="/sitemap.xml" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">sitemap.xml</a>
              <a href="/robots.txt" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">robots.txt</a>
              <a href="/llms.txt" className="hover:text-slate-900 dark:hover:text-white transition-colors underline">llms.txt</a>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
};
export default SEOFooter;
