import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ContentNavbar } from '../components/ContentNavbar';
import { SEOFooter } from '../components/SEOFooter';
import { ShieldCheck, ArrowRight, CheckCircle2, AlertTriangle, BookOpen, Clock, Users, Award, ChevronRight } from 'lucide-react';

export const GuidePage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#fcfbf7] dark:bg-[#0a0a0a] text-slate-900 dark:text-white font-sans flex flex-col justify-between selection:bg-[#68dba9]/30 selection:text-[#002114] transition-colors">
      <ContentNavbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="text-xs font-mono text-slate-500 dark:text-[#727272] flex items-center gap-1.5">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">BetterPO</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>Guides</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-white font-bold">Precedence &amp; Recency</span>
        </nav>

        {/* Hero Section */}
        <header className="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
            <BookOpen className="w-3.5 h-3.5 text-[#10b981]" />
            <span>Official Congressional Debate Rulebook &amp; Mechanics</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
            How to Track Precedence and Recency in Congressional Debate
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed font-sans max-w-3xl">
            A comprehensive, tournament-tested guide to National Speech &amp; Debate Association (NSDA) parliamentary procedure. Learn how presiding officers calculate speaking order, resolve ties fairly, manage direct questioning, and prevent chamber disputes.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-500 dark:text-[#727272]">
            <span>Published by Elevate Debate</span>
            <span>•</span>
            <span>Updated for 2026 NSDA / TOC Rules</span>
            <span>•</span>
            <span>12 min read</span>
          </div>
        </header>

        {/* Section 1: The Golden Rule */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              1
            </span>
            <span>The Foundation: Precedence vs. Recency</span>
          </h2>

          <p className="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
            In Congressional Debate, the Presiding Officer (PO) must never call speakers arbitrarily, by hand-speed, or based on eye contact. Instead, speaking priority is governed strictly by two principles: <strong>Precedence</strong> and <strong>Recency</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>Principle 1: Precedence</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Fewest Speeches Given</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                The senator who has spoken the <strong>fewest total times</strong> in the current session always has priority over someone who has spoken more. A senator with 0 speeches always speaks before someone with 1 speech; a senator with 1 speech always speaks before someone with 2.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5 shadow-xs">
              <div className="flex items-center gap-2 text-sky-700 dark:text-sky-400 font-mono text-xs font-bold uppercase tracking-wider">
                <Clock className="w-4 h-4" />
                <span>Principle 2: Recency</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Longest Time Since Last Speech</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                When two or more standing senators have the <strong>exact same precedence</strong> (e.g., both have given 1 speech), the tie is broken by recency: the PO recognizes whoever spoke <em>least recently</em> (longest ago in round order).
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: Step-by-Step Priority Algorithm */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              2
            </span>
            <span>Step-by-Step Priority Resolution Algorithm</span>
          </h2>

          <p className="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
            Every time the Presiding Officer calls for speeches on the floor, follow this deterministic four-step hierarchy:
          </p>

          <ol className="space-y-3 pt-2">
            <li className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-md bg-slate-100 dark:bg-white/10 font-mono font-bold text-xs flex items-center justify-center text-slate-700 dark:text-white">
                1
              </span>
              <div>
                <strong className="text-sm font-bold text-slate-900 dark:text-white block">Filter by Active Standing Floor</strong>
                <p className="text-xs text-slate-600 dark:text-[#b3b3b3] mt-0.5">
                  Only senators physically standing when the PO calls for speeches are eligible. Never grant priority to sitting debaters.
                </p>
              </div>
            </li>

            <li className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-md bg-slate-100 dark:bg-white/10 font-mono font-bold text-xs flex items-center justify-center text-slate-700 dark:text-white">
                2
              </span>
              <div>
                <strong className="text-sm font-bold text-slate-900 dark:text-white block">Evaluate Precedence (Speech Count)</strong>
                <p className="text-xs text-slate-600 dark:text-[#b3b3b3] mt-0.5">
                  Identify the lowest speech count among standing senators. If exactly one standing senator has that lowest count, they win the floor immediately.
                </p>
              </div>
            </li>

            <li className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-md bg-slate-100 dark:bg-white/10 font-mono font-bold text-xs flex items-center justify-center text-slate-700 dark:text-white">
                3
              </span>
              <div>
                <strong className="text-sm font-bold text-slate-900 dark:text-white block">Evaluate Recency (Chronological Order)</strong>
                <p className="text-xs text-slate-600 dark:text-[#b3b3b3] mt-0.5">
                  If multiple standing senators tie for fewest speeches and all have spoken previously, recognize the senator whose most recent speech occurred earliest in the session log.
                </p>
              </div>
            </li>

            <li className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] flex items-start gap-3">
              <span className="shrink-0 w-6 h-6 rounded-md bg-slate-100 dark:bg-white/10 font-mono font-bold text-xs flex items-center justify-center text-slate-700 dark:text-white">
                4
              </span>
              <div>
                <strong className="text-sm font-bold text-slate-900 dark:text-white block">Break Zero-Speech Ties with Initial Recency</strong>
                <p className="text-xs text-slate-600 dark:text-[#b3b3b3] mt-0.5">
                  If two standing senators have zero speeches, recency cannot be derived from speeches. Instead, the tie is broken using the tournament’s official initial randomized recency draw (from Tabroom or SpeechWire).
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* Section 3: Critical Edge Cases */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              3
            </span>
            <span>Critical Edge Cases &amp; Common Tournament Traps</span>
          </h2>

          <div className="space-y-3.5">
            <article className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Direct Questioning (DQ) vs. Speech Precedence</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                <strong>Crucial Rule:</strong> Asking a cross-examination question does <em>not</em> count as a speech and must never alter a senator’s speech precedence or recency. Questioning priority is tracked in a completely separate queue known as <em>Questioning Recency</em>. BetterPO maintains two independent deterministic ledgers automatically.
              </p>
            </article>

            <article className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-sky-500" />
                <span>Amendment Speeches</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                When debate moves to an amendment, speeches given on that amendment are treated as official chamber speeches. They increment the speaker’s total speech count and reset their recency to the top of the chamber log.
              </p>
            </article>

            <article className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-indigo-500" />
                <span>Presiding Officer Speeches</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                Under NSDA rules, presiding in a preliminary session typically grants the PO two speech credits (or one per hour of presiding in elimination rounds). When a PO steps down into the chamber to debate, their speech count reflects these credits, preventing them from unfairly dominating the floor with artificial zero recency.
              </p>
            </article>
          </div>
        </section>

        {/* Section 4: Automated Solution */}
        <section className="p-6 sm:p-8 rounded-3xl bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#006948] dark:text-emerald-400 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Eliminate Human Error</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-serif-editorial font-bold text-slate-900 dark:text-white tracking-tight">
            Why Modern POs Trust BetterPO Instead of Paper Sheets
          </h2>

          <p className="text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
            When 18 senators stand simultaneously after an explosive speech, manual paper tallies and fragile spreadsheet formulas break down. BetterPO’s tactile spatial grid lets you tap standing senators on the screen—our algorithm calculates precedence and recency in sub-millisecond time and highlights the exact senator you must call next.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-slate-950 font-bold text-xs sm:text-sm transition-all shadow-xs active:scale-95"
            >
              <span>Launch Free BetterPO Chamber</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/script"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 font-bold text-xs sm:text-sm transition-colors"
            >
              <span>View PO Script &amp; Motions Cheat Sheet</span>
            </Link>
          </div>
        </section>

        {/* Internal Cross-Linking Navigation */}
        <section className="border-t border-slate-200/80 dark:border-white/[0.08] pt-8 space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider font-mono text-slate-500 dark:text-[#727272]">
            Related Parliamentary Resources
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/script"
              className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/50 transition-colors group"
            >
              <h4 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 flex items-center justify-between">
                <span>PO Script &amp; Motions Cheat Sheet</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#727272] mt-1">
                Copyable recognition phrasing, gavel timing cues, and parliamentary motion vote thresholds.
              </p>
            </Link>

            <Link
              to="/about"
              className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/50 transition-colors group"
            >
              <h4 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 flex items-center justify-between">
                <span>Why Use BetterPO vs. Spreadsheets</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#727272] mt-1">
                Discover why championship POs retired paper pads and Google Sheets in favor of BetterPO.
              </p>
            </Link>
          </div>
        </section>
      </main>

      <SEOFooter />
    </div>
  );
};
export default GuidePage;
