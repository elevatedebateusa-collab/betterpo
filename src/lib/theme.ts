import { useState, useEffect } from 'react';

export type Theme = 'dark' | 'light';

export const getStoredTheme = (): Theme => {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('betterpo_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch (e) {
    // Local storage access fallback
  }
  return 'light';
};

export const applyThemeToDocument = (theme: Theme) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'light') {
    root.classList.remove('dark');
    root.classList.add('light');
    root.setAttribute('data-theme', 'light');
    root.style.colorScheme = 'light';   
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
    root.setAttribute('data-theme', 'dark');
    root.style.colorScheme = 'dark';
  }
  try {
    localStorage.setItem('betterpo_theme', theme);
  } catch (e) {
    // Ignore storage quota or security errors
  }
};

export const useTheme = () => {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Sync theme changes across browser tabs or windows
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'betterpo_theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
        setThemeState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (next: Theme) => {
    setThemeState(next);
  };

  return { theme, toggleTheme, setTheme };
};
