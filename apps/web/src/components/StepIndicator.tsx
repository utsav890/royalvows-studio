import { Check } from 'lucide-react';
import clsx from 'clsx';

interface StepIndicatorProps {
  steps: { id: number; label: string; description: string }[];
  currentStep: number;
  onStepClick: (step: number) => void;
}

export function StepIndicator({ steps, currentStep, onStepClick }: StepIndicatorProps) {
  return (
    <div className="relative" role="navigation" aria-label="Wizard progress">
      <div className="relative flex items-center">
        {/* Connecting line */}
        <div className="absolute top-5 left-0 right-0 h-1 bg-champagne-200" aria-hidden="true">
          <div
            className="h-full bg-antique-gold-950 transition-all duration-300"
            style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
          />
        </div>

        {steps.map((step, _index) => (
          <button
            key={step.id}
            type="button"
            onClick={() => onStepClick(step.id)}
            disabled={step.id > currentStep}
            className="relative flex flex-col items-center z-10"
            aria-current={step.id === currentStep ? 'step' : undefined}
            aria-label={`Step ${step.id}: ${step.label}`}
          >
            <div
              className={clsx(
                'w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-300',
                step.id < currentStep
                  ? 'bg-emerald-500 text-white border-2 border-emerald-500'
                  : step.id === currentStep
                  ? 'bg-burgundy-950 text-white border-4 border-burgundy-950 shadow-lg shadow-burgundy-950/25'
                  : 'bg-white text-champagne-400 border-2 border-champagne-200'
              )}
            >
              {step.id < currentStep ? (
                <Check className="w-5 h-5" aria-hidden="true" />
              ) : (
                step.id
              )}
            </div>
            <span className={clsx(
              'mt-2 text-xs font-medium text-center max-w-[80px]',
              step.id <= currentStep ? 'text-burgundy-950' : 'text-champagne-500'
            )}>
              {step.label}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 text-center">
        <p className="text-sm text-champagne-600">
          Step {currentStep} of {steps.length}: {steps[currentStep - 1]?.description}
        </p>
      </div>
    </div>
  );
}