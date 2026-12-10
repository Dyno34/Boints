import React, { useRef } from 'react';
import { Download, Flag, Lock, Moon, Play, RotateCcw, Sun, Upload } from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { CareerState, Language, MetaProgression, ThemeMode } from '../logic/types';

interface TitleScreenProps {
  t: Dictionary;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  career: CareerState;
  meta: MetaProgression;
  hasExistingProgress: boolean;
  onStartOrContinue: () => void;
  onStartNewCareer: () => void;
  onExportSave: () => void;
  onImportSaveFile: (file: File) => void;
  importFeedback: { type: 'ok' | 'err'; text: string } | null;
}

export function TitleScreen({
  t,
  language,
  onChangeLanguage,
  theme,
  onToggleTheme,
  career,
  meta,
  hasExistingProgress,
  onStartOrContinue,
  onStartNewCareer,
  onExportSave,
  onImportSaveFile,
  importFeedback,
}: TitleScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="min-h-screen bg-[#E6E9EE] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between px-6 py-6 sm:px-10 sm:py-8">
      {/* Top strip: minimal wordmark, theme & language switchers */}
      <header className="w-full max-w-4xl mx-auto flex items-center justify-between gap-6">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <svg viewBox="0 0 36 28" className="w-8 h-6 shrink-0" aria-hidden="true">
            <path d="M2 22 L10 6 H26 L18 22 Z" className="fill-slate-800 dark:fill-slate-200" />
            <path d="M18 22 L26 6 H34 L26 22 Z" fill="#B91C1C" />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            GT4 B-Spec
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-900 hover:bg-slate-300/80 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 border border-slate-300/80 dark:border-slate-700 transition-colors whitespace-nowrap"
            aria-label={`${t.themeLabel}: ${theme === 'dark' ? t.themeDark : t.themeLight}`}
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
            )}
            <span>{theme === 'dark' ? t.themeDark : t.themeLight}</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-200/80 dark:bg-slate-900 rounded-lg border border-slate-300/80 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onChangeLanguage('it')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === 'it'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              IT
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                language === 'en'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Center Hero & Mode Selector */}
      <main className="w-full max-w-3xl mx-auto my-auto py-8 flex flex-col items-center text-center">
        <p className="text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          {t.appSubtitle}
        </p>
        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-slate-950 dark:text-white text-balance mb-4">
          {t.appTitle}
        </h1>
        <p className="max-w-xl text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed mb-8">
          {t.careerDesc}
        </p>

        {/* Mode Cards */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 text-left mb-6">
          {/* Career Mode (Active) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-xl p-6 shadow-sm flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {t.careerMode}
                </h2>
                <Flag className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" aria-hidden="true" />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {hasExistingProgress
                  ? `${t.dayLabel} ${career.day} · ${career.credits.toLocaleString()} ${t.creditsLabel} · ${t.phaseLabel} ${career.phase}`
                  : t.careerCardSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onStartOrContinue}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>{hasExistingProgress ? t.continueCareer : t.newCareer}</span>
              </button>

              {hasExistingProgress && (
                <button
                  type="button"
                  onClick={onStartNewCareer}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-medium border border-slate-300 dark:border-slate-700 transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.newCareer}</span>
                </button>
              )}
            </div>
          </div>

          {/* Short Mode (Visible, Disabled / Coming Soon for V1) */}
          <div className="bg-slate-200/70 dark:bg-slate-900/55 border border-slate-300/90 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5 opacity-75">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="font-display text-2xl font-bold text-slate-700 dark:text-slate-300">
                  {t.shortMode}
                </h2>
                <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.shortModeDesc}
              </p>
            </div>

            <button
              type="button"
              disabled
              aria-disabled="true"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-300 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-sm font-semibold cursor-not-allowed whitespace-nowrap"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>{t.comingSoon}</span>
            </button>
          </div>
        </div>

        {/* Save Export / Import Strip */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={onExportSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.exportSave}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.importSave}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportSaveFile(file);
              e.target.value = '';
            }}
          />

          {meta.totalRuns > 0 && (
            <span className="font-mono-num text-slate-500 dark:text-slate-400">
              {t.totalRuns}: {meta.totalRuns} · {t.bestPhase}: {meta.bestPhaseReached}
            </span>
          )}
        </div>

        {importFeedback && (
          <p
            role="status"
            className={`mt-3 text-xs font-medium ${
              importFeedback.type === 'ok'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {importFeedback.text}
          </p>
        )}
      </main>

      {/* Minimal footer */}
      <footer className="w-full max-w-4xl mx-auto text-center text-xs text-slate-500 dark:text-slate-400">
        <span>{t.worldMapSubtitle}</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>{t.phaseLabel} {career.phase}</span>
      </footer>
    </div>
  );
}
