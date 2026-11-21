import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

if (!fs.existsSync(distDir)) {
  console.error('[Prerender] Error: dist/ directory not found. Run "vite build" first.');
  process.exit(1);
}

const templatePath = path.join(distDir, 'index.html');
if (!fs.existsSync(templatePath)) {
  console.error('[Prerender] Error: dist/index.html not found.');
  process.exit(1);
}

const baseTemplate = fs.readFileSync(templatePath, 'utf-8');

// Shared content components rendered to static semantic HTML
const navHtml = `
<nav aria-label="Primary Navigation" class="sticky top-0 z-50 w-full border-b border-slate-200/80 dark:border-white/[0.08] bg-[#fcfbf7]/90 dark:bg-[#0a0a0a]/90 backdrop-blur-md transition-colors">
  <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
    <div class="flex items-center gap-6">
      <a href="/" class="flex items-center gap-2 group transition-transform active:scale-95" aria-label="BetterPO Home">
        <span class="text-xl font-extrabold tracking-tight font-serif-editorial text-slate-900 dark:text-white">
          better<span class="text-[#006948] dark:text-[#68dba9]">po</span>
        </span>
      </a>
      <div class="hidden md:flex items-center gap-1 font-mono text-xs">
        <a href="/guide" class="px-3 py-1.5 rounded-lg text-slate-600 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Precedence Guide</a>
        <a href="/script" class="px-3 py-1.5 rounded-lg text-slate-600 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">PO Script &amp; Motions</a>
        <a href="/about" class="px-3 py-1.5 rounded-lg text-slate-600 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors">Why BetterPO</a>
      </div>
    </div>
    <div class="flex items-center gap-3">
      <a href="/" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#006948] hover:bg-[#005236] text-white text-xs font-semibold font-mono tracking-wide shadow-sm hover:shadow transition-all active:scale-95">
        <span>Launch Chamber</span>
        <span aria-hidden="true">&rarr;</span>
      </a>
    </div>
  </div>
</nav>
`;

const footerHtml = `
<footer class="w-full border-t border-slate-200/80 dark:border-white/[0.08] bg-[#f8f7f2] dark:bg-[#0d0d0d] text-slate-600 dark:text-[#888888] font-sans transition-colors py-12">
  <div class="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
      <div class="md:col-span-2 space-y-3">
        <div class="flex items-center gap-2">
          <span class="text-lg font-bold font-serif-editorial text-slate-900 dark:text-white">
            better<span class="text-[#006948] dark:text-[#68dba9]">po</span>
          </span>
          <span class="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-[#006948] dark:text-emerald-400 border border-emerald-500/20">Zero AI</span>
        </div>
        <p class="text-xs text-slate-600 dark:text-[#999999] leading-relaxed max-w-sm">
          The free, tournament-legal web platform for Congressional Debate Presiding Officers and chambers. Built with deterministic mathematics and live multi-device synchronization.
        </p>
        <p class="text-xs text-slate-500 dark:text-[#777777]">
          Developed by <a href="https://elevatethecircuit.org" target="_blank" rel="noopener noreferrer" class="font-medium text-slate-800 dark:text-white underline decoration-slate-300 dark:decoration-slate-700 underline-offset-2 hover:text-[#006948] dark:hover:text-[#68dba9]">Elevate Debate</a>.
        </p>
      </div>

      <div class="space-y-3">
        <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">Presiding Resources</h4>
        <ul class="space-y-2 text-xs">
          <li><a href="/guide" class="hover:text-slate-900 dark:hover:text-white transition-colors">Precedence &amp; Recency Guide</a></li>
          <li><a href="/script" class="hover:text-slate-900 dark:hover:text-white transition-colors">PO Script &amp; Motions Table</a></li>
          <li><a href="/about" class="hover:text-slate-900 dark:hover:text-white transition-colors">Why BetterPO (vs Sheets)</a></li>
          <li><a href="/" class="hover:text-slate-900 dark:hover:text-white transition-colors">Open Chamber Workspace</a></li>
        </ul>
      </div>

      <div class="space-y-3">
        <h4 class="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-white">Tournament &amp; Rules</h4>
        <ul class="space-y-2 text-xs">
          <li><a href="/llms.txt" class="hover:text-slate-900 dark:hover:text-white transition-colors">AI &amp; LLM Discovery (llms.txt)</a></li>
          <li><a href="/llms-full.txt" class="hover:text-slate-900 dark:hover:text-white transition-colors">Technical Specification</a></li>
          <li><a href="/sitemap.xml" class="hover:text-slate-900 dark:hover:text-white transition-colors">Sitemap XML</a></li>
          <li><a href="https://elevatethecircuit.org" target="_blank" rel="noopener noreferrer" class="hover:text-slate-900 dark:hover:text-white transition-colors">Elevate the Circuit &rarr;</a></li>
        </ul>
      </div>
    </div>

    <div class="pt-6 border-t border-slate-200/60 dark:border-white/[0.05] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-[#666666]">
      <p>&copy; 2026 Elevate Debate. Free and open for educational speech and debate programs.</p>
      <div class="flex items-center gap-4">
        <span>NSDA &amp; TOC Compliant</span>
        <span>•</span>
        <span>Deterministic Logic</span>
        <span>•</span>
        <span>Zero Generative AI</span>
      </div>
    </div>
  </div>
</footer>
`;

const routes = [
  {
    path: '/',
    outDir: distDir,
    outFile: 'index.html',
    title: 'BetterPO — Congressional Debate Presiding Officer & Recency Tracker',
    description: 'BetterPO is the free, zero-AI, tournament-legal Congressional Debate Presiding Officer (PO) software by Elevate Debate. Real-time precedence and recency tracker, NSDA speech and questioning timers, live multi-device chamber sync, and automated docket management.',
    canonical: 'https://betterpo.elevatethecircuit.org/',
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": ["WebApplication", "SoftwareApplication"],
          "@id": "https://betterpo.elevatethecircuit.org/#software",
          "name": "BetterPO — Congressional Debate Presiding Officer & Recency Tracker",
          "alternateName": ["BetterPO", "Better PO", "Elevate PO Tracker", "Congressional Debate PO Software"],
          "url": "https://betterpo.elevatethecircuit.org/",
          "applicationCategory": "EducationalApplication",
          "operatingSystem": "Web, iOS, Android, macOS, Windows, ChromeOS, Linux",
          "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
          "creator": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "description": "BetterPO is a free, zero-AI, real-time web application for Congressional Debate Presiding Officers (POs) and chambers, automating precedence, recency, questioning periods, and multi-device chamber sync.",
          "featureList": [
            "Automated precedence and recency tracking with zero mathematical human error",
            "Direct questioning (30-second blocks) and standard questioning queues",
            "NSDA-compliant speech timer with customizable grace periods and visual/audio gavel cues",
            "Live multi-device chamber synchronization via room codes without competitor login requirements",
            "Tactile spatial seating chart supporting click-and-drag physical room alignment",
            "Dynamic docket tracker supporting bill reordering, active floor legislation, and previous question voting",
            "Zero-AI, tournament-legal deterministic calculation architecture"
          ]
        },
        {
          "@type": "FAQPage",
          "@id": "https://betterpo.elevatethecircuit.org/#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is BetterPO?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "BetterPO is the free, zero-AI web application built by Elevate Debate for high school and collegiate Congressional Debate Presiding Officers (POs), debaters, and coaches. It replaces error-prone paper legal pads and Google Sheets with automated precedence, recency, timers, and multi-device live sync."
              }
            },
            {
              "@type": "Question",
              "name": "Is BetterPO permitted in official NSDA and TOC debate rounds?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. BetterPO complies fully with National Speech & Debate Association (NSDA) and Tournament of Champions (TOC) rules regarding electronic devices. It contains zero generative artificial intelligence, produces no arguments or debate speeches, and operates purely as a deterministic mathematical calculation and timing tool."
              }
            },
            {
              "@type": "Question",
              "name": "How does BetterPO eliminate mathematical errors in precedence and recency?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "BetterPO calculates speaking priority in real time using strict algorithmic precedence (fewest total speeches) and recency (longest elapsed time since last speech). When debaters stand, the PO clicks their seats or names, and BetterPO instantly highlights the correct speaker."
              }
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "https://betterpo.elevatethecircuit.org/#breadcrumbs",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Elevate Debate", "item": "https://elevatethecircuit.org" },
            { "@type": "ListItem", "position": 2, "name": "Debate Tools", "item": "https://elevatethecircuit.org/tools" },
            { "@type": "ListItem", "position": 3, "name": "BetterPO", "item": "https://betterpo.elevatethecircuit.org/" }
          ]
        }
      ]
    },
    bodyHtml: `
<div class="min-h-screen bg-[#FCFBF7] dark:bg-[#0a0a0a] text-[#0A1128] dark:text-white font-sans flex flex-col justify-between">
  ${navHtml}
  <main class="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-12">
    <header class="text-center space-y-4 max-w-3xl mx-auto">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-[#006948] dark:text-emerald-400 border border-emerald-500/20 text-xs font-semibold font-mono">
        <span>Zero AI • NSDA &amp; TOC Tournament Legal</span>
      </div>
      <h1 class="text-4xl sm:text-5xl md:text-6xl font-serif-editorial font-bold tracking-tight text-slate-950 dark:text-white leading-[1.1]">
        Congressional Debate Presiding Officer &amp; Recency Tracker
      </h1>
      <p class="text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed max-w-2xl mx-auto">
        Run flawless Congressional Debate chambers. Automated precedence, recency, NSDA timers with gavel cues, and real-time live chamber synchronization for debaters.
      </p>
      <div class="flex flex-wrap items-center justify-center gap-4 pt-4">
        <a href="/" class="px-6 py-3 rounded-2xl bg-[#006948] hover:bg-[#005236] text-white font-mono text-sm font-bold shadow-md transition-all">
          Start Presiding Free &rarr;
        </a>
        <a href="/guide" class="px-6 py-3 rounded-2xl bg-white dark:bg-white/10 hover:bg-slate-50 dark:hover:bg-white/15 text-slate-800 dark:text-white border border-slate-200 dark:border-white/10 font-mono text-sm font-semibold transition-all">
          Precedence Guide
        </a>
      </div>
    </header>

    <section class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8">
      <div class="p-6 rounded-3xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
        <h2 class="text-xl font-bold font-serif-editorial text-slate-900 dark:text-white">0.0% Human Error</h2>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
          Deterministic precedence and recency queues eliminate miscalls, protest deliberations, and mathematical bias across multi-hour sessions.
        </p>
      </div>
      <div class="p-6 rounded-3xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
        <h2 class="text-xl font-bold font-serif-editorial text-slate-900 dark:text-white">Live Chamber Sync</h2>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
          Debaters connect on their phones via 6-digit room code to track live timers, active speakers, docket order, and individual priority in real time.
        </p>
      </div>
      <div class="p-6 rounded-3xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-3">
        <h2 class="text-xl font-bold font-serif-editorial text-slate-900 dark:text-white">NSDA Timers &amp; Gavels</h2>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
          Integrated speech and 30-second direct questioning clocks with visual and audio gavel indicators at official time thresholds.
        </p>
      </div>
    </section>

    <section class="border-t border-slate-200/80 dark:border-white/[0.08] pt-12 space-y-6">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white text-center">Frequently Asked Questions</h2>
      <div class="space-y-4 max-w-3xl mx-auto text-sm text-slate-700 dark:text-[#b3b3b3]">
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="font-bold text-slate-900 dark:text-white">Is BetterPO allowed at official speech and debate tournaments?</h3>
          <p>Yes. BetterPO is 100% compliant with NSDA, TOC, and NCFL tournament electronic device policies. It performs deterministic math and timing calculations without generating any speech content or using generative AI.</p>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="font-bold text-slate-900 dark:text-white">How does BetterPO track speaking order?</h3>
          <p>BetterPO enforces strict NSDA precedence (lowest speech count) and recency (oldest appearance in speaking order). When debaters stand, the system highlights the exact priority candidate immediately.</p>
        </div>
      </div>
    </section>
  </main>
  ${footerHtml}
</div>
`
  },
  {
    path: '/guide',
    outDir: path.join(distDir, 'guide'),
    outFile: 'index.html',
    title: 'How to Track Precedence and Recency in Congressional Debate — BetterPO Guide',
    description: 'Master precedence and recency in Congressional Debate. Complete NSDA rule breakdown, step-by-step 4-step priority algorithm, direct questioning rules, tie-breaking, and PO best practices.',
    canonical: 'https://betterpo.elevatethecircuit.org/guide',
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          "@id": "https://betterpo.elevatethecircuit.org/guide#article",
          "headline": "How to Track Precedence and Recency in Congressional Debate",
          "description": "A comprehensive guide to NSDA parliamentary procedure, speaker precedence, recency calculations, and presiding officer best practices.",
          "author": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "publisher": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "mainEntityOfPage": "https://betterpo.elevatethecircuit.org/guide",
          "datePublished": "2026-10-15",
          "dateModified": "2026-11-19"
        },
        {
          "@type": "FAQPage",
          "@id": "https://betterpo.elevatethecircuit.org/guide#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What is the difference between precedence and recency?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Precedence refers to the total number of speeches a debater has given (the debater with the fewest speeches is recognized first). Recency is the tie-breaker when multiple debaters have the same precedence, recognizing whichever senator spoke least recently."
              }
            },
            {
              "@type": "Question",
              "name": "How does questioning recency work in NSDA Direct Questioning?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "In direct questioning, cross-examination occurs in 30-second blocks. Questioning recency is tracked separately from speech precedence, meaning a debater who has given speeches can still have high priority to ask questions if they have asked few questions."
              }
            }
          ]
        },
        {
          "@type": "BreadcrumbList",
          "@id": "https://betterpo.elevatethecircuit.org/guide#breadcrumbs",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "BetterPO", "item": "https://betterpo.elevatethecircuit.org/" },
            { "@type": "ListItem", "position": 2, "name": "Guides", "item": "https://betterpo.elevatethecircuit.org/guide" }
          ]
        }
      ]
    },
    bodyHtml: `
<div class="min-h-screen bg-[#fcfbf7] dark:bg-[#0a0a0a] text-slate-900 dark:text-white font-sans flex flex-col justify-between">
  ${navHtml}
  <main class="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
    <nav aria-label="Breadcrumb" class="text-xs font-mono text-slate-500 dark:text-[#727272] flex items-center gap-1.5">
      <a href="/" class="hover:text-slate-900 dark:hover:text-white transition-colors">BetterPO</a>
      <span>&rsaquo;</span>
      <span>Guides</span>
      <span>&rsaquo;</span>
      <span class="text-slate-900 dark:text-white font-bold">Precedence &amp; Recency</span>
    </nav>

    <header class="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
        <span>Official Congressional Debate Rulebook &amp; Mechanics</span>
      </div>
      <h1 class="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
        How to Track Precedence and Recency in Congressional Debate
      </h1>
      <p class="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed max-w-3xl">
        A comprehensive, tournament-tested guide to National Speech &amp; Debate Association (NSDA) parliamentary procedure. Learn how presiding officers calculate speaking order, resolve ties fairly, manage direct questioning, and prevent chamber disputes.
      </p>
      <div class="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-500 dark:text-[#727272]">
        <span>Published by Elevate Debate</span>
        <span>•</span>
        <span>Updated for 2026 NSDA / TOC Rules</span>
        <span>•</span>
        <span>12 min read</span>
      </div>
    </header>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">1. The Foundation: Precedence vs. Recency</h2>
      <p class="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
        In Congressional Debate, the Presiding Officer (PO) must never call speakers arbitrarily, by hand-speed, or based on eye contact. Instead, speaking priority is governed strictly by two principles: <strong>Precedence</strong> and <strong>Recency</strong>.
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
          <h3 class="text-lg font-bold text-slate-900 dark:text-white">Principle 1: Precedence (Fewest Speeches)</h3>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
            The senator who has spoken the <strong>fewest total times</strong> in the current session always has priority over someone who has spoken more. A senator with 0 speeches always speaks before someone with 1 speech.
          </p>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2.5">
          <h3 class="text-lg font-bold text-slate-900 dark:text-white">Principle 2: Recency (Longest Ago)</h3>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-[#b3b3b3] leading-relaxed">
            When two or more standing senators have the <strong>exact same precedence</strong> (e.g., both have 1 speech), the tie is broken by recency: the PO recognizes whoever spoke <em>least recently</em>.
          </p>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">2. Step-by-Step Priority Resolution Algorithm</h2>
      <ol class="space-y-3 list-decimal list-inside text-sm text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
        <li><strong>Identify all standing senators:</strong> Note every debater standing for the speech.</li>
        <li><strong>Filter by Precedence:</strong> Select all standing debaters tied for the lowest total speech count.</li>
        <li><strong>Filter by Recency:</strong> Among the lowest speech count candidates, select whoever gave their last speech earliest in the session.</li>
        <li><strong>Starting Recency / Pre-Session Order:</strong> If standing debaters have never spoken (0 speeches), recognize the debater higher on the tournament's randomized starting recency sheet.</li>
      </ol>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">3. Direct Questioning (30-Second Cross-Examination)</h2>
      <p class="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
        Under NSDA direct questioning rules, each 3-minute speech is followed by 2 minutes of questioning divided into four 30-second blocks. Questioning recency is tracked independently of speech precedence to ensure equitable questioning participation.
      </p>
    </section>

    <div class="p-8 rounded-3xl bg-[#006948] text-white space-y-4 text-center">
      <h2 class="text-2xl font-bold font-serif-editorial">Eliminate Calculation Errors with BetterPO</h2>
      <p class="text-sm max-w-xl mx-auto text-emerald-100">
        BetterPO calculates precedence and recency deterministically with 0.0% error, runs integrated speech clocks, and lets debaters view the live chamber on their phones.
      </p>
      <div class="pt-2">
        <a href="/" class="inline-block px-6 py-3 rounded-xl bg-white text-[#006948] font-mono text-xs font-bold uppercase tracking-wider hover:bg-emerald-50 transition-colors shadow">
          Launch Free Chamber &rarr;
        </a>
      </div>
    </div>
  </main>
  ${footerHtml}
</div>
`
  },
  {
    path: '/script',
    outDir: path.join(distDir, 'script'),
    outFile: 'index.html',
    title: 'Congressional Debate Presiding Officer Script & Motions Cheat Sheet — BetterPO',
    description: 'Complete Congressional Debate Presiding Officer script and motions cheat sheet. Copyable chamber recognition phrasing, official NSDA gavel cues, and parliamentary motions reference table.',
    canonical: 'https://betterpo.elevatethecircuit.org/script',
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          "@id": "https://betterpo.elevatethecircuit.org/script#article",
          "headline": "Congressional Debate Presiding Officer Script & Parliamentary Motions Cheat Sheet",
          "description": "Standardized presiding officer recognition scripts, official gavel timing sequences, and parliamentary motions quick reference table.",
          "author": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "publisher": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "mainEntityOfPage": "https://betterpo.elevatethecircuit.org/script",
          "datePublished": "2026-10-15",
          "dateModified": "2026-11-19"
        },
        {
          "@type": "BreadcrumbList",
          "@id": "https://betterpo.elevatethecircuit.org/script#breadcrumbs",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "BetterPO", "item": "https://betterpo.elevatethecircuit.org/" },
            { "@type": "ListItem", "position": 2, "name": "PO Script", "item": "https://betterpo.elevatethecircuit.org/script" }
          ]
        }
      ]
    },
    bodyHtml: `
<div class="min-h-screen bg-[#fcfbf7] dark:bg-[#0a0a0a] text-slate-900 dark:text-white font-sans flex flex-col justify-between">
  ${navHtml}
  <main class="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
    <nav aria-label="Breadcrumb" class="text-xs font-mono text-slate-500 dark:text-[#727272] flex items-center gap-1.5">
      <a href="/" class="hover:text-slate-900 dark:hover:text-white transition-colors">BetterPO</a>
      <span>&rsaquo;</span>
      <span>Script</span>
      <span>&rsaquo;</span>
      <span class="text-slate-900 dark:text-white font-bold">PO Phrasing &amp; Motions</span>
    </nav>

    <header class="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
        <span>Presiding Officer Field Reference &amp; Phrasing</span>
      </div>
      <h1 class="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
        Congressional Debate Presiding Officer Script &amp; Motions Cheat Sheet
      </h1>
      <p class="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed max-w-3xl">
        Standardized, professional chamber phrasing for every presiding scenario, official NSDA gavel timings, and a full parliamentary motions cheat sheet.
      </p>
    </header>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">1. Core Presiding Recognition Scripts</h2>
      <div class="space-y-4">
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Calling for Speeches</h3>
          <p class="text-xs text-slate-500 dark:text-[#727272]">When floor is open for an author, sponsor, or affirmative/negative speaker.</p>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-black/30 font-mono text-xs text-slate-800 dark:text-emerald-300/90 leading-relaxed">
            &ldquo;The chair is now open for a 3-minute [affirmative / negative] speech on [Bill / Resolution #]. All those wishing to speak, please rise and be recognized.&rdquo;
          </div>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Recognizing a Speaker</h3>
          <p class="text-xs text-slate-500 dark:text-[#727272]">After checking precedence, recency, and starting order.</p>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-black/30 font-mono text-xs text-slate-800 dark:text-emerald-300/90 leading-relaxed">
            &ldquo;Seeing [X] senators standing, priority falls to Senator [Last Name] on [precedence / recency]. Senator, the floor is yours for three minutes.&rdquo;
          </div>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Concluding Speech &amp; Entering Direct Questioning</h3>
          <p class="text-xs text-slate-500 dark:text-[#727272]">Immediately following speech conclusion.</p>
          <div class="p-3 rounded-xl bg-slate-50 dark:bg-black/30 font-mono text-xs text-slate-800 dark:text-emerald-300/90 leading-relaxed">
            &ldquo;That speech was 3 minutes and 8 seconds. We will now move into two minutes of direct questioning in 30-second blocks. Those wishing to question, please rise.&rdquo;
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">2. Official NSDA Gavel Timings &amp; Signals</h2>
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div class="p-4 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
          <div class="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">2:00 Elapsed</div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">1 Tap</div>
          <div class="text-[11px] text-slate-500 dark:text-[#727272]">1 minute remaining</div>
        </div>
        <div class="p-4 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
          <div class="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">2:30 Elapsed</div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">2 Taps</div>
          <div class="text-[11px] text-slate-500 dark:text-[#727272]">30 seconds remaining</div>
        </div>
        <div class="p-4 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
          <div class="font-mono text-xs font-bold text-red-600 dark:text-red-400">3:00 Elapsed</div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">3 Taps</div>
          <div class="text-[11px] text-slate-500 dark:text-[#727272]">Time expired</div>
        </div>
        <div class="p-4 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] text-center space-y-1">
          <div class="font-mono text-xs font-bold text-purple-600 dark:text-purple-400">3:10 Elapsed</div>
          <div class="text-sm font-bold text-slate-900 dark:text-white">Continuous</div>
          <div class="text-[11px] text-slate-500 dark:text-[#727272]">Grace period ends</div>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">3. Parliamentary Motions Reference Table</h2>
      <div class="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.08]">
        <table class="w-full text-left text-xs font-sans">
          <thead class="bg-slate-100 dark:bg-white/5 font-mono text-[11px] text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            <tr>
              <th class="p-3">Motion</th>
              <th class="p-3">Second Required?</th>
              <th class="p-3">Debatable?</th>
              <th class="p-3">Vote Threshold</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-slate-700 dark:text-[#b3b3b3]">
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Previous Question (Vote)</td><td class="p-3">Yes</td><td class="p-3">No</td><td class="p-3 font-mono">Two-Thirds (2/3)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Lay on the Table</td><td class="p-3">Yes</td><td class="p-3">No</td><td class="p-3 font-mono">Majority (&gt;50%)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Take from the Table</td><td class="p-3">Yes</td><td class="p-3">No</td><td class="p-3 font-mono">Majority (&gt;50%)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Recess (e.g., 5 min)</td><td class="p-3">Yes</td><td class="p-3">No</td><td class="p-3 font-mono">Majority (&gt;50%)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Adjourn Session</td><td class="p-3">Yes</td><td class="p-3">No</td><td class="p-3 font-mono">Majority (&gt;50%)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Point of Order</td><td class="p-3">No</td><td class="p-3">No</td><td class="p-3 font-mono">Chair Decides</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Point of Personal Privilege</td><td class="p-3">No</td><td class="p-3">No</td><td class="p-3 font-mono">Chair Decides</td></tr>
          </tbody>
        </table>
      </div>
    </section>
  </main>
  ${footerHtml}
</div>
`
  },
  {
    path: '/about',
    outDir: path.join(distDir, 'about'),
    outFile: 'index.html',
    title: 'Why Use BetterPO Instead of a PO Spreadsheet or Paper Chart — BetterPO',
    description: 'Why top debate chambers use BetterPO instead of error-prone Google Sheets or paper charts. 100% mathematical accuracy, live chamber sync, NSDA timers, and zero-AI tournament legality.',
    canonical: 'https://betterpo.elevatethecircuit.org/about',
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          "@id": "https://betterpo.elevatethecircuit.org/about#article",
          "headline": "Why Use BetterPO Instead of a PO Spreadsheet or Paper Chart",
          "description": "An in-depth breakdown comparing BetterPO to traditional paper charts and Google Sheets templates for Congressional Debate Presiding Officers.",
          "author": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "publisher": { "@type": "Organization", "name": "Elevate Debate", "url": "https://elevatethecircuit.org" },
          "mainEntityOfPage": "https://betterpo.elevatethecircuit.org/about",
          "datePublished": "2026-10-15",
          "dateModified": "2026-11-19"
        },
        {
          "@type": "BreadcrumbList",
          "@id": "https://betterpo.elevatethecircuit.org/about#breadcrumbs",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "BetterPO", "item": "https://betterpo.elevatethecircuit.org/" },
            { "@type": "ListItem", "position": 2, "name": "About", "item": "https://betterpo.elevatethecircuit.org/about" }
          ]
        }
      ]
    },
    bodyHtml: `
<div class="min-h-screen bg-[#fcfbf7] dark:bg-[#0a0a0a] text-slate-900 dark:text-white font-sans flex flex-col justify-between">
  ${navHtml}
  <main class="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-12">
    <nav aria-label="Breadcrumb" class="text-xs font-mono text-slate-500 dark:text-[#727272] flex items-center gap-1.5">
      <a href="/" class="hover:text-slate-900 dark:hover:text-white transition-colors">BetterPO</a>
      <span>&rsaquo;</span>
      <span>About</span>
      <span>&rsaquo;</span>
      <span class="text-slate-900 dark:text-white font-bold">Why BetterPO</span>
    </nav>

    <header class="space-y-4 border-b border-slate-200/80 dark:border-white/[0.08] pb-8">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-xs font-semibold font-mono">
        <span>Modern Debate Technology</span>
      </div>
      <h1 class="text-3xl sm:text-4xl md:text-5xl font-serif-editorial font-bold text-slate-950 dark:text-white tracking-tight leading-[1.15]">
        Why Use BetterPO Instead of a PO Spreadsheet or Paper Chart
      </h1>
      <p class="text-base sm:text-lg text-slate-600 dark:text-[#b3b3b3] leading-relaxed max-w-3xl">
        For decades, Congressional Debate Presiding Officers relied on legal pads with hand-drawn grids or fragile Google Sheets templates. Here is why championship POs, coaches, and tournaments switched to BetterPO.
      </p>
      <div class="flex flex-wrap items-center gap-4 pt-2 text-xs font-mono text-slate-500 dark:text-[#727272]">
        <span>By Elevate Debate</span>
        <span>•</span>
        <span>100% Free &amp; Open</span>
        <span>•</span>
        <span>Zero-AI Tournament Architecture</span>
      </div>
    </header>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">1. The Hidden Vulnerabilities of Spreadsheets &amp; Paper</h2>
      <p class="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
        Presiding in Congressional Debate is one of the highest-pressure leadership roles in high school forensics. In a 24-person chamber, a single clerical mistake can derail an entire preliminary round or eliminate a deserving debater. Traditional tools create four severe failure modes:
      </p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Accidental Formula Overwrites</h3>
          <p class="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">A typing slip in a spreadsheet formula silently corrupts priority calculations without the PO noticing.</p>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Split-Second Recognition Latency</h3>
          <p class="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">Scanning a 24-row grid with pencil while debaters stand causes awkward pauses and inaccurate recognition.</p>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Zero Chamber Transparency</h3>
          <p class="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">Competitors and parliamentarians cannot see their recency queue, leading to protests and suspicion.</p>
        </div>
        <div class="p-5 rounded-2xl bg-white dark:bg-[#121212] border border-slate-200/80 dark:border-white/[0.08] space-y-2">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Disconnected Stopwatches</h3>
          <p class="text-xs text-slate-600 dark:text-[#b3b3b3] leading-relaxed">Juggling a phone stopwatch, a physical gavel, and a spreadsheet leads to missed 1-minute and 30-second signals.</p>
        </div>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">2. Comparison: Spreadsheets vs. BetterPO</h2>
      <div class="overflow-x-auto rounded-2xl border border-slate-200/80 dark:border-white/[0.08]">
        <table class="w-full text-left text-xs font-sans">
          <thead class="bg-slate-100 dark:bg-white/5 font-mono text-[11px] text-slate-700 dark:text-slate-300 uppercase tracking-wider">
            <tr>
              <th class="p-3">Capability</th>
              <th class="p-3">Google Sheets / Excel</th>
              <th class="p-3">BetterPO</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200/60 dark:divide-white/[0.05] text-slate-700 dark:text-[#b3b3b3]">
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Calculation Accuracy</td><td class="p-3">Fragile formula dependencies</td><td class="p-3 text-emerald-600 dark:text-emerald-400 font-bold">100% Deterministic (0.0% Error)</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Live Chamber Sync</td><td class="p-3">Requires Google accounts / messy edit perms</td><td class="p-3 text-emerald-600 dark:text-emerald-400 font-bold">Instant 6-letter room code on any phone</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Speech &amp; DQ Timers</td><td class="p-3">None (separate phone app needed)</td><td class="p-3 text-emerald-600 dark:text-emerald-400 font-bold">Integrated with visual &amp; audio gavel cues</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Seating Layout</td><td class="p-3">Rigid rectangular cells</td><td class="p-3 text-emerald-600 dark:text-emerald-400 font-bold">Tactile grid matching physical room shape</td></tr>
            <tr><td class="p-3 font-semibold text-slate-900 dark:text-white">Tournament Legality</td><td class="p-3">Legal but awkward</td><td class="p-3 text-emerald-600 dark:text-emerald-400 font-bold">Zero AI, 100% NSDA / TOC compliant</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="space-y-4">
      <h2 class="text-2xl font-bold font-serif-editorial text-slate-900 dark:text-white tracking-tight">3. Developed by Elevate Debate</h2>
      <p class="text-slate-700 dark:text-[#b3b3b3] leading-relaxed">
        BetterPO is built by Elevate Debate (Elevate the Circuit), a non-profit debate educational initiative dedicated to providing free, high-performance technology tools and pedagogical curriculum for competitive high school speech and debate communities nationwide.
      </p>
    </section>
  </main>
  ${footerHtml}
</div>
`
  }
];

function buildRoute(route) {
  let html = baseTemplate;

  // Replace Title
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${route.title}</title>`);

  // Replace Meta Description
  html = html.replace(
    /<meta\s+name=["']description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="description" content="${route.description.replace(/"/g, '&quot;')}" />`
  );

  // Replace Canonical URL
  html = html.replace(
    /<link\s+rel=["']canonical["']\s+href=["'][\s\S]*?["']\s*\/?>/i,
    `<link rel="canonical" href="${route.canonical}" />`
  );

  // Replace Open Graph Tags
  html = html.replace(
    /<meta\s+property=["']og:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:title" content="${route.title.replace(/"/g, '&quot;')}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:description" content="${route.description.replace(/"/g, '&quot;')}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta property="og:url" content="${route.canonical}" />`
  );

  // Replace Twitter Card Tags
  html = html.replace(
    /<meta\s+name=["']twitter:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:title" content="${route.title.replace(/"/g, '&quot;')}" />`
  );
  html = html.replace(
    /<meta\s+name=["']twitter:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i,
    `<meta name="twitter:description" content="${route.description.replace(/"/g, '&quot;')}" />`
  );

  // Replace JSON-LD schema block
  const jsonLdString = JSON.stringify(route.jsonLd, null, 2);
  html = html.replace(
    /<script\s+type=["']application\/ld\+json["']>[\s\S]*?<\/script>/i,
    `<script type="application/ld+json">\n${jsonLdString}\n    </script>`
  );

  // Inject prerendered semantic HTML into <div id="root"></div>
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${route.bodyHtml}</div>`
  );

  // Ensure output directory exists and write index.html
  if (!fs.existsSync(route.outDir)) {
    fs.mkdirSync(route.outDir, { recursive: true });
  }

  const outFilePath = path.join(route.outDir, route.outFile);
  fs.writeFileSync(outFilePath, html, 'utf-8');
  console.log(`[Prerender] Generated: ${outFilePath}`);
}

// Prerender all target routes
for (const route of routes) {
  buildRoute(route);
}

// Generate dist/404.html (GitHub Pages SPA client fallback)
const fallbackHtml = baseTemplate;
fs.writeFileSync(path.join(distDir, '404.html'), fallbackHtml, 'utf-8');
console.log(`[Prerender] Generated: ${path.join(distDir, '404.html')}`);

// Ensure public files exist in dist
const publicFiles = ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'CNAME', 'favicon.svg'];
const publicDir = path.resolve(rootDir, 'public');

for (const file of publicFiles) {
  const src = path.join(publicDir, file);
  const dest = path.join(distDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`[Prerender] Copied: ${file} to dist/`);
  }
}

// Ensure assets are also mirrored into root assets/ and public/assets/ for any legacy deployment workflows
const distAssets = path.join(distDir, 'assets');
const rootAssets = path.join(rootDir, 'assets');
const publicAssets = path.join(publicDir, 'assets');

if (fs.existsSync(distAssets)) {
  if (!fs.existsSync(rootAssets)) fs.mkdirSync(rootAssets, { recursive: true });
  if (!fs.existsSync(publicAssets)) fs.mkdirSync(publicAssets, { recursive: true });

  const files = fs.readdirSync(distAssets);
  for (const f of files) {
    fs.copyFileSync(path.join(distAssets, f), path.join(rootAssets, f));
    fs.copyFileSync(path.join(distAssets, f), path.join(publicAssets, f));
  }
  console.log(`[Prerender] Synced assets to assets/ and public/assets/`);
}

console.log('[Prerender] Static pre-rendering completed successfully.');
