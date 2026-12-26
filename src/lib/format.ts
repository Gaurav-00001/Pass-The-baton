export const AUTO_PASS_MS = 24 * 60 * 60 * 1000;

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCountdown(assignedAtIso: string, nowMs: number = Date.now()): string {
  const elapsed = nowMs - new Date(assignedAtIso).getTime();
  const remaining = Math.max(0, AUTO_PASS_MS - elapsed);
  const hours = Math.floor(remaining / (60 * 60 * 1000));
  const mins = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  if (hours >= 1) return `${hours}h ${mins}m left`;
  if (mins >= 1) return `${mins}m left`;
  return 'Auto-passing soon';
}

export function isAutoPassDue(assignedAtIso: string, nowMs: number = Date.now()): boolean {
  return nowMs - new Date(assignedAtIso).getTime() >= AUTO_PASS_MS;
}

export function formatRelativeTime(iso: string, nowMs: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

export function generateInviteCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function buildInviteUrl(inviteCode: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}?invite=${encodeURIComponent(inviteCode)}`;
}

export function getInviteCodeFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('invite')?.trim().toUpperCase();
    return code || null;
  } catch {
    return null;
  }
}

export function clearInviteFromUrl(): void {
  try {
    const url = new URL(window.location.href);
    url.searchParams.delete('invite');
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API issues
  }
}

export function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed[0].toUpperCase() : '?';
}
