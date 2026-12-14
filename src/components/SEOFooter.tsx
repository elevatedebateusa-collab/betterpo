import React from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';

export const SEOFooter: React.FC = () => {
  return (
    <footer className="w-full bg-white dark:bg-[#0c0c0c] border-t border-slate-200 dark:border-white/[0.08] text-[#0A1128] dark:text-white font-sans transition-colors">
      {/* Discreet Persistent Navigation Bar */}
      <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 text-slate-600 dark:text-[#b3b3b3] font-mono">
          <Link to="/" className="font-bold text-slate-900 dark:text-white tracking-tight hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
            BetterPO
          </Link>
          <a
            href="https://elevatethecircuit.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-500 dark:text-[#727272] hover:text-[#006948] dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-0.5"
          >
            <span>elevatethecircuit</span>
            <ExternalLink className="w-2.5 h-2.5" />
          </a>
        </div>
      </div>
    </footer>
  );
};
export default SEOFooter;
