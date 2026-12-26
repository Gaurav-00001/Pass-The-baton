export type MembershipTier = 'free' | 'premium' | 'pro';
export interface RewardState {
  points: number;
  currentStreak: number;
  longestStreak: number;
  lastWorkoutDate: string | null;
  totalWorkouts: number;
  claimedRewards: string[];
  membership: MembershipTier;
}
export interface RewardEvent { pointsEarned: number; streakBonus: number; streak: number; alreadyCountedToday: boolean }
const KEY = 'pbt-rewards-v1';
const DEFAULT_STATE: RewardState = { points: 0, currentStreak: 0, longestStreak: 0, lastWorkoutDate: null, totalWorkouts: 0, claimedRewards: [], membership: 'free' };
const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const previousDay = (key: string) => { const d = new Date(`${key}T12:00:00`); d.setDate(d.getDate()-1); return dayKey(d); };
export function getRewardState(): RewardState {
  try { const raw = localStorage.getItem(KEY); const state = raw ? { ...DEFAULT_STATE, ...JSON.parse(raw) } : DEFAULT_STATE; const today = dayKey(); return state.lastWorkoutDate && state.lastWorkoutDate !== today && state.lastWorkoutDate !== previousDay(today) ? { ...state, currentStreak: 0 } : state; }
  catch { return DEFAULT_STATE; }
}
function save(state: RewardState) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } return state; }
export function recordWorkout(minutes: number): { state: RewardState; event: RewardEvent } {
  const state = getRewardState(); const today = dayKey();
  if (state.lastWorkoutDate === today) return { state, event: { pointsEarned: 0, streakBonus: 0, streak: state.currentStreak, alreadyCountedToday: true } };
  const streak = state.lastWorkoutDate === previousDay(today) ? state.currentStreak + 1 : 1;
  const base = 20 + Math.min(20, Math.max(0, Math.floor(minutes / 5)) * 2);
  const streakBonus = Math.min(50, streak * 5);
  const next = save({ ...state, points: state.points + base + streakBonus, currentStreak: streak, longestStreak: Math.max(state.longestStreak, streak), lastWorkoutDate: today, totalWorkouts: state.totalWorkouts + 1 });
  return { state: next, event: { pointsEarned: base + streakBonus, streakBonus, streak, alreadyCountedToday: false } };
}
export function claimReward(id: string): RewardState {
  const state = getRewardState(); const cost = rewardCost(id);
  if (!cost || state.points < cost || state.claimedRewards.includes(id)) return state;
  return save({ ...state, points: state.points - cost, claimedRewards: [...state.claimedRewards, id] });
}
export function rewardCost(id: string): number | null { return ({ coffee: 500, sports: 1000, premium: 2000 } as Record<string, number>)[id] ?? null; }
export function setMembership(membership: MembershipTier): RewardState { return save({ ...getRewardState(), membership }); }
