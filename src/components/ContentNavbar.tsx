import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, ArrowRight, ShieldCheck } from 'lucide-react';
import { useTheme } from '../lib/theme';

export const ContentNavbar: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const navLinks = [
    { path: '/guide', label: 'Precedence & Recency Guide' },
    { path: '/script', label: 'PO Script & Motions' },
    { path: '/about', label: 'Why BetterPO' },
  ];

  return (
    <header className="w-full h-16 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0c0c0c]/80 backdrop-blur-md sticky top-0 z-40 transition-colors">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-1.5 font-bold text-lg tracking-tight lowercase text-slate-900 dark:text-white select-none hover:opacity-85 transition-opacity"
            title="BetterPO Homepage"
          >
            <span>better</span>
            <span className="text-[#10b981] font-extrabold">po</span>
          </Link>

          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 dark:bg-emerald-500/20 text-[#006948] dark:text-emerald-300 border border-emerald-500/20 text-[11px] font-semibold font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-[#10b981]" />
            <span>NSDA Compliant</span>
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="hidden sm:flex items-center gap-1 md:gap-2 text-xs font-semibold">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-1.5 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white font-bold'
                    : 'text-slate-600 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions: Theme Toggle & Launch Chamber Button */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-500 dark:text-[#b3b3b3] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label="Toggle visual theme"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-slate-950 font-bold text-xs shadow-xs transition-transform active:scale-95"
          >
            <span>Launch Chamber</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
};
