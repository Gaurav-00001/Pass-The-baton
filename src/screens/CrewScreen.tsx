import React, { useState } from 'react';
import { Check, Copy, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
import { buildInviteUrl, getInitial } from '../lib/format.ts';
import type { CrewSnapshot } from '../types.ts';

interface CrewScreenProps {
  snapshot: CrewSnapshot;
  onAddDemoFriend: (name: string) => void;
  onLeaveCrew: () => void;
}

export const CrewScreen: React.FC<CrewScreenProps> = ({
  snapshot,
  onAddDemoFriend,
  onLeaveCrew,
}) => {
  const { crew, members, currentMemberId, mode } = snapshot;
  const [copied, setCopied] = useState(false);
  const [friendName, setFriendName] = useState('');

  const inviteUrl = buildInviteUrl(crew.inviteCode);
  const isFull = members.length >= crew.maxMembers;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback: no crash
    }
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim() || isFull) return;
    onAddDemoFriend(friendName.trim());
    setFriendName('');
  };

  return (
    <div className="screen-enter flex flex-1 flex-col px-5 pb-28 pt-6">
      <header>
        <h1 className="text-[28px] font-extrabold leading-[1.12] tracking-[-0.025em] text-[#F4F7F2]">
          Your crew
        </h1>
        <p className="mt-1 text-[14px] text-[#A4AEA5]">
          {crew.name} · {members.length} of {crew.maxMembers} spots filled
        </p>
      </header>

      {/* Invite card */}
      <section className="card-surface-hero mt-5 p-4">
        <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
          Invite code
        </p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-[26px] font-extrabold tracking-[0.12em] text-[#B7FF00]">
            {crew.inviteCode}
          </p>
          <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-1 text-[11px] font-semibold text-[#A4AEA5]">
            {mode === 'demo' ? 'Demo mode' : 'Live sync'}
          </span>
        </div>
        <p className="mt-1.5 truncate text-[12px] text-[#A4AEA5]">{inviteUrl}</p>

        <button type="button" className="btn-lime mt-4" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-[18px] w-[18px]" strokeWidth={2.6} />
              Invite link copied
            </>
          ) : (
            <>
              <Copy className="h-[18px] w-[18px]" strokeWidth={2.4} />
              Copy invite link
            </>
          )}
        </button>
      </section>

      {/* Members */}
      <section className="mt-6">
        <h2 className="mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
          Members
        </h2>
        <div className="space-y-2">
          {members.map((member) => {
            const holdsBaton = member.id === crew.currentHolderId;
            const isMe = member.id === currentMemberId;
            return (
              <div
                key={member.id}
                className="card-surface flex items-center justify-between px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-[14px] font-extrabold ${
                      holdsBaton
                        ? 'bg-[#B7FF00] text-[#101800]'
                        : 'bg-white/[0.07] text-[#F4F7F2]'
                    }`}
                  >
                    {getInitial(member.firstName)}
                  </div>
                  <div>
                    <p className="text-[15px] font-bold text-[#F4F7F2]">
                      {member.firstName}
                      {isMe ? ' (you)' : ''}
                    </p>
                    <p className="text-[12px] text-[#A4AEA5]">
                      {member.isDemoBot
                        ? 'Demo friend · fictional'
                        : holdsBaton
                          ? 'Holds the baton'
                          : 'Ready when called'}
                    </p>
                  </div>
                </div>

                {holdsBaton && (
                  <span className="rounded-full border border-[#B7FF00]/30 bg-[#B7FF00]/12 px-2.5 py-1 text-[11px] font-bold text-[#B7FF00]">
                    Baton
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Local demo helper to add a placeholder friend */}
        {mode === 'demo' && !isFull && (
          <form onSubmit={handleAddFriend} className="mt-3 flex gap-2">
            <input
              type="text"
              maxLength={20}
              placeholder="Add demo friend name..."
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              className="input-dark min-h-[46px] flex-1 py-2 text-[14px]"
            />
            <button
              type="submit"
              disabled={!friendName.trim()}
              className="btn-ghost shrink-0 px-4 disabled:opacity-40"
            >
              <UserPlus className="h-4 w-4 text-[#B7FF00]" />
              Add
            </button>
          </form>
        )}
      </section>

      {/* Principles */}
      <section className="card-surface mt-6 p-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B7FF00]" />
          <p className="text-[13px] leading-[1.5] text-[#A4AEA5]">
            Built for gentle consistency: no streaks, no leaderboards, no calorie counts, and no guilt messages. Batons auto-pass quietly after 24 hours.
          </p>
        </div>
      </section>

      {/* Leave / switch crew */}
      <button
        type="button"
        onClick={onLeaveCrew}
        className="btn-ghost mt-5 w-full text-[#A4AEA5] hover:text-[#F4F7F2]"
      >
        <LogOut className="h-4 w-4" />
        {mode === 'demo' ? 'Exit demo crew' : 'Switch crew'}
      </button>
    </div>
  );
};
