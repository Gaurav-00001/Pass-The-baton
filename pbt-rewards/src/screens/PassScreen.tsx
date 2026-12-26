import React, { useState } from 'react';
import { ArrowLeft, Check, Send } from 'lucide-react';
import { SUGGESTABLE_MOVES } from '../data/moves.ts';
import { getInitial } from '../lib/format.ts';
import type { CrewSnapshot } from '../types.ts';

interface PassScreenProps {
  snapshot: CrewSnapshot;
  mode: 'completed' | 'skipped_kindly';
  durationMin: number | null;
  busy: boolean;
  onBack: () => void;
  onSendPass: (params: {
    toMemberId: string;
    suggestedMoveId: string | null;
    cheer: string;
  }) => void;
}

const CHEER_CHIPS_DONE = [
  'Cheering you on!',
  'Even 2 min counts today.',
  'No rush — whenever ready.',
  'Small steps, steady crew.',
];

const CHEER_CHIPS_SKIP = [
  'Taking a rest day, passing gently.',
  'Not today on my end — cheering for you!',
  'Low energy day, no pressure.',
];

export const PassScreen: React.FC<PassScreenProps> = ({
  snapshot,
  mode,
  durationMin,
  busy,
  onBack,
  onSendPass,
}) => {
  const otherMembers = snapshot.members.filter((m) => m.id !== snapshot.currentMemberId);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    otherMembers[0]?.id ?? snapshot.currentMemberId,
  );
  const [suggestedMoveId, setSuggestedMoveId] = useState<string>(
    mode === 'completed' ? SUGGESTABLE_MOVES[0]?.id ?? '' : '',
  );
  const [cheer, setCheer] = useState<string>(
    mode === 'completed' ? CHEER_CHIPS_DONE[0] : CHEER_CHIPS_SKIP[0],
  );

  const isSolo = otherMembers.length === 0;
  const chips = mode === 'completed' ? CHEER_CHIPS_DONE : CHEER_CHIPS_SKIP;

  const handleSubmit = () => {
    onSendPass({
      toMemberId: selectedMemberId,
      suggestedMoveId: suggestedMoveId || null,
      cheer: cheer.trim(),
    });
  };

  return (
    <div className="screen-enter flex min-h-[100dvh] flex-1 flex-col justify-between px-5 pb-8 pt-6">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:text-[#F4F7F2]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <h1 className="mt-4 text-[28px] font-extrabold leading-[1.14] tracking-[-0.025em] text-[#F4F7F2]">
          {mode === 'completed' ? 'Pass the baton' : 'Pass, not today'}
        </h1>
        <p className="mt-1.5 text-[14px] leading-[1.5] text-[#A4AEA5]">
          {mode === 'completed'
            ? durationMin
              ? `Great showing up for ${durationMin} min. Choose a friend and leave a short cheer.`
              : 'Every rep moves you forward. Choose a friend and leave a short cheer.'
            : 'Rest days are part of staying consistent. No penalty, zero guilt.'}
        </p>

        {/* Choose next friend */}
        <section className="mt-6">
          <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
            Send to
          </h2>
          {isSolo ? (
            <div className="card-surface p-4">
              <p className="text-[14px] font-semibold text-[#F4F7F2]">
                Just you in the crew for now.
              </p>
              <p className="mt-1 text-[13px] text-[#A4AEA5]">
                This log saves straight to your crew trail. Invite friends from the Crew tab anytime.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {otherMembers.map((member) => {
                const selected = selectedMemberId === member.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setSelectedMemberId(member.id)}
                    aria-pressed={selected}
                    className={`flex w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left transition-all ${
                      selected
                        ? 'border-[#B7FF00] bg-[#B7FF00]/12'
                        : 'border-white/[0.09] bg-[#0E1410] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl text-[14px] font-extrabold ${
                          selected
                            ? 'bg-[#B7FF00] text-[#101800]'
                            : 'bg-white/[0.07] text-[#F4F7F2]'
                        }`}
                      >
                        {getInitial(member.firstName)}
                      </div>
                      <div>
                        <p className="text-[15px] font-bold text-[#F4F7F2]">
                          {member.firstName}
                        </p>
                        {member.isDemoBot && (
                          <p className="text-[11px] font-medium text-[#A4AEA5]">
                            Demo friend (fictional)
                          </p>
                        )}
                      </div>
                    </div>

                    {selected && (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#B7FF00] text-[#101800]">
                        <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Suggested move */}
        <section className="mt-6">
          <label
            htmlFor="suggested-move-select"
            className="mb-2 block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
          >
            Suggest a beginner-safe move (optional)
          </label>
          <select
            id="suggested-move-select"
            value={suggestedMoveId}
            onChange={(e) => setSuggestedMoveId(e.target.value)}
            className="input-dark"
          >
            <option value="">No specific move — dealer’s choice</option>
            {SUGGESTABLE_MOVES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </section>

        {/* Cheer note */}
        <section className="mt-6">
          <label
            htmlFor="cheer-note"
            className="mb-2 block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
          >
            Short cheer
          </label>
          <textarea
            id="cheer-note"
            rows={2}
            maxLength={140}
            value={cheer}
            onChange={(e) => setCheer(e.target.value)}
            placeholder="Write something encouraging..."
            className="input-dark min-h-[82px] resize-none"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setCheer(chip)}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                  cheer === chip
                    ? 'border-[#B7FF00]/50 bg-[#B7FF00]/14 text-[#B7FF00]'
                    : 'border-white/[0.09] bg-white/[0.04] text-[#A4AEA5] hover:text-[#F4F7F2]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Main action */}
      <div className="mt-7">
        <button type="button" className="btn-lime" disabled={busy} onClick={handleSubmit}>
          <Send className="h-[17px] w-[17px]" strokeWidth={2.5} />
          {busy
            ? 'Passing...'
            : isSolo
              ? 'Save to trail'
              : mode === 'completed'
                ? 'Send baton'
                : 'Pass gently'}
        </button>
      </div>
    </div>
  );
};
