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
