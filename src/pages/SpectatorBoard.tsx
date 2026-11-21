import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Share2, 
  AlertCircle,
  FileEdit,
  Search,
  Mic,
  ChevronUp,
  ChevronDown,
  History
} from 'lucide-react';
import { useTheme } from '../lib/theme';
import { chamberService } from '../lib/chamberService';
import { 
  supabase,
  isSupabaseConfigured,
  subscribeToLocalSync,
  calculateCurrentTimer
} from '../lib/supabase';
import type { 
  Room, 
  Representative, 
  Bill, 
  RoundEvent, 
  TimerBroadcastPayload,
  TimerMode
} from '../lib/supabase';
import { sortRepresentatives, analyzeBillSpeeches } from '../lib/precedence';
import { BetterPOLoader } from '../components/BetterPOLoader';

export const SpectatorBoard: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  // Core Realtime Chamber State
  const [room, setRoom] = useState<Room | null>(null);
  const [representatives, setRepresentatives] = useState<Representative[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [roundEvents, setRoundEvents] = useState<RoundEvent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Recency Ladder State
  const [ladderMode, setLadderMode] = useState<'speech' | 'question'>('speech');
  const [searchFilter, setSearchFilter] = useState<string>('');
  
  // "Claim Your Name" Personal Tracking State
  const [claimedSenatorId, setClaimedSenatorId] = useState<string | null>(null);
  const [showClaimModal, setShowClaimModal] = useState<boolean>(false);

  // Chamber Audit Ledger Drawer State
  const [isLedgerOpen, setIsLedgerOpen] = useState<boolean>(false);
  const [ledgerSearch, setLedgerSearch] = useState<string>('');

  // Synchronized Timer State (Listening to PO broadcast)
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(190);
  const [timerDuration, setTimerDuration] = useState<number>(190);
  const [timerIsRunning, setTimerIsRunning] = useState<boolean>(false);
  const [timerMode, setTimerMode] = useState<TimerMode>('speech');
  const [timerQuestionerName, setTimerQuestionerName] = useState<string | null>(null);
  const activeQuestionerName = timerQuestionerName;

  // Copied link toast indicator
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // 1. Core Fetch & Refresh Helper
  const refreshData = useCallback(async (isInitial = false) => {
    if (!code) return;
    try {
      if (isInitial) setLoading(true);
      const roomData = await chamberService.getRoomByCode(code);
      if (!roomData) {
        if (isInitial) setError(`Chamber "${code}" was not found.`);
        return;
      }
      setRoom(roomData);

      // Compute local timer countdown from timer_updated_at snapshot
      const timer = calculateCurrentTimer(roomData);
      setTimerSecondsLeft(timer.secondsLeft);
      setTimerDuration(timer.duration);
      setTimerIsRunning(timer.isRunning);
      setTimerMode(timer.mode);

      const [reps, roomBills, events] = await Promise.all([
        chamberService.getRepresentatives(roomData.id),
        chamberService.getBills(roomData.id),
        chamberService.getRoundEvents(roomData.id, 60),
      ]);

      setRepresentatives(reps);
      setBills(roomBills);
      setRoundEvents(events);

      if (isInitial) {
        const savedClaim = localStorage.getItem(`elevate_claimed_senator_${roomData.code}`);
        if (savedClaim) {
          setClaimedSenatorId(savedClaim);
        }
      }
    } catch (err: unknown) {
      if (isInitial) {
        setError(err instanceof Error ? err.message : 'Error loading spectator board');
      }
    } finally {
      if (isInitial) setLoading(false);
    }
  }, [code]);

  // 2. Visibility-Aware Smart Polling (Bypass the 200 WebSocket Connection Cap)
  useEffect(() => {
    refreshData(true);

    // Poll every 4000ms ONLY when the phone screen / browser tab is active
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshData(false);
      }
    }, 4000);

    // Immediate fetch when user wakes their phone screen or focuses window
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshData(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);

    // Local sync fallback for offline/local multi-tab test sessions
    const cleanupLocal = subscribeToLocalSync(async (msg) => {
      if (
        msg.type === 'REPS_UPDATE' || 
        msg.type === 'BILLS_UPDATE' || 
        msg.type === 'EVENTS_UPDATE' || 
        msg.type === 'ROOMS_UPDATE'
      ) {
        refreshData(false);
      } else if (msg.type === 'TIMER_BROADCAST') {
        const data = msg.data as TimerBroadcastPayload;
        if (data && data.room_code === code) {
          setTimerSecondsLeft(data.seconds_left);
          setTimerDuration(data.duration);
          setTimerIsRunning(data.is_running);
          setTimerMode(data.mode);
          if (data.mode !== 'question' && data.mode !== 'dq') {
            setTimerQuestionerName(null);
          } else if (data.questioner_name !== undefined) {
            setTimerQuestionerName(data.questioner_name);
          }
          if (data.speaker_id !== undefined) {
            setRoom((prev) => prev ? { ...prev, current_speaker_id: data.speaker_id } : prev);
          }
          if (data.active_bill_id !== undefined || data.current_legislation !== undefined) {
            setRoom((prev) =>
              prev
                ? {
                    ...prev,
                    active_bill_id: data.active_bill_id !== undefined ? (data.active_bill_id ?? null) : prev.active_bill_id,
                    current_legislation: (data.current_legislation ?? prev.current_legislation) || '',
                    current_speaker_id: data.speaker_id !== undefined ? data.speaker_id : null,
                  }
                : prev
            );
            refreshData(false);
          }
        }
      }
    });

    // Realtime broadcast channel via Supabase
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let subChannel: any = null;
    if (isSupabaseConfigured && supabase) {
      subChannel = supabase.channel(`timer_${code}`);
      subChannel
        .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, () => {
          refreshData(false);
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'bills' }, () => {
          refreshData(false);
        })
        .on('broadcast', { event: 'timer_ping' }, ({ payload }: { payload: any }) => {
          const data = payload as TimerBroadcastPayload;
          if (data && data.room_code === code) {
            setTimerSecondsLeft(data.seconds_left);
            setTimerDuration(data.duration);
            setTimerIsRunning(data.is_running);
            setTimerMode(data.mode);
            if (data.mode !== 'question' && data.mode !== 'dq') {
              setTimerQuestionerName(null);
            } else if (data.questioner_name !== undefined) {
              setTimerQuestionerName(data.questioner_name);
            }
            if (data.speaker_id !== undefined) {
              setRoom((prev) => prev ? { ...prev, current_speaker_id: data.speaker_id } : prev);
            }
            if (data.active_bill_id !== undefined || data.current_legislation !== undefined) {
              setRoom((prev) =>
                prev
                  ? {
                      ...prev,
                      active_bill_id: data.active_bill_id !== undefined ? (data.active_bill_id ?? null) : prev.active_bill_id,
                      current_legislation: (data.current_legislation ?? prev.current_legislation) || '',
                      current_speaker_id: data.speaker_id !== undefined ? data.speaker_id : null,
                    }
                  : prev
              );
              refreshData(false);
            }
          }
        })
        .subscribe();
    }

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      cleanupLocal();
      if (subChannel && supabase) {
        supabase.removeChannel(subChannel);
      }
    };
  }, [code, refreshData]);

  // Local 1-second countdown ticking smoothly between 4s poll fetches
  useEffect(() => {
    if (!timerIsRunning || room?.status === 'adjourned') return;
    const tick = setInterval(() => {
      setTimerSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(tick);
  }, [timerIsRunning, room?.status]);

  // Handle claiming a senator identity
  const handleClaimSenator = (id: string | null) => {
    if (!room) return;
    if (id) {
      localStorage.setItem(`elevate_claimed_senator_${room.code}`, id);
      setClaimedSenatorId(id);
    } else {
      localStorage.removeItem(`elevate_claimed_senator_${room.code}`);
      setClaimedSenatorId(null);
    }
    setShowClaimModal(false);
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  // Active Bill & Speaker Resolution
  const activeBill = useMemo(() => {
    if (!room?.active_bill_id) {
      return bills.find((b) => b.status === 'active') || null;
    }
    return bills.find((b) => b.id === room.active_bill_id) || bills.find((b) => b.status === 'active') || null;
  }, [room?.active_bill_id, bills]);

  const activeSpeaker = useMemo(() => {
    if (!room?.current_speaker_id) return null;
    return representatives.find((r) => r.id === room.current_speaker_id) || null;
  }, [room?.current_speaker_id, representatives]);

  // Chamber Recess state
  const isRecess = useMemo(() => {
    return timerMode === 'recess' || room?.status === 'recess';
  }, [timerMode, room?.status]);

  // Speaker resolution (the one currently recognized on the floor)
  const displaySpeaker = useMemo(() => {
    if (isRecess) return null;
    return activeSpeaker;
  }, [activeSpeaker, isRecess]);

  // Cross-examination & Questioning state
  const isBeingQuestioned = useMemo(() => {
    if (isRecess || !displaySpeaker) return false;
    return timerMode === 'question' || timerMode === 'dq';
  }, [timerMode, isRecess, displaySpeaker]);

  // Real-time Speech Analysis: Computes exact speech numbers (1st Neg, 2nd Neg, etc.) based on actual speeches given
  const speechAnalysis = useMemo(() => {
    return analyzeBillSpeeches(roundEvents, activeBill?.id);
  }, [roundEvents, activeBill?.id]);

  // Current Speech Designation for the active speaker on the floor
  const currentSpeechInfo = useMemo(() => {
    if (!displaySpeaker) return null;
    const speakerId = 'id' in displaySpeaker ? (displaySpeaker as { id?: string }).id : null;
    if (speechAnalysis.speeches.length > 0) {
      if (speakerId) {
        const speakerSpeech = [...speechAnalysis.speeches].reverse().find(
          (s) => s.representativeId === speakerId
        );
        if (speakerSpeech) return speakerSpeech;
      }
      return speechAnalysis.speeches[speechAnalysis.speeches.length - 1];
    }
    return {
      fullLabel: 'Speech #1: Authorship (Affirmative)',
      side: 'aff' as const,
    };
  }, [displaySpeaker, speechAnalysis]);

  const currentSpeechText = currentSpeechInfo?.fullLabel ?? null;
  const isNegativeSpeech = currentSpeechInfo?.side === 'neg' || (currentSpeechText ? currentSpeechText.toLowerCase().includes('negative') : false);

  // Pure NSDA Sorted Recency Ladder
  const sortedLadder = useMemo(() => {
    const activeReps = representatives.filter((r) => r.active !== false);
    return sortRepresentatives(activeReps, ladderMode);
  }, [representatives, ladderMode]);

  // Filtered Ladder based on search query
  const filteredLadder = useMemo(() => {
    if (!searchFilter.trim()) return sortedLadder;
    const q = searchFilter.toLowerCase();
    return sortedLadder.filter(
      (r) => r.name.toLowerCase().includes(q) || (r.school && r.school.toLowerCase().includes(q))
    );
  }, [sortedLadder, searchFilter]);

  // Claimed Senator Details
  const claimedSenator = useMemo(() => {
    if (!claimedSenatorId) return null;
    return sortedLadder.find((r) => r.id === claimedSenatorId) || null;
  }, [claimedSenatorId, sortedLadder]);

  // Count how many senators stand ahead of the claimed senator on the ladder
  const senatorsAheadCount = useMemo(() => {
    if (!claimedSenator) return 0;
    return sortedLadder.findIndex((r) => r.id === claimedSenator.id);
  }, [claimedSenator, sortedLadder]);

  // Format Timer Countdown (Competitor view is always a countdown timer)
  const displayTimerSeconds = timerSecondsLeft;

  const formatTimerClock = (totalSecs: number) => {
    const isNegative = totalSecs < 0;
    const absSecs = Math.abs(totalSecs);
    const m = Math.floor(absSecs / 60);
    const s = absSecs % 60;
    const prefix = isNegative ? '-' : '';
    return `${prefix}${m}:${s.toString().padStart(2, '0')}`;
  };

  // Timer Status Evaluation
  const isGracePeriod = (timerMode === 'question' || timerMode === 'dq')
    ? (timerSecondsLeft <= 5 && timerSecondsLeft > 0)
    : isRecess
    ? (timerSecondsLeft <= 30 && timerSecondsLeft > 0)
    : timerDuration === 190
    ? (timerSecondsLeft <= 10 && timerSecondsLeft > 0)
    : (timerSecondsLeft <= 10 && timerSecondsLeft > 0);

  const isExpired = timerSecondsLeft <= 0;

  if (loading) {
    return (
      <BetterPOLoader 
        isReady={false} 
        standalone={true} 
      />
    );
  }

  if (error || !room) {
    return (
      <div className="min-h-screen bg-[#000000] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#121212] border border-white/[0.07] rounded-lg p-6 text-center shadow-2xl">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white mb-2">Chamber Not Found</h2>
          <p className="text-xs font-mono text-[#B3B3B3] mb-6">{error || 'This chamber does not exist.'}</p>
          <button
            onClick={() => navigate('/')}
            className="w-full py-2.5 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-mono font-bold text-xs transition-colors"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#000000] text-white flex flex-col pb-24 selection:bg-[#1ED760]/30 selection:text-white">
      {/* Top Navigation Bar: Minimalist Spotify-style Nav */}
      <header className="border-b border-white/[0.07] bg-[#121212]/95 backdrop-blur-md sticky top-0 z-30 px-4 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 truncate">
          <div 
            onClick={() => navigate('/')}
            className="flex items-center cursor-pointer group shrink-0"
          >
            <span className="font-po-ui font-bold text-[17px] tracking-tight lowercase text-white group-hover:opacity-80 transition-opacity select-none">
              better<span className="font-extrabold text-[#1ED760]">po</span>
            </span>
          </div>
          <div className="truncate pl-2 border-l border-white/[0.07]">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-white text-base sm:text-lg truncate max-w-[200px] sm:max-w-md">
                {room.name}
              </h1>
              <span className="text-xs font-mono font-bold text-[#B3B3B3] uppercase shrink-0">
                {room.code}
              </span>
              {isRecess && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center shrink-0 animate-pulse">
                  <span>Recess</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Claim Name Button */}
          <button
            onClick={() => setShowClaimModal(true)}
            className={`inline-flex items-center px-3 py-1.5 rounded-full border border-white/[0.07] text-xs font-mono font-semibold transition-all shadow-sm ${
              claimedSenator
                ? 'bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold'
                : 'bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white'
            }`}
            title="Pin your row to track your recency position"
          >
            <span className="hidden sm:inline">
              {claimedSenator ? claimedSenator.name.split(' ')[0] : 'Claim Seat'}
            </span>
          </button>

          {/* Share Link */}
          <button
            onClick={copyShareLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white border border-white/[0.07] text-xs font-mono font-semibold transition-colors shadow-sm"
            title="Copy Spectator Board Link"
          >
            <Share2 className="w-3.5 h-3.5 text-[#B3B3B3]" />
            <span className="hidden sm:inline">{copiedLink ? 'Copied!' : 'Share'}</span>
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white border border-white/[0.07] text-xs font-mono font-semibold transition-colors shadow-sm cursor-pointer"
            title="Display Settings"
          >
            <span>Settings</span>
          </button>
        </div>
      </header>

      {/* Main Board Container */}
      <main className="max-w-5xl mx-auto px-4 py-5 w-full space-y-4">
        
        {/* ========================================================
            CHAMBER STATUS HUD: ACTIVE BILL, SPEECH STATUS & TIMER
            ======================================================== */}
        <div className="bg-[#121212] border-0 rounded-lg p-4 sm:p-5 shadow-2xl space-y-4">
          
          {/* Top Row: Active Legislation Title */}
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
            <div className="text-base sm:text-xl font-bold text-white truncate">
              {activeBill ? (
                <span>{activeBill.title || activeBill.bill_number}</span>
              ) : room.current_legislation ? (
                room.current_legislation.replace(/^(bill\s*\d+|res\s*\d+)[:.-]?\s*/i, '')
              ) : (
                'General Business / No Bill Active'
              )}
            </div>
            {isRecess && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 shrink-0">
                Recess Active
              </span>
            )}
          </div>

          {/* Active Amendment Notice Banner (If Active) */}
          {room.active_amendment && (
            <div className="bg-[#181818] border border-amber-500/30 rounded-lg p-3.5 space-y-1.5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileEdit className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-300">
                    Floor Amendment Under Active Debate
                  </span>
                </div>
                <span className="text-[11px] font-mono text-amber-400 font-bold">
                  {room.active_amendment.speeches_count} speeches
                </span>
              </div>
              <div className="text-xs font-mono text-[#B3B3B3]">
                Proposed by: <span className="text-white font-bold">{room.active_amendment.author_name}</span>
              </div>
              <div className="text-xs text-white italic bg-[#242424] p-2 rounded-md border border-white/[0.07]">
                "{room.active_amendment.text}"
              </div>
            </div>
          )}

          {/* Middle Row: Speech Status & Live Synchronized Timer HUD / Full Recess Floor Indicator */}
          {room.status === 'adjourned' ? (
            <div className="rounded-lg bg-[#181818] border border-white/[0.07] p-8 text-center">
              <h2 className="text-2xl font-bold text-white">Session Adjourned</h2>
              <p className="text-sm text-[#B3B3B3] mt-2">Floor activity is closed. All timers are paused.</p>
              {room.adjourned_at && <p className="text-xs text-[#B3B3B3] mt-2">{new Date(room.adjourned_at).toLocaleString()}</p>}
            </div>
          ) : isRecess ? (
            <div className="rounded-lg bg-[#181818] border border-amber-500/30 p-6 sm:p-9 flex flex-col items-center justify-center text-center space-y-4 shadow-lg animate-fadeIn relative overflow-hidden">
              {/* Subtle ambient backdrop glow */}
              <div className="absolute inset-0 bg-gradient-to-b from-amber-500/10 via-amber-500/[0.02] to-transparent pointer-events-none" />

              {/* Status Header Badge */}
              <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold uppercase tracking-wider shadow-sm z-10">
                <span>Chamber In Recess</span>
              </div>

              {/* Giant Countdown Clock */}
              <div className="space-y-1.5 z-10">
                <div
                  className={`font-mono tabular-nums font-black text-6xl sm:text-8xl tracking-tight leading-none ${
                    isExpired
                      ? 'text-rose-400 animate-pulse'
                      : isGracePeriod
                      ? 'text-amber-400 animate-pulse'
                      : 'text-white'
                  }`}
                >
                  {formatTimerClock(displayTimerSeconds)}
                </div>
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#B3B3B3]">
                  {isExpired
                    ? 'Recess Expired • Returning to Order'
                    : isGracePeriod
                    ? 'Recess Ending Soon • Returning to Order'
                    : 'Recess Remaining'}
                </div>
              </div>

              {/* Floor Status Explanation */}
              <div className="z-10 max-w-lg space-y-1">
                <p className="font-bold text-white text-sm sm:text-base">
                  The floor is currently closed for recess.
                </p>
                <p className="text-xs text-[#B3B3B3] font-mono leading-relaxed">
                  All floor recognitions, speeches, and cross-examinations are paused. Debate will resume once the Presiding Officer calls the chamber back to order.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            
            {/* Left Box (col-span-7): Active Speaker & Questioning Status */}
            <div className="md:col-span-7 space-y-2.5">
              {displaySpeaker ? (
                <div className="p-4 sm:p-5 rounded-lg bg-[#181818] border-0 flex flex-col justify-center min-h-[96px] space-y-1 shadow-sm">
                  <h4 className="font-bold text-white text-lg sm:text-xl leading-snug">
                    {displaySpeaker.name ? (
                      displaySpeaker.name.startsWith('Senator') ? displaySpeaker.name : `Senator ${displaySpeaker.name}`
                    ) : (
                      'Senator on the Floor'
                    )}
                  </h4>
                  {currentSpeechText && (
                    <p className={`font-mono text-xs sm:text-sm font-semibold ${
                      isNegativeSpeech ? 'text-red-500 dark:text-red-400' : 'text-[#1ED760]'
                    }`}>
                      {currentSpeechText}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-4 sm:p-5 rounded-lg bg-[#181818] border-0 flex items-center text-xs sm:text-sm font-mono text-[#727272] min-h-[96px]">
                  <span>The floor is currently open.</span>
                </div>
              )}

              {/* Popup under whoever spoke showing who is questioning them and their remaining time */}
              {isBeingQuestioned && (
                <div className={`animate-fade-in p-3.5 sm:p-4 rounded-lg bg-[#242424] border text-white shadow-sm flex items-center justify-between gap-3 ${
                  isExpired ? 'border-rose-500/60 ring-1 ring-rose-500/30' : 'border-sky-500/40'
                }`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
                        Being Questioned By
                      </span>
                      {isExpired && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-rose-500/20 text-rose-400 uppercase tracking-wider">
                          Time Expired
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-base sm:text-lg text-white truncate">
                      {activeQuestionerName ? (
                        activeQuestionerName.startsWith('Senator') ? activeQuestionerName : `Senator ${activeQuestionerName}`
                      ) : (
                        'Floor Questioner'
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-sky-400">
                      Question Time
                    </div>
                    <div className={`font-mono tabular-nums font-black text-xl sm:text-2xl tracking-tight leading-none mt-0.5 ${
                      isExpired ? 'text-rose-400' : 'text-sky-300'
                    }`}>
                      {formatTimerClock(timerSecondsLeft)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Box (col-span-5): Live Synchronized Timer HUD */}
            <div className={`md:col-span-5 p-4 sm:p-5 rounded-lg border flex flex-col items-center justify-center text-center transition-all min-h-[96px] shadow-sm ${
              isExpired
                ? 'bg-rose-950/40 border-rose-500/50 text-rose-300 animate-pulse'
                : isGracePeriod
                ? 'bg-amber-950/40 border-amber-500/50 text-amber-300'
                : 'bg-[#181818] border-0 text-white'
            }`}>
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#B3B3B3] mb-1">
                {timerMode === 'speech' ? 'Speech Timer' : `${timerMode.toUpperCase()} Timer`}
              </div>
              <div className="font-mono tabular-nums font-black text-5xl sm:text-6xl tracking-tight leading-none">
                {formatTimerClock(displayTimerSeconds)}
              </div>
            </div>
          </div>
          )}
        </div>

        {/* ========================================================
            "CLAIM YOUR NAME" PINNED TRACKER CARD (Spectator Safeguard)
            ======================================================== */}
        {claimedSenator && (
          <div className="bg-[#181818] border-0 rounded-lg p-3.5 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fadeIn">
            <div>
              <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-[#1ED760] text-black">
                    Your Seat
                  </span>
                  <h3 className="font-bold text-white text-sm sm:text-base">
                    Senator {claimedSenator.name}
                  </h3>
                  {claimedSenator.school && (
                    <span className="text-xs font-mono text-[#B3B3B3]">({claimedSenator.school})</span>
                  )}
                </div>
                <div className="text-xs font-mono text-[#B3B3B3] mt-1 flex flex-wrap items-center gap-2 sm:gap-3">
                  <span>
                    Priority: <strong className="text-white font-bold font-mono">Rank #{claimedSenator.rank}</strong>
                  </span>
                  <span className="text-white/20">•</span>
                  <span>
                    Speeches: <strong className="text-white font-mono">{claimedSenator.speeches_count}</strong>
                  </span>
                  <span className="text-white/20">•</span>
                  <span>
                    {senatorsAheadCount === 0 ? (
                      <strong className="text-[#1ED760]">You are next in line for floor recognition!</strong>
                    ) : (
                      <span>
                        <strong className="text-white">{senatorsAheadCount}</strong> ahead of you
                      </span>
                    )}
                  </span>
                </div>
              </div>

            <button
              onClick={() => handleClaimSenator(null)}
              className="text-xs font-mono text-[#B3B3B3] hover:text-white underline self-end sm:self-center shrink-0"
            >
              Switch Senator
            </button>
          </div>
        )}

        {/* ========================================================
            THE PURE RECENCY LADDER (Main Body)
            ======================================================== */}
        <div className="bg-[#121212] border-0 rounded-lg p-4 sm:p-5 shadow-2xl space-y-4">
          
          {/* Header & Controls: Mode Switcher & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.07]">
            <h3 className="font-bold text-white text-base tracking-tight">Recency Ladder</h3>

            <div className="flex items-center gap-2.5">
              {/* Search Filter */}
              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 text-[#727272] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter debater..."
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  className="w-full bg-[#242424] border border-transparent focus:border-[#1ED760] rounded-md pl-8 pr-3 py-1 text-xs text-white placeholder-[#727272] font-mono focus:outline-none transition-colors"
                />
              </div>

              {/* Speeches vs Questions Mode Toggle */}
              <SelectionGroup
                aria-label="Recency ladder mode" value={ladderMode} onValueChange={setLadderMode}
                options={[{ value: 'speech', label: 'Speeches' }, { value: 'question', label: 'Questions' }]}
              />
            </div>
          </div>

          {/* Sorted Representatives Ladder List */}
          <div className="space-y-1.5">
            {filteredLadder.length === 0 ? (
              <div className="py-12 text-center text-[#727272] font-mono text-xs">
                {representatives.length === 0
                  ? 'No debaters registered in this chamber yet.'
                  : 'No debaters match your filter.'}
              </div>
            ) : (
              filteredLadder.map((rep) => {
                const isSpeaking = room.current_speaker_id === rep.id && !isRecess;
                const isClaimed = claimedSenatorId === rep.id;
                const isPresent = rep.is_present !== false;

                return (
                  <div
                    key={rep.id}
                    onClick={() => {
                      if (!claimedSenatorId) {
                        handleClaimSenator(rep.id);
                      }
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-md text-xs transition-colors border-0 ${
                      !isPresent
                        ? 'bg-[#181818]/50 opacity-40 text-[#727272]'
                        : isSpeaking
                        ? 'bg-[#282828] text-white ring-2 ring-[#1ED760]'
                        : isClaimed
                        ? 'bg-[#242424] text-white ring-1 ring-[#1ED760]/60'
                        : 'bg-[#181818] hover:bg-[#282828] text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      {/* Rank Badge */}
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-md text-xs font-bold font-mono tabular-nums shrink-0 ${
                          !isPresent
                            ? 'bg-[#242424] text-[#727272]'
                            : rep.rank === 1
                            ? 'bg-[#1ED760] text-black font-black'
                            : rep.rank === 2
                            ? 'bg-[#282828] text-white font-bold border border-white/10'
                            : rep.rank === 3
                            ? 'bg-[#242424] text-[#B3B3B3]'
                            : 'bg-[#1e1e1e] text-[#B3B3B3]'
                        }`}
                      >
                        #{rep.rank}
                      </span>

                      <div className="truncate">
                        <div className="font-bold text-white text-sm truncate flex items-center gap-2">
                          <span className={!isPresent ? 'line-through text-[#727272]' : ''}>
                            {rep.name}
                          </span>

                          {/* Speaking Badge */}
                          {isSpeaking && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[#1ED760] text-black flex items-center gap-1 shadow-sm">
                              <Mic className="w-3 h-3" />
                              <span>Speaking</span>
                            </span>
                          )}

                          {/* You / Claimed Badge */}
                          {isClaimed && (
                            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-white/20 text-white shadow-sm">
                              You
                            </span>
                          )}

                          {/* Away Status */}
                          {!isPresent && (
                            <span className="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-bold bg-[#242424] text-[#727272]">
                              Away
                            </span>
                          )}
                        </div>

                        <div className="text-[11px] font-mono text-[#B3B3B3] truncate mt-0.5">
                          {rep.school || 'Independent'}
                        </div>
                      </div>
                    </div>

                    {/* Precedence Count & Global Order */}
                    <div className="text-right font-mono tabular-nums shrink-0 pl-2">
                      <div className="font-bold text-sm">
                        {ladderMode === 'speech' ? (
                          <span className="text-[#1ED760]">{rep.speeches_count} spk</span>
                        ) : (
                          <span className="text-white">{rep.questions_count} Q</span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#B3B3B3] font-medium mt-0.5">
                        {ladderMode === 'speech'
                          ? rep.last_speech_order > 0
                            ? `#${rep.last_speech_order} REC`
                            : 'Never Spoke'
                          : rep.last_question_order > 0
                          ? `#${rep.last_question_order} REC`
                          : 'Never Asked'}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* ========================================================
          CHAMBER AUDIT LEDGER DRAWER / BOTTOM SHEET
          ======================================================== */}
      {/* Floating Drawer Trigger Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 bg-[#121212]/95 backdrop-blur-md border-t border-white/[0.07] px-4 py-2.5 shadow-2xl">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <button
            onClick={() => setIsLedgerOpen(!isLedgerOpen)}
            className="flex items-center gap-2.5 text-xs font-mono font-bold text-white hover:text-[#1ED760] transition-colors"
          >
            <History className="w-4 h-4 text-[#1ED760]" />
            <span>Round History & Audit Ledger</span>
            <span className="text-[10px] font-mono text-[#B3B3B3]">
              {roundEvents.length} events
            </span>
            {isLedgerOpen ? <ChevronDown className="w-4 h-4 text-[#727272]" /> : <ChevronUp className="w-4 h-4 text-[#727272]" />}
          </button>

          <div className="text-[11px] font-mono text-[#727272] hidden sm:block">
            Read-only transparency for debaters
          </div>
        </div>

        {/* Collapsible Ledger Panel */}
        {isLedgerOpen && (
          <div className="max-w-5xl mx-auto mt-3 pt-3 border-t border-white/[0.07] animate-fadeIn space-y-3">
            {/* Search filter in ledger */}
            <div className="flex items-center justify-between gap-3">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#727272] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search round history..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full bg-[#242424] border border-white/[0.07] rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder-[#727272] font-mono focus:outline-none focus:border-[#1ED760]"
                />
              </div>

              <button
                onClick={() => setIsLedgerOpen(false)}
                className="text-xs font-mono text-[#B3B3B3] hover:text-white p-1"
                title="Collapse Ledger"
              >
                ✕ Close
              </button>
            </div>

            {/* Event Timeline Stream */}
            <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
              {roundEvents.length === 0 ? (
                <div className="py-8 text-center text-[#727272] text-xs">
                  No floor calls or events recorded in this chamber yet.
                </div>
              ) : (
                roundEvents
                  .filter((e) => {
                    if (!ledgerSearch.trim()) return true;
                    const q = ledgerSearch.toLowerCase();
                    return (
                      (e.representative_name && e.representative_name.toLowerCase().includes(q)) ||
                      (e.legislation && e.legislation.toLowerCase().includes(q)) ||
                      e.event_type.toLowerCase().includes(q)
                    );
                  })
                  .map((e) => {
                    const timeStr = new Date(e.created_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    const isAff = e.event_type === 'speech_aff';
                    const isNeg = e.event_type === 'speech_neg';
                    const isAuthor = e.event_type === 'speech_author' || e.event_type === 'speech_sponsor';
                    const isQuestion = e.event_type === 'question';
                    const isMotion = e.event_type === 'motion_vote' || e.event_type === 'amendment_action';
                    const speechInfo = speechAnalysis.speeches.find((s) => s.eventId === e.id);
                    const tagLabel = speechInfo ? speechInfo.label : isQuestion ? 'Question' : isMotion ? 'Motion' : e.event_type.replace('speech_', '').replace('_', ' ');

                    const match = isMotion && e.legislation ? e.legislation.match(/VOTE on "([^"]+)"/) : null;
                    const motionTitle = match ? match[1] : isMotion && e.legislation ? e.legislation.replace(/→.*$/, '').trim() : null;
                    const isPassed = isMotion && e.legislation ? (e.legislation.includes('PASSED') || e.legislation.includes('ADOPTED')) : false;
                    const isFailed = isMotion && e.legislation ? (e.legislation.includes('FAILED') || e.legislation.includes('VOTED DOWN')) : false;
                    const tallyMatch = isMotion && e.legislation ? e.legislation.match(/Ayes:\s*(\d+),\s*Nays:\s*(\d+)(?:,\s*Abstains:\s*(\d+))?/) : null;
                    const tallyStr = tallyMatch ? `(${tallyMatch[1]}-${tallyMatch[2]}${tallyMatch[3] && tallyMatch[3] !== '0' ? `-${tallyMatch[3]}` : ''})` : '';

                    return (
                      <div
                        key={e.id}
                        className="p-2 rounded-md hover:bg-[#282828] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 transition-colors bg-[#181818] border-0"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="text-[10px] text-[#727272] shrink-0 font-mono tabular-nums">
                            [{timeStr}]
                          </span>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                              isAff
                                ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/30'
                                : isNeg
                                ? 'bg-rose-950/60 text-rose-300 border border-rose-500/30'
                                : isAuthor
                                ? 'bg-[#282828] text-white border border-white/10'
                                : isQuestion
                                ? 'bg-sky-950/60 text-sky-300 border border-sky-500/30'
                                : 'bg-amber-950/60 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {tagLabel}
                          </span>

                          {isMotion ? (
                            <div className="flex items-center gap-2 truncate">
                              <span className="font-bold text-white truncate" title={e.legislation || motionTitle || 'Chamber Motion'}>
                                {motionTitle || 'Chamber Motion'}
                              </span>
                              {tallyStr && (
                                <span className="text-[11px] text-[#B3B3B3] shrink-0 font-mono">
                                  {tallyStr}
                                </span>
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
                          ) : (
                            <>
                              <span className="font-bold text-white">
                                {e.representative_name ? `Sen. ${e.representative_name}` : 'Chamber Motion'}
                              </span>

                              {e.representative_school && (
                                <span className="text-[#727272] text-[11px] hidden sm:inline">
                                  ({e.representative_school})
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-[#727272] text-[11px] self-end sm:self-center shrink-0">
                          {e.legislation && !isMotion && (
                            <span className="truncate max-w-xs text-[#B3B3B3]">
                              {e.legislation}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          "CLAIM YOUR NAME" MODAL DIALOG
          ======================================================== */}
      {showClaimModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#121212] border border-white/[0.07] rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div>
                <h3 className="font-bold text-white text-base tracking-tight">Claim Your Name</h3>
                <p className="text-xs font-mono text-[#B3B3B3]">
                  Pin your seat to track your live recency distance
                </p>
              </div>
              <button
                onClick={() => setShowClaimModal(false)}
                className="text-[#B3B3B3] hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs font-mono text-[#B3B3B3] leading-relaxed">
              Select your name from the roster. BetterPO will pin your personal recency statistics to the top of your screen so you know exactly when you have the floor priority.
            </p>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1 font-mono text-xs">
              {representatives.filter((r) => r.active !== false).length === 0 ? (
                <div className="text-center py-6 text-xs text-[#727272]">
                  No representatives available in this chamber.
                </div>
              ) : (
                representatives
                  .filter((r) => r.active !== false)
                  .map((rep) => {
                    const isSelected = claimedSenatorId === rep.id;
                    return (
                      <button
                        key={rep.id}
                        onClick={() => handleClaimSenator(rep.id)}
                        className={`w-full text-left p-2.5 rounded-md border-0 text-xs flex items-center justify-between transition-colors ${
                          isSelected
                            ? 'bg-[#282828] ring-1 ring-[#1ED760] text-white font-bold'
                            : 'bg-[#181818] hover:bg-[#282828] text-white'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-white">{rep.name}</div>
                          <div className="text-[10px] text-[#B3B3B3]">{rep.school || 'Independent'}</div>
                        </div>
                        {isSelected && (
                          <span className="text-[10px] font-bold uppercase font-mono tracking-wider text-black bg-[#1ED760] px-2 py-0.5 rounded-full">
                            Selected
                          </span>
                        )}
                      </button>
                    );
                  })
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/[0.07] font-mono text-xs">
              {claimedSenatorId ? (
                <button
                  type="button"
                  onClick={() => handleClaimSenator(null)}
                  className="text-rose-400 hover:text-rose-300 hover:underline font-semibold"
                >
                  Clear Selection
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={() => setShowClaimModal(false)}
                className="px-4 py-2 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold font-mono text-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          DISPLAY SETTINGS MODAL
          ======================================================== */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#121212] border border-white/[0.07] rounded-lg w-full max-w-sm p-6 shadow-2xl relative space-y-4 text-white">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div>
                <h3 className="font-bold text-white text-base tracking-tight">Display Settings</h3>
                <p className="text-xs font-mono text-[#B3B3B3]">
                  Customize your competitor view
                </p>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="text-[#B3B3B3] hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[#B3B3B3] uppercase tracking-wider block font-mono">
                Appearance
              </label>
              <SelectionGroup
                aria-label="Appearance theme"
                value={theme}
                onValueChange={(val) => setTheme(val as 'light' | 'dark')}
                className="grid grid-cols-2"
                itemClassName="py-2.5 text-center justify-center font-mono text-xs"
                options={[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                ]}
              />
            </div>

            <div className="pt-3 border-t border-white/[0.07] flex justify-end font-mono text-xs">
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SpectatorBoard;
