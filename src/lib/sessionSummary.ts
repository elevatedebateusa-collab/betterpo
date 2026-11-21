import type { Bill, FloorInterval, Representative, Room, RoundEvent } from './supabase';

export const isAdjournMotion = (title: string) => /^\s*(?:motion\s+to\s+)?adjourn(?:\s|$|[.(])/i.test(title);

// Also used by local mode; the database trigger performs the same transitions.
export function trackFloorIntervals(previous: Room, next: Room, at: string): FloorInterval[] {
  const intervals = (previous.floor_intervals || []).map(interval => ({ ...interval }));
  const activeId = next.status === 'in_session' ? next.active_bill_id : null;
  const open = intervals.findLast(interval => !interval.ended_at);
  if (open?.bill_id === activeId) return intervals;
  if (open) open.ended_at = at;
  if (activeId) intervals.push({ bill_id: activeId, started_at: at, ended_at: null });
  return intervals;
}

export function freezeSession(room: Room, at: string): Room {
  const elapsed = room.timer_status === 'running' && room.timer_updated_at
    ? Math.max(0, Math.floor((Date.parse(at) - Date.parse(room.timer_updated_at)) / 1000)) : 0;
  const next: Room = {
    ...room, status: 'adjourned', adjourned_at: at, recess_end_time: null,
    timer_status: 'paused', timer_remaining_seconds: (room.timer_remaining_seconds ?? 190) - elapsed,
    timer_updated_at: at,
  };
  next.floor_intervals = trackFloorIntervals(room, next, at);
  return next;
}

export function buildSessionSummary(room: Room, representatives: Representative[], bills: Bill[], events: RoundEvent[]) {
  const end = room.adjourned_at ? Date.parse(room.adjourned_at) : null;
  const recap = bills.flatMap(bill => {
    const intervals = (room.floor_intervals || []).filter(interval => interval.bill_id === bill.id);
    const billEvents = events.filter(event => event.bill_id === bill.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    if (!intervals.length && !billEvents.length && !bill.speech_count && room.active_bill_id !== bill.id && !['passed', 'failed', 'tabled'].includes(bill.status)) return [];
    const pq = billEvents.some(event => event.event_type === 'motion_vote' && /previous question/i.test(event.legislation) && /PASSED \/ ADOPTED/.test(event.legislation));
    return [{
      id: bill.id, title: `${bill.bill_number}: ${bill.title}`,
      startedAt: intervals[0]?.started_at || billEvents[0]?.created_at || null,
      // Older sessions have no timing ledger. Do not invent elapsed times.
      seconds: intervals.length ? intervals.reduce((sum, interval) => sum + Math.max(0,
        ((interval.ended_at ? Date.parse(interval.ended_at) : end ?? Date.parse(interval.started_at)) - Date.parse(interval.started_at)) / 1000), 0) : null,
      outcome: bill.status === 'passed' ? 'Passed' : bill.status === 'failed' ? 'Failed' : bill.status === 'tabled' ? 'Tabled' : pq ? 'Previous Question called' : 'Debate adjourned',
    }];
  }).sort((a, b) => (a.startedAt || '9999').localeCompare(b.startedAt || '9999'));
  return {
    speeches: representatives.reduce((sum, rep) => sum + rep.speeches_count, 0),
    questions: representatives.reduce((sum, rep) => sum + rep.questions_count, 0),
    duration: end === null ? null : Math.max(0, (end - Date.parse(room.created_at)) / 1000),
    recap,
  };
}

export function formatSessionDuration(seconds: number | null): string {
  if (seconds === null) return 'Not recorded';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  return `${hours ? `${hours}h ` : ''}${minutes}m ${total % 60}s`;
}

export function speakerTallyCSV(representatives: Representative[]): string {
  const cell = (value: string | number) => {
    const text = String(value);
    // Spreadsheet formula injection protection, including leading whitespace.
    return `"${(/^[\s]*[=+@-]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
  };
  return [['Representative', 'School', 'Speeches', 'Questions'], ...representatives.map(rep => [rep.name, rep.school, rep.speeches_count, rep.questions_count])]
    .map(row => row.map(cell).join(',')).join('\r\n');
}

export function sessionSummaryText(room: Room, reps: Representative[], summary: ReturnType<typeof buildSessionSummary>): string {
  return [
    `SESSION ADJOURNED — ${room.name} (${room.code})`,
    `Closed: ${room.adjourned_at ? new Date(room.adjourned_at).toLocaleString() : 'Not recorded'}`,
    `Session duration: ${formatSessionDuration(summary.duration)}`,
    `Speeches: ${summary.speeches} | Questions: ${summary.questions} | Legislation debated: ${summary.recap.length}`,
    '', 'SPEAKER & QUESTIONING TALLY',
    ...reps.map(rep => `${rep.name}${rep.school ? ` (${rep.school})` : ''}: ${rep.speeches_count} speeches, ${rep.questions_count} questions${rep.speeches_count === 0 ? ' — NO SPEECHES' : ''}`),
    '', 'LEGISLATION & FLOOR RECAP',
    ...summary.recap.map((item, index) => `${index + 1}. ${item.title} — ${formatSessionDuration(item.seconds)} — ${item.outcome}`),
    ...(!summary.recap.length ? ['No legislation debated.'] : []),
  ].join('\n');
}
