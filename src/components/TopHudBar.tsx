import React from 'react';
import { Car, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { Language, ThemeMode } from '../logic/types';

interface TopHudBarProps {
  t: Dictionary;
  language: Language;
  onToggleLanguage: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeCarLabel: string;
  activeCarPp: number | null;
  credits: number;
  infiniteCredits?: boolean;
  day: number;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
}

export function TopHudBar({
  t,
  language,
  onToggleLanguage,
  theme,
  onToggleTheme,
  activeCarLabel,
  activeCarPp,
  credits,
  infiniteCredits = false,
  day,
  onOpenGarage,
  onOpenSettings,
}: TopHudBarProps) {
  return (
    <header className="sticky top-0 z-30 w-full h-13 bg-slate-900 dark:bg-slate-950 text-slate-100 border-b border-slate-700/80 dark:border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-3">
      {/* Zone 1: Active Car button */}
      <button
        type="button"
        onClick={onOpenGarage}
        className="flex items-center gap-2 min-w-0 max-w-[40%] sm:max-w-xs text-left hover:text-amber-300 transition-colors whitespace-nowrap"
        aria-label={t.homeGarage}
      >
        <Car className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        <span className="text-xs sm:text-sm font-semibold truncate">{activeCarLabel}</span>
        {activeCarPp !== null && (
          <span className="hidden md:inline font-mono-num text-xs text-slate-400 shrink-0">
            {activeCarPp} PP
          </span>
        )}
      </button>

      {/* Zone 2: Credits & Day */}
      <div className="flex items-center gap-2.5 sm:gap-5 text-xs sm:text-sm font-mono-num shrink-0">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-amber-400 font-bold">{t.creditsLabel}</span>
          <span className="font-semibold text-white" data-testid="hud-credits">
            {infiniteCredits ? '∞' : credits.toLocaleString()}
          </span>
        </div>
        <span className="text-slate-600" aria-hidden="true">|</span>
        <div className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-400">{t.dayLabel}</span>
          <span className="font-semibold text-white" data-testid="hud-day">
            {day}
          </span>
        </div>
      </div>

      {/* Zone 3: Theme, Language & Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          aria-label={`${t.themeLabel}: ${theme === 'dark' ? t.themeDark : t.themeLight}`}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-slate-200" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={onToggleLanguage}
          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition-colors whitespace-nowrap"
          aria-label={t.languageLabel}
        >
          {language.toUpperCase()}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
          aria-label={t.settingsTitle}
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
