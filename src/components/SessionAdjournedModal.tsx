import { useEffect, useMemo, useState } from 'react';
import { Dialog } from 'radix-ui';
import { ArrowDownUp, Copy, Download, RotateCcw } from 'lucide-react';
import type { Bill, Representative, Room, RoundEvent } from '../lib/supabase';
import { chamberService } from '../lib/chamberService';
import { useTheme } from '../lib/theme';
import { buildSessionSummary, formatSessionDuration, sessionSummaryText, speakerTallyCSV } from '../lib/sessionSummary';
import './SessionAdjournedModal.css';

interface Props {
  room: Room;
  representatives: Representative[];
  bills: Bill[];
  events: RoundEvent[];
  syncStatus?: 'saving' | 'saved' | 'pending';
  syncError?: string | null;
  onRetry?: () => void;
  onReopen: () => Promise<void>;
  onClose: () => void;
}

export function SessionAdjournedModal({ room, representatives, bills, events, onReopen, onClose }: Props) {
  const { theme } = useTheme();
  const [allEvents, setAllEvents] = useState(events);
  const [tallies, setTallies] = useState(representatives);
  const [docket, setDocket] = useState(bills);
  const [dataStatus, setDataStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reload, setReload] = useState(0);
  const [sort, setSort] = useState<{ key: 'name' | 'speeches_count' | 'questions_count'; ascending: boolean }>({ key: 'name', ascending: true });
  const [confirmReopen, setConfirmReopen] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let cancelled = false;
    setDataStatus('loading');
    Promise.all([chamberService.getAllRoundEvents(room.id), chamberService.getRepresentatives(room.id, true), chamberService.getBills(room.id, true)])
      .then(([history, reps, legislation]) => {
        if (cancelled) return;
        setAllEvents(history); setTallies(reps); setDocket(legislation); setDataStatus('ready');
      }).catch(() => { if (!cancelled) setDataStatus('error'); });
    return () => { cancelled = true; };
  }, [room.id, room.adjourned_at, reload]);

  const summary = useMemo(() => buildSessionSummary(room, tallies, docket, allEvents), [room, tallies, docket, allEvents]);
  const sorted = useMemo(() => [...tallies].sort((a, b) => {
    const result = sort.key === 'name' ? a.name.localeCompare(b.name) : a[sort.key] - b[sort.key];
    return (sort.ascending ? result : -result) || a.name.localeCompare(b.name);
  }), [tallies, sort]);
  const zeroSpeeches = tallies.filter(rep => rep.speeches_count === 0).length;
  const sortBy = (key: typeof sort.key) => setSort(previous => ({ key, ascending: previous.key === key ? !previous.ascending : true }));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sessionSummaryText(room, sorted, summary));
      setFeedback('Round summary copied.');
    } catch { setFeedback('Clipboard access failed. Allow clipboard access and try again.'); }
  };
  const exportCSV = () => {
    const url = URL.createObjectURL(new Blob(['\uFEFF', speakerTallyCSV(sorted)], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url; link.download = `round-summary-${room.code}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback('Speaker tally CSV exported.');
  };
  const reopen = async () => {
    setReopening(true); setFeedback('');
    try { await onReopen(); } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to reopen. Please try again.');
    } finally { setReopening(false); }
  };

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className={`adjourned-overlay ${theme === 'light' ? 'adjourned-overlay-light' : 'adjourned-overlay-dark'}`} />
        <Dialog.Content className={`adjourned-dialog ${theme === 'light' ? 'adjourned-theme-light' : 'adjourned-theme-dark'}`} aria-describedby={undefined} onEscapeKeyDown={event => event.preventDefault()} onInteractOutside={event => event.preventDefault()}>
          <header className="adjourned-header">
            <div className="adjourned-eyebrow"><span className="adjourned-status">SESSION ADJOURNED</span><span>{room.code}</span></div>
            <Dialog.Title>Session Adjourned</Dialog.Title>
            <div className="adjourned-meta">
              <span>Closed <strong>{room.adjourned_at ? new Date(room.adjourned_at).toLocaleString() : 'Timestamp not recorded'}</strong></span>
              <span>Total session duration <strong>{formatSessionDuration(summary.duration)}</strong></span>
            </div>
          </header>

          <div className="adjourned-body">
            {dataStatus !== 'ready' && <p className="adjourned-data-status" role="status">{dataStatus === 'loading' ? 'Loading complete session history…' : <>Full history could not be loaded. Showing cached tallies; the recap may be incomplete. <button onClick={() => setReload(value => value + 1)}>Retry summary</button></>}</p>}
            <section aria-label="Round Summary KPIs" className="adjourned-kpis">
              {[['Total Speeches Given', summary.speeches], ['Total Questions Asked', summary.questions], ['Legislation Debated', summary.recap.length]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
            </section>

            <section aria-labelledby="adjourned-tally-title">
              <div className="adjourned-section-heading"><h2 id="adjourned-tally-title">Speaker &amp; Questioning Tally</h2><span className={zeroSpeeches ? 'adjourned-equity' : ''}>{zeroSpeeches} with 0 speeches</span></div>
              <div className="adjourned-table-wrap"><table>
                <thead><tr>{([['name', 'Representative / Competitor'], ['speeches_count', 'Speeches'], ['questions_count', 'Questions']] as const).map(([key, label]) => <th key={key} aria-sort={sort.key === key ? sort.ascending ? 'ascending' : 'descending' : 'none'}><button onClick={() => sortBy(key)}>{label}<ArrowDownUp size={13} aria-hidden /></button></th>)}</tr></thead>
                <tbody>{sorted.map(rep => <tr key={rep.id} className={rep.speeches_count === 0 ? 'adjourned-zero' : ''}>
                  <td>
                    <div className="adjourned-rep-cell">
                      <div className="adjourned-rep-info">
                        <strong className="adjourned-rep-name">{rep.name}</strong>
                        {rep.school && <span className="adjourned-school">{rep.school}</span>}
                      </div>
                      {rep.speeches_count === 0 && <span className="adjourned-zero-flag">No speeches</span>}
                    </div>
                  </td>
                  <td>{rep.speeches_count}</td>
                  <td>{rep.questions_count}</td>
                </tr>)}{!sorted.length && <tr><td colSpan={3}>No representatives in this session.</td></tr>}</tbody>
              </table></div>
            </section>

            <section aria-labelledby="adjourned-recap-title">
              <div className="adjourned-section-heading"><h2 id="adjourned-recap-title">Legislation &amp; Floor Recap</h2><span>Chronological · Recess excluded</span></div>
              <ol className="adjourned-recap">{summary.recap.map((item, index) => <li key={item.id}><span className="adjourned-item-number">{String(index + 1).padStart(2, '0')}</span><div><strong>{item.title}</strong><span>{formatSessionDuration(item.seconds)} on floor</span></div><span className={`adjourned-outcome ${item.outcome.toLowerCase().includes('pass') ? 'adjourned-outcome-passed' : item.outcome.toLowerCase().includes('fail') ? 'adjourned-outcome-failed' : 'adjourned-outcome-tabled'}`}>{item.outcome}</span></li>)}</ol>
              {!summary.recap.length && <p className="adjourned-empty">No legislation debated during this session.</p>}
            </section>
          </div>

          <footer className="adjourned-footer">
            {feedback && <p role="status" className="adjourned-feedback">{feedback}</p>}
            {confirmReopen && <div className="adjourned-confirm"><div><strong>Reopen chamber and resume floor activity?</strong><p>All logged data stays saved. Timers remain paused until you start them.</p></div><button onClick={() => setConfirmReopen(false)} disabled={reopening}>Cancel</button><button className="adjourned-primary" onClick={reopen} disabled={reopening}>{reopening ? 'Reopening…' : 'Confirm Reopen'}</button></div>}
            <div className="adjourned-actions">
              <button onClick={copy} disabled={dataStatus !== 'ready'}><Copy size={15} aria-hidden />Copy Round Summary <span className="adjourned-action-detail">(Plain Text)</span></button>
              <button onClick={exportCSV} disabled={dataStatus !== 'ready'}><Download size={15} aria-hidden />Export CSV</button>
              <button className="adjourned-warning" onClick={() => setConfirmReopen(true)} disabled={reopening}><RotateCcw size={15} aria-hidden />Reopen Session</button>
              <button className="adjourned-primary" onClick={onClose} disabled={reopening}>Return to Dashboard</button>
            </div>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
