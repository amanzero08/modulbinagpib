import React from 'react';
import { Check } from 'lucide-react';

export interface StepDefinition {
  index: number;
  shortLabel: string;
  title: string;
}

export const FORM_STEPS: StepDefinition[] = [
  { index: 0, shortLabel: 'Bagian 0', title: 'Identitas & Materi' },
  { index: 1, shortLabel: 'Langkah 1', title: 'Kemampuan Utama' },
  { index: 2, shortLabel: 'Langkah 2', title: 'Karakter Kristus' },
  { index: 3, shortLabel: 'Langkah 3', title: 'Perilaku Kunci' },
  { index: 4, shortLabel: 'Langkah 4', title: 'Dimensi TIK' },
  { index: 5, shortLabel: 'Langkah 5', title: 'Tim Penulis' },
];

interface FormStepperProps {
  currentStep: number;
  stepStatuses: Array<'completed' | 'incomplete'>;
  isDeletedMaterial: boolean;
  onSelectStep: (stepIndex: number) => void;
}

export const FormStepper: React.FC<FormStepperProps> = ({
  currentStep,
  stepStatuses,
  isDeletedMaterial,
  onSelectStep,
}) => {
  const total = FORM_STEPS.length;
  const completedCount = stepStatuses.filter((status) => status === 'completed').length;
  const percent = Math.round((completedCount / total) * 100);

  return (
    <>
      {/* Desktop stepper */}
      <nav
        aria-label="Tahapan pengisian form"
        className="hidden border-b border-line bg-surface lg:block"
      >
        <div className="mx-auto flex max-w-app items-center gap-6 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1 overflow-x-auto">
            <ol className="flex w-full min-w-max items-center gap-1 py-3">
              {FORM_STEPS.map((step, idx) => {
                const isCurrent = currentStep === step.index;
                const isCompleted = stepStatuses[step.index] === 'completed';
                const disabled = isDeletedMaterial && step.index > 0;

                return (
                  <React.Fragment key={step.index}>
                    <li className="flex-1">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => onSelectStep(step.index)}
                        className={`group flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          disabled
                            ? 'cursor-not-allowed border-transparent opacity-40'
                            : isCurrent
                            ? 'border-brand-line bg-brand-soft/80 text-brand shadow-xs'
                            : isCompleted
                            ? 'border-transparent hover:border-success-line hover:bg-success-soft/50'
                            : 'border-transparent hover:bg-surface-muted'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-nano font-semibold transition-colors duration-200 ${
                            isCurrent
                              ? 'border-brand bg-brand text-surface shadow-xs'
                              : isCompleted
                              ? 'border-success-line bg-success-soft text-success-strong'
                              : 'border-line-strong bg-surface text-faint group-hover:border-line-stronger group-hover:text-muted'
                          }`}
                        >
                          {isCompleted && !isCurrent ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            step.index
                          )}
                        </span>
                        <span className="min-w-0">
                          <span
                            className={`block text-nano font-semibold tracking-widest uppercase whitespace-nowrap ${
                              isCurrent ? 'text-brand/80' : 'text-faint'
                            }`}
                          >
                            {step.shortLabel}
                          </span>
                          <span
                            className={`block text-xs font-semibold whitespace-nowrap ${
                              isCurrent ? 'text-brand-deep' : 'text-ink-soft'
                            }`}
                          >
                            {step.title}
                          </span>
                        </span>
                      </button>
                    </li>
                    {idx < total - 1 && (
                      <li
                        aria-hidden="true"
                        className={`hidden h-px w-4 shrink-0 rounded-full sm:block ${
                          isCompleted ? 'bg-success-line-strong' : 'bg-line'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </ol>
          </div>

          <div className="hidden w-36 shrink-0 xl:block" aria-hidden="true">
            <div className="flex items-baseline justify-between text-nano font-medium text-faint">
              <span>Progres pengisian</span>
              <span className="font-mono font-semibold text-ink-soft tabular-nums">
                {completedCount}/{total}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-sunken">
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile-native step switcher */}
      <nav
        aria-label="Tahapan pengisian form"
        className="border-b border-line bg-surface lg:hidden"
      >
        <div className="scrollbar-none flex gap-2 overflow-x-auto px-4 pt-2.5 pb-2">
          {FORM_STEPS.map((step) => {
            const isCurrent = currentStep === step.index;
            const isCompleted = stepStatuses[step.index] === 'completed';
            const disabled = isDeletedMaterial && step.index > 0;

            return (
              <button
                key={step.index}
                type="button"
                disabled={disabled}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`${step.shortLabel}: ${step.title}`}
                onClick={() => onSelectStep(step.index)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${
                  isCurrent
                    ? 'border-brand bg-brand text-surface shadow-sm'
                    : isCompleted
                    ? 'border-success-line bg-success-soft text-success-strong'
                    : 'border-line bg-surface text-body'
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                    isCurrent
                      ? 'bg-white/15 text-surface'
                      : isCompleted
                      ? 'bg-success-line/40 text-success-strong'
                      : 'bg-surface-sunken text-faint'
                  }`}
                >
                  {isCompleted && !isCurrent ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    step.index
                  )}
                </span>
                {step.shortLabel}
              </button>
            );
          })}
        </div>
        <div className="mx-4 mb-2.5 flex gap-1" aria-hidden="true">
          {FORM_STEPS.map((step) => {
            const isCurrent = currentStep === step.index;
            const isCompleted = stepStatuses[step.index] === 'completed';
            return (
              <span
                key={step.index}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  isCurrent ? 'bg-brand' : isCompleted ? 'bg-success' : 'bg-surface-sunken'
                }`}
              />
            );
          })}
        </div>
      </nav>
    </>
  );
};
