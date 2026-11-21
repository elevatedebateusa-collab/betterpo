import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ContentNavbar } from '../components/ContentNavbar';
import { SEOFooter } from '../components/SEOFooter';
import { ShieldCheck, CheckCircle2, XCircle, ArrowRight, Zap, RefreshCw, Smartphone, HeartHandshake, ChevronRight } from 'lucide-react';

export const AboutPage: React.FC = () => {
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
          <span>About</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-white font-bold">Why BetterPO</span>
        </nav>

        {/* Hero Section */}
        <header className="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
            <Zap className="w-3.5 h-3.5 text-[#10b981]" />
            <span>Modern Debate Technology</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
            Why Use BetterPO Instead of a PO Spreadsheet or Paper Chart
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed font-sans max-w-3xl">
            For decades, Congressional Debate Presiding Officers relied on legal pads with hand-drawn grids or fragile Google Sheets templates. Here is why championship POs, coaches, and tournaments switched to BetterPO.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-500 dark:text-[#727272]">
            <span>By Elevate Debate</span>
            <span>•</span>
            <span>100% Free &amp; Open</span>
            <span>•</span>
            <span>Zero-AI Tournament Architecture</span>
          </div>
        </header>

        {/* Section 1: The Problems with Old Methods */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              1
            </span>
            <span>The Hidden Vulnerabilities of Spreadsheets &amp; Paper</span>
          </h2>

          <p className="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
            Presiding in Congressional Debate is one of the highest-pressure leadership roles in high school forensics. In a 24-person chamber, a single clerical mistake can derail an entire preliminary round or eliminate a deserving debater:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5 shadow-xs">
              <h3 className="text-base font-bold text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                <span>Spreadsheets &amp; Google Sheets</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                <li>• <strong>Accidental Formula Overwrites:</strong> Typing a speaker&apos;s name into the wrong column frequently breaks nested lookup formulas mid-round.</li>
                <li>• <strong>Dangerous Competitor Edits:</strong> Sharing a live Google Sheet link allows malicious or nervous competitors to accidentally edit cells.</li>
                <li>• <strong>No Native Timekeeping:</strong> Forces the PO to juggle a separate phone stopwatch and third-party timer apps.</li>
              </ul>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5 shadow-xs">
              <h3 className="text-base font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                <span>Paper Legal Pads &amp; Cardstock</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                <li>• <strong>Human Calculation Lag:</strong> Scanning 20 rows of tally marks under pressure takes 8–15 seconds while the entire chamber waits in silence.</li>
                <li>• <strong>Chamber Transparency Void:</strong> Debaters have zero visibility into their standing recency, leading to constant procedural inquiries.</li>
                <li>• <strong>Smudged Markings:</strong> Crossed-out tally marks and hasty scribbles cause irrecoverable disputes during ballot checks.</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 2: How BetterPO Revolutionizes Presiding */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              2
            </span>
            <span>How BetterPO Solves Chamber Pain Points</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20 text-[#10b981] flex items-center justify-center font-bold">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">0.0% Calculation Error</h3>
              <p className="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                Every speech recognition and timestamp is processed deterministically. Precedence and recency ties are calculated in microseconds with mathematically proven fairness.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-sky-500/10 dark:bg-sky-500/20 text-sky-500 flex items-center justify-center font-bold">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Live Chamber Sync</h3>
              <p className="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                Debaters enter a simple 6-character room code on their phones to watch the live clock, active bill, and recency queue in real time without creating an account or logging in.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2 shadow-xs">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-500 flex items-center justify-center font-bold">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Instant Roster Ingest</h3>
              <p className="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
                Copy and paste entry tables directly from Tabroom.com or SpeechWire. BetterPO automatically parses senator names, schools, and assigned initial recency numbers.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Feature Comparison Table */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              3
            </span>
            <span>Side-by-Side Architectural Comparison</span>
          </h2>

          <div className="overflow-x-auto border border-[#CBD5E1] dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#121212] shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-[#b3b3b3] font-mono font-bold uppercase tracking-wider text-[11px]">
                  <th className="p-3.5">Feature</th>
                  <th className="p-3.5 text-[#006948] dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-500/10">BetterPO</th>
                  <th className="p-3.5">Google Sheets / Excel</th>
                  <th className="p-3.5">Paper Legal Pad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-slate-700 dark:text-[#b3b3b3] font-sans">
                <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Cost &amp; Licensing</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">100% Free Forever</td>
                  <td className="p-3.5">Free / Subscription</td>
                  <td className="p-3.5">Cost of physical paper</td>
                </tr>
                <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Account Requirements</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Zero (No sign-up needed)</td>
                  <td className="p-3.5">Google / Microsoft Account</td>
                  <td className="p-3.5">None</td>
                </tr>
                <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Direct Questioning Timers</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Automated 30s Blocks</td>
                  <td className="p-3.5">Manual separate timer</td>
                  <td className="p-3.5">Manual stopwatch</td>
                </tr>
                <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Chamber Seating Layout</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">Spatial Drag-and-Drop</td>
                  <td className="p-3.5">Rigid alphabetical table</td>
                  <td className="p-3.5">Hand-sketched boxes</td>
                </tr>
                <tr className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02]">
                  <td className="p-3.5 font-semibold text-slate-900 dark:text-white">Tournament Compliance</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50/20 dark:bg-emerald-500/5">100% NSDA &amp; TOC Legal</td>
                  <td className="p-3.5">Legal</td>
                  <td className="p-3.5">Legal</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: Mission & Governance */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              4
            </span>
            <span>Built by Elevate Debate for the Forensics Community</span>
          </h2>

          <div className="p-6 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider">
              <HeartHandshake className="w-4 h-4" />
              <span>Community-First Forensics Infrastructure</span>
            </div>
            <p className="text-sm text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
              BetterPO was created by <strong>Elevate Debate (Elevate the Circuit)</strong>, an independent educational non-profit organization dedicated to democratizing speech and debate across high schools and colleges nationwide.
            </p>
            <p className="text-sm text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
              We believe fair competition requires transparent tools. BetterPO will always remain 100% free, zero-AI, open to all competitors, and free of paywalls or advertisements.
            </p>
          </div>
        </section>

        {/* Section 5: Launch CTA */}
        <section className="p-6 sm:p-8 rounded-3xl bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#006948] dark:text-emerald-400 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Ready for Your Next Round</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-serif-editorial font-bold text-slate-900 dark:text-white tracking-tight">
            Preside with Flawless Confidence Today
          </h2>

          <p className="text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
            Create your room in less than 30 seconds. Paste your roster, arrange your chamber seating, and deliver a tournament-winning presiding performance.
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
              to="/guide"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 text-slate-900 dark:text-white border border-slate-200 dark:border-white/10 font-bold text-xs sm:text-sm transition-colors"
            >
              <span>Read Precedence &amp; Recency Rules</span>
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
              to="/guide"
              className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/50 transition-colors group"
            >
              <h4 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 flex items-center justify-between">
                <span>Precedence &amp; Recency Guide</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#727272] mt-1">
                Understand the exact mathematical tie-breaking formulas and edge cases enforced by BetterPO.
              </p>
            </Link>

            <Link
              to="/script"
              className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/50 transition-colors group"
            >
              <h4 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-emerald-600 dark:group-hover:text-emerald-400 flex items-center justify-between">
                <span>PO Script &amp; Motions Cheat Sheet</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#727272] mt-1">
                Standard gavel timings, verbal recognition phrasing, and comprehensive motions cheat sheet.
              </p>
            </Link>
          </div>
        </section>
      </main>

      <SEOFooter />
    </div>
  );
};
export default AboutPage;
