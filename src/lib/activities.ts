export type ActivityType = 'Running' | 'Walking' | 'Cycling' | 'Gym' | 'Yoga' | 'Other';
export interface ActivityEntry {
  id: string;
  type: ActivityType;
  durationMin: number;
  distanceKm: number | null;
  calories: number | null;
  date: string;
  time: string;
  notes: string;
  createdAt: string;
}
const KEY = 'pbt-activities-v1';
export function localActivityDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
export function getActivities(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ActivityEntry[]) : [];
  } catch { return []; }
}
export function saveActivity(input: Omit<ActivityEntry, 'id' | 'createdAt'>): ActivityEntry {
  const entry: ActivityEntry = { ...input, id: `activity-${Date.now()}`, createdAt: new Date().toISOString() };
  const next = [entry, ...getActivities()];
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
  return entry;
}
