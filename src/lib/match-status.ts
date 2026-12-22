import type { MatchStatus } from './matches.ts';
import { validDate } from './data-quality.ts';

export function fixtureTime(status: string, start?: string | null, scheduled?: string | null) {
  if (start && validDate(start)) return start;
  return status === "not_started" && scheduled && validDate(scheduled) ? scheduled : "";
}

/** The endpoint is not proof of live play: only an explicit source status is. */
export function normalizeMatchStatus(sourceStatus: unknown, requestedStatus: MatchStatus): MatchStatus {
  if (sourceStatus === 'running' || sourceStatus === 'finished') return sourceStatus;
  if (sourceStatus === 'not_started' || requestedStatus === 'running') return 'upcoming';
  return requestedStatus;
}
