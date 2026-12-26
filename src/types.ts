export type TimeChoice = 2 | 10 | 20;
export type SpaceChoice = 'seated' | 'small' | 'open';
export type EnergyChoice = 'low' | 'steady' | 'ready';

export type PassStatus = 'completed' | 'skipped_kindly' | 'auto_passed';

export type Screen =
  | 'welcome'
  | 'home'
  | 'checkin'
  | 'addactivity'
  | 'workout'
  | 'pass'
  | 'crew'
  | 'rewards';

export interface CheckInInput {
  time: TimeChoice;
  space: SpaceChoice;
  energy: EnergyChoice;
  suggestedMoveId?: string | null;
}

export interface MoveDefinition {
  id: string;
  name: string;
  cue: string;
  easierName: string;
  easierCue: string;
  spaces: SpaceChoice[];
  energyLevels: EnergyChoice[];
  phase: 'warmup' | 'main' | 'cooldown';
  baseSeconds: number;
  category: 'mobility' | 'strength' | 'cardio' | 'calm';
}

export interface PlannedStep {
  moveId: string;
  name: string;
  cue: string;
  easierName: string;
  easierCue: string;
  durationSec: number;
  phase: 'warmup' | 'main' | 'cooldown';
}

export interface WorkoutPlan {
  title: string;
  note: string;
  source: 'ai' | 'rule-based';
  totalSeconds: number;
  steps: PlannedStep[];
}

export interface CrewMember {
  id: string;
  crewId: string;
  userId: string;
  firstName: string;
  isDemoBot?: boolean;
  joinedAt: string;
}

export interface BatonPass {
  id: string;
  crewId: string;
  fromMemberId: string | null;
  toMemberId: string;
  status: PassStatus;
  suggestedMoveId: string | null;
  cheer: string | null;
  durationMin: number | null;
  createdAt: string;
}

export interface Crew {
  id: string;
  name: string;
  inviteCode: string;
  maxMembers: number;
  currentHolderId: string;
  batonAssignedAt: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface CrewSnapshot {
  crew: Crew;
  members: CrewMember[];
  passes: BatonPass[];
  currentMemberId: string;
  mode: 'demo' | 'supabase';
}
