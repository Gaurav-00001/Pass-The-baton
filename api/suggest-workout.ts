import { BEGINNER_MOVES, getMoveById } from '../src/data/moves.ts';
import { buildRuleBasedPlan } from '../src/lib/planner.ts';
import type { CheckInInput, EnergyChoice, PlannedStep, SpaceChoice, TimeChoice, WorkoutPlan } from '../src/types.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const VALID_TIMES: TimeChoice[] = [2, 10, 20];
const VALID_SPACES: SpaceChoice[] = ['seated', 'small', 'open'];
const VALID_ENERGIES: EnergyChoice[] = ['low', 'steady', 'ready'];

function parseInput(raw: unknown): CheckInInput {
  const obj = (typeof raw === 'string' ? JSON.parse(raw) : raw) as Record<string, unknown> | null;
  const time = VALID_TIMES.includes(Number(obj?.time) as TimeChoice)
    ? (Number(obj?.time) as TimeChoice)
    : 10;
  const space = VALID_SPACES.includes(obj?.space as SpaceChoice)
    ? (obj?.space as SpaceChoice)
    : 'small';
  const energy = VALID_ENERGIES.includes(obj?.energy as EnergyChoice)
    ? (obj?.energy as EnergyChoice)
    : 'steady';
  const suggestedMoveId =
    typeof obj?.suggestedMoveId === 'string' && getMoveById(obj.suggestedMoveId)
      ? obj.suggestedMoveId
      : null;

  return { time, space, energy, suggestedMoveId };
}

function sanitizeAiResponse(rawText: string, input: CheckInInput): WorkoutPlan | null {
  try {
    const cleaned = rawText
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(cleaned) as {
      title?: unknown;
      note?: unknown;
      steps?: Array<{ moveId?: unknown; durationSec?: unknown }>;
    };

    if (!parsed || !Array.isArray(parsed.steps)) return null;

    const steps: PlannedStep[] = [];
    for (const item of parsed.steps) {
      if (typeof item?.moveId !== 'string') continue;
      const move = getMoveById(item.moveId);
      if (!move || !move.spaces.includes(input.space)) continue;
      const durationSec = Number.isFinite(Number(item.durationSec))
        ? Math.min(90, Math.max(25, Math.round(Number(item.durationSec))))
        : move.baseSeconds;
      steps.push({
        moveId: move.id,
        name: move.name,
        cue: move.cue,
        easierName: move.easierName,
        easierCue: move.easierCue,
        durationSec,
        phase: move.phase,
      });
    }

    if (steps.length < 3) return null;

    const bannedTerms = /diagnos|cure|treat|calorie|burn fat|weight loss|diet|medical/i;
    const rawTitle = typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 44) : '';
    const rawNote = typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 130) : '';

    return {
      title: rawTitle && !bannedTerms.test(rawTitle) ? rawTitle : `${input.time}-Min Crew Move`,
      note:
        rawNote && !bannedTerms.test(rawNote)
          ? rawNote
          : 'Picked from our beginner-safe library for your time, space, and energy.',
      source: 'ai',
      totalSeconds: steps.reduce((sum, s) => sum + s.durationSec, 0),
      steps,
    };
  } catch {
    return null;
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let input: CheckInInput;
  try {
    input = parseInput(req.body);
  } catch {
    return res.status(400).json({ error: 'Invalid request body' });
  }

  const fallback = buildRuleBasedPlan(input);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(200).json(fallback);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const eligibleCatalog = BEGINNER_MOVES.filter((m) => m.spaces.includes(input.space)).map((m) => ({
    id: m.id,
    name: m.name,
    phase: m.phase,
    energy: m.energyLevels,
  }));

  const targetSeconds = input.time * 60;
  const prompt = [
    'You are picking a gentle, beginner-friendly movement sequence.',
    'STRICT RULES:',
    '- Use ONLY moveId values from the provided catalog JSON.',
    '- No medical advice, no diet talk, no calorie or weight-loss claims, no guilt language.',
    '- Keep tone warm, calm, and encouraging.',
    `- Target total duration close to ${targetSeconds} seconds.`,
    `- User check-in: time=${input.time} min, space=${input.space}, energy=${input.energy}, friendSuggestedMoveId=${input.suggestedMoveId ?? 'none'}.`,
    '- If friendSuggestedMoveId is present in the catalog, include it.',
    `- Return ONLY raw JSON with shape: {"title":"short title","note":"one calm sentence","steps":[{"moveId":"id","durationSec":45}]}`,
    `Catalog: ${JSON.stringify(eligibleCatalog)}`,
  ].join('\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      return res.status(200).json(fallback);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const validated = sanitizeAiResponse(text, input);

    return res.status(200).json(validated ?? fallback);
  } catch {
    return res.status(200).json(fallback);
  }
}
