import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Trash2, 
  AlertCircle
} from 'lucide-react';
import { chamberService } from '../lib/chamberService';
import { 
  supabase, 
  isSupabaseConfigured, 
  subscribeToLocalSync,
  broadcastTimerState
} from '../lib/supabase';
import type { Room, Representative, Bill, RoundEvent, EventType, ChamberSettings } from '../lib/supabase';
import { resolveStandingWinner, formatPriorityReason, sortRepresentatives, getOrdinal, analyzeBillSpeeches } from '../lib/precedence';
import { ChamberTimer } from '../components/ChamberTimer';
import { FloorGrid, extractLastName } from '../components/FloorGrid';
import { RecencyLadder } from '../components/RecencyLadder';
import { RosterImportModal } from '../components/RosterImportModal';
import { DocketTracker } from '../components/DocketTracker';
import { QuorumVotingBar } from '../components/QuorumVotingBar';
import { AmendmentWorkflowModal } from '../components/AmendmentWorkflowModal';
import { ChamberSettingsModal } from '../components/ChamberSettingsModal';
import { DocketNominationModal } from '../components/DocketNominationModal';
import { BetterPOLoader } from '../components/BetterPOLoader';
import { SessionAdjournedModal } from '../components/SessionAdjournedModal';
import { getPendingAdjournment, prepareAdjournment, syncAdjournment, reopenSession } from '../lib/sessionService';
import { isAdjournMotion } from '../lib/sessionSummary';

export const PODashboard: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();

  // Core Chamber State
  const [room, setRoomState] = useState<Room | null>(null);
  const [sessionSync, setSessionSync] = useState<'saving' | 'saved' | 'pending'>('saved');
  const [sessionSyncError, setSessionSyncError] = useState<string | null>(null);
  const syncingRef = useRef(false);
  const sessionLockedRef = useRef(false);
  const setRoom = useCallback((value: React.SetStateAction<Room | null>) => {
    setRoomState(previous => {
      const next = typeof value === 'function' ? value(previous) : value;
      const resolved = next ? getPendingAdjournment(next.code)?.room || next : next;
      sessionLockedRef.current = resolved?.status === 'adjourned';
      return resolved;
    });
  }, []);
  const [representatives, setRepresentatives] = useState<Representative[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [roundEvents, setRoundEvents] = useState<RoundEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Interactive Standing Floor State
  const [standingIds, setStandingIds] = useState<Set<string>>(new Set());
  const [floorMode, setFloorMode] = useState<'speech' | 'question'>('speech');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Controls
  const [showRosterModal, setShowRosterModal] = useState<boolean>(false);
  const [showDocketModal, setShowDocketModal] = useState<boolean>(false);
  const [showDocketNominationModal, setShowDocketNominationModal] = useState<boolean>(false);
  const [showAmendmentModal, setShowAmendmentModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showAuditLogFull, setShowAuditLogFull] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [timerAutoTrigger, setTimerAutoTrigger] = useState<number>(0);
  const [timerConfig, setTimerConfig] = useState<{
    mode: 'speech' | 'question' | 'dq';
    duration: number;
    questionerName?: string | null;
    autoStart?: boolean;
  }>({ mode: 'speech', duration: 190, autoStart: false });
  const [currentTimerSeconds, setCurrentTimerSeconds] = useState<number>(190);
  const [currentTimerMode, setCurrentTimerMode] = useState<string>('speech');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Vote Calculator & Previous Question (PQ) State
  const [showVoteModal, setShowVoteModal] = useState<boolean>(false);
  const [voteModalMotionName, setVoteModalMotionName] = useState<string>('Previous Question (Close Debate)');
  const [voteModalThreshold, setVoteModalThreshold] = useState<'one_third' | 'majority' | 'two_thirds'>('two_thirds');
  const [isPQFlow, setIsPQFlow] = useState<boolean>(false);
  const [voteModalAdvanceBill, setVoteModalAdvanceBill] = useState<boolean>(false);
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null);

  const retrySessionSync = useCallback(async () => {
    if (!code || syncingRef.current) return;
    const pending = getPendingAdjournment(code);
    if (!pending) return;
    syncingRef.current = true;
    setSessionSync('saving'); setSessionSyncError(null);
    try {
      setRoom(await syncAdjournment(pending));
      setSessionSync('saved');
    } catch (err) {
      setSessionSync('pending');
      setSessionSyncError(err instanceof Error ? err.message : 'Unable to sync. Retry when the connection is restored.');
    } finally { syncingRef.current = false; }
  }, [code, setRoom]);

  useEffect(() => {
    const retry = () => { void retrySessionSync(); };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [retrySessionSync]);

  // Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyCode = () => {
    const codeToCopy = room?.code || code;
    if (!codeToCopy) return;
    const url = `${window.location.origin}/room/${codeToCopy}`;
    navigator.clipboard.writeText(url).catch(() => {
      navigator.clipboard.writeText(codeToCopy);
    });
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // 1. Initial Chamber Load & Auth Verification
  const loadData = useCallback(async () => {
    if (!code) return;
    try {
      setLoading(true);
      const pending = getPendingAdjournment(code);
      if (pending) {
        setRoom(pending.room); setRepresentatives(pending.representatives);
        setBills(pending.bills); setRoundEvents(pending.events);
        setSessionSync('pending');
        void retrySessionSync();
        return;
      }
      const roomData = await chamberService.getRoomByCode(code);
      if (!roomData) {
        setError(`Chamber "${code}" not found.`);
        setLoading(false);
        return;
      }

      setRoom(roomData);

      const [reps, roomBills, events] = await Promise.all([
        chamberService.getRepresentatives(roomData.id),
        chamberService.getBills(roomData.id),
        chamberService.getRoundEvents(roomData.id, 50),
      ]);

      setRepresentatives(reps);
      setBills(roomBills);
      setRoundEvents(events);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading chamber.');
    } finally {
      setLoading(false);
    }
  }, [code, setRoom, retrySessionSync]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 2. Real-time Subscriptions
  useEffect(() => {
    if (!room?.id) return;

    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel(`po_channel_${room.id}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'representatives', filter: `room_id=eq.${room.id}` },
          async () => {
            const updated = await chamberService.getRepresentatives(room.id);
            setRepresentatives(updated);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'bills', filter: `room_id=eq.${room.id}` },
          async () => {
            const updatedBills = await chamberService.getBills(room.id);
            setBills(updatedBills);
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'round_events', filter: `room_id=eq.${room.id}` },
          async () => {
            const updatedEvents = await chamberService.getRoundEvents(room.id, 50);
            setRoundEvents(updatedEvents);
          }
        )
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${room.id}` },
          (payload) => {
            setRoom(payload.new as Room);
          }
        )
        .subscribe();

      return () => {
        if (supabase) {
          supabase.removeChannel(channel);
        }
      };
    } else {
      // Local fallback broadcast channel
      const cleanup = subscribeToLocalSync(async () => {
        const [updatedRoom, updatedReps, updatedBills, updatedEvents] = await Promise.all([
          chamberService.getRoomByCode(room.code),
          chamberService.getRepresentatives(room.id),
          chamberService.getBills(room.id),
          chamberService.getRoundEvents(room.id, 50),
        ]);
        if (updatedRoom) {
          setRoom(updatedRoom);
        }
        setRepresentatives(updatedReps);
        setBills(updatedBills);
        setRoundEvents(updatedEvents);
      });

      return () => cleanup();
    }
  }, [room?.id, room?.code]);

  useEffect(() => {
    if (room?.status !== 'adjourned') return;
    setStandingIds(new Set());
    setShowRosterModal(false); setShowDocketModal(false); setShowDocketNominationModal(false);
    setShowAmendmentModal(false); setShowSettingsModal(false); setShowVoteModal(false);
  }, [room?.status]);

  // Keyboard shortcut: Escape to clear standing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStandingIds(new Set());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Standing Resolution: Calculates legal precedence among standing senators
  const { winner, isTie, tiedCandidates } = useMemo(() => {
    return resolveStandingWinner(standingIds, representatives, floorMode);
  }, [standingIds, representatives, floorMode]);

  // Sorted Queue of all currently standing senators
  const standingQueue = useMemo(() => {
    if (standingIds.size === 0) return [];
    const standingReps = representatives.filter((r) => standingIds.has(r.id));
    return sortRepresentatives(standingReps, floorMode);
  }, [standingIds, representatives, floorMode]);

  // Active Bill Resolution
  const activeBill = useMemo(() => {
    if (!room?.active_bill_id) {
      return bills.find((b) => b.status === 'active') || null;
    }
    return bills.find((b) => b.id === room.active_bill_id) || bills.find((b) => b.status === 'active') || null;
  }, [room?.active_bill_id, bills]);

  // Active speaker resolution
  const activeSpeaker = useMemo(() => {
    if (!room?.current_speaker_id) return null;
    return representatives.find((r) => r.id === room.current_speaker_id) || null;
  }, [room?.current_speaker_id, representatives]);

  // Active questioner resolution (the senator currently questioning the speaker on the floor)
  const activeQuestioner = useMemo(() => {
    const isQuestionMode = currentTimerMode === 'question' || timerConfig.mode === 'question';
    const qName = timerConfig.questionerName;
    if (qName && isQuestionMode) {
      const found = representatives.find(
        (r) => r.name === qName || extractLastName(r.name) === extractLastName(qName)
      );
      if (found) return found;
      return {
        id: 'q_active',
        room_id: room?.id || '',
        name: qName,
        school: '',
        speeches_count: 0,
        questions_count: 0,
        last_speech_order: 0,
        last_question_order: 0,
        active: true,
        is_present: true,
        created_at: '',
      } as Representative;
    }

    if (activeSpeaker && isQuestionMode && roundEvents.length > 0 && roundEvents[0].event_type === 'question') {
      const found = representatives.find((r) => r.id === roundEvents[0].representative_id);
      if (found) return found;
    }

    return null;
  }, [timerConfig, currentTimerMode, representatives, roundEvents, activeSpeaker, room]);

  // Dynamically analyze all speeches on the active bill to determine exact Aff/Neg numbers
  const speechAnalysis = useMemo(() => {
    return analyzeBillSpeeches(roundEvents, activeBill?.id);
  }, [roundEvents, activeBill?.id]);

  // Active speech label on active bill (e.g. "Speech #1: Authorship (Affirmative)")
  const currentSpeechInfo = useMemo(() => {
    if (!activeSpeaker) return null;
    if (speechAnalysis.speeches.length > 0) {
      const speakerSpeech = [...speechAnalysis.speeches].reverse().find(
        (s) => s.representativeId === activeSpeaker.id
      );
      if (speakerSpeech) return speakerSpeech;
      return speechAnalysis.speeches[speechAnalysis.speeches.length - 1];
    }
    return {
      fullLabel: 'Speech #1: Authorship (Affirmative)',
      side: 'aff' as const,
    };
  }, [activeSpeaker, speechAnalysis]);

  const currentSpeechText = currentSpeechInfo?.fullLabel ?? null;
  const isNegativeSpeech = currentSpeechInfo?.side === 'neg' || (currentSpeechText ? currentSpeechText.toLowerCase().includes('negative') : false);

  const formatTimerClock = (totalSecs: number) => {
    const isNegative = totalSecs < 0;
    const absSecs = Math.abs(totalSecs);
    const m = Math.floor(absSecs / 60);
    const s = absSecs % 60;
    const prefix = isNegative ? '-' : '';
    return `${prefix}${m}:${s.toString().padStart(2, '0')}`;
  };

  // Determine next expected speech based on true counts
  const { nextSpeechDisplay, nextSpeechSide } = useMemo(() => {
    if (speechAnalysis.totalSpeeches === 0) {
      return {
        nextSpeechDisplay: '1st Aff (Authorship)',
        nextSpeechSide: 'aff' as const,
        affCount: 0,
        negCount: 0,
      };
    }

    const side = speechAnalysis.nextExpectedSide;
    const num = side === 'aff' ? speechAnalysis.nextExpectedAffNumber : speechAnalysis.nextExpectedNegNumber;
    const display = `${getOrdinal(num)} ${side === 'aff' ? 'Aff' : 'Neg'}`;

    return {
      nextSpeechDisplay: display,
      nextSpeechSide: side,
      affCount: speechAnalysis.affCount,
      negCount: speechAnalysis.negCount,
    };
  }, [speechAnalysis]);

  // Toggle standing state for a debater
  const handleToggleStanding = (id: string) => {
    setStandingIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleClearStanding = () => {
    setStandingIds(new Set());
  };

  const handleClearSpeaker = async () => {
    if (!room || sessionLockedRef.current) return;
    const updated = await chamberService.updateRoom(room.id, {
      current_speaker_id: null,
      timer_status: 'reset',
      timer_remaining_seconds: 190,
      timer_duration: 190,
      timer_mode: 'speech',
    });
    if (updated) {
      setRoom(updated);
    } else {
      setRoom((prev) => prev ? { ...prev, current_speaker_id: null } : prev);
    }

    broadcastTimerState({
      room_code: room.code,
      seconds_left: 190,
      duration: 190,
      is_running: false,
      speaker_id: null,
      speaker_name: null,
      questioner_name: null,
      mode: 'speech',
      timestamp: Date.now(),
    });
    setTimerConfig({ mode: 'speech', duration: 190, questionerName: null, autoStart: false });
    setTimerAutoTrigger((prev) => prev + 1);
    showToast('Floor yielded / speaker cleared');
  };

  // Status changes
  const handleStatusChange = async (status: Room['status']) => {
    if (!room || sessionLockedRef.current) return;
    const updated = await chamberService.updateRoom(room.id, { status });
    if (updated) {
      setRoom(updated);
    }
  };

  // Docket updates
  const handleAddBill = async (billNumber: string, title: string, fullText?: string) => {
    if (!room || sessionLockedRef.current) return;
    const newBill = await chamberService.addBill(room.id, billNumber, title, fullText || '');
    const updated = [...bills, newBill];
    setBills(updated);

    const currentOrder = chamberService.getDocketOrder(room.id);
    if (!currentOrder.includes(newBill.id)) {
      chamberService.saveDocketOrder(room.id, [...currentOrder, newBill.id]);
    }

    // If there is currently no active bill on the floor, place this newly added first bill on the floor
    if (!room.active_bill_id && bills.length === 0) {
      const { room: updatedRoom } = await chamberService.setActiveBill(room, newBill);
      setRoom(updatedRoom);
      showToast(`Added ${newBill.bill_number} and placed on the floor`);
    } else {
      showToast(`Added ${newBill.bill_number}: ${newBill.title}`);
    }
  };

  const handleSetActiveBill = async (bill: Bill) => {
    if (!room || sessionLockedRef.current) return;
    const { room: updatedRoom, bill: updatedBill } = await chamberService.setActiveBill(room, bill);
    setRoom(updatedRoom);
    setBills((prev) => prev.map((b) => (b.id === bill.id ? updatedBill : b)));
    setStandingIds(new Set());
    setTimerConfig({ mode: 'speech', duration: 190, questionerName: null, autoStart: false });
    broadcastTimerState({
      room_code: room.code,
      seconds_left: 190,
      duration: 190,
      is_running: false,
      speaker_id: null,
      speaker_name: null,
      questioner_name: null,
      mode: 'speech',
      timestamp: Date.now(),
    });
    showToast(`Active Bill set to ${bill.bill_number} (Floor Cleared)`);
  };

  const handleReorderBills = async (reorderedBills: Bill[]) => {
    setBills(reorderedBills);
    if (!room) return;
    const billIds = reorderedBills.map((b) => b.id);
    chamberService.saveDocketOrder(room.id, billIds);
    showToast('Docket order updated');
  };

  const handleAdoptDocket = async (orderedBills: Array<{ billNumber: string; title: string; authorSchool?: string }>) => {
    if (!room) return;
    try {
      const created = await chamberService.setDocketBills(room.id, orderedBills);
      if (created.length > 0) {
        await chamberService.setActiveBill(room, created[0]);
      }
      const docketSummary = created.map((b) => b.title || b.bill_number).join(' → ');
      try {
        await chamberService.logCustomEvent(
          room.id,
          '00000000-0000-0000-0000-000000000000',
          'motion_vote',
          `Docket Order Adopted: ${docketSummary}`
        );
      } catch {
        // silent logging fallback
      }
      const [updatedRoom, freshBills, events] = await Promise.all([
        chamberService.getRoomByCode(room.code),
        chamberService.getBills(room.id),
        chamberService.getRoundEvents(room.id, 50),
      ]);
      if (updatedRoom) setRoom(updatedRoom);
      setBills(freshBills);
      setRoundEvents(events);
      setStandingIds(new Set());
      setTimerConfig({ mode: 'speech', duration: 190, questionerName: null });
      setShowDocketNominationModal(false);
      showToast(`Round started with docket: ${docketSummary}`);
    } catch (err: unknown) {
      console.warn('Docket adoption error:', err);
      setShowDocketNominationModal(false);
    }
  };

  const handleUpdateBillStatus = async (billId: string, status: Bill['status']) => {
    if (sessionLockedRef.current) return;
    const updated = await chamberService.updateBill(billId, { status });
    if (updated) {
      const updatedBills = bills.map((b) => (b.id === billId ? updated : b));
      setBills(updatedBills);
      showToast(`Bill status updated to ${status.toUpperCase()}`);

      // Log legislation vote in the audit log
      if (room) {
        const outcomeLabel = status === 'passed'
          ? 'PASSED / ADOPTED'
          : status === 'failed'
          ? 'FAILED / VOTED DOWN'
          : status === 'tabled'
          ? 'TABLED'
          : status.toUpperCase();

        try {
          await chamberService.logCustomEvent(
            room.id,
            '00000000-0000-0000-0000-000000000000',
            'motion_vote',
            `VOTE on "${updated.bill_number}: ${updated.title}": Chamber Vote → ${outcomeLabel}`,
            billId
          );
          const freshEvents = await chamberService.getRoundEvents(room.id, 50);
          setRoundEvents(freshEvents);
        } catch (logErr) {
          console.warn('Failed to log bill status vote to audit log:', logErr);
        }
      }

      // If the concluded bill was currently on the floor and is now passed or failed, advance to next bill in docket order
      if (room && room.active_bill_id === billId && (status === 'passed' || status === 'failed')) {
        const sortedDocket = chamberService.sortBillsByDocketOrder(updatedBills, room.id);
        const nextBill = sortedDocket.find(
          (b) => b.id !== billId && b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled'
        );

        if (nextBill) {
          const { room: updatedRoom, bill: activatedBill } = await chamberService.setActiveBill(room, nextBill);
          setRoom(updatedRoom);
          setBills((prev) => prev.map((b) => (b.id === nextBill.id ? activatedBill : b)));
          setStandingIds(new Set());
          setTimerConfig({ mode: 'speech', duration: 190, questionerName: null });
          showToast(`Advanced floor to next bill on docket: ${nextBill.bill_number}`);
        } else {
          const updatedRoom = await chamberService.updateRoom(room.id, {
            active_bill_id: null,
            current_legislation: 'Docket Complete - All Bills Concluded',
            last_speech_side: null,
            current_speaker_id: null,
            active_amendment: null,
            timer_status: 'reset',
            timer_remaining_seconds: 190,
            timer_duration: 190,
            timer_mode: 'speech',
          });
          if (updatedRoom) setRoom(updatedRoom);
          setStandingIds(new Set());
          setTimerConfig({ mode: 'speech', duration: 190, questionerName: null });
          showToast('All bills on docket completed!');
        }
      }
    }
  };

  // Floor Recognition Action
  const handleAwardAction = async (rep: Representative, eventType: EventType) => {
    if (!room || sessionLockedRef.current) return;
    try {
      const isSpeech = eventType.startsWith('speech_');
      const targetLegislation = activeBill 
        ? `${activeBill.bill_number}: ${activeBill.title}` 
        : room.current_legislation || 'General Orders';

      const result = await chamberService.awardFloorAction(
        room,
        rep,
        eventType,
        targetLegislation
      );

      setRoom(result.room);

      const [updatedReps, updatedBills, events] = await Promise.all([
        chamberService.getRepresentatives(room.id),
        chamberService.getBills(room.id),
        chamberService.getRoundEvents(room.id, 50),
      ]);

      setRepresentatives(updatedReps);
      setBills(updatedBills);
      setRoundEvents(events);
      setStandingIds(new Set());

      if (isSpeech) {
        const nextNum = eventType === 'speech_neg'
          ? speechAnalysis.nextExpectedNegNumber
          : speechAnalysis.nextExpectedAffNumber;
        const sideLabel = eventType === 'speech_neg'
          ? 'Negative'
          : eventType === 'speech_author'
          ? 'Authorship'
          : 'Affirmative';
        showToast(`Recognized ${rep.name} for ${getOrdinal(nextNum)} ${sideLabel}`);

        setTimerConfig({
          mode: 'speech',
          duration: 190,
          questionerName: null,
          autoStart: false,
        });
        setTimerAutoTrigger((prev) => prev + 1);
      } else if (eventType === 'question') {
        // Every question starts a fresh 30-second CX timer immediately
        const cxDuration = 30;

        setTimerConfig({
          mode: 'question',
          duration: cxDuration,
          questionerName: rep.name,
          autoStart: true,
        });
        setTimerAutoTrigger((prev) => prev + 1);
        showToast(
          `Recognized ${rep.name} for QUESTION (30-second CX)`
        );
      } else {
        showToast(`Recognized ${rep.name} for ${eventType.replace('speech_', '').toUpperCase()}`);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error awarding action');
    }
  };

  // Delete individual audit log entry & undo consequences
  const handleDeleteAuditEntry = async (eventId: string) => {
    if (!room || sessionLockedRef.current) return;
    setDeletingEventId(eventId);
    try {
      const reverted = await chamberService.deleteFloorAction(room.id, eventId);
      if (reverted) {
        const [updatedRoom, updatedReps, updatedBills, events] = await Promise.all([
          chamberService.getRoomByCode(room.code),
          chamberService.getRepresentatives(room.id),
          chamberService.getBills(room.id),
          chamberService.getRoundEvents(room.id, 50),
        ]);
        if (updatedRoom) setRoom(updatedRoom);
        setRepresentatives(updatedReps);
        setBills(updatedBills);
        setRoundEvents(events);

        // Reset timer configuration & clear standing selections
        setTimerConfig({
          mode: 'speech',
          duration: 190,
          questionerName: null,
          autoStart: false,
        });
        setTimerAutoTrigger((prev) => prev + 1);
        setStandingIds(new Set());

        broadcastTimerState({
          room_code: room.code,
          seconds_left: updatedRoom?.timer_remaining_seconds ?? currentTimerSeconds,
          duration: updatedRoom?.timer_duration ?? 190,
          is_running: false,
          mode: updatedRoom?.timer_mode || 'speech',
          speaker_id: updatedRoom?.current_speaker_id ?? null,
          speaker_name: updatedReps.find((r) => r.id === updatedRoom?.current_speaker_id)?.name || null,
          questioner_name: null,
          timestamp: Date.now(),
          active_bill_id: updatedRoom?.active_bill_id ?? null,
          current_legislation: updatedRoom?.current_legislation ?? '',
        });

        const label = reverted.event_type === 'motion_vote' || reverted.event_type === 'amendment_action'
          ? 'Motion'
          : reverted.representative_name ? `${reverted.representative_name}'s action` : 'Floor action';
        showToast(`Deleted ${label} and undone from session`);
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error removing audit entry');
    } finally {
      setDeletingEventId(null);
    }
  };

  // Bulk Ingest Roster
  const handleImportRoster = async (entries: Array<{ name: string; school: string; initialRecency?: number }>) => {
    if (!room || sessionLockedRef.current) return;
    const added = await chamberService.addRepresentatives(room.id, entries);
    setRepresentatives((prev) => [...prev, ...added]);
    showToast(`Added ${added.length} debaters to roster`);
  };

  // Toggle Presence / Quorum
  const handleTogglePresence = async (rep: Representative) => {
    if (sessionLockedRef.current) return;
    const currentPresence = rep.is_present !== false;
    await chamberService.toggleRepresentativePresence(rep.id, currentPresence);
    setRepresentatives((prev) =>
      prev.map((r) => (r.id === rep.id ? { ...r, is_present: !currentPresence } : r))
    );
    showToast(`${rep.name} marked ${!currentPresence ? 'In Chamber' : 'Away'}`);
  };

  // Amendment Actions
  const handleStartAmendment = async (authorId: string, authorName: string, text: string) => {
    if (!room || sessionLockedRef.current) return;
    const targetBillId = room.active_bill_id || (bills[0]?.id) || 'general';
    const updated = await chamberService.startAmendment(room, targetBillId, authorId, authorName, text);
    if (updated) {
      setRoom(updated);
      showToast(`Floor Amendment introduced by ${authorName}`);
    }
  };

  const handleConcludeAmendment = async (passed: boolean, motionNotes?: string) => {
    if (!room || sessionLockedRef.current) return;
    const updated = await chamberService.concludeAmendment(room, passed, motionNotes);
    if (updated) {
      setRoom(updated);
      showToast(`Amendment ${passed ? 'Adopted' : 'Rejected'}`);
      const [reps, roomBills, events] = await Promise.all([
        chamberService.getRepresentatives(room.id),
        chamberService.getBills(room.id),
        chamberService.getRoundEvents(room.id, 50),
      ]);
      setRepresentatives(reps);
      setBills(roomBills);
      setRoundEvents(events);
    }
  };

  const handleAmendmentVoteRequest = (title: string, threshold: 'one_third' | 'two_thirds' | 'majority') => {
    setVoteModalMotionName(title);
    setVoteModalThreshold(threshold);
    setIsPQFlow(false);
    setVoteModalAdvanceBill(false);
    setShowVoteModal(true);
  };

  // Motion Vote Logging & Previous Question Docket Progression
  const handleSaveMotionVote = async (
    title: string,
    ayes: number,
    nays: number,
    abstains: number,
    threshold: 'one_third' | 'majority' | 'two_thirds',
    passed: boolean,
    advanceNextBill?: boolean
  ): Promise<boolean | void | { keepOpen: boolean; nextMotionName?: string; nextThreshold?: 'one_third' | 'majority' | 'two_thirds'; nextAdvanceBill?: boolean }> => {
    if (!room || sessionLockedRef.current) return;
    if (isAdjournMotion(title)) {
      if (!passed) {
        await chamberService.logMotionVote(room.id, title, ayes, nays, abstains, threshold, false);
        setRoundEvents(await chamberService.getRoundEvents(room.id, 50));
        showToast('Motion to Adjourn failed. The session remains open.');
        return true;
      }
      const description = `VOTE on "${title}": Ayes: ${ayes}, Nays: ${nays}, Abstains: ${abstains} [${threshold}] → PASSED / ADOPTED`;
      const pending = prepareAdjournment(room, representatives, bills, roundEvents, description);
      sessionLockedRef.current = true;
      setRoom(pending.room);
      setShowVoteModal(false);
      broadcastTimerState({
        room_code: room.code, seconds_left: pending.room.timer_remaining_seconds ?? currentTimerSeconds,
        duration: room.timer_duration ?? 190, is_running: false, mode: room.timer_mode || 'speech',
        speaker_id: room.current_speaker_id, speaker_name: activeSpeaker?.name || null,
        questioner_name: timerConfig.questionerName || null, timestamp: Date.now(),
      });
      await retrySessionSync();
      return true;
    }

    const currentBillId = activeBill?.id || room.active_bill_id || bills.find((b) => b.status === 'active')?.id;
    await chamberService.logMotionVote(room.id, title, ayes, nays, abstains, threshold, passed, currentBillId);

    // Amendment procedure: consideration (1/3), debate, previous question
    // (2/3), then adoption by simple majority.
    if (room.active_amendment && title.includes('Amendment')) {
      if (passed && threshold === 'one_third') {
        const updated = await chamberService.setAmendmentStage(room, 'debate');
        setRoom(updated);
        showToast('Amendment is properly before the chamber; debate may begin.');
      } else if (passed && threshold === 'two_thirds') {
        const updated = await chamberService.setAmendmentStage(room, 'previous_question');
        setRoom(updated);
        showToast('Previous question passed on the amendment. Proceed to the final vote.');
      } else if (threshold === 'majority') {
        await handleConcludeAmendment(passed, `${ayes}-${nays}-${abstains}`);
      }
      const amendmentEvents = await chamberService.getRoundEvents(room.id, 50);
      setRoundEvents(amendmentEvents);
      return true;
    }

    // Previous Question Motion (Close debate on pending legislation)
    const isPQMotion = !title.toLowerCase().startsWith('vote on passage') && /previous question/i.test(title);
    if (isPQMotion) {
      const pqEvents = await chamberService.getRoundEvents(room.id, 50);
      setRoundEvents(pqEvents);

      if (!passed) {
        setIsPQFlow(false);
        setVoteModalAdvanceBill(false);
        showToast('Previous Question failed. Debate continues.');
        return true;
      }

      // PQ PASSED: debate is officially closed!
      // In Congressional Debate parliamentary procedure, immediately pop up the vote calculator for the bill that was being debated.
      const currentBill =
        activeBill ||
        bills.find((b) => b.id === room.active_bill_id) ||
        bills.find((b) => b.status === 'active') ||
        bills.find((b) => b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled') ||
        bills[0] ||
        null;
      const billLabel = currentBill
        ? (currentBill.bill_number ? `${currentBill.bill_number}: ${currentBill.title}` : currentBill.title)
        : (room.current_legislation || 'Current Legislation');

      const nextMotion = `Vote on Passage of ${billLabel}`;
      setVoteModalMotionName(nextMotion);
      setVoteModalThreshold('majority');
      setVoteModalAdvanceBill(true);
      setIsPQFlow(false);
      showToast('Previous Question adopted! Record the vote on legislation passage.');
      return {
        keepOpen: true,
        nextMotionName: nextMotion,
        nextThreshold: 'majority' as const,
        nextAdvanceBill: true,
      };
    }

    if (passed && /(?:lay on (?:the )?table|motion to table)/i.test(title) && activeBill) {
      await handleUpdateBillStatus(activeBill.id, 'tabled');
      setRoundEvents(await chamberService.getRoundEvents(room.id, 50));
      return true;
    }

    if (advanceNextBill) {
      const currentBill =
        activeBill ||
        bills.find((b) => b.id === room.active_bill_id) ||
        bills.find((b) => b.status === 'active') ||
        bills.find((b) => b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled') ||
        bills[0] ||
        null;
      const newStatus: Bill['status'] = passed ? 'passed' : 'failed';

      if (currentBill) {
        await chamberService.updateBill(currentBill.id, { status: newStatus });

        const updatedBills = bills.map((b) =>
          b.id === currentBill.id ? { ...b, status: newStatus } : b
        );

        const sortedDocket = chamberService.sortBillsByDocketOrder(updatedBills, room.id);
        const nextBill =
          sortedDocket.find(
            (b) => b.id !== currentBill.id && b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled'
          ) ||
          updatedBills.find(
            (b) => b.id !== currentBill.id && b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled'
          ) ||
          null;

        if (nextBill) {
          const { room: updatedRoom, bill: activatedBill } = await chamberService.setActiveBill(room, nextBill);
          setRoom(updatedRoom);
          const freshBills = await chamberService.getBills(room.id);
          setBills(
            freshBills.length > 0
              ? freshBills
              : updatedBills.map((b) => {
                  if (b.id === nextBill.id) return activatedBill;
                  if (b.id === currentBill.id) return { ...b, status: newStatus };
                  if (b.status === 'active') return { ...b, status: 'upcoming' };
                  return b;
                })
          );
          setStandingIds(new Set());
          setTimerConfig({ mode: 'speech', duration: 190, questionerName: null, autoStart: false });
          setTimerAutoTrigger((prev) => prev + 1);
          setCurrentTimerSeconds(190);

          const nextLegislation = updatedRoom.current_legislation || (nextBill.bill_number ? `${nextBill.bill_number}: ${nextBill.title}` : nextBill.title);

          broadcastTimerState({
            room_code: room.code,
            seconds_left: 190,
            duration: 190,
            is_running: false,
            mode: 'speech',
            speaker_id: null,
            speaker_name: null,
            questioner_name: null,
            timestamp: Date.now(),
            active_bill_id: nextBill.id,
            current_legislation: nextLegislation,
          });

          showToast(`Vote recorded (${passed ? 'PASSED' : 'VOTED DOWN'}). Concluded ${currentBill.bill_number || currentBill.title} and placed ${nextBill.bill_number || nextBill.title} on the floor!`);
        } else {
          const updatedRoom = await chamberService.updateRoom(room.id, {
            active_bill_id: null,
            current_legislation: 'Docket Complete - All Bills Concluded',
            last_speech_side: null,
            current_speaker_id: null,
            active_amendment: null,
            timer_status: 'reset',
            timer_remaining_seconds: 190,
            timer_duration: 190,
            timer_mode: 'speech',
            timer_updated_at: new Date().toISOString(),
          });
          if (updatedRoom) setRoom(updatedRoom);
          setBills(updatedBills);
          setStandingIds(new Set());
          setTimerConfig({ mode: 'speech', duration: 190, questionerName: null, autoStart: false });
          setTimerAutoTrigger((prev) => prev + 1);
          setCurrentTimerSeconds(190);

          broadcastTimerState({
            room_code: room.code,
            seconds_left: 190,
            duration: 190,
            is_running: false,
            mode: 'speech',
            speaker_id: null,
            speaker_name: null,
            questioner_name: null,
            timestamp: Date.now(),
            active_bill_id: null,
            current_legislation: 'Docket Complete - All Bills Concluded',
          });

          showToast(`Vote recorded (${passed ? 'PASSED' : 'VOTED DOWN'}). All bills on docket completed!`);
        }
      } else {
        const sortedDocket = chamberService.sortBillsByDocketOrder(bills, room.id);
        const nextBill = sortedDocket.find(
          (b) => b.status !== 'passed' && b.status !== 'failed' && b.status !== 'tabled'
        );
        if (nextBill) {
          const { room: updatedRoom, bill: activatedBill } = await chamberService.setActiveBill(room, nextBill);
          setRoom(updatedRoom);
          setBills((prev) =>
            prev.map((b) => (b.id === nextBill.id ? activatedBill : b))
          );
          setStandingIds(new Set());
          setTimerConfig({ mode: 'speech', duration: 190, questionerName: null, autoStart: false });
          setTimerAutoTrigger((prev) => prev + 1);
          setCurrentTimerSeconds(190);

          const nextLegislation = updatedRoom.current_legislation || (nextBill.bill_number ? `${nextBill.bill_number}: ${nextBill.title}` : nextBill.title);

          broadcastTimerState({
            room_code: room.code,
            seconds_left: 190,
            duration: 190,
            is_running: false,
            mode: 'speech',
            speaker_id: null,
            speaker_name: null,
            questioner_name: null,
            timestamp: Date.now(),
            active_bill_id: nextBill.id,
            current_legislation: nextLegislation,
          });

          showToast(`Placed ${nextBill.bill_number || nextBill.title} on the floor!`);
        }
      }
      setIsPQFlow(false);
      setVoteModalAdvanceBill(false);
      return true;
    } else {
      showToast(`Vote recorded: ${title} (${passed ? 'PASSED' : 'FAILED'})`);
    }

    const events = await chamberService.getRoundEvents(room.id, 50);
    setRoundEvents(events);
    return true;
  };

  // Chamber Settings Update
  const handleSaveChamberSettings = async (settings: ChamberSettings) => {
    if (!room) return;
    const updated = await chamberService.updateChamberSettings(room.id, settings);
    if (updated) {
      setRoom(updated);
      showToast('Settings saved');
    }
  };

  // Loading Screen
  if (loading) {
    return <BetterPOLoader isReady={false} standalone={true} />;
  }

  // Error Screen
  if (error || !room) {
    return (
      <div className="min-h-screen bg-[#000000] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#121212] rounded-lg p-6 text-center border-0">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold tracking-tight text-white mb-2">Chamber Not Found</h2>
          <p className="text-xs font-mono text-[#B3B3B3] mb-6">{error || 'This chamber does not exist.'}</p>
          <button
            onClick={() => navigate('/')}
            className="w-full py-2.5 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold text-xs transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
    {room.status === 'adjourned' && <SessionAdjournedModal
      room={room} representatives={representatives} bills={bills} events={roundEvents}
      syncStatus={sessionSync} syncError={sessionSyncError} onRetry={retrySessionSync}
      onReopen={async () => {
        const updated = await reopenSession(room);
        setRoom(updated); setSessionSync('saved'); setSessionSyncError(null);
        showToast('Session reopened. Floor controls restored.');
      }}
      onClose={() => navigate('/')}
    />}
    <div inert={room.status === 'adjourned'} aria-hidden={room.status === 'adjourned' ? true : undefined}>
    <div className="min-h-screen bg-[#000000] text-white flex flex-col font-sans selection:bg-[#1ED760]/30 selection:text-white">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-12 right-6 z-50 bg-[#181818] text-white font-mono text-xs px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2 animate-bounce border border-white/[0.07]">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Roster Ingest Modal */}
      <RosterImportModal
        isOpen={showRosterModal}
        onClose={() => setShowRosterModal(false)}
        onImport={handleImportRoster}
      />

      {/* Docket & Bills Modal */}
      <DocketTracker
        isOpen={showDocketModal}
        onClose={() => setShowDocketModal(false)}
        room={room}
        bills={bills}
        onAddBill={handleAddBill}
        onSetActiveBill={handleSetActiveBill}
        onUpdateBillStatus={handleUpdateBillStatus}
        onReorderBills={handleReorderBills}
        onOpenNominationModal={() => {
          setShowDocketModal(false);
          setShowDocketNominationModal(true);
        }}
      />

      {/* Docket Nomination & Voting Modal */}
      {room && (
        <DocketNominationModal
          isOpen={showDocketNominationModal}
          onClose={() => setShowDocketNominationModal(false)}
          room={room}
          representatives={representatives}
          onAdoptDocket={handleAdoptDocket}
        />
      )}

      {/* Amendment Workflow Modal */}
      <AmendmentWorkflowModal
        isOpen={showAmendmentModal}
        onClose={() => setShowAmendmentModal(false)}
        room={room}
        bills={bills}
        representatives={representatives}
        onStartAmendment={handleStartAmendment}
        onConcludeAmendment={handleConcludeAmendment}
        onRequestVote={handleAmendmentVoteRequest}
      />

      {/* Chamber Rules & Settings Modal */}
      <ChamberSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        room={room}
        onSaveSettings={handleSaveChamberSettings}
      />

      {/* Voting & Quorum Live Calculator Modal */}
      <QuorumVotingBar
        representatives={representatives}
        onLogVote={handleSaveMotionVote}
        isOpen={showVoteModal}
        onOpenChange={setShowVoteModal}
        initialMotionName={voteModalMotionName}
        initialThreshold={voteModalThreshold}
        isPQFlow={isPQFlow}
        initialAdvanceNextBill={voteModalAdvanceBill}
      />

      {/* ========================================================
          TOP NAVIGATION BAR
          ======================================================== */}
      <header className="border-b border-white/[0.07] bg-[#121212]/95 backdrop-blur-md sticky top-0 z-30 px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left: Brand & Chamber Code */}
        <div className="flex items-center gap-3">
          <div 
            onClick={() => navigate('/')}
            className="flex items-center cursor-pointer group"
          >
            <span className="font-bold text-[17px] tracking-tight lowercase text-white group-hover:opacity-80 transition-opacity select-none">
              better<span className="font-extrabold text-[#1ED760]">po</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleCopyCode}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#242424] hover:bg-[#2a2a2a] border border-white/[0.07] text-xs font-mono transition-colors cursor-pointer text-white"
            title="Click to copy room link"
          >
            <span className="text-[#B3B3B3] font-medium">Code:</span>
            <span className="font-bold text-white tracking-wider uppercase">{room?.code || code}</span>
            {copiedCode && <span className="text-[10px] text-[#1ED760] font-bold">Copied!</span>}
          </button>
        </div>

        {/* Right: Exactly Requested Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 font-mono text-xs">
          <button
            onClick={() => setShowDocketModal(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors"
            title="Manage Chamber Docket"
          >
            <span>Docket ({bills.length})</span>
          </button>

          <button
            onClick={() => setShowRosterModal(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors"
            title="Add Debaters to Roster"
          >
            <span>Add Debaters</span>
          </button>

          {/* Record Motion Button */}
          <button
            onClick={() => {
              setVoteModalMotionName('');
              setVoteModalThreshold('majority');
              setIsPQFlow(false);
              setVoteModalAdvanceBill(false);
              setShowVoteModal(true);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
            title="Record a Chamber Motion Vote (Recess, Table, Suspend Rules, etc.)"
          >
            <span>Record Motion</span>
          </button>

          {/* Move to Previous Question Button */}
          <button
            onClick={() => {
              setVoteModalMotionName('Previous Question (Close Debate)');
              setVoteModalThreshold('two_thirds');
              setIsPQFlow(true);
              setVoteModalAdvanceBill(false);
              setShowVoteModal(true);
            }}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors cursor-pointer"
            title="Move to Previous Question (Close Debate & Vote on Legislation)"
          >
            <span>Move to Previous Question</span>
          </button>

          <button
            onClick={() => setShowAmendmentModal(true)}
            className={`px-3.5 py-1.5 rounded-full transition-colors ${
              room.active_amendment
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold'
                : 'bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white'
            }`}
            title="Floor Amendment Workflow"
          >
            <span>Amendment</span>
          </button>

          <button
            onClick={() => setShowSettingsModal(true)}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors"
            title="Settings & Rules"
          >
            <span>Settings</span>
          </button>

          <button
            onClick={() => chamberService.exportSessionCSV(room, representatives, roundEvents, bills)}
            className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white transition-colors"
            title="Export CSV"
          >
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* ========================================================
          ACTIVE BILL HEADLINE & NEXT SPEECH TRACKER
          ======================================================== */}
      <section className="bg-[#121212] border-b border-white/[0.07] px-4 sm:px-6 py-3.5">
        <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
          <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {activeBill
              ? (activeBill.title || activeBill.bill_number)
              : (room.current_legislation
                  ? room.current_legislation.replace(/^(bill\s*\d+|res\s*\d+)[:.-]?\s*/i, '')
                  : 'General Orders / Open Floor')}
          </h1>

          <div className="flex items-center gap-1.5 pl-3 sm:pl-4 border-l border-white/[0.07]">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#B3B3B3]">
              Next Speech:
            </span>
            <span className={`text-xs font-mono font-bold ${
              nextSpeechSide === 'aff' ? 'text-[#1ED760]' : 'text-rose-400'
            }`}>
              {nextSpeechDisplay}
            </span>
          </div>
        </div>
      </section>

      {/* ========================================================
          ACTIVE AMENDMENT WARNING BANNER (IF APPLICABLE)
          ======================================================== */}
      {room.active_amendment && (
        <section className="bg-amber-950/40 border-b border-amber-800/60 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 uppercase tracking-wider">
              Amendment Pending
            </span>
            <span className="text-xs font-mono font-bold text-amber-200">
              Author: Senator {room.active_amendment.author_name}
            </span>
            <span className="text-xs text-amber-300/80 italic font-medium truncate max-w-lg">
              "{room.active_amendment.text}"
            </span>
          </div>
          <button
            onClick={() => setShowAmendmentModal(true)}
            className="px-3 py-1 rounded-full bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs"
          >
            Conclude / Vote
          </button>
        </section>
      )}

      {/* ========================================================
          DOCKET NOMINATION REMINDER BANNER
          Reminds the PO to open the floor for docket nominations
          before beginning debate when no docket has been adopted yet.
          ======================================================== */}
      {bills.length === 0 && (
        <section className="bg-[#121212] border-b border-white/[0.07] px-4 sm:px-6 py-2.5 animate-fade-in">
          <div className="max-w-[1680px] mx-auto flex items-center justify-between gap-4">
            <span className="font-semibold text-sm sm:text-base text-white tracking-tight">
              Open the floor for docket nominations
            </span>

            <button
              type="button"
              onClick={() => setShowDocketNominationModal(true)}
              className="px-3.5 py-1.5 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-mono font-bold text-xs transition-all active:scale-[0.98] cursor-pointer shrink-0"
            >
              <span>Start Docket Nominations</span>
            </button>
          </div>
        </section>
      )}

      {/* ========================================================
          MAIN BENTO GRID CONTROLLER
          Left Column (Col 1-8, ~65%): Floor Grid + Audit Log
          Right Column (Col 9-12, ~35%): Timer + Precedence Queue + Motions Tray
          ======================================================== */}
      <main className="flex-1 max-w-[1680px] w-full mx-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        
        {/* ========================================================
            LEFT COLUMN: THE CHAMBER FLOOR & AUDIT HISTORY
            ======================================================== */}
        <section className="lg:col-span-8 space-y-5 flex flex-col">
          
          {/* Bento Card 1: Chamber Seating & Floor Grid */}
          <div className="bg-[#121212] rounded-lg p-4 sm:p-5 border-0 space-y-4">
            {/* Floor Grid Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
              <div>
                <h2 className="text-base font-bold text-white tracking-tight">
                  {room.name}
                </h2>
                <p className="text-[11px] font-mono text-[#B3B3B3]">
                  Tap standing senators to calculate precedence • {representatives.length} Total Senators
                </p>
              </div>

              {/* Mode Toggle for Floor Evaluation */}
              <SelectionGroup
                aria-label="Floor recognition mode" value={floorMode} onValueChange={setFloorMode}
                className="self-start sm:self-auto"
                options={[{ value: 'speech', label: 'Speech Calls' }, { value: 'question', label: 'Question Calls' }]}
              />
            </div>

            {/* The Spatial Floor Grid Component */}
            <div className="min-h-[460px]">
              <FloorGrid
                representatives={representatives}
                standingIds={standingIds}
                currentSpeakerId={room.current_speaker_id}
                onToggleStanding={handleToggleStanding}
                onClearStanding={handleClearStanding}
                onToggleActive={(rep) =>
                  chamberService.toggleRepresentativeActive(rep.id, rep.active !== false)
                }
                onTogglePresence={handleTogglePresence}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                mode={floorMode}
                roomId={room.id}
              />
            </div>
          </div>

          {/* Bento Card 2: Chronological Chamber Audit Log */}
          <div className="bg-[#121212] rounded-lg p-4 sm:p-5 border-0 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white tracking-tight">
                  Chamber Floor Audit Log
                </h3>
                <span className="text-xs font-mono text-[#B3B3B3]">
                  ({roundEvents.length} Calls Recorded)
                </span>
              </div>

              <div className="flex items-center gap-2">
                {roundEvents.length > 5 && (
                  <button
                    onClick={() => setShowAuditLogFull(!showAuditLogFull)}
                    className="text-xs font-mono text-[#1ED760] hover:underline font-bold"
                  >
                    {showAuditLogFull ? 'Collapse' : 'View All'}
                  </button>
                )}
              </div>
            </div>

            {/* Audit Log Entries */}
            <div className={`space-y-1.5 font-mono text-xs ${showAuditLogFull ? 'max-h-96' : 'max-h-52'} overflow-y-auto pr-1`}>
              {roundEvents.length === 0 ? (
                <div className="py-6 text-center text-[#727272] font-mono text-xs">
                  No floor recognitions or motions recorded yet. Recognize a speaker or record a motion above.
                </div>
              ) : (
                roundEvents.slice(0, showAuditLogFull ? roundEvents.length : 6).map((e) => {
                  const isMotion = e.event_type === 'motion_vote' || e.event_type === 'amendment_action';

                  if (isMotion) {
                    const match = e.legislation ? e.legislation.match(/VOTE on "([^"]+)"/) : null;
                    const motionTitle = match ? match[1] : e.legislation?.replace(/→.*$/, '').trim() || 'Chamber Motion';
                    const isPassed = e.legislation ? (e.legislation.includes('PASSED') || e.legislation.includes('ADOPTED')) : false;
                    const isFailed = e.legislation ? (e.legislation.includes('FAILED') || e.legislation.includes('VOTED DOWN')) : false;
                    const tallyMatch = e.legislation ? e.legislation.match(/Ayes:\s*(\d+),\s*Nays:\s*(\d+)(?:,\s*Abstains:\s*(\d+))?/) : null;
                    const tallyStr = tallyMatch ? `(${tallyMatch[1]}-${tallyMatch[2]}${tallyMatch[3] && tallyMatch[3] !== '0' ? `-${tallyMatch[3]}` : ''})` : '';

                    return (
                      <div
                        key={e.id}
                        className="p-2.5 rounded-md bg-[#181818] border-0 flex items-center justify-between hover:bg-[#282828] transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 shrink-0">
                            MOTION
                          </span>
                          <span className="text-[#727272] shrink-0">•</span>
                          <span className="font-semibold text-white truncate" title={e.legislation || motionTitle}>
                            {motionTitle}
                          </span>
                          {tallyStr && (
                            <>
                              <span className="text-[#727272] shrink-0">•</span>
                              <span className="text-[11px] text-[#B3B3B3] shrink-0 font-mono">
                                {tallyStr}
                              </span>
                            </>
                          )}
                          <span className="text-[#727272] shrink-0">•</span>
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                              isPassed
                                ? 'text-[#1ED760]'
                                : isFailed
                                ? 'text-rose-400'
                                : 'text-[#B3B3B3]'
                            }`}
                          >
                            {isPassed ? 'PASSED' : isFailed ? 'FAILED' : 'RECORDED'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="text-[11px] text-[#B3B3B3] font-mono tabular-nums">
                            {new Date(e.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteAuditEntry(e.id)}
                            disabled={deletingEventId === e.id}
                            className="p-1 rounded text-[#727272] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            title="Delete this motion and undo its outcome"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={e.id}
                      className="p-2.5 rounded-md bg-[#181818] border-0 flex items-center justify-between hover:bg-[#282828] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">
                          {e.representative_name}
                        </span>
                        <span className="text-[#727272]">•</span>
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${
                          e.event_type === 'speech_aff' || e.event_type === 'speech_author'
                            ? 'text-[#1ED760]'
                            : e.event_type === 'speech_neg'
                            ? 'text-rose-400'
                            : 'text-[#B3B3B3]'
                        }`}>
                          {(() => {
                            const speechInfo = speechAnalysis.speeches.find((s) => s.eventId === e.id);
                            if (speechInfo) return speechInfo.label;
                            if (e.event_type === 'question') return 'Question';
                            return e.event_type.replace('speech_', '');
                          })()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-[11px] text-[#B3B3B3] font-mono tabular-nums">
                          {new Date(e.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAuditEntry(e.id)}
                          disabled={deletingEventId === e.id}
                          className="p-1 rounded text-[#727272] hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Delete this call and undo it"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* ========================================================
            RIGHT COLUMN: TIMER, PRECEDENCE QUEUE & QUICK MOTIONS TRAY
            ======================================================== */}
        <section className="lg:col-span-4 space-y-5 flex flex-col">
          
          {/* Bento Card 3: Master Speech Timer Card */}
          <div className="bg-[#121212] rounded-lg p-4 sm:p-5 border-0">
            {/* Embedded Synchronized Timer */}
            <ChamberTimer
              roomState={room}
              locked={room.status === 'adjourned'}
              roomCode={room.code}
              roomId={room.id}
              isPO={true}
              floorMode={floorMode}
              speakerId={activeSpeaker?.id || null}
              speakerName={activeSpeaker?.name || null}
              onClearSpeaker={handleClearSpeaker}
              autoStartTrigger={timerAutoTrigger}
              autoStartConfig={timerConfig}
              questionerName={timerConfig.mode === 'question' ? timerConfig.questionerName : null}
              onRecessChange={async (isRecess) => {
                handleStatusChange(isRecess ? 'recess' : 'in_session');
                if (isRecess && room) {
                  await chamberService.logCustomEvent(
                    room.id,
                    '00000000-0000-0000-0000-000000000000',
                    'motion_vote',
                    'VOTE on "Motion to Recess (5 Minutes)": Ayes: Unanimous, Nays: 0 → PASSED / ADOPTED'
                  );
                  const events = await chamberService.getRoundEvents(room.id, 50);
                  setRoundEvents(events);
                }
              }}
              onTimerTick={(secs, mode) => {
                setCurrentTimerSeconds(secs);
                setCurrentTimerMode(mode);
              }}
            />
          </div>

          {/* Bento Card 4: Speaker Card (when speaking) OR Precedence Queue (when idle) */}
          <div className="bg-[#121212] rounded-lg p-4 sm:p-5 border-0 space-y-3.5">
            {activeSpeaker ? (
              <div className="space-y-3">
                {/* Speaker Card: Matches user screenshot */}
                <div className="p-4 sm:p-5 rounded-lg bg-[#181818] border-0 flex flex-col justify-center min-h-[88px] space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-white text-lg sm:text-xl leading-snug">
                      {activeSpeaker.name.startsWith('Senator') ? activeSpeaker.name : `Senator ${activeSpeaker.name}`}
                    </h4>
                    <button
                      type="button"
                      onClick={handleClearSpeaker}
                      className="text-[11px] font-mono text-[#B3B3B3] hover:text-white transition-colors"
                      title="Clear floor and return to Precedence Queue"
                    >
                      (Clear Floor)
                    </button>
                  </div>
                  {currentSpeechText && (
                    <p className={`font-mono text-xs sm:text-sm font-semibold ${
                      isNegativeSpeech ? 'text-red-500 dark:text-red-400' : 'text-[#1ED760]'
                    }`}>
                      {currentSpeechText}
                    </p>
                  )}
                  {/* Plain text count: NOT in a box */}
                  <div className="text-xs font-mono text-[#B3B3B3] pt-0.5">
                    {activeSpeaker.speeches_count} sp • {activeSpeaker.questions_count} q
                    {activeSpeaker.school && ` • ${activeSpeaker.school}`}
                  </div>
                </div>

                {/* If they are getting questioned, questioner card appears directly beneath (matches user screenshot) */}
                {activeQuestioner && (
                  <div className="animate-fade-in p-3.5 sm:p-4 rounded-lg bg-[#181818] border border-sky-500/40 text-white flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400 mb-0.5">
                        Being Questioned By
                      </div>
                      <div className="font-bold text-base sm:text-lg text-white truncate">
                        {activeQuestioner.name.startsWith('Senator') ? activeQuestioner.name : `Senator ${activeQuestioner.name}`}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
                        Question Time
                      </div>
                      <div className="font-mono tabular-nums font-black text-xl sm:text-2xl text-sky-300 tracking-tight leading-none mt-0.5">
                        {formatTimerClock(currentTimerSeconds)}
                      </div>
                    </div>
                  </div>
                )}

                {/* Standing candidate if senators stand while speaker is on floor (e.g. for CX) */}
                {winner && (
                  <div className="pt-2 border-t border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#B3B3B3] font-bold uppercase tracking-wider">
                      <span>Standing in Chamber</span>
                      <span className="text-white font-semibold">{extractLastName(winner.name)}</span>
                    </div>

                    {floorMode === 'question' ? (
                      <button
                        onClick={() => handleAwardAction(winner, 'question')}
                        className="w-full py-2.5 px-4 rounded-full font-bold bg-[#1ED760] hover:bg-[#1fdf64] text-black shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-xs font-mono"
                      >
                        Give Question (30s CX)
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-0.5 font-mono text-xs">
                        <button
                          onClick={() => handleAwardAction(winner, 'speech_aff')}
                          className="py-2.5 px-3 rounded-full font-bold bg-[#1ED760] hover:bg-[#1fdf64] text-black shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                        >
                          Give {getOrdinal(speechAnalysis.nextExpectedAffNumber)} Aff
                        </button>
                        <button
                          onClick={() => handleAwardAction(winner, 'speech_neg')}
                          className="py-2.5 px-3 rounded-full font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                        >
                          Give {getOrdinal(speechAnalysis.nextExpectedNegNumber)} Neg
                        </button>
                        {speechAnalysis.totalSpeeches === 0 && (
                          <button
                            onClick={() => handleAwardAction(winner, 'speech_author')}
                            className="col-span-2 py-2 px-3 rounded-full font-bold bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                          >
                            Author / Sponsor
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
                  <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                    Precedence & Recency Queue
                  </span>
                  <span className="text-[11px] font-mono text-[#B3B3B3]">
                    Mode: <strong className="text-white capitalize">{floorMode}</strong>
                  </span>
                </div>

                {/* Target Winner / Highest Precedence */}
                {winner ? (
                  <div className="p-4 sm:p-5 rounded-lg bg-[#181818] border-0 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-bold text-lg sm:text-xl text-white tracking-tight truncate" title={winner.name}>
                          {extractLastName(winner.name)}
                        </span>
                      </div>
                      {winner.school && (
                        <span className="shrink-0 text-xs font-mono text-[#B3B3B3] font-medium">
                          {winner.school}
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-mono text-[#B3B3B3] bg-[#242424] p-2.5 rounded-md border-0 flex items-center justify-between">
                      <span>{formatPriorityReason(winner, floorMode)}</span>
                      <span className="text-[#B3B3B3] text-[11px] font-medium">{winner.speeches_count} Speeches • {winner.questions_count} Questions</span>
                    </div>

                    {isTie && (
                      <div className="p-2.5 rounded-md bg-amber-950/40 border border-amber-800/60 text-amber-300 text-xs font-mono flex items-center gap-2">
                        <span className="shrink-0">⚠️</span>
                        <span>Tied precedence with {tiedCandidates.length - 1} other standing debater(s). Resolving alphabetically.</span>
                      </div>
                    )}

                    {/* Instant Award Action Buttons */}
                    {floorMode === 'question' ? (
                      <div className="space-y-2 pt-1 font-mono text-xs">
                        <button
                          onClick={() => handleAwardAction(winner, 'question')}
                          className="w-full py-2.5 px-4 rounded-full font-bold bg-[#1ED760] hover:bg-[#1fdf64] text-black shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-xs"
                        >
                          Give Question (30s CX)
                        </button>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            onClick={() => handleAwardAction(winner, 'speech_aff')}
                            className="py-2 px-2 rounded-full font-bold bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] transition-all text-[10px] uppercase"
                          >
                            {getOrdinal(speechAnalysis.nextExpectedAffNumber)} Aff
                          </button>
                          <button
                            onClick={() => handleAwardAction(winner, 'speech_neg')}
                            className="py-2 px-2 rounded-full font-bold bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] transition-all text-[10px] uppercase"
                          >
                            {getOrdinal(speechAnalysis.nextExpectedNegNumber)} Neg
                          </button>
                          <button
                            onClick={() => handleAwardAction(winner, 'speech_author')}
                            className="py-2 px-2 rounded-full font-bold bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] transition-all text-[10px] uppercase"
                          >
                            Author
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
                        <button
                          onClick={() => handleAwardAction(winner, 'speech_aff')}
                          className="py-2.5 px-3 rounded-full font-bold bg-[#1ED760] hover:bg-[#1fdf64] text-black shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                        >
                          Give {getOrdinal(speechAnalysis.nextExpectedAffNumber)} Aff
                        </button>
                        <button
                          onClick={() => handleAwardAction(winner, 'speech_neg')}
                          className="py-2.5 px-3 rounded-full font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                        >
                          Give {getOrdinal(speechAnalysis.nextExpectedNegNumber)} Neg
                        </button>
                        <button
                          onClick={() => handleAwardAction(winner, 'speech_author')}
                          className="py-2.5 px-3 rounded-full font-bold bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px] whitespace-nowrap"
                        >
                          Author / Sponsor
                        </button>
                        <button
                          onClick={() => handleAwardAction(winner, 'question')}
                          className="py-2.5 px-3 rounded-full font-bold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 shadow-xs transition-all active:scale-[0.98] flex items-center justify-center uppercase tracking-wider text-[11px]"
                        >
                          Give Question (30s)
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-[#181818] border-0 text-center font-mono text-xs text-[#727272]">
                    Tap 1 or more standing senators on the floor to rank them by precedence.
                  </div>
                )}

                {/* Standing Queue Runner-ups (If multiple senators are standing) */}
                {standingQueue.length > 1 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-mono text-[#B3B3B3] uppercase font-bold tracking-wider">
                      Remaining Standing Queue ({standingQueue.length - 1})
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1 font-mono text-xs">
                      {standingQueue.slice(1).map((rep, idx) => (
                        <div
                          key={rep.id}
                          className="p-2 rounded-md bg-[#181818] border-0 flex items-center justify-between hover:bg-[#282828] transition-colors"
                        >
                          <div className="flex items-center gap-2 truncate">
                            <span className="w-5 h-5 rounded bg-[#242424] text-white font-bold text-[10px] font-mono tabular-nums flex items-center justify-center">
                              #{idx + 2}
                            </span>
                            <span className="font-medium text-white truncate" title={rep.name}>{extractLastName(rep.name)}</span>
                            <span className="text-[10px] text-[#B3B3B3] font-mono tabular-nums">
                              ({rep.speeches_count} sp, {rep.questions_count} q)
                            </span>
                          </div>
                          <button
                            onClick={() => handleAwardAction(rep, floorMode === 'speech' ? 'speech_aff' : 'question')}
                            className="px-2 py-0.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-white border border-white/[0.07] text-[10px] font-bold"
                          >
                            Recognize
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Bento Card: Absolute Recency Ladder */}
          <div className="bg-[#121212] rounded-lg p-4 sm:p-5 border-0 space-y-3">
            <RecencyLadder
              representatives={representatives}
              standingIds={standingIds}
              currentSpeakerId={room.current_speaker_id}
              activeMode={floorMode}
              onModeChange={setFloorMode}
              onSelectRep={(rep) => handleToggleStanding(rep.id)}
            />
          </div>
        </section>
      </main>
    </div>
    </div>
    </>
  );
};

export default PODashboard;
