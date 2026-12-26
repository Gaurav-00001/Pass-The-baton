import { BEGINNER_MOVES, getMoveById } from '../data/moves.ts';
import type { CheckInInput, MoveDefinition, PlannedStep, WorkoutPlan } from '../types.ts';

function toStep(move: MoveDefinition, durationSec: number): PlannedStep {
  return {
    moveId: move.id,
    name: move.name,
    cue: move.cue,
    easierName: move.easierName,
    easierCue: move.easierCue,
    durationSec,
    phase: move.phase,
  };
}

function scoreMove(
  move: MoveDefinition,
  input: CheckInInput,
): number {
  let score = 0;
  if (move.spaces.includes(input.space)) score += 4;
  if (move.energyLevels.includes(input.energy)) score += 4;
  if (input.suggestedMoveId && move.id === input.suggestedMoveId) score += 20;
  if (input.energy === 'low' && (move.category === 'mobility' || move.category === 'calm')) {
    score += 2;
  }
  if (input.energy === 'ready' && (move.category === 'strength' || move.category === 'cardio')) {
    score += 2;
  }
  return score;
}

/**
 * Deterministic rule-based workout builder. Always succeeds and only uses moves
 * from the curated BEGINNER_MOVES catalog.
 */
export function buildRuleBasedPlan(input: CheckInInput): WorkoutPlan {
  const targetSeconds = input.time * 60;
  const eligible = BEGINNER_MOVES.filter((m) => m.spaces.includes(input.space));
  const pool = eligible.length >= 3 ? eligible : [...BEGINNER_MOVES];

  const byPhase = (phase: MoveDefinition['phase']) =>
    pool
      .filter((m) => m.phase === phase)
      .sort((a, b) => scoreMove(b, input) - scoreMove(a, input));

  const warmups = byPhase('warmup');
  const mains = byPhase('main');
  const cooldowns = byPhase('cooldown');

  const chosen: MoveDefinition[] = [];
  const addUnique = (move: MoveDefinition | undefined) => {
    if (!move || chosen.some((c) => c.id === move.id)) return;
    chosen.push(move);
  };

  // Honor a friend's suggested move when it fits the space
  const friendMove = getMoveById(input.suggestedMoveId);
  const fitsFriendMove = Boolean(friendMove && friendMove.spaces.includes(input.space));

  if (input.time === 2) {
    // Crisp 3-step micro-reset totalling 120s
    addUnique(warmups[0]);
    if (fitsFriendMove && friendMove) {
      addUnique(friendMove);
    } else {
      addUnique(mains[0]);
    }
    addUnique(cooldowns[0] ?? warmups[1]);
    while (chosen.length < 3) {
      addUnique(pool[chosen.length % pool.length]);
    }
    const durations = [35, 50, 35];
    const steps = chosen.slice(0, 3).map((m, idx) => toStep(m, durations[idx]));
    return {
      title: input.energy === 'low' ? '2-Min Gentle Reset' : '2-Min Quick Spark',
      note: fitsFriendMove && friendMove
        ? `Built around your friend’s pick: ${friendMove.name}.`
        : 'Short, steady movement to keep the baton rolling.',
      source: 'rule-based',
      totalSeconds: steps.reduce((sum, s) => sum + s.durationSec, 0),
      steps,
    };
  }

  // 10 or 20 min structured flow: warm up -> main moves -> cool down
  const stepDuration = input.time === 10 ? 50 : 60;
  const targetCount = Math.max(4, Math.round(targetSeconds / stepDuration));

  addUnique(warmups[0]);
  if (input.time === 20) addUnique(warmups[1]);

  if (fitsFriendMove && friendMove) addUnique(friendMove);

  const reserveCooldown = input.time === 20 ? 3 : 2;
  let mainIdx = 0;
  while (chosen.length < targetCount - reserveCooldown && mainIdx < mains.length) {
    addUnique(mains[mainIdx]);
    mainIdx += 1;
  }

  // If 20 min needs more steps, repeat gentle main moves with a second round feeling
  let cooldownIdx = 0;
  while (cooldownIdx < reserveCooldown && cooldownIdx < cooldowns.length) {
    addUnique(cooldowns[cooldownIdx]);
    cooldownIdx += 1;
  }

  // Fill remaining slots cleanly up to targetCount
  const orderedSteps: PlannedStep[] = chosen.map((m) => toStep(m, stepDuration));
  let extraRoundIdx = 0;
  const repeatCandidates = mains.length > 0 ? mains : pool;
  while (orderedSteps.length < targetCount) {
    const move = repeatCandidates[extraRoundIdx % repeatCandidates.length];
    orderedSteps.push({
      ...toStep(move, stepDuration),
      name: orderedSteps.some((s) => s.moveId === move.id)
        ? `${move.name} (Round 2)`
        : move.name,
    });
    extraRoundIdx += 1;
  }

  const labelByEnergy: Record<CheckInInput['energy'], string> = {
    low: 'Easy Flow',
    steady: 'Steady Mix',
    ready: 'Energized Set',
  };

  return {
    title: `${input.time}-Min ${labelByEnergy[input.energy]}`,
    note: fitsFriendMove && friendMove
      ? `Includes your crew’s suggested move (${friendMove.name}) at a comfortable pace.`
      : 'Every move has an easier option whenever you want it.',
    source: 'rule-based',
    totalSeconds: orderedSteps.reduce((sum, s) => sum + s.durationSec, 0),
    steps: orderedSteps,
  };
}

/**
 * Requests a curated move sequence from the server function (/api/suggest-workout).
 * Always falls back cleanly to the deterministic rule-based plan on any failure.
 */
export async function fetchWorkoutPlan(input: CheckInInput): Promise<WorkoutPlan> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 5500);

  try {
    const res = await fetch('/api/suggest-workout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as Partial<WorkoutPlan>;
    if (
      !data ||
      !Array.isArray(data.steps) ||
      data.steps.length === 0 ||
      typeof data.title !== 'string'
    ) {
      throw new Error('Malformed plan response');
    }

    // Re-hydrate every step against our fixed beginner-safe catalog
    const safeSteps: PlannedStep[] = [];
    for (const raw of data.steps) {
      const def = getMoveById(raw?.moveId);
      if (!def) continue;
      const dur = Number.isFinite(raw.durationSec)
        ? Math.min(120, Math.max(20, Math.round(raw.durationSec)))
        : def.baseSeconds;
      safeSteps.push({
        moveId: def.id,
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : def.name,
        cue: def.cue,
        easierName: def.easierName,
        easierCue: def.easierCue,
        durationSec: dur,
        phase: def.phase,
      });
    }

    if (safeSteps.length === 0) {
      return buildRuleBasedPlan(input);
    }

    return {
      title: data.title.slice(0, 48),
      note:
        typeof data.note === 'string' && data.note.trim()
          ? data.note.trim().slice(0, 140)
          : 'Beginner-safe sequence picked for your check-in.',
      source: data.source === 'ai' ? 'ai' : 'rule-based',
      totalSeconds: safeSteps.reduce((sum, s) => sum + s.durationSec, 0),
      steps: safeSteps,
    };
  } catch {
    return buildRuleBasedPlan(input);
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
