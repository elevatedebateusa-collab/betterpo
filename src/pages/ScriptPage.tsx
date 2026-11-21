import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ContentNavbar } from '../components/ContentNavbar';
import { SEOFooter } from '../components/SEOFooter';
import { FileText, Copy, Check, ArrowRight, ShieldCheck, ChevronRight } from 'lucide-react';

interface ScriptBlockProps {
  title: string;
  context: string;
  phrasing: string;
}

const ScriptBlock: React.FC<ScriptBlockProps> = ({ title, context, phrasing }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(phrasing);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
          <p className="text-xs text-slate-500 dark:text-[#727272]">{context}</p>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 text-slate-600 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-white/5 text-xs transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1"
          title="Copy phrasing to clipboard"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span className="text-[11px] font-mono">Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="p-3 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-200/60 dark:border-white/[0.05] font-mono text-xs text-slate-800 dark:text-emerald-300/90 leading-relaxed select-all">
        &ldquo;{phrasing}&rdquo;
      </div>
    </div>
  );
};

export const ScriptPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const motionsData = [
    {
      name: 'Previous Question',
      second: 'Yes',
      debate: 'No',
      amend: 'No',
      vote: '2/3 Majority',
      purpose: 'Closes debate on the pending bill or amendment and forces an immediate vote on passage.',
    },
    {
      name: 'Lay on the Table',
      second: 'Yes',
      debate: 'No',
      amend: 'No',
      vote: 'Majority (>50%)',
      purpose: 'Temporarily sets aside the pending legislation to address urgent business.',
    },
    {
      name: 'Take from the Table',
      second: 'Yes',
      debate: 'No',
      amend: 'No',
      vote: 'Majority (>50%)',
      purpose: 'Resumes debate on legislation previously laid on the table during the session.',
    },
    {
      name: 'Recess (e.g. 5 or 10 min)',
      second: 'Yes',
      debate: 'No',
      amend: 'Yes (Time only)',
      vote: 'Majority (>50%)',
      purpose: 'Pauses chamber activity for caucus, rest, or water breaks.',
    },
    {
      name: 'Floor Amendment',
      second: '1/3 Second',
      debate: 'Yes',
      amend: 'No',
      vote: 'Majority (>50%)',
      purpose: 'Modifies the text of active legislation; debated under standard precedence.',
    },
    {
      name: 'Appeal Decision of Chair',
      second: 'Yes',
      debate: 'Yes',
      amend: 'No',
      vote: 'Majority to Overturn',
      purpose: 'Challenges a parliamentary or precedence ruling made by the Presiding Officer.',
    },
    {
      name: 'Suspend the Rules',
      second: 'Yes',
      debate: 'No',
      amend: 'No',
      vote: '2/3 Majority',
      purpose: 'Deviates from standard procedure (e.g., changing questioning block length).',
    },
    {
      name: 'Point of Order / Privilege',
      second: 'No',
      debate: 'No',
      amend: 'No',
      vote: 'Chair Rules',
      purpose: 'Corrects a procedural error or requests personal comfort (air conditioning, water).',
    },
    {
      name: 'Adjourn Session',
      second: 'Yes',
      debate: 'No',
      amend: 'No',
      vote: 'Majority (>50%)',
      purpose: 'Formally concludes the legislative round or tournament session.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#fcfbf7] dark:bg-[#0a0a0a] text-slate-900 dark:text-white font-sans flex flex-col justify-between selection:bg-[#68dba9]/30 selection:text-[#002114] transition-colors">
      <ContentNavbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="text-xs font-mono text-slate-500 dark:text-[#727272] flex items-center gap-1.5">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">BetterPO</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>Cheat Sheets</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-900 dark:text-white font-bold">PO Script &amp; Motions</span>
        </nav>

        {/* Hero Section */}
        <header className="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
            <FileText className="w-3.5 h-3.5 text-[#10b981]" />
            <span>Championship Gavel Script &amp; Parliamentary Table</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
            Congressional Debate Presiding Officer Script &amp; Motions Cheat Sheet
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed font-sans max-w-3xl">
            Clean, copyable parliamentary phrasing, official NSDA gavel timings, and a full motions table for high school and collegiate Congress Presiding Officers. Keep your chamber moving swiftly with zero hesitation.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-500 dark:text-[#727272]">
            <span>Verified for NSDA &amp; TOC</span>
            <span>•</span>
            <span>Interactive Copy-to-Clipboard</span>
            <span>•</span>
            <span>8 min reference</span>
          </div>
        </header>

        {/* Section 1: Official Gavel Timings */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              1
            </span>
            <span>Official NSDA Gavel Timings &amp; Signals</span>
          </h2>

          <p className="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
            Standard Congressional Debate speeches are <strong>3 minutes</strong> with a mandatory <strong>10-second grace period</strong>. Strike your gavel cleanly and crisply on your sound block at the exact timestamps:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#727272] uppercase">2:00 Elapsed</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">1 Gavel Tap</div>
              <p className="text-[11px] text-slate-500 dark:text-[#727272]">1:00 remaining</p>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#727272] uppercase">2:30 Elapsed</span>
              <div className="text-xl font-bold text-slate-900 dark:text-white font-mono">2 Gavel Taps</div>
              <p className="text-[11px] text-slate-500 dark:text-[#727272]">0:30 remaining</p>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-[#727272] uppercase">3:00 Elapsed</span>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 font-mono">3 Gavel Taps</div>
              <p className="text-[11px] text-slate-500 dark:text-[#727272]">Time expired (wrap up)</p>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-rose-300/80 dark:border-rose-500/20 text-center space-y-1 bg-rose-50/30 dark:bg-rose-500/5">
              <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400 uppercase">3:10 Elapsed</span>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400 font-mono">Continuous</div>
              <p className="text-[11px] text-slate-500 dark:text-[#727272]">Gavel down immediately</p>
            </div>
          </div>
        </section>

        {/* Section 2: Complete PO Script */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              2
            </span>
            <span>Complete Presiding Officer Chamber Script</span>
          </h2>

          <div className="space-y-4">
            <ScriptBlock
              title="1. Calling the Chamber to Order"
              context="Strike gavel twice sharply at the official start time."
              phrasing="The chamber will come to order. Welcome senators and parliamentarians. The chair reminds all members that decorum will be maintained throughout today's session. We will now proceed with establishing initial recency and docket nomination."
            />

            <ScriptBlock
              title="2. Calling for the Authorship / Sponsorship Speech"
              context="After setting docket and reading the title of the first piece of legislation."
              phrasing="The chair now opens the floor to the authorship speech on this legislation. All those wishing to author or sponsor, please stand. [Look at BetterPO priority highlight]. The chair recognizes Senator [Last Name] for a speech not to exceed three minutes."
            />

            <ScriptBlock
              title="3. Concluding a Speech & Opening Cross-Examination"
              context="Immediately after a speaker concludes and time has been stated."
              phrasing="That speech was 3 minutes and 2 seconds. The speaker will now stand open to cross-examination. Under standard direct questioning rules, questioning will proceed in 30-second blocks. All those wishing to question, please stand. [Check questioning recency]. The chair recognizes Senator [Last Name]."
            />

            <ScriptBlock
              title="4. Calling for an Alternating Speech (Negative or Affirmative)"
              context="Following questioning on the preceding speech."
              phrasing="The questioning period has elapsed; the speaker may be seated. The chair now calls for alternating debate and opens the floor to a negative speech. All those wishing to speak in negation, please stand. [Tap standing senators]. By precedence and recency, the chair recognizes Senator [Last Name]."
            />

            <ScriptBlock
              title="5. Handling Previous Question (Closing Debate)"
              context="When a senator moves to previous question."
              phrasing="A motion for previous question has been made. Is there a second? [Hear seconds]. Seeing multiple seconds, this motion requires a two-thirds majority and is unamendable and undebateable. All those in favor of moving to the previous question, please raise your placards. [Count]. All those opposed. [Count]. By a vote of 14 to 4, the motion passes. Debate is concluded, and we immediately move to a vote on passage of the legislation."
            />

            <ScriptBlock
              title="6. Voting on Passage of Legislation"
              context="Immediately following adoption of previous question."
              phrasing="We are now voting on final passage of [Bill / Resolution #]. Voting requires a simple majority of members present and voting. All those in favor of passage, please raise your placards. [Tally ayes]. All those opposed. [Tally nays]. Any abstentions? By a vote of 12 ayes to 6 nays, the legislation passes."
            />

            <ScriptBlock
              title="7. Recess & Adjournment"
              context="Closing the session or taking a short scheduled caucus break."
              phrasing="A motion to recess for 10 minutes has been made and seconded. All those in favor, raise your placards. The ayes have it; the chamber stands in recess until 3:45 PM. [One gavel strike]."
            />
          </div>
        </section>

        {/* Section 3: Parliamentary Motions Table */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-400 font-mono text-sm flex items-center justify-center font-bold">
              3
            </span>
            <span>Parliamentary Motions Cheat Sheet</span>
          </h2>

          <p className="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
            Essential reference table for common Congressional Debate motions based on Robert&apos;s Rules of Order Newly Revised (RONR) and NSDA championship guidelines:
          </p>

          <div className="overflow-x-auto border border-[#CBD5E1] dark:border-white/[0.08] rounded-2xl bg-white dark:bg-[#121212] shadow-xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-white/[0.04] border-b border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-[#b3b3b3] font-mono font-bold uppercase tracking-wider text-[11px]">
                  <th className="p-3.5">Motion Name</th>
                  <th className="p-3.5">Second?</th>
                  <th className="p-3.5">Debate?</th>
                  <th className="p-3.5">Amend?</th>
                  <th className="p-3.5 text-[#006948] dark:text-emerald-400">Vote Required</th>
                  <th className="p-3.5">Purpose / Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-slate-700 dark:text-[#b3b3b3] font-sans">
                {motionsData.map((m, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-white/[0.02] transition-colors">
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white whitespace-nowrap">{m.name}</td>
                    <td className="p-3.5 font-mono">{m.second}</td>
                    <td className="p-3.5 font-mono">{m.debate}</td>
                    <td className="p-3.5 font-mono">{m.amend}</td>
                    <td className="p-3.5 font-semibold text-[#006948] dark:text-emerald-400 whitespace-nowrap">{m.vote}</td>
                    <td className="p-3.5 leading-relaxed">{m.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 4: PO Chamber Integration */}
        <section className="p-6 sm:p-8 rounded-3xl bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20 space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#006948] dark:text-emerald-400 uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4" />
            <span>Integrated Voting Assistant</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-serif-editorial font-bold text-slate-900 dark:text-white tracking-tight">
            Automate Vote Thresholds Instantly with BetterPO
          </h2>

          <p className="text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
            Never second-guess whether a 14–7 vote achieves a two-thirds majority in an 21-person chamber. BetterPO calculates exact vote pass/fail thresholds in real time based on active present members, logging every motion outcome directly into your verifiable chamber audit trail.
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
                <span>How to Track Precedence and Recency</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
              </h4>
              <p className="text-xs text-slate-500 dark:text-[#727272] mt-1">
                The definitive explanation of tie-breaking formulas, speech tracking, and initial recency draws.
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
                Explore how automated digital tracking eliminates human miscalculations and competitor disputes.
              </p>
            </Link>
          </div>
        </section>
      </main>

      <SEOFooter />
    </div>
  );
};
export default ScriptPage;
