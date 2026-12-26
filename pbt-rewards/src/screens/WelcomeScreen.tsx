import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles, UserPlus, Users } from 'lucide-react';
import { BatonMark } from '../components/BatonMark.tsx';
import { getSavedFirstName } from '../lib/store.ts';
import { isSupabaseConfigured } from '../lib/supabase.ts';

interface WelcomeScreenProps {
  initialInviteCode: string | null;
  busy: boolean;
  error: string | null;
  onClearError: () => void;
  onCreateCrew: (firstName: string, crewName: string) => void;
  onJoinCrew: (firstName: string, inviteCode: string) => void;
  onTryDemo: (firstName: string) => void;
}

type Mode = 'intro' | 'create' | 'join';

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  initialInviteCode,
  busy,
  error,
  onClearError,
  onCreateCrew,
  onJoinCrew,
  onTryDemo,
}) => {
  const [mode, setMode] = useState<Mode>(initialInviteCode ? 'join' : 'intro');
  const [firstName, setFirstName] = useState<string>(() => getSavedFirstName());
  const [crewName, setCrewName] = useState<string>('');
  const [inviteCode, setInviteCode] = useState<string>(initialInviteCode ?? '');

  const trimmedName = firstName.trim();

  const switchMode = (next: Mode) => {
    onClearError();
    setMode(next);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedName) return;
    onCreateCrew(trimmedName, crewName.trim());
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedName || !inviteCode.trim()) return;
    onJoinCrew(trimmedName, inviteCode.trim().toUpperCase());
  };

  return (
    <div className="screen-enter flex min-h-[100dvh] flex-1 flex-col justify-between px-5 pb-8 pt-10">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BatonMark size={42} pulse />
            <div>
              <p className="text-[13px] font-bold tracking-[0.02em] text-[#F4F7F2]">
                Pass the Baton
              </p>
              <p className="text-[12px] text-[#A4AEA5]">Small crews · 2–5 friends</p>
            </div>
          </div>

          {!isSupabaseConfigured && (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#A4AEA5]">
              Local preview
            </span>
          )}
        </div>

        {mode === 'intro' && (
          <div className="mt-10">
            <h1 className="text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#F4F7F2]">
              Every rep moves you forward.
            </h1>
            <p className="mt-3.5 max-w-[330px] text-[15px] leading-[1.55] text-[#A4AEA5]">
              Move at your own pace with 2–5 friends. No streaks, no calories, no guilt — just one kind pass at a time.
            </p>

            <div className="card-surface mt-7 p-4">
              <label
                htmlFor="welcome-name"
                className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
              >
                Your first name
              </label>
              <input
                id="welcome-name"
                type="text"
                autoComplete="given-name"
                maxLength={24}
                placeholder="e.g. Alex"
                value={firstName}
                onChange={(e) => {
                  onClearError();
                  setFirstName(e.target.value);
                }}
                className="input-dark mt-2.5"
              />
              <p className="mt-2.5 text-[12px] text-[#A4AEA5]">
                No email or password needed. Anonymous sign-in keeps it light.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-[14px] border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 text-[13px] text-amber-100"
              >
                {error}
              </p>
            )}
          </div>
        )}

        {mode === 'create' && (
          <form id="create-crew-form" onSubmit={handleCreateSubmit} className="mt-8">
            <button
              type="button"
              onClick={() => switchMode('intro')}
              className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:text-[#F4F7F2]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#F4F7F2]">
              Create a crew
            </h1>
            <p className="mt-2 text-[14px] leading-[1.5] text-[#A4AEA5]">
              Invite up to 4 friends after setup. You will hold the first baton.
            </p>

            <div className="card-surface mt-6 space-y-4 p-4">
              <div>
                <label
                  htmlFor="create-first-name"
                  className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
                >
                  Your first name
                </label>
                <input
                  id="create-first-name"
                  type="text"
                  maxLength={24}
                  required
                  placeholder="Alex"
                  value={firstName}
                  onChange={(e) => {
                    onClearError();
                    setFirstName(e.target.value);
                  }}
                  className="input-dark mt-2"
                />
              </div>
              <div>
                <label
                  htmlFor="create-crew-name"
                  className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
                >
                  Crew name (optional)
                </label>
                <input
                  id="create-crew-name"
                  type="text"
                  maxLength={36}
                  placeholder={trimmedName ? `${trimmedName}’s Crew` : 'Morning Gentle Crew'}
                  value={crewName}
                  onChange={(e) => {
                    onClearError();
                    setCrewName(e.target.value);
                  }}
                  className="input-dark mt-2"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-[14px] border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 text-[13px] text-amber-100"
              >
                {error}
              </p>
            )}
          </form>
        )}

        {mode === 'join' && (
          <form id="join-crew-form" onSubmit={handleJoinSubmit} className="mt-8">
            <button
              type="button"
              onClick={() => switchMode('intro')}
              className="mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:text-[#F4F7F2]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#F4F7F2]">
              Join by invite code
            </h1>
            <p className="mt-2 text-[14px] leading-[1.5] text-[#A4AEA5]">
              Paste the 6-character code from your friend’s invite link.
            </p>

            <div className="card-surface mt-6 space-y-4 p-4">
              <div>
                <label
                  htmlFor="join-first-name"
                  className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
                >
                  Your first name
                </label>
                <input
                  id="join-first-name"
                  type="text"
                  maxLength={24}
                  required
                  placeholder="Alex"
                  value={firstName}
                  onChange={(e) => {
                    onClearError();
                    setFirstName(e.target.value);
                  }}
                  className="input-dark mt-2"
                />
              </div>
              <div>
                <label
                  htmlFor="join-invite-code"
                  className="block text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]"
                >
                  Invite code
                </label>
                <input
                  id="join-invite-code"
                  type="text"
                  maxLength={12}
                  required
                  placeholder="DEMO24"
                  value={inviteCode}
                  onChange={(e) => {
                    onClearError();
                    setInviteCode(e.target.value.toUpperCase());
                  }}
                  className="input-dark mt-2 font-bold tracking-[0.14em]"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-[14px] border border-amber-300/25 bg-amber-400/10 px-3.5 py-2.5 text-[13px] text-amber-100"
              >
                {error}
              </p>
            )}
          </form>
        )}
      </div>

      {/* Bottom single primary action per screen */}
      <div className="mt-8 space-y-2.5">
        {mode === 'intro' && (
          <>
            <button
              type="button"
              className="btn-lime"
              disabled={busy}
              onClick={() => onTryDemo(trimmedName || 'You')}
            >
              <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.4} />
              {busy ? 'Opening demo crew...' : 'Try demo crew'}
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() => switchMode('create')}
              >
                <Users className="h-4 w-4 text-[#B7FF00]" />
                Create crew
              </button>
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() => switchMode('join')}
              >
                <UserPlus className="h-4 w-4 text-[#B7FF00]" />
                Join code
              </button>
            </div>
          </>
        )}

        {mode === 'create' && (
          <button
            type="submit"
            form="create-crew-form"
            className="btn-lime"
            disabled={busy || !trimmedName}
          >
            {busy ? 'Creating crew...' : 'Create crew'}
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        )}

        {mode === 'join' && (
          <button
            type="submit"
            form="join-crew-form"
            className="btn-lime"
            disabled={busy || !trimmedName || !inviteCode.trim()}
          >
            {busy ? 'Joining crew...' : 'Join crew'}
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.5} />
          </button>
        )}
      </div>
    </div>
  );
};
