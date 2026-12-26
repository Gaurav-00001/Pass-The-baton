import React, { useEffect, useState } from 'react';
import { BottomBar } from './components/BottomBar.tsx';
import { getMoveById } from './data/moves.ts';
import { clearInviteFromUrl, getInviteCodeFromUrl } from './lib/format.ts';
import { fetchWorkoutPlan } from './lib/planner.ts';
import {
  addDemoFriend,
  clearLocalSession,
  createCrew,
  joinCrewByCode,
  passBaton,
  refreshCrew,
  restoreSession,
  simulateDemoFriendPass,
  startDemoCrew,
} from './lib/store.ts';
import { CheckInScreen } from './screens/CheckInScreen.tsx';
import { CrewScreen } from './screens/CrewScreen.tsx';
import { HomeScreen } from './screens/HomeScreen.tsx';
import { PassScreen } from './screens/PassScreen.tsx';
import { WelcomeScreen } from './screens/WelcomeScreen.tsx';
import { WorkoutScreen } from './screens/WorkoutScreen.tsx';
import type { CheckInInput, CrewSnapshot, Screen, WorkoutPlan } from './types.ts';
import { claimReward, getRewardState, recordWorkout, setMembership, type MembershipTier, type RewardState } from './lib/rewards.ts';
import { RewardsScreen } from './screens/RewardsScreen.tsx';
import { AddActivityScreen } from './screens/AddActivityScreen.tsx';
import { localActivityDate, saveActivity, type ActivityType } from './lib/activities.ts';

export const App: React.FC = () => {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [snapshot, setSnapshot] = useState<CrewSnapshot | null>(null);
  const [inviteCode, setInviteCode] = useState<string | null>(() => getInviteCodeFromUrl());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activePlan, setActivePlan] = useState<WorkoutPlan | null>(null);
  const [passMode, setPassMode] = useState<'completed' | 'skipped_kindly'>('completed');
  const [completedMinutes, setCompletedMinutes] = useState<number | null>(null);
  const [rewardState, setRewardState] = useState<RewardState>(() => getRewardState());
  const [rewardNotice, setRewardNotice] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const existing = await restoreSession();
        if (!cancelled && existing) {
          setSnapshot(existing);
          setScreen('home');
        }
      } catch {
        // Stay on welcome screen
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTryDemo = (firstName: string) => {
    setError(null);
    const demo = startDemoCrew(firstName);
    setSnapshot(demo);
    clearInviteFromUrl();
    setInviteCode(null);
    setScreen('home');
    showToast('Welcome to the demo crew (fictional friends).');
  };

  const handleCreateCrew = async (firstName: string, crewName: string) => {
    setBusy(true);
    setError(null);
    try {
      const created = await createCrew({ firstName, crewName });
      setSnapshot(created);
      clearInviteFromUrl();
      setInviteCode(null);
      setScreen('home');
      showToast('Crew created. Share your invite link anytime.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create crew.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinCrew = async (firstName: string, code: string) => {
    setBusy(true);
    setError(null);
    try {
      const joined = await joinCrewByCode({ firstName, inviteCode: code });
      setSnapshot(joined);
      clearInviteFromUrl();
      setInviteCode(null);
      setScreen('home');
      showToast('You joined the crew!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join crew.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    if (!snapshot) return;
    const next = await refreshCrew(snapshot);
    setSnapshot(next);
    showToast('Crew trail updated.');
  };

  const handleBuildPlan = async (input: CheckInInput) => {
    setBusy(true);
    try {
      const plan = await fetchWorkoutPlan(input);
      setActivePlan(plan);
      setScreen('workout');
    } finally {
      setBusy(false);
    }
  };

  const handleFinishWorkout = (mins: number) => {
    setCompletedMinutes(mins);
    setPassMode('completed');
    setScreen('pass');
  };

  const handleOpenSkipPass = () => {
    setCompletedMinutes(null);
    setPassMode('skipped_kindly');
    setScreen('pass');
  };

  const handleSendPass = async (params: {
    toMemberId: string;
    suggestedMoveId: string | null;
    cheer: string;
  }) => {
    if (!snapshot) return;
    setBusy(true);
    try {
      const next = await passBaton(snapshot, {
        toMemberId: params.toMemberId,
        status: passMode,
        suggestedMoveId: params.suggestedMoveId,
        cheer: params.cheer,
        durationMin: passMode === 'completed' ? completedMinutes : null,
      });
      setSnapshot(next);
      if (passMode === 'completed') {
        const earned = recordWorkout(completedMinutes ?? 0);
        setRewardState(earned.state);
        setRewardNotice(earned.event.alreadyCountedToday
          ? 'Workout saved. Your daily streak and points were already counted today.'
          : `+${earned.event.pointsEarned} points earned · ${earned.event.streak}-day streak${earned.event.streakBonus ? ` (+${earned.event.streakBonus} streak bonus)` : ''}!`);
      }
      setActivePlan(null);
      setScreen('home');
      showToast(passMode === 'completed' ? 'Baton passed! Every rep moves you forward.' : 'Passed gently with zero penalty.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not pass the baton.');
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateFriendPass = () => {
    if (!snapshot) return;
    const next = simulateDemoFriendPass(snapshot);
    setSnapshot(next);
    showToast('Your fictional friend passed the baton back!');
  };

  const handleAddDemoFriend = (name: string) => {
    if (!snapshot) return;
    const next = addDemoFriend(snapshot, name);
    setSnapshot(next);
    showToast(`Added ${name} (demo friend).`);
  };

  const handleClaimReward = (id: string) => {
    const next = claimReward(id);
    if (next.claimedRewards.length > rewardState.claimedRewards.length) {
      setRewardState(next);
      setRewardNotice('Demo redemption request saved on this device. No gift card has been issued.');
    }
  };

  const handleSaveActivity = (activity: { type: ActivityType; durationMin: number; distanceKm: number | null; calories: number | null; date: string; time: string; notes: string }) => {
    saveActivity(activity);
    if (activity.date === localActivityDate()) {
      const earned = recordWorkout(activity.durationMin);
      setRewardState(earned.state);
      setRewardNotice(earned.event.alreadyCountedToday
        ? 'Activity saved. Today’s streak and points were already counted.'
        : `+${earned.event.pointsEarned} points earned · ${earned.event.streak}-day streak!`);
    }
    setScreen('home');
    showToast(`${activity.type} activity saved to your history.`);
  };

  const handleChoosePlan = (tier: MembershipTier) => {
    const next = setMembership(tier);
    setRewardState(next);
    setRewardNotice(`${tier === 'free' ? 'Normal' : tier[0].toUpperCase() + tier.slice(1)} plan preview selected. Billing is not connected.`);
  };

  const handleLeaveCrew = () => {
    clearLocalSession();
    setSnapshot(null);
    setActivePlan(null);
    setError(null);
    setScreen('welcome');
  };

  const latestPassToMe = snapshot?.passes.find(
    (p) => p.toMemberId === snapshot.currentMemberId && p.status !== 'auto_passed',
  );
  const incomingSuggestedMoveId =
    snapshot && snapshot.crew.currentHolderId === snapshot.currentMemberId
      ? snapshot.passes[0]?.toMemberId === snapshot.currentMemberId
        ? snapshot.passes[0].suggestedMoveId
        : latestPassToMe?.suggestedMoveId ?? null
      : null;
  const incomingSuggestedMove = getMoveById(incomingSuggestedMoveId);

  const showBottomBar = Boolean(snapshot) && (screen === 'home' || screen === 'addactivity' || screen === 'checkin' || screen === 'crew' || screen === 'rewards');
  const isMyTurn = Boolean(snapshot && snapshot.crew.currentHolderId === snapshot.currentMemberId);

  return (
    <div className="app-stage">
      <main className="phone-frame" aria-label="Pass the Baton app">
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full border border-[#B7FF00]/30 bg-[#101812]/92 px-4 py-2 text-[12px] font-bold text-[#F4F7F2] shadow-xl backdrop-blur-md"
          >
            {toast}
          </div>
        )}

        {booting ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="h-10 w-10 animate-pulse rounded-2xl bg-[#B7FF00]/25" />
            <p className="mt-4 text-[14px] font-semibold text-[#A4AEA5]">
              Loading your crew...
            </p>
          </div>
        ) : screen === 'welcome' || !snapshot ? (
          <WelcomeScreen
            initialInviteCode={inviteCode}
            busy={busy}
            error={error}
            onClearError={() => setError(null)}
            onCreateCrew={handleCreateCrew}
            onJoinCrew={handleJoinCrew}
            onTryDemo={handleTryDemo}
          />
        ) : screen === 'home' ? (
          <HomeScreen
            snapshot={snapshot}
            onStartWorkout={() => setScreen('addactivity')}
            onPassNotToday={handleOpenSkipPass}
            onOpenCrew={() => setScreen('crew')}
            onRefresh={handleRefresh}
            onSimulateFriendPass={handleSimulateFriendPass}
            rewardState={rewardState}
            onOpenRewards={() => setScreen('rewards')}
          />
        ) : screen === 'addactivity' ? (
          <AddActivityScreen onBack={() => setScreen('home')} onSave={handleSaveActivity} />
        ) : screen === 'checkin' ? (
          <CheckInScreen
            suggestedMoveId={incomingSuggestedMove?.id ?? null}
            suggestedMoveName={incomingSuggestedMove?.name ?? null}
            building={busy}
            onBack={() => setScreen('home')}
            onBuildPlan={handleBuildPlan}
          />
        ) : screen === 'workout' && activePlan ? (
          <WorkoutScreen
            plan={activePlan}
            onFinish={handleFinishWorkout}
            onStop={() => {
              setActivePlan(null);
              setScreen('home');
            }}
          />
        ) : screen === 'pass' ? (
          <PassScreen
            snapshot={snapshot}
            mode={passMode}
            durationMin={completedMinutes}
            busy={busy}
            onBack={() => setScreen('home')}
            onSendPass={handleSendPass}
          />
        ) : screen === 'rewards' ? (
          <RewardsScreen state={rewardState} onClaim={handleClaimReward} onChoosePlan={handleChoosePlan} notice={rewardNotice} />
        ) : screen === 'crew' ? (
          <CrewScreen
            snapshot={snapshot}
            onAddDemoFriend={handleAddDemoFriend}
            onLeaveCrew={handleLeaveCrew}
          />
        ) : null}

        {showBottomBar && (
          <BottomBar
            activeScreen={screen}
            onNavigate={(next) => setScreen(next)}
          />
        )}
      </main>
    </div>
  );
};

export default App;
