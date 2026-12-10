import React from 'react';
import { RotateCcw, Skull } from 'lucide-react';
import { Dictionary } from '../i18n/dictionary';
import { CareerState, MetaProgression } from '../logic/types';

interface GameOverModalProps {
  t: Dictionary;
  career: CareerState;
  meta: MetaProgression;
  onStartNewRun: () => void;
}

export function GameOverModal({
  t,
  career,
  meta,
  onStartNewRun,
}: GameOverModalProps) {
  const isKo = career.status === 'gameover_ko';

  return (
    <section
      className="flex-1 flex flex-col items-center justify-center overflow-y-auto bg-slate-100 dark:bg-slate-950 p-4 sm:p-8"
      aria-labelledby="gameover-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl shadow-lg w-full max-w-md p-6 text-center space-y-5">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400 flex items-center justify-center">
          <Skull className="w-6 h-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 id="gameover-title" className="font-display text-2xl font-bold text-red-800 dark:text-red-400">
            {isKo ? t.gameOverKoTitle : t.gameOverBankruptTitle}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isKo ? t.gameOverKoDesc : t.gameOverBankruptDesc}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs font-mono-num">
          <div>
            <span className="block text-slate-500 dark:text-slate-400">{t.dayLabel}</span>
            <span className="font-bold text-slate-900 dark:text-white">{career.day}</span>
          </div>
          <div>
            <span className="block text-slate-500 dark:text-slate-400">{t.phaseLabel}</span>
            <span className="font-bold text-slate-900 dark:text-white">{career.phase}</span>
          </div>
          <div>
            <span className="block text-slate-500 dark:text-slate-400">{t.racesWonStat}</span>
            <span className="font-bold text-slate-900 dark:text-white">{career.driver.racesWon}</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
          {t.totalRuns}: {meta.totalRuns} · {t.bestPhase}: {t.phaseLabel} {meta.bestPhaseReached}
        </p>

        <button
          type="button"
          onClick={onStartNewRun}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-sm font-semibold transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{t.startNewRun}</span>
        </button>
      </div>
    </section>
  );
}
