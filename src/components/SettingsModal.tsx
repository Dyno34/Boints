import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Car,
  Check,
  Coins,
  Download,
  FastForward,
  Gauge,
  Home,
  Map,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  Wrench,
} from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { DebugFlags, Language, MapStyle, ThemeMode } from '../logic/types';

interface SettingsModalProps {
  t: Dictionary;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  mapStyle: MapStyle;
  onChangeMapStyle: (style: MapStyle) => void;
  debug: DebugFlags;
  onToggleDebugFlag: (key: keyof DebugFlags) => void;
  onAddDebugCredits: () => void;
  onUnlockAllLicences: () => void;
  onBoostDriver: () => void;
  onFillGarageAllCars: () => void;
  onAdvanceDays: () => void;
  onRepairActiveCar: () => void;
  hasActiveCar: boolean;
  onExportSave: () => void;
  onImportSaveFile: (file: File) => void;
  onReturnToTitle: () => void;
  onResetCareer: () => void;
  onClose: () => void;
  importFeedback: { type: 'ok' | 'err'; text: string } | null;
}

export function SettingsModal({
  t,
  language,
  onChangeLanguage,
  theme,
  onChangeTheme,
  mapStyle,
  onChangeMapStyle,
  debug,
  onToggleDebugFlag,
  onAddDebugCredits,
  onUnlockAllLicences,
  onBoostDriver,
  onFillGarageAllCars,
  onAdvanceDays,
  onRepairActiveCar,
  hasActiveCar,
  onExportSave,
  onImportSaveFile,
  onReturnToTitle,
  onResetCareer,
  onClose,
  importFeedback,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [debugFeedback, setDebugFeedback] = useState<string | null>(null);

  const runDebugAction = (label: string, fn: () => void) => {
    fn();
    setDebugFeedback(`${t.debugAppliedMsg} (${label})`);
  };

  const mapOptions: {
    id: MapStyle;
    title: string;
    desc: string;
    swatchLight: string;
    swatchDark: string;
  }[] = [
    {
      id: 'gt4_classic',
      title: t.mapStyleGt4,
      desc: t.mapStyleGt4Desc,
      swatchLight: 'linear-gradient(135deg, #F4F6F9 0%, #CDD4DF 100%)',
      swatchDark: 'linear-gradient(135deg, #1E293B 0%, #080C15 100%)',
    },
    {
      id: 'gt7_topographic',
      title: t.mapStyleTopographic,
      desc: t.mapStyleTopographicDesc,
      swatchLight: 'linear-gradient(135deg, #F7F5EE 0%, #BCE0DE 100%)',
      swatchDark: 'linear-gradient(135deg, #132A38 0%, #060E15 100%)',
    },
    {
      id: 'gt2_blueprint',
      title: t.mapStyleBlueprint,
      desc: t.mapStyleBlueprintDesc,
      swatchLight: 'linear-gradient(135deg, #F4F7FC 0%, #BED2EB 100%)',
      swatchDark: 'linear-gradient(135deg, #0E223D 0%, #040B16 100%)',
    },
    {
      id: 'txr_highway',
      title: t.mapStyleHighway,
      desc: t.mapStyleHighwayDesc,
      swatchLight: 'linear-gradient(135deg, #E2E5EA 0%, #64748B 100%)',
      swatchDark: 'linear-gradient(135deg, #1E2430 0%, #07090D 100%)',
    },
  ];

  const debugToggles: { key: keyof DebugFlags; label: string }[] = [
    { key: 'infiniteCredits', label: t.debugInfiniteCredits },
    { key: 'unlockAllEvents', label: t.debugUnlockAllEvents },
    { key: 'unlockAllInvites', label: t.debugUnlockAllInvites },
    { key: 'noSnodoGameOver', label: t.debugNoSnodoKo },
  ];

  return (
    <section
      className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
      aria-labelledby="settings-page-title"
    >
      {/* Full-Screen Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.backToMap}</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4.5 h-4.5 text-slate-800 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <h1 id="settings-page-title" className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {t.settingsTitle}
              </h1>
            </div>
          </div>
        </div>
      </div>

      {/* Compact Centered Vertical Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-4 space-y-4">
          {/* Theme & Language Compact Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">{t.themeLabel}</span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => onChangeTheme('light')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    theme === 'light'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.themeLight}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTheme('dark')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    theme === 'dark'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {t.themeDark}
                </button>
              </div>
            </div>

            <div className="px-4 py-2.5 flex items-center justify-between gap-4">
              <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">{t.languageLabel}</span>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => onChangeLanguage('it')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    language === 'it'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Italiano
                </button>
                <button
                  type="button"
                  onClick={() => onChangeLanguage('en')}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    language === 'en'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* World Map Background Compact Radio List */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <Map className="w-4 h-4 text-slate-700 dark:text-amber-400" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                {t.mapStyleLabel}
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800" role="radiogroup" aria-label={t.mapStyleLabel}>
              {mapOptions.map((opt) => {
                const selected = mapStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeMapStyle(opt.id)}
                    className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                      selected
                        ? 'bg-slate-50 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <span
                      className="w-7 h-7 rounded-md border border-slate-300 dark:border-slate-700 shrink-0"
                      style={{ background: theme === 'dark' ? opt.swatchDark : opt.swatchLight }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-3">
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {opt.title}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {opt.desc}
                      </span>
                    </span>
                    <span className="w-4 shrink-0 flex justify-end">
                      {selected && <Check className="w-4 h-4 text-slate-900 dark:text-amber-400" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Debug & Sandbox Tools */}
          <div className="space-y-3 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/40 dark:bg-amber-950/20 p-4">
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-300">
                {t.debugSectionTitle}
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {t.debugSectionDesc}
              </p>
            </div>

            {/* Persistent Debug Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {debugToggles.map((item) => {
                const active = debug[item.key];
                return (
                  <label
                    key={item.key}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-amber-500 bg-amber-100/70 dark:bg-amber-900/40 text-slate-950 dark:text-amber-100'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => onToggleDebugFlag(item.key)}
                      className="h-4 w-4 accent-slate-900 dark:accent-amber-500 shrink-0"
                    />
                  </label>
                );
              })}
            </div>

            {/* One-click Sandbox Actions */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => runDebugAction(t.debugAddCredits, onAddDebugCredits)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Coins className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugAddCredits}</span>
              </button>
              <button
                type="button"
                onClick={() => runDebugAction(t.debugUnlockLicences, onUnlockAllLicences)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Award className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugUnlockLicences}</span>
              </button>
              <button
                type="button"
                onClick={() => runDebugAction(t.debugMaxDriver, onBoostDriver)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Gauge className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugMaxDriver}</span>
              </button>
              <button
                type="button"
                onClick={() => runDebugAction(t.debugFillGarage, onFillGarageAllCars)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Car className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugFillGarage}</span>
              </button>
              <button
                type="button"
                onClick={() => runDebugAction(t.debugAdvanceWeek, onAdvanceDays)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <FastForward className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugAdvanceWeek}</span>
              </button>
              <button
                type="button"
                disabled={!hasActiveCar}
                onClick={() => runDebugAction(t.debugServiceCar, onRepairActiveCar)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Wrench className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
                <span className="truncate">{t.debugServiceCar}</span>
              </button>
            </div>

            {debugFeedback && (
              <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {debugFeedback}
              </p>
            )}
          </div>

          {/* Export / Import & Career Navigation Compact Row */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={onExportSave}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.exportSave}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.importSave}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onReturnToTitle();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors"
              >
                <Home className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="truncate">{t.appTitle}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetCareer();
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/60 text-red-700 dark:text-red-300 text-xs font-semibold border border-red-200 dark:border-red-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.newCareer}</span>
              </button>
            </div>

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

            {importFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  importFeedback.type === 'ok'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {importFeedback.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
