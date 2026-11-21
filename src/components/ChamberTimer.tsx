import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Minus
} from 'lucide-react';
import { 
  supabase, 
  isSupabaseConfigured, 
  broadcastTimerState, 
  subscribeToLocalSync,
  calculateCurrentTimer
} from '../lib/supabase';
import type { TimerBroadcastPayload, Room } from '../lib/supabase';
import { chamberService } from '../lib/chamberService';

function extractLastName(fullName: string | null | undefined): string {
  if (!fullName) return '';
  const trimmed = fullName.trim();
  if (trimmed.includes(',')) {
    return trimmed.split(',')[0].trim();
  }
  const parts = trimmed.split(/\s+/);
  return parts[parts.length - 1];
}

export interface TimerAutoStartConfig {
  mode: 'speech' | 'question' | 'dq' | 'recess' | 'custom';
  duration: number;
  questionerName?: string | null;
  autoStart?: boolean;
}

interface ChamberTimerProps {
  roomCode: string;
  roomId?: string;
  isPO?: boolean;
  locked?: boolean;
  roomState?: Room;
  floorMode?: 'speech' | 'question';
  speakerId?: string | null;
  speakerName?: string | null;
  questionerName?: string | null;
  onClearSpeaker?: () => void;
  autoStartTrigger?: number; // increments when an action is awarded
  autoStartConfig?: TimerAutoStartConfig;
  onRecessChange?: (isRecess: boolean) => void;
  onTimerTick?: (secondsLeft: number, mode: string) => void;
  onTimerModeChange?: (mode: 'speech' | 'question' | 'dq' | 'recess' | 'custom', duration: number) => void;
}

export const ChamberTimer: React.FC<ChamberTimerProps> = ({
  roomCode,
  roomId,
  isPO = false,
  locked = false,
  roomState,
  floorMode,
  speakerId = null,
  speakerName = null,
  questionerName = null,
  onClearSpeaker,
  autoStartTrigger = 0,
  autoStartConfig,
  onRecessChange,
  onTimerTick,
  onTimerModeChange,
}) => {
  const [duration, setDuration] = useState<number>(190); // 3:10 default (3:00 speech + 10s grace)
  const [secondsLeft, setSecondsLeft] = useState<number>(190);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [mode, setMode] = useState<'speech' | 'dq' | 'question' | 'recess' | 'custom'>('speech');
  const prevAutoStartTriggerRef = useRef<number>(autoStartTrigger);

  useEffect(() => {
    if (!roomState) return;
    const timer = calculateCurrentTimer(roomState);
    setSecondsLeft(timer.secondsLeft);
    setDuration(timer.duration);
    setMode(timer.mode);
    setIsRunning(timer.isRunning && !locked);
  }, [roomState?.timer_updated_at, roomState?.status, locked]);

  useEffect(() => {
    onTimerTick?.(secondsLeft, mode);
  }, [secondsLeft, mode, onTimerTick]);

  // Auto-configure timer when action (speech or question) is awarded
  useEffect(() => {
    if (!locked && autoStartTrigger > 0 && autoStartTrigger !== prevAutoStartTriggerRef.current && isPO) {
      prevAutoStartTriggerRef.current = autoStartTrigger;
      const targetMode = autoStartConfig?.mode || 'speech';
      const targetDuration = autoStartConfig?.duration || (targetMode === 'speech' ? 190 : targetMode === 'recess' ? 300 : 30);
      // Speech calls do not start immediately (waits for speaker to begin); question and recess calls start immediately
      const shouldAutoRun = autoStartConfig?.autoStart !== undefined
        ? autoStartConfig.autoStart
        : (targetMode === 'question' || targetMode === 'recess');

      setDuration(targetDuration);
      setSecondsLeft(targetDuration);
      setIsRunning(shouldAutoRun);
      setMode(targetMode);
      if (targetMode === 'recess') {
        onRecessChange?.(true);
      } else {
        onRecessChange?.(false);
      }
      onTimerModeChange?.(targetMode, targetDuration);
      broadcast(targetDuration, shouldAutoRun, targetDuration, targetMode, autoStartConfig?.questionerName);
      if (roomId) {
        chamberService.updateRoomTimer(
          roomId,
          shouldAutoRun ? 'running' : 'reset',
          targetDuration,
          targetDuration,
          targetMode
        );
      }
    }
  }, [autoStartTrigger, autoStartConfig, isPO, roomId, onRecessChange, onTimerModeChange, locked]);

  // Broadcast timer state
  const broadcast = (
    secs: number,
    running: boolean,
    dur: number,
    timerMode: typeof mode,
    qName?: string | null
  ) => {
    const activeQName = qName !== undefined
      ? qName
      : (autoStartConfig?.questionerName || questionerName || null);

    const payload: TimerBroadcastPayload = {
      room_code: roomCode,
      seconds_left: secs,
      duration: dur,
      is_running: running,
      speaker_id: speakerId,
      speaker_name: speakerName,
      questioner_name: timerMode === 'question' || timerMode === 'dq' ? activeQName : null,
      mode: timerMode,
      timestamp: Date.now(),
    };
    broadcastTimerState(payload);
  };

  // Timer Tick Interval (PO master clock)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (isPO && isRunning && !locked) {
      interval = setInterval(() => {
        setSecondsLeft((prev) => {
          const next = prev - 1;

          return next;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPO, isRunning, duration, mode, speakerId, speakerName, locked]);

  // Subscribe to Realtime Timer Broadcasts (For Spectators)
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      const channel = supabase.channel(`timer_${roomCode}`);
      channel
        .on('broadcast', { event: 'timer_ping' }, ({ payload }) => {
          if (!isPO) {
            const data = payload as TimerBroadcastPayload;
            setSecondsLeft(data.seconds_left);
            setDuration(data.duration);
            setIsRunning(data.is_running);
            setMode(data.mode);
          }
        })
        .subscribe();

      return () => {
        if (supabase) supabase.removeChannel(channel);
      };
    } else {
      const cleanup = subscribeToLocalSync((msg) => {
        if (msg.type === 'TIMER_BROADCAST') {
          const data = msg.data as TimerBroadcastPayload;
          if (data.room_code === roomCode && !isPO) {
            setSecondsLeft(data.seconds_left);
            setDuration(data.duration);
            setIsRunning(data.is_running);
            setMode(data.mode);
          }
        }
      });
      return cleanup;
    }
  }, [roomCode, isPO]);

  // Controls
  const togglePlay = () => {
    if (locked) return;
    const next = !isRunning;
    setIsRunning(next);
    broadcast(secondsLeft, next, duration, mode);
    if (roomId) {
      chamberService.updateRoomTimer(roomId, next ? 'running' : 'paused', secondsLeft, duration, mode);
    }
  };

  const resetClock = (targetSecs?: number) => {
    if (locked) return;
    const target = targetSecs !== undefined ? targetSecs : duration;
    setIsRunning(false);
    setSecondsLeft(target);
    broadcast(target, false, duration, mode);
    if (roomId) {
      chamberService.updateRoomTimer(roomId, 'reset', target, duration, mode);
    }
  };

  const applyPreset = (secs: number, timerMode: typeof mode, autoRun?: boolean) => {
    if (locked) return;
    const shouldRun = autoRun !== undefined ? autoRun : (timerMode === 'recess');
    setDuration(secs);
    setMode(timerMode);
    setIsRunning(shouldRun);
    setSecondsLeft(secs);
    if (timerMode === 'recess') {
      onRecessChange?.(true);
    } else {
      onRecessChange?.(false);
    }
    onTimerModeChange?.(timerMode, secs);
    broadcast(secs, shouldRun, secs, timerMode);
    if (roomId) {
      chamberService.updateRoomTimer(roomId, shouldRun ? 'running' : 'reset', secs, secs, timerMode);
    }
  };

  const handlePresetSelection = (value: string) => {
    if (value === 'speech') applyPreset(190, 'speech', false);
    else if (value === 'author') applyPreset(120, 'question', true);
    else if (value === 'question') applyPreset(30, 'question', true);
    else if (value === 'recess') applyPreset(300, 'recess', true);
  };

  const prevFloorModeRef = useRef<'speech' | 'question' | undefined>(undefined);

  // Automatically switch timer to 30s when PO switches to question calls, or 3:10 for speech calls,
  // but only if the timer is not currently running (do not interrupt an active timer).
  useEffect(() => {
    if (!isPO || !floorMode || locked) return;
    if (prevFloorModeRef.current !== undefined && prevFloorModeRef.current !== floorMode) {
      if (!isRunning) {
        if (floorMode === 'question') {
          applyPreset(30, 'question');
        } else if (floorMode === 'speech') {
          applyPreset(190, 'speech');
        }
      }
    }
    prevFloorModeRef.current = floorMode;
  }, [floorMode, isPO, isRunning, locked]);

  const adjustSeconds = (delta: number) => {
    if (locked) return;
    // In speech stopwatch mode for PO, +15s advances stopwatch elapsed time by 15s (subtracted from secondsLeft)
    const effectiveDelta = (isPO && mode === 'speech') ? -delta : delta;
    const next = secondsLeft + effectiveDelta;
    setSecondsLeft(next);
    broadcast(next, isRunning, duration, mode);
    if (roomId) {
      chamberService.updateRoomTimer(roomId, isRunning ? 'running' : 'paused', next, duration, mode);
    }
  };

  // For PO, speeches count up like a stopwatch; all other modes (and competitor views) count down like a timer
  const displaySeconds = (isPO && mode === 'speech')
    ? Math.max(0, duration - secondsLeft)
    : secondsLeft;

  const formatTime = (secs: number) => {
    const isNegative = secs < 0;
    const abs = Math.abs(secs);
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    const formatted = `${m}:${s < 10 ? '0' : ''}${s}`;
    return isNegative ? `-${formatted}` : formatted;
  };

  const isGrace = (mode === 'question' || mode === 'dq')
    ? (secondsLeft <= 5 && secondsLeft > 0)
    : mode === 'recess'
    ? (secondsLeft <= 30 && secondsLeft > 0)
    : (secondsLeft <= 10 && secondsLeft > 0);

  const isExpired = (mode === 'question' || mode === 'dq' || mode === 'recess')
    ? (secondsLeft <= 0)
    : (secondsLeft <= 0);

  return (
    <div className={`transition-all duration-200 relative ${
      mode === 'recess'
        ? 'text-amber-900'
        : isExpired
        ? 'text-rose-900'
        : isGrace
        ? 'text-amber-900'
        : 'text-slate-900'
    }`}>
      {/* Top Banner: Senator [Full Name] or Floor Clear */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/[0.07]">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-white tracking-tight">
            {mode === 'recess'
              ? 'Recess'
              : mode === 'question'
              ? (autoStartConfig?.questionerName || questionerName
                  ? (speakerName
                      ? `CX: ${extractLastName(speakerName)} (Q: ${extractLastName(autoStartConfig?.questionerName || questionerName)})`
                      : `Question: ${extractLastName(autoStartConfig?.questionerName || questionerName)}`)
                  : speakerName
                  ? `CX: ${extractLastName(speakerName)}`
                  : 'Floor Clear')
              : speakerName
              ? (speakerName.startsWith('Senator ') ? speakerName : `Senator ${speakerName}`)
              : 'Floor Clear'}
          </span>
          {mode === 'question' && isExpired && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 uppercase tracking-wider animate-pulse">
              CX Expired
            </span>
          )}
          {speakerName && isPO && mode !== 'recess' && (
            <button
              onClick={onClearSpeaker}
              className="text-[11px] text-[#B3B3B3] hover:text-white font-mono transition-colors"
              title="Clear speaker"
            >
              (Clear)
            </button>
          )}
        </div>
      </div>

      {/* Main Clock: Crisp Minimalist Stopwatch */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="text-center sm:text-left">
          <div className={`font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight leading-none py-1 ${
            mode === 'recess' ? 'text-amber-400' : isExpired ? 'text-rose-500' : isGrace ? 'text-amber-400' : 'text-white'
          }`}>
            {formatTime(displaySeconds)}
          </div>
        </div>

        {/* PO Controls */}
        {isPO && (
          <div className="flex flex-col gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={togglePlay}
                className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full font-bold text-xs transition-all active:scale-[0.98] shadow-xs cursor-pointer ${
                  isRunning
                    ? 'bg-amber-500 hover:bg-amber-400 text-black'
                    : 'bg-[#1ED760] hover:bg-[#1fdf64] text-black'
                }`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" /> <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" /> <span>Start</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => resetClock()}
                className="p-2 rounded-full bg-transparent border border-[#727272] hover:border-white text-white transition-all active:scale-[0.98] cursor-pointer"
                title="Reset Clock to Duration"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center border border-white/[0.07] rounded-full bg-[#242424] overflow-hidden">
                <button
                  type="button"
                  onClick={() => adjustSeconds(-15)}
                  className="px-2.5 py-1 text-[11px] font-bold text-[#B3B3B3] hover:text-white hover:bg-white/10 border-r border-white/[0.07] transition-colors cursor-pointer"
                  title="Minus 15s"
                >
                  <Minus className="w-3 h-3 inline" />15s
                </button>
                <button
                  type="button"
                  onClick={() => adjustSeconds(15)}
                  className="px-2.5 py-1 text-[11px] font-bold text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Add 15s"
                >
                  <Plus className="w-3 h-3 inline" />15s
                </button>
              </div>
            </div>

            {/* Quick Question (CX) Action Buttons when in Question Mode */}
            {mode === 'question' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDuration(30);
                    setSecondsLeft(30);
                    setIsRunning(true);
                    broadcast(30, true, 30, 'question');
                    if (roomId) {
                      chamberService.updateRoomTimer(roomId, 'running', 30, 30, 'question');
                    }
                  }}
                  className="flex-1 py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-[0.98] bg-sky-500 hover:bg-sky-400 text-black"
                  title="Restart 30-second cross-examination timer"
                >
                  <RotateCcw className="w-3 h-3 mr-1 inline" />
                  <span>Restart 30s CX</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    applyPreset(190, 'speech', false);
                  }}
                  className="py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-[0.98] bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white border border-white/[0.07]"
                  title="Conclude questioning and return to speech"
                >
                  <span>End CX</span>
                </button>
              </div>
            )}

            {/* Dedicated Clear 5-Minute Recess Button */}
            <button
              type="button"
              onClick={() => {
                if (mode === 'recess') {
                  applyPreset(190, 'speech', false);
                } else {
                  applyPreset(300, 'recess', true);
                }
              }}
              className={`w-full py-1.5 px-3 rounded-full text-xs font-bold transition-all flex items-center justify-center cursor-pointer shadow-xs active:scale-[0.98] ${
                mode === 'recess'
                  ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-md ring-2 ring-amber-400/50'
                  : 'bg-[#242424] hover:bg-[#2a2a2a] text-amber-400 hover:text-amber-300 border border-amber-500/30'
              }`}
              title="Start or exit 5-minute chamber recess"
            >
              <span>{mode === 'recess' ? 'Exit 5-Minute Recess' : '5-Minute Recess'}</span>
            </button>

            {/* Presets Grid */}
            <SelectionGroup
              aria-label="Timer preset"
              value={mode === 'recess' ? 'recess' : mode === 'speech' && duration === 190 ? 'speech' : mode === 'question' && duration === 30 ? 'question' : ''}
              onValueChange={handlePresetSelection}
              onReselect={handlePresetSelection}
              size="xs"
              shape="default"
              className="grid grid-cols-3 gap-1"
              itemClassName="min-w-0 px-2 justify-center text-center font-medium"
              options={[
                { value: 'speech', label: '3:10', title: 'Speech (3:10)' },
                { value: 'question', label: '0:30', title: 'Questioning (0:30)' },
                { value: 'recess', label: '5:00', title: 'Recess (5:00)' },
              ]}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ChamberTimer;
