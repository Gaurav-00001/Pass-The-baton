import { AUTO_PASS_MS, generateInviteCode, isAutoPassDue } from './format.ts';
import { isSupabaseConfigured, supabase } from './supabase.ts';
import type { BatonPass, Crew, CrewMember, CrewSnapshot, PassStatus } from '../types.ts';

const DEMO_STORAGE_KEY = 'pass-the-baton-demo-v1';
const LAST_NAME_KEY = 'pass-the-baton-first-name';
const LAST_CREW_ID_KEY = 'pass-the-baton-crew-id';

const DEMO_CHEERS = [
  'Cheering for you — even two minutes counts.',
  'No rush at all. Just take whatever fits today.',
  'Loved how steady that felt. Your turn whenever ready.',
  'Passing it gently — small steps keep us moving.',
];

const DEMO_SUGGESTED_MOVES = ['wall-pushup', 'seated-march', 'march-in-place', 'shoulder-rolls'];

export function getSavedFirstName(): string {
  try {
    return localStorage.getItem(LAST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveFirstName(name: string): void {
  try {
    localStorage.setItem(LAST_NAME_KEY, name.trim().slice(0, 24));
  } catch {
    // Ignore storage errors
  }
}

function readDemoSnapshot(): CrewSnapshot | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CrewSnapshot;
    if (!parsed?.crew || !Array.isArray(parsed.members) || !Array.isArray(parsed.passes)) {
      return null;
    }
    return applyLocalAutoPass(parsed);
  } catch {
    return null;
  }
}

function writeDemoSnapshot(snapshot: CrewSnapshot): CrewSnapshot {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
  return snapshot;
}

function pickNextMemberId(members: CrewMember[], currentHolderId: string): string {
  if (members.length <= 1) return currentHolderId;
  const idx = members.findIndex((m) => m.id === currentHolderId);
  const nextIdx = idx >= 0 ? (idx + 1) % members.length : 0;
  return members[nextIdx].id;
}

function applyLocalAutoPass(snapshot: CrewSnapshot): CrewSnapshot {
  if (snapshot.members.length < 2) return snapshot;
  if (!isAutoPassDue(snapshot.crew.batonAssignedAt)) return snapshot;

  const fromId = snapshot.crew.currentHolderId;
  const toId = pickNextMemberId(snapshot.members, fromId);
  const assignedAtMs = new Date(snapshot.crew.batonAssignedAt).getTime();
  const autoPassAt = new Date(assignedAtMs + AUTO_PASS_MS).toISOString();

  const autoPass: BatonPass = {
    id: `auto-${Date.now()}`,
    crewId: snapshot.crew.id,
    fromMemberId: fromId,
    toMemberId: toId,
    status: 'auto_passed',
    suggestedMoveId: null,
    cheer: 'Auto-passed after 24 hours — no pressure, always welcome back.',
    durationMin: null,
    createdAt: autoPassAt,
  };

  const next: CrewSnapshot = {
    ...snapshot,
    crew: {
      ...snapshot.crew,
      currentHolderId: toId,
      batonAssignedAt: new Date().toISOString(),
    },
    passes: [autoPass, ...snapshot.passes].slice(0, 30),
  };

  return writeDemoSnapshot(next);
}

export function startDemoCrew(firstNameRaw: string): CrewSnapshot {
  const firstName = firstNameRaw.trim() || 'You';
  saveFirstName(firstName);

  const now = Date.now();
  const isoAgo = (hours: number) => new Date(now - hours * 60 * 60 * 1000).toISOString();
  const crewId = `demo-crew-${now}`;
  const meId = `demo-me`;

  const members: CrewMember[] = [
    {
      id: meId,
      crewId,
      userId: 'demo-user-me',
      firstName,
      isDemoBot: false,
      joinedAt: isoAgo(72),
    },
    {
      id: 'demo-maya',
      crewId,
      userId: 'demo-bot-maya',
      firstName: 'Maya',
      isDemoBot: true,
      joinedAt: isoAgo(72),
    },
    {
      id: 'demo-sam',
      crewId,
      userId: 'demo-bot-sam',
      firstName: 'Sam',
      isDemoBot: true,
      joinedAt: isoAgo(70),
    },
    {
      id: 'demo-priya',
      crewId,
      userId: 'demo-bot-priya',
      firstName: 'Priya',
      isDemoBot: true,
      joinedAt: isoAgo(68),
    },
  ];

  const passes: BatonPass[] = [
    {
      id: 'demo-pass-3',
      crewId,
      fromMemberId: 'demo-priya',
      toMemberId: meId,
      status: 'completed',
      suggestedMoveId: 'wall-pushup',
      cheer: 'Did 2 calm minutes between calls. Your turn whenever it feels good!',
      durationMin: 2,
      createdAt: isoAgo(3),
    },
    {
      id: 'demo-pass-2',
      crewId,
      fromMemberId: 'demo-sam',
      toMemberId: 'demo-priya',
      status: 'skipped_kindly',
      suggestedMoveId: null,
      cheer: 'Low-energy evening, passing gently with love.',
      durationMin: null,
      createdAt: isoAgo(19),
    },
    {
      id: 'demo-pass-1',
      crewId,
      fromMemberId: 'demo-maya',
      toMemberId: 'demo-sam',
      status: 'completed',
      suggestedMoveId: 'march-in-place',
      cheer: 'Ten easy minutes in the living room. Cheering you on!',
      durationMin: 10,
      createdAt: isoAgo(34),
    },
  ];

  const snapshot: CrewSnapshot = {
    crew: {
      id: crewId,
      name: 'Morning Gentle Crew',
      inviteCode: 'DEMO24',
      maxMembers: 5,
      currentHolderId: meId,
      batonAssignedAt: isoAgo(3),
      createdAt: isoAgo(72),
      isDemo: true,
    },
    members,
    passes,
    currentMemberId: meId,
    mode: 'demo',
  };

  return writeDemoSnapshot(snapshot);
}

export function clearLocalSession(): void {
  try {
    localStorage.removeItem(DEMO_STORAGE_KEY);
    localStorage.removeItem(LAST_CREW_ID_KEY);
  } catch {
    // Ignore storage errors
  }
}

async function ensureAnonUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session?.user?.id) {
    return existing.session.user.id;
  }
  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    throw new Error(error?.message || 'Could not start anonymous session.');
  }
  return data.user.id;
}

function mapCrewRow(row: Record<string, unknown>): Crew {
  return {
    id: String(row.id),
    name: String(row.name),
    inviteCode: String(row.invite_code),
    maxMembers: Number(row.max_members ?? 5),
    currentHolderId: String(row.current_holder_id),
    batonAssignedAt: String(row.baton_assigned_at),
    createdAt: String(row.created_at),
    isDemo: false,
  };
}

function mapMemberRow(row: Record<string, unknown>): CrewMember {
  return {
    id: String(row.id),
    crewId: String(row.crew_id),
    userId: String(row.user_id),
    firstName: String(row.first_name),
    isDemoBot: false,
    joinedAt: String(row.joined_at),
  };
}

function mapPassRow(row: Record<string, unknown>): BatonPass {
  return {
    id: String(row.id),
    crewId: String(row.crew_id),
    fromMemberId: row.from_member_id ? String(row.from_member_id) : null,
    toMemberId: String(row.to_member_id),
    status: (row.status as PassStatus) || 'completed',
    suggestedMoveId: row.suggested_move_id ? String(row.suggested_move_id) : null,
    cheer: row.cheer ? String(row.cheer) : null,
    durationMin: row.duration_min !== null && row.duration_min !== undefined ? Number(row.duration_min) : null,
    createdAt: String(row.created_at),
  };
}

async function fetchSupabaseSnapshot(crewId: string, userId: string): Promise<CrewSnapshot | null> {
  if (!supabase) return null;

  // Trigger lazy 24-hour auto-pass server-side before reading
  try {
    await supabase.rpc('auto_pass_if_expired', { p_crew_id: crewId });
  } catch {
    // Non-fatal if RPC not installed yet
  }

  const [crewRes, membersRes, passesRes] = await Promise.all([
    supabase.from('crews').select('*').eq('id', crewId).maybeSingle(),
    supabase.from('crew_members').select('*').eq('crew_id', crewId).order('joined_at', { ascending: true }),
    supabase
      .from('baton_passes')
      .select('*')
      .eq('crew_id', crewId)
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  if (crewRes.error || !crewRes.data || membersRes.error || !membersRes.data) {
    return null;
  }

  const members = (membersRes.data as Record<string, unknown>[]).map(mapMemberRow);
  const mine = members.find((m) => m.userId === userId);
  if (!mine) return null;

  return {
    crew: mapCrewRow(crewRes.data as Record<string, unknown>),
    members,
    passes: ((passesRes.data ?? []) as Record<string, unknown>[]).map(mapPassRow),
    currentMemberId: mine.id,
    mode: 'supabase',
  };
}

export async function restoreSession(): Promise<CrewSnapshot | null> {
  const demo = readDemoSnapshot();
  if (demo) return demo;

  if (!isSupabaseConfigured || !supabase) return null;

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return null;

  let crewId: string | null = null;
  try {
    crewId = localStorage.getItem(LAST_CREW_ID_KEY);
  } catch {
    crewId = null;
  }

  if (crewId) {
    const snap = await fetchSupabaseSnapshot(crewId, userId);
    if (snap) return snap;
  }

  // Fallback: look up user's most recent crew membership
  const { data: membership } = await supabase
    .from('crew_members')
    .select('crew_id')
    .eq('user_id', userId)
    .order('joined_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!membership?.crew_id) return null;
  try {
    localStorage.setItem(LAST_CREW_ID_KEY, String(membership.crew_id));
  } catch {
    // Ignore storage errors
  }
  return fetchSupabaseSnapshot(String(membership.crew_id), userId);
}

export async function createCrew(params: {
  firstName: string;
  crewName: string;
}): Promise<CrewSnapshot> {
  const firstName = params.firstName.trim();
  const crewName = params.crewName.trim() || `${firstName}’s Crew`;
  saveFirstName(firstName);

  // If Supabase is not configured yet, smoothly fall back to a local solo-ready crew
  if (!isSupabaseConfigured || !supabase) {
    const nowIso = new Date().toISOString();
    const crewId = `local-crew-${Date.now()}`;
    const meId = `local-me-${Date.now()}`;
    const snapshot: CrewSnapshot = {
      crew: {
        id: crewId,
        name: crewName,
        inviteCode: generateInviteCode(6),
        maxMembers: 5,
        currentHolderId: meId,
        batonAssignedAt: nowIso,
        createdAt: nowIso,
        isDemo: true,
      },
      members: [
        {
          id: meId,
          crewId,
          userId: 'local-user-me',
          firstName,
          isDemoBot: false,
          joinedAt: nowIso,
        },
      ],
      passes: [],
      currentMemberId: meId,
      mode: 'demo',
    };
    return writeDemoSnapshot(snapshot);
  }

  const userId = await ensureAnonUserId();
  if (!userId) throw new Error('Unable to sign in anonymously.');

  const { data: crewIdData, error } = await supabase.rpc('create_crew', {
    p_name: crewName,
    p_first_name: firstName,
    p_invite_code: generateInviteCode(6),
  });

  if (error || !crewIdData) {
    throw new Error(error?.message || 'Could not create crew.');
  }

  const crewId = String(crewIdData);
  try {
    localStorage.setItem(LAST_CREW_ID_KEY, crewId);
  } catch {
    // Ignore storage errors
  }

  const snap = await fetchSupabaseSnapshot(crewId, userId);
  if (!snap) throw new Error('Crew created, but failed to load details.');
  return snap;
}

export async function joinCrewByCode(params: {
  firstName: string;
  inviteCode: string;
}): Promise<CrewSnapshot> {
  const firstName = params.firstName.trim();
  const code = params.inviteCode.trim().toUpperCase();
  saveFirstName(firstName);

  if (!code) throw new Error('Enter a valid invite code.');

  if (!isSupabaseConfigured || !supabase) {
    if (code === 'DEMO24') {
      return startDemoCrew(firstName);
    }
    throw new Error(
      'Invite links connect crews once Supabase is configured. Try code DEMO24 or tap "Try demo crew" to explore right now.',
    );
  }

  const userId = await ensureAnonUserId();
  if (!userId) throw new Error('Unable to sign in anonymously.');

  const { data: crewIdData, error } = await supabase.rpc('join_crew_by_code', {
    p_invite_code: code,
    p_first_name: firstName,
  });

  if (error || !crewIdData) {
    throw new Error(error?.message || 'Invite code not found or crew is already full (max 5).');
  }

  const crewId = String(crewIdData);
  try {
    localStorage.setItem(LAST_CREW_ID_KEY, crewId);
  } catch {
    // Ignore storage errors
  }

  const snap = await fetchSupabaseSnapshot(crewId, userId);
  if (!snap) throw new Error('Joined crew, but could not load it.');
  return snap;
}

export async function passBaton(
  snapshot: CrewSnapshot,
  params: {
    toMemberId: string;
    status: Exclude<PassStatus, 'auto_passed'>;
    suggestedMoveId?: string | null;
    cheer?: string | null;
    durationMin?: number | null;
  },
): Promise<CrewSnapshot> {
  const cleanCheer = params.cheer?.trim().slice(0, 140) || null;
  const suggestedMoveId = params.suggestedMoveId || null;

  if (snapshot.mode === 'demo' || !supabase) {
    const newPass: BatonPass = {
      id: `pass-${Date.now()}`,
      crewId: snapshot.crew.id,
      fromMemberId: snapshot.currentMemberId,
      toMemberId: params.toMemberId,
      status: params.status,
      suggestedMoveId,
      cheer: cleanCheer,
      durationMin: params.durationMin ?? null,
      createdAt: new Date().toISOString(),
    };

    const next: CrewSnapshot = {
      ...snapshot,
      crew: {
        ...snapshot.crew,
        currentHolderId: params.toMemberId,
        batonAssignedAt: new Date().toISOString(),
      },
      passes: [newPass, ...snapshot.passes].slice(0, 30),
    };
    return writeDemoSnapshot(next);
  }

  const { error } = await supabase.rpc('pass_baton', {
    p_crew_id: snapshot.crew.id,
    p_to_member_id: params.toMemberId,
    p_status: params.status,
    p_suggested_move_id: suggestedMoveId,
    p_cheer: cleanCheer,
    p_duration_min: params.durationMin ?? null,
  });

  if (error) {
    throw new Error(error.message || 'Could not pass the baton.');
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return snapshot;

  const refreshed = await fetchSupabaseSnapshot(snapshot.crew.id, userId);
  return refreshed ?? snapshot;
}

export async function refreshCrew(snapshot: CrewSnapshot): Promise<CrewSnapshot> {
  if (snapshot.mode === 'demo' || !supabase) {
    return applyLocalAutoPass(snapshot);
  }
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id;
  if (!userId) return snapshot;
  const refreshed = await fetchSupabaseSnapshot(snapshot.crew.id, userId);
  return refreshed ?? snapshot;
}

/**
 * Demo-only helper so a solo tester can complete the full round-trip loop
 * when a fictional crewmate holds the baton.
 */
export function simulateDemoFriendPass(snapshot: CrewSnapshot): CrewSnapshot {
  if (snapshot.mode !== 'demo') return snapshot;
  const holder = snapshot.members.find((m) => m.id === snapshot.crew.currentHolderId);
  if (!holder || holder.id === snapshot.currentMemberId) return snapshot;

  const randomCheer = DEMO_CHEERS[snapshot.passes.length % DEMO_CHEERS.length];
  const randomMove = DEMO_SUGGESTED_MOVES[snapshot.passes.length % DEMO_SUGGESTED_MOVES.length];
  const wasSkip = snapshot.passes.length % 4 === 2;

  const newPass: BatonPass = {
    id: `demo-sim-${Date.now()}`,
    crewId: snapshot.crew.id,
    fromMemberId: holder.id,
    toMemberId: snapshot.currentMemberId,
    status: wasSkip ? 'skipped_kindly' : 'completed',
    suggestedMoveId: wasSkip ? null : randomMove,
    cheer: wasSkip ? 'Rest day on my end — passing the baton over gently!' : randomCheer,
    durationMin: wasSkip ? null : [2, 10][snapshot.passes.length % 2],
    createdAt: new Date().toISOString(),
  };

  const next: CrewSnapshot = {
    ...snapshot,
    crew: {
      ...snapshot.crew,
      currentHolderId: snapshot.currentMemberId,
      batonAssignedAt: new Date().toISOString(),
    },
    passes: [newPass, ...snapshot.passes].slice(0, 30),
  };

  return writeDemoSnapshot(next);
}

/**
 * Demo-only helper to add a placeholder fictional friend (up to 5 total)
 * when testing a newly created solo crew without Supabase.
 */
export function addDemoFriend(snapshot: CrewSnapshot, firstNameRaw: string): CrewSnapshot {
  if (snapshot.mode !== 'demo') return snapshot;
  if (snapshot.members.length >= snapshot.crew.maxMembers) return snapshot;
  const firstName = firstNameRaw.trim().slice(0, 20);
  if (!firstName) return snapshot;

  const newMember: CrewMember = {
    id: `demo-friend-${Date.now()}`,
    crewId: snapshot.crew.id,
    userId: `demo-bot-${Date.now()}`,
    firstName,
    isDemoBot: true,
    joinedAt: new Date().toISOString(),
  };

  const next: CrewSnapshot = {
    ...snapshot,
    members: [...snapshot.members, newMember],
  };

  return writeDemoSnapshot(next);
}
