import React, { useState } from 'react';
import { AlertTriangle, ArrowLeft, Award, CheckCircle2, ShieldAlert } from 'lucide-react';
import { LICENCE_EXAMS } from '../data/licences';
import { Dictionary } from '../i18n/dictionary';
import { canAttemptLicence, LicenceAttemptOutcome } from '../logic/simulation';
import { CareerState, Language, LicenceExam } from '../logic/types';

interface LicenceModalProps {
  t: Dictionary;
  language: Language;
  career: CareerState;
  onAttemptExam: (exam: LicenceExam) => LicenceAttemptOutcome;
  onClose: () => void;
}

/**
 * Centro Patenti B-Spec:
 * mostra tutte le licenze (B, A, IB, IA, S), i requisiti minimi di livello/skill
 * e avverte esplicitamente quando il pilota rischia di perdere la tassa d'iscrizione.
 */
export function LicenceModal({
  t,
  language,
  career,
  onAttemptExam,
  onClose,
}: LicenceModalProps) {
  // Risultato dell'ultimo tentativo d'esame mostrato come banner di riscontro
  const [feedback, setFeedback] = useState<{
    examCode: string;
    passed: boolean;
    xpEarned: number;
  } | null>(null);

  // Avvia la prova d'esame e salva il feedback se i crediti erano sufficienti
  const handleAttempt = (exam: LicenceExam) => {
    const outcome = onAttemptExam(exam);
    if (!outcome.insufficientFunds && !outcome.alreadyOwned) {
      setFeedback({
        examCode: exam.code,
        passed: outcome.passed,
        xpEarned: outcome.xpEarned,
      });
    }
  };

  return (
    <section
      className="flex-1 flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950"
      aria-labelledby="licence-page-title"
    >
      {/* Intestazione con riepilogo livello e abilità attuali del pilota */}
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
              <Award className="w-4.5 h-4.5 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h1 id="licence-page-title" className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                  {t.licenceCentre}
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {t.pilotLevel} {career.driver.level} · {t.skillStat}: {career.driver.skill}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-4 space-y-4">
          {feedback && (
            <div
              role="status"
              className={`rounded-lg border px-4 py-2.5 text-xs sm:text-sm font-medium ${
                feedback.passed
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-200 dark:border-red-800 text-red-900 dark:text-red-200'
              }`}
            >
              {feedback.passed
                ? `${feedback.examCode}: ${t.licencePassMsg} (+${feedback.xpEarned} ${t.xpLabel})`
                : `${feedback.examCode}: ${t.licenceFailMsg}`}
            </div>
          )}

          {/* Elenco esami patente con indicatore di preparazione e stato conseguito/disponibile */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
            {LICENCE_EXAMS.map((exam) => {
              const owned = career.licences.includes(exam.code);
              const readiness = canAttemptLicence(career.driver, exam);
              const canAfford = career.credits >= exam.entryFeeCr;

              return (
                <div
                  key={exam.code}
                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    owned ? 'bg-emerald-50/30 dark:bg-emerald-950/20' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {language === 'it' ? exam.nameIt : exam.nameEn}
                      </h3>
                      <span className="text-[11px] font-mono-num text-slate-500 dark:text-slate-400">
                        · {t.minPilotReq}: Lv.{exam.minPilotLevel} · {t.skillStat} {exam.minSkill}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {language === 'it' ? exam.descIt : exam.descEn} — {language === 'it' ? exam.unlocksIt : exam.unlocksEn}
                    </p>
                    {!owned && (
                      <div
                        className={`flex items-center gap-1.5 text-[11px] font-medium pt-0.5 ${
                          readiness.ready
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {readiness.ready ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.readyToPass}</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.underLeveledWarning}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="font-mono-num text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-400 whitespace-nowrap">
                      {exam.entryFeeCr.toLocaleString()} {t.creditsLabel}
                    </span>

                    {owned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        {t.licenceOwned}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleAttempt(exam)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          !canAfford
                            ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                            : readiness.ready
                            ? 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                            : 'bg-red-700 hover:bg-red-800 text-white'
                        }`}
                      >
                        {!readiness.ready && canAfford && (
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{canAfford ? t.attemptExam : t.insufficientCredits}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

