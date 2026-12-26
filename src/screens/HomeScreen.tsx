import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  Copy,
  Check,
  HeartHandshake,
  RefreshCw,
  Sparkles,
  Activity,
  Flame,
  Timer,
  Trophy,
  Gift,
} from 'lucide-react';
import { BatonMark } from '../components/BatonMark.tsx';
import { getMoveById } from '../data/moves.ts';
import {
  buildInviteUrl,
  formatCountdown,
  formatRelativeTime,
  getInitial,
} from '../lib/format.ts';
import type { BatonPass, CrewSnapshot } from '../types.ts';
import type { RewardState } from '../lib/rewards.ts';
import { getActivities } from '../lib/activities.ts';

interface HomeScreenProps {
  snapshot: CrewSnapshot;
  onStartWorkout: () => void;
  onPassNotToday: () => void;
  onOpenCrew: () => void;
  onRefresh: () => void;
  onSimulateFriendPass: () => void;
  rewardState: RewardState;
  onOpenRewards: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  snapshot,
  onStartWorkout,
  onPassNotToday,
  onOpenCrew,
  onRefresh,
  onSimulateFriendPass,
  rewardState,
  onOpenRewards,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [myActivities] = useState(() => getActivities());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const { crew, members, passes, currentMemberId, mode } = snapshot;
  const memberById = new Map(members.map((m) => [m.id, m]));
  const holder = memberById.get(crew.currentHolderId) ?? members[0];
  const isMyTurn = holder?.id === currentMemberId;
  const hasMultipleMembers = members.length >= 2;
  const latestPassToMe: BatonPass | undefined = passes.find(
    (p) => p.toMemberId === currentMemberId && p.status !== 'auto_passed',
  );
  const suggestedMove = getMoveById(
    isMyTurn && passes[0]?.toMemberId === currentMemberId
      ? passes[0].suggestedMoveId
      : latestPassToMe?.suggestedMoveId,
  );

  const completedPasses = passes.filter((pass) => pass.status === 'completed');
  const totalMinutes = completedPasses.reduce((sum, pass) => sum + (pass.durationMin ?? 0), 0);
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const count = completedPasses.filter((pass) => {
      const created = new Date(pass.createdAt);
      return created.getFullYear() === date.getFullYear() && created.getMonth() === date.getMonth() && created.getDate() === date.getDate();
    }).length;
    return { label: date.toLocaleDateString('en', { weekday: 'short' }).slice(0, 1), count, today: index === 6 };
  });
  const activeDays = weekDays.filter((day) => day.count > 0).length;
  const maxDayCount = Math.max(1, ...weekDays.map((day) => day.count));

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(crew.inviteCode));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onOpenCrew();
    }
  };

  return (
    <div className="screen-enter flex flex-1 flex-col px-5 pb-28 pt-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BatonMark size={38} />
          <div className="min-w-0">
            <h1 className="truncate text-[17px] font-extrabold tracking-[-0.02em] text-[#F4F7F2]">
              {crew.name}
            </h1>
            <p className="text-[12px] text-[#A4AEA5]">
              {mode === 'demo'
                ? 'Demo crew · fictional friends'
                : `${members.length} of ${crew.maxMembers} friends`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh crew"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.04] text-[#A4AEA5] transition-colors hover:bg-white/[0.08] hover:text-[#F4F7F2]"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </header>

      <section className="dashboard-intro mt-7 mb-5" aria-label="Training overview">
        <div className="min-w-0">
          <p className="eyebrow"><span className="live-dot" /> YOUR CREW, IN MOTION</p>
          <h2 className="dashboard-title">Make every day<br /><span>count.</span></h2>
          <p className="dashboard-subtitle">Small efforts. Shared momentum. One crew moving forward.</p>
        </div>
        <div className="baton-stage" aria-hidden="true">
          <div className="baton-orbit orbit-one" /><div className="baton-orbit orbit-two" />
          <div className="baton-3d"><i /><b /><em /></div>
          <span className="baton-stage-label">PASS THE<br />MOMENTUM</span>
        </div>
      </section>

      <section className="performance-grid" aria-label="Crew performance">
        <article className="performance-card"><span className="performance-icon"><Activity size={16} /></span><p className="performance-label">WORKOUTS</p><strong>{completedPasses.length}</strong><span className="performance-foot">completed passes</span></article>
        <article className="performance-card"><span className="performance-icon"><Timer size={16} /></span><p className="performance-label">ACTIVE TIME</p><strong>{totalMinutes}<small> min</small></strong><span className="performance-foot">logged by your crew</span></article>
        <article className="performance-card"><span className="performance-icon"><Flame size={16} /></span><p className="performance-label">THIS WEEK</p><strong>{activeDays}<small>/7</small></strong><span className="performance-foot">days in motion</span></article>
      </section>

      <button type="button" onClick={onOpenRewards} className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-[#B7FF00]/20 bg-gradient-to-r from-[#B7FF00]/[.10] to-white/[.025] p-4 text-left transition hover:border-[#B7FF00]/40 hover:bg-[#B7FF00]/[.12]">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#B7FF00]/15 text-[#B7FF00]"><Gift size={20}/></div>
        <div className="min-w-0 flex-1"><p className="text-[11px] font-extrabold uppercase tracking-[.1em] text-[#A4AEA5]">Your consistency rewards</p><p className="mt-0.5 text-[15px] font-black text-white">{rewardState.currentStreak} day streak <span className="mx-1 text-[#667067]">·</span> {rewardState.points.toLocaleString('en-IN')} points</p><p className="mt-0.5 text-[10px] text-[#A4AEA5]">Keep moving · unlock gift card milestones</p></div>
        <ArrowRight size={17} className="shrink-0 text-[#B7FF00]"/>
      </button>

      {/* Current Baton Holder Hero Card */}
      <section className="card-surface-hero mt-5 p-5" aria-label="Current baton holder">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B7FF00]/25 bg-[#B7FF00]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.07em] text-[#B7FF00]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B7FF00]" />
            {isMyTurn ? 'You hold the baton' : 'Baton is with'}
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#A4AEA5]">
            <Clock className="h-3.5 w-3.5" />
            {formatCountdown(crew.batonAssignedAt, nowMs)}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-3.5">
          <div className="baton-pulse flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#B7FF00] text-[22px] font-extrabold text-[#101800]">
            {getInitial(holder?.firstName ?? '?')}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[26px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[#F4F7F2]">
              {isMyTurn ? 'Your turn' : holder?.firstName}
              {!isMyTurn && holder?.isDemoBot && (
                <span className="ml-2 align-middle rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#A4AEA5]">
                  Demo
                </span>
              )}
            </p>
            <p className="mt-1 text-[13px] text-[#A4AEA5]">
              {isMyTurn
                ? 'Two calm minutes count just as much as twenty.'
                : 'Auto-passes gently after 24 hours with zero pressure.'}
            </p>
          </div>
        </div>

        {isMyTurn && suggestedMove && (
          <div className="mt-4 rounded-[14px] border border-white/[0.08] bg-black/25 px-3.5 py-2.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#A4AEA5]">
              Suggested move for you
            </p>
            <p className="mt-0.5 text-[14px] font-bold text-[#F4F7F2]">
              {suggestedMove.name}
            </p>
          </div>
        )}

        {/* Single primary lime action */}
        <div className="mt-5">
          <button type="button" className="btn-lime" onClick={onStartWorkout}>
            <Activity className="h-[18px] w-[18px]" strokeWidth={2.6} />
            Start Workout
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.6} />
          </button>
          {mode === 'demo' && holder?.isDemoBot && (
            <button type="button" onClick={onSimulateFriendPass} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[.035] px-3 py-2.5 text-[12px] font-semibold text-[#A4AEA5] hover:bg-white/[.07]">
              <Sparkles className="h-4 w-4" /> Preview a demo friend pass
            </button>
          )}
        </div>

        {/* Kind secondary action */}
        {isMyTurn && hasMultipleMembers && (
          <button
            type="button"
            onClick={onPassNotToday}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[12px] py-2 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:bg-white/[0.04] hover:text-[#F4F7F2]"
          >
            <HeartHandshake className="h-4 w-4 text-[#B7FF00]/80" />
            Pass, not today (no penalty)
          </button>
        )}

        {!hasMultipleMembers && (
          <button
            type="button"
            onClick={handleCopyInvite}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[12px] py-2 text-[13px] font-semibold text-[#A4AEA5] transition-colors hover:bg-white/[0.04] hover:text-[#F4F7F2]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#B7FF00]" />
                Invite link copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#B7FF00]/80" />
                Copy invite link to add friends
              </>
            )}
          </button>
        )}
      </section>

      <section className="mt-6" aria-label="Your activity history">
        <div className="mb-3 flex items-center justify-between"><div><p className="eyebrow">YOUR PERSONAL LOG</p><h2 className="mt-1 text-[18px] font-extrabold text-white">Recent activities</h2></div><span className="text-[11px] text-[#A4AEA5]">{myActivities.length} logged</span></div>
        {myActivities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-white/[.025] px-4 py-5 text-center"><p className="text-[14px] font-bold text-[#F4F7F2]">Your activity log starts here</p><p className="mt-1 text-[12px] text-[#A4AEA5]">Add a run, walk, ride or workout you’ve completed.</p></div>
        ) : (
          <div className="space-y-2">{myActivities.slice(0, 5).map(activity => <article key={activity.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[.08] bg-white/[.03] px-3.5 py-3"><div className="min-w-0"><p className="truncate text-[14px] font-bold text-white">{activity.type}</p><p className="mt-0.5 text-[11px] text-[#A4AEA5]">{new Date(`${activity.date}T12:00:00`).toLocaleDateString()} · {activity.time || 'Time not added'} · {activity.distanceKm === null ? 'Distance not added' : `${activity.distanceKm} km`}</p></div><div className="shrink-0 text-right"><p className="text-[15px] font-extrabold text-[#B7FF00]">{activity.durationMin} min</p><p className="text-[10px] text-[#A4AEA5]">duration</p></div></article>)}</div>
        )}
      </section>

      <section className="weekly-panel mt-6" aria-label="Weekly activity">
        <div className="weekly-heading"><div><p className="eyebrow">CONSISTENCY OVER INTENSITY</p><h2>Weekly rhythm</h2></div><span className="weekly-total"><Trophy size={14} /> {activeDays} active days</span></div>
        <div className="weekly-bars" role="img" aria-label={`${activeDays} active days in the last seven days`}>
          {weekDays.map((day, index) => <div className="weekly-day" key={`${day.label}-${index}`}><div className="weekly-track"><span className={day.count > 0 ? 'weekly-fill is-active' : 'weekly-fill'} style={{ height: `${day.count ? Math.max(18, (day.count / maxDayCount) * 100) : 5}%` }} /></div><span className={day.today ? 'weekly-label is-today' : 'weekly-label'}>{day.label}</span></div>)}
        </div>
        <p className="weekly-caption">Your crew's momentum, one session at a time. Rest days are part of progress too.</p>
      </section>

      {/* Crew Trail */}
      <section className="mt-6" aria-label="Crew trail">
        <div className="mb-3 flex items-center justify-between px-0.5">
          <h2 className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#A4AEA5]">
            Crew trail
          </h2>
          <span className="text-[12px] text-[#A4AEA5]">Every rep moves you forward</span>
        </div>

        {passes.length === 0 ? (
          <div className="card-surface p-5 text-center">
            <p className="text-[14px] font-semibold text-[#F4F7F2]">
              Your trail starts with the first pass.
            </p>
            <p className="mt-1 text-[13px] text-[#A4AEA5]">
              Finish a short workout or invite a friend to see cheers appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {passes.slice(0, 8).map((pass) => {
              const from = pass.fromMemberId ? memberById.get(pass.fromMemberId) : null;
              const to = memberById.get(pass.toMemberId);
              const move = getMoveById(pass.suggestedMoveId);
              const fromLabel =
                from?.id === currentMemberId ? 'You' : from?.firstName ?? 'Crew';
              const toLabel = to?.id === currentMemberId ? 'you' : to?.firstName ?? 'friend';

              return (
                <article key={pass.id} className="card-surface p-4">
                  <div className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold ${
                        pass.status === 'completed'
                          ? 'bg-[#B7FF00]/16 text-[#B7FF00] border border-[#B7FF00]/25'
                          : 'bg-white/[0.06] text-[#A4AEA5] border border-white/[0.08]'
                      }`}
                    >
                      {getInitial(fromLabel)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[14px] font-bold text-[#F4F7F2]">
                          {pass.status === 'completed' && (
                            <>
                              {fromLabel} moved → {toLabel}
                            </>
                          )}
                          {pass.status === 'skipped_kindly' && (
                            <>
                              {fromLabel} passed kindly → {toLabel}
                            </>
                          )}
                          {pass.status === 'auto_passed' && (
                            <>Auto-passed → {toLabel}</>
                          )}
                        </p>
                        <span className="shrink-0 text-[11px] font-medium text-[#A4AEA5]">
                          {formatRelativeTime(pass.createdAt, nowMs)}
                        </span>
                      </div>

                      {pass.cheer && (
                        <p className="mt-1.5 text-[13px] leading-[1.45] text-[#F4F7F2]/88">
                          “{pass.cheer}”
                        </p>
                      )}

                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {pass.durationMin ? (
                          <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#A4AEA5]">
                            {pass.durationMin} min
                          </span>
                        ) : null}
                        {pass.status === 'skipped_kindly' && (
                          <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#A4AEA5]">
                            Rest day · no penalty
                          </span>
                        )}
                        {pass.status === 'auto_passed' && (
                          <span className="rounded-full border border-white/[0.09] bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-semibold text-[#A4AEA5]">
                            24h auto-pass
                          </span>
                        )}
                        {move && (
                          <span className="rounded-full border border-[#B7FF00]/20 bg-[#B7FF00]/[0.07] px-2.5 py-0.5 text-[11px] font-semibold text-[#B7FF00]">
                            Suggested: {move.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
