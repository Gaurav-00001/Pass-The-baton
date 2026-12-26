import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Feather,
  Pause,
  Play,
  SkipForward,
  Square,
} from 'lucide-react';
import { formatClock } from '../lib/format.ts';
import type { WorkoutPlan } from '../types.ts';

interface WorkoutScreenProps {
  plan: WorkoutPlan;
  onFinish: (completedMinutes: number) => void;
  onStop: () => void;
}

const PHASE_LABEL = {
  warmup: 'Warm up',
  main: 'Move',
  cooldown: 'Cool down',
} as const;

export const WorkoutScreen: React.FC<WorkoutScreenProps> = ({
  plan,
  onFinish,
  onStop,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [useEasier, setUseEasier] = useState(false);
  const [isRunning, setIsRunning] = useState(true);
  const [elapsedTotalSec, setElapsedTotalSec] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(plan.steps[0]?.durationSec ?? 45);
  const [confirmStop, setConfirmStop] = useState(false);

  const currentStep = plan.steps[stepIndex];
  const isLastStep = stepIndex >= plan.steps.length - 1;

  // Reset per-step state whenever moving to a new step
  useEffect(() => {
    const step = plan.steps[stepIndex];
    if (!step) return;
    setSecondsLeft(step.durationSec);
    setUseEasier(false);
    setIsRunning(true);
  }, [plan.steps, stepIndex]);

  // Countdown tick
  useEffect(() => {
    if (!isRunning || !currentStep || confirmStop) return;
    const id = window.setInterval(() => {
      setElapsedTotalSec((t) => t + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (stepIndex < plan.steps.length - 1) {
            setStepIndex((i) => i + 1);
            return 0;
          }
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, currentStep, stepIndex, plan.steps.length, confirmStop]);

  if (!currentStep) {
    return null;
  }

  const finishedLast = isLastStep && secondsLeft === 0;
  const displayName = useEasier ? currentStep.easierName : currentStep.name;
  const displayCue = useEasier ? currentStep.easierCue : currentStep.cue;
  const stepProgress =
    currentStep.durationSec > 0
      ? Math.min(1, Math.max(0, (currentStep.durationSec - secondsLeft) / currentStep.durationSec))
      : 1;
  const overallProgress = ((stepIndex + stepProgress) / plan.steps.length) * 100;

  const completeMinutes = Math.max(
    1,
    Math.round(Math.max(elapsedTotalSec, plan.totalSeconds * 0.5) / 60),
  );

  const handleNextOrFinish = () => {
    if (isLastStep) {
      onFinish(Math.max(1, Math.round(elapsedTotalSec / 60) || Math.round(plan.totalSeconds / 60)));
    } else {
      setStepIndex((i) => i + 1);
    }
  };

  return (
    <div className="screen-enter flex min-h-[100dvh] flex-1 flex-col justify-between px-5 pb-8 pt-6">
      <div>
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
              {plan.title}
            </p>
            <p className="mt-0.5 text-[12px] text-[#A4AEA5]">
              Move {stepIndex + 1} of {plan.steps.length} ·{' '}
              {plan.source === 'ai' ? 'AI-picked' : 'Smart plan'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmStop(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:bg-white/[0.08] hover:text-[#F4F7F2]"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Stop
          </button>
        </div>

        {/* Progress track */}
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div
            className="h-full rounded-full bg-[#B7FF00] transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(4, overallProgress))}%` }}
          />
        </div>

        {/* One-move hero card */}
        <section className="card-surface-hero mt-6 p-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B7FF00]/25 bg-[#B7FF00]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#B7FF00]">
            {PHASE_LABEL[currentStep.phase]}
            {useEasier ? ' · Easier' : ''}
          </span>

          <h1 className="mt-5 text-[28px] font-extrabold leading-[1.14] tracking-[-0.025em] text-[#F4F7F2]">
            {finishedLast ? 'Nicely done.' : displayName}
          </h1>

          <p className="mx-auto mt-3 max-w-[300px] text-[14px] leading-[1.55] text-[#A4AEA5]">
            {finishedLast
              ? 'Every single minute counts. Ready to pass the baton with a cheer?'
              : displayCue}
          </p>

          {/* Timer readout */}
          <div className="mt-7">
            <div className="mx-auto flex h-36 w-36 flex-col items-center justify-center rounded-full border border-[#B7FF00]/28 bg-black/30 shadow-[0_0_40px_rgba(183,255,0,0.08)]">
              <span className="text-[40px] font-extrabold tabular-nums tracking-[-0.03em] text-[#F4F7F2]">
                {formatClock(secondsLeft)}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
                {finishedLast ? 'Complete' : isRunning ? 'Moving' : 'Paused'}
              </span>
            </div>
          </div>

          {/* Inline secondary controls: Easier option + Skip */}
          {!finishedLast && (
            <div className="mt-7 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={useEasier}
                onClick={() => setUseEasier((prev) => !prev)}
                className={`inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[14px] border px-3 text-[13px] font-bold transition-all ${
                  useEasier
                    ? 'border-[#B7FF00] bg-[#B7FF00]/14 text-[#B7FF00]'
                    : 'border-white/[0.09] bg-white/[0.04] text-[#F4F7F2] hover:border-white/20'
                }`}
              >
                <Feather className="h-4 w-4" />
                {useEasier ? 'Easier on' : 'Easier option'}
              </button>

              <button
                type="button"
                onClick={handleNextOrFinish}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.09] bg-white/[0.04] px-3 text-[13px] font-bold text-[#F4F7F2] transition-all hover:border-white/20"
              >
                <SkipForward className="h-4 w-4" />
                {isLastStep ? 'Finish' : 'Skip'}
              </button>
            </div>
          )}
        </section>

        {/* Up next hint */}
        {!isLastStep && plan.steps[stepIndex + 1] && (
          <p className="mt-4 text-center text-[13px] text-[#A4AEA5]">
            Next: <span className="font-semibold text-[#F4F7F2]">{plan.steps[stepIndex + 1].name}</span>
          </p>
        )}
      </div>

      {/* Main action button */}
      <div className="mt-7">
        {finishedLast ? (
          <button
            type="button"
            className="btn-lime"
            onClick={() => onFinish(completeMinutes)}
          >
            Pass the baton
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        ) : (
          <button
            type="button"
            className="btn-lime"
            onClick={() => setIsRunning((r) => !r)}
          >
            {isRunning ? (
              <>
                <Pause className="h-[18px] w-[18px]" strokeWidth={2.5} />
                Pause timer
              </>
            ) : (
              <>
                <Play className="h-[18px] w-[18px]" strokeWidth={2.5} />
                Resume timer
              </>
            )}
          </button>
        )}
      </div>

      {/* Calm stop confirmation overlay */}
      {confirmStop && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stop-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-5 backdrop-blur-sm"
        >
          <div className="card-surface w-full max-w-[360px] p-5">
            <h2
              id="stop-dialog-title"
              className="text-[20px] font-extrabold tracking-[-0.02em] text-[#F4F7F2]"
            >
              Wrap up here?
            </h2>
            <p className="mt-2 text-[14px] leading-[1.5] text-[#A4AEA5]">
              Stopping early is always okay. You can pass the baton now or head straight home.
            </p>
            <div className="mt-5 space-y-2">
              <button
                type="button"
                className="btn-lime"
                onClick={() => setConfirmStop(false)}
              >
                Keep going
              </button>
              <button
                type="button"
                className="btn-ghost w-full"
                onClick={() => onFinish(Math.max(1, Math.round(elapsedTotalSec / 60)))}
              >
                Done — pass the baton
              </button>
              <button
                type="button"
                onClick={onStop}
                className="w-full py-2.5 text-[13px] font-semibold text-[#A4AEA5] hover:text-[#F4F7F2]"
              >
                Return home
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
