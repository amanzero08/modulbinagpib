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
  return (
    <nav
      aria-label="Tahapan pengisian form"
      className="border-b border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-[1440px] overflow-x-auto px-4 sm:px-6 lg:px-8">
        <ol className="flex min-w-max items-center justify-between gap-2 py-3">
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
                    className={`group flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gpib-blue ${
                      disabled
                        ? 'cursor-not-allowed opacity-40'
                        : isCurrent
                        ? 'bg-gpib-blue-dark/5 text-gpib-blue'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold transition-colors ${
                        isCurrent
                          ? 'border-gpib-blue bg-gpib-blue text-white'
                          : isCompleted
                          ? 'border-emerald-700 bg-emerald-700 text-white'
                          : 'border-slate-300 bg-white text-slate-500'
                      }`}
                    >
                      {isCompleted && !isCurrent ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        step.index
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-medium text-slate-500 whitespace-nowrap">
                        {step.shortLabel}
                      </span>
                      <span
                        className={`block text-xs font-semibold whitespace-nowrap ${
                          isCurrent ? 'text-gpib-blue' : 'text-slate-800'
                        }`}
                      >
                        {step.title}
                      </span>
                    </span>
                  </button>
                </li>
                {idx < FORM_STEPS.length - 1 && (
                  <li aria-hidden="true" className="hidden h-px w-5 shrink-0 bg-slate-200 xl:block" />
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </div>
    </nav>
  );
};
