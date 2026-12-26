import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Armchair, BatteryLow, BatteryMedium, BatteryFull, LayoutGrid, Move } from 'lucide-react';
import type { CheckInInput, EnergyChoice, SpaceChoice, TimeChoice } from '../types.ts';

interface CheckInScreenProps {
  suggestedMoveId: string | null;
  suggestedMoveName: string | null;
  building: boolean;
  onBack: () => void;
  onBuildPlan: (input: CheckInInput) => void;
}

const TIME_OPTIONS: Array<{ value: TimeChoice; label: string; sub: string }> = [
  { value: 2, label: '2 min', sub: 'Micro reset' },
  { value: 10, label: '10 min', sub: 'Steady flow' },
  { value: 20, label: '20 min', sub: 'Full gentle set' },
];

const SPACE_OPTIONS: Array<{
  value: SpaceChoice;
  label: string;
  sub: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'seated',
    label: 'Seated',
    sub: 'Chair or couch',
    icon: <Armchair className="h-[18px] w-[18px]" />,
  },
  {
    value: 'small',
    label: 'Small spot',
    sub: 'Next to a wall or mat',
    icon: <LayoutGrid className="h-[18px] w-[18px]" />,
  },
  {
    value: 'open',
    label: 'Open room',
    sub: 'Room to step around',
    icon: <Move className="h-[18px] w-[18px]" />,
  },
];

const ENERGY_OPTIONS: Array<{
  value: EnergyChoice;
  label: string;
  sub: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'low',
    label: 'Low',
    sub: 'Slow & easy',
    icon: <BatteryLow className="h-[18px] w-[18px]" />,
  },
  {
    value: 'steady',
    label: 'Steady',
    sub: 'Moderate pace',
    icon: <BatteryMedium className="h-[18px] w-[18px]" />,
  },
  {
    value: 'ready',
    label: 'Ready',
    sub: 'Bit more zip',
    icon: <BatteryFull className="h-[18px] w-[18px]" />,
  },
];

export const CheckInScreen: React.FC<CheckInScreenProps> = ({
  suggestedMoveId,
  suggestedMoveName,
  building,
  onBack,
  onBuildPlan,
}) => {
  const [time, setTime] = useState<TimeChoice>(10);
  const [space, setSpace] = useState<SpaceChoice>('small');
  const [energy, setEnergy] = useState<EnergyChoice>('steady');

  const handleSubmit = () => {
    onBuildPlan({
      time,
      space,
      energy,
      suggestedMoveId,
    });
  };

  return (
    <div className="screen-enter flex min-h-[100dvh] flex-1 flex-col justify-between px-5 pb-28 pt-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:text-[#F4F7F2]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <h1 className="mt-4 text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F7F2]">
          Quick check-in
        </h1>
        <p className="mt-1.5 text-[14px] text-[#A4AEA5]">
          Three quick picks. We’ll match beginner-safe moves to right now.
        </p>

        {suggestedMoveName && (
          <div className="mt-4 rounded-[14px] border border-[#B7FF00]/22 bg-[#B7FF00]/[0.07] px-3.5 py-2.5">
            <p className="text-[12px] font-semibold text-[#B7FF00]">
              We’ll weave in your crew’s pick: {suggestedMoveName}
            </p>
          </div>
        )}

        {/* Q1: Time */}
        <section className="mt-6">
          <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
            1 · How much time fits?
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {TIME_OPTIONS.map((opt) => {
              const selected = time === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTime(opt.value)}
                  aria-pressed={selected}
                  className={`rounded-[16px] border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#B7FF00] bg-[#B7FF00]/12 text-[#F4F7F2]'
                      : 'border-white/[0.09] bg-[#0E1410] text-[#F4F7F2] hover:border-white/20'
                  }`}
                >
                  <p className={`text-[18px] font-extrabold ${selected ? 'text-[#B7FF00]' : ''}`}>
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#A4AEA5]">{opt.sub}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Q2: Space */}
        <section className="mt-6">
          <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
            2 · What space do you have?
          </h2>
          <div className="space-y-2">
            {SPACE_OPTIONS.map((opt) => {
              const selected = space === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSpace(opt.value)}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-[16px] border px-4 py-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#B7FF00] bg-[#B7FF00]/12'
                      : 'border-white/[0.09] bg-[#0E1410] hover:border-white/20'
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      selected
                        ? 'bg-[#B7FF00] text-[#101800]'
                        : 'bg-white/[0.06] text-[#A4AEA5]'
                    }`}
                  >
                    {opt.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-[#F4F7F2]">{opt.label}</p>
                    <p className="text-[12px] text-[#A4AEA5]">{opt.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Q3: Energy */}
        <section className="mt-6">
          <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
            3 · How’s your energy today?
          </h2>
          <div className="grid grid-cols-3 gap-2.5">
            {ENERGY_OPTIONS.map((opt) => {
              const selected = energy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEnergy(opt.value)}
                  aria-pressed={selected}
                  className={`flex flex-col items-start rounded-[16px] border p-3.5 text-left transition-all ${
                    selected
                      ? 'border-[#B7FF00] bg-[#B7FF00]/12'
                      : 'border-white/[0.09] bg-[#0E1410] hover:border-white/20'
                  }`}
                >
                  <span className={selected ? 'text-[#B7FF00]' : 'text-[#A4AEA5]'}>
                    {opt.icon}
                  </span>
                  <p className="mt-2 text-[15px] font-bold text-[#F4F7F2]">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#A4AEA5]">{opt.sub}</p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Main action */}
      <div className="mt-7">
        <button type="button" className="btn-lime" disabled={building} onClick={handleSubmit}>
          {building ? 'Preparing your moves...' : 'Begin guided workout'}
          <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};
