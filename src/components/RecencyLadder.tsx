import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState } from 'react';
import type { Representative } from '../lib/supabase';
import { sortRepresentatives } from '../lib/precedence';

interface RecencyLadderProps {
  representatives: Representative[];
  standingIds?: Set<string>;
  currentSpeakerId?: string | null;
  onSelectRep?: (rep: Representative) => void;
  activeMode?: 'speech' | 'question';
  onModeChange?: (mode: 'speech' | 'question') => void;
}

export const RecencyLadder: React.FC<RecencyLadderProps> = ({
  representatives,
  standingIds = new Set(),

  onSelectRep,
  activeMode = 'speech',
  onModeChange,
}) => {
  const [localMode, setLocalMode] = useState<'speech' | 'question'>('speech');
  const mode = onModeChange ? activeMode : localMode;
  const setMode = onModeChange || setLocalMode;

  const sortedReps = sortRepresentatives(
    representatives.filter((r) => r.active !== false),
    mode
  );

  return (
    <div className="rounded-lg bg-[#121212] border-0 flex flex-col h-full min-h-0 overflow-hidden font-sans">
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-white/[0.07] flex items-center justify-between bg-[#121212]">
        <span className="font-bold text-xs text-white tracking-wide uppercase">
          RECENCY LADDER
        </span>

        {/* Tab Toggle */}
        <SelectionGroup
          aria-label="Recency ladder mode" value={mode} onValueChange={setMode} size="xs" 
          options={[{ value: 'speech', label: 'Speeches' }, { value: 'question', label: 'Questions' }]}
        />
      </div>

      {/* Table Column Headers */}
      <div className="px-3 py-1.5 grid grid-cols-12 gap-1 border-b border-white/[0.07] font-mono text-[9px] text-[#B3B3B3] uppercase tracking-wider bg-[#181818]">
        <div className="col-span-2">Rank</div>
        <div className="col-span-4">Senator</div>
        <div className="col-span-2 text-center">{mode === 'speech' ? 'Speeches' : 'Questions'}</div>
        <div className="col-span-3 text-right">Recency</div>
        <div className="col-span-1 text-center">Stand</div>
      </div>

      {/* Scrollable Rows */}
      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-white/[0.07] font-mono text-xs bg-[#121212]">
        {sortedReps.length === 0 ? (
          <div className="py-12 text-center text-[#727272] font-mono text-xs">
            No active representatives on the floor.
          </div>
        ) : (
          sortedReps.map((rep) => {
            const isStanding = standingIds.has(rep.id);

            const isPresent = rep.is_present !== false;
            const isTopRank = rep.rank === 1;

            return (
              <div
                key={rep.id}
                onClick={() => onSelectRep?.(rep)}
                className={`px-3 py-2 grid grid-cols-12 gap-1 items-center transition-colors cursor-pointer rounded-md mx-1 my-0.5 ${
                  !isPresent
                    ? 'opacity-40 bg-[#181818] line-through text-[#727272]'
                    : isTopRank
                    ? 'bg-[#181818] border-l-2 border-[#1ED760] font-semibold text-white'
                    : isStanding
                    ? 'bg-[#282828] text-white'
                    : 'hover:bg-white/10 text-[#B3B3B3]'
                }`}
              >
                {/* Rank */}
                <div className={`col-span-2 font-mono tabular-nums text-[11px] ${isTopRank ? 'text-[#1ED760] font-bold' : 'text-[#727272]'}`}>
                  #{rep.rank}
                </div>

                {/* Senator Name & School */}
                <div className="col-span-4 truncate">
                  <div className="font-semibold text-white truncate text-[12.5px]">
                    {rep.name}
                  </div>
                  {rep.school && (
                    <div className="font-mono text-[9px] text-[#B3B3B3] truncate">
                      {rep.school}
                    </div>
                  )}
                </div>

                {/* Plain Text Counter */}
                <div className="col-span-2 text-center font-mono text-xs tabular-nums font-medium text-white">
                  {mode === 'speech' ? rep.speeches_count : rep.questions_count}
                </div>

                {/* Recency Order */}
                <div className="col-span-3 text-right font-mono tabular-nums text-[10px] truncate">
                  {mode === 'speech' ? (
                    rep.speeches_count === 0 && rep.last_speech_order > 0 ? (
                      <span className="text-[#1ED760] font-bold">#{rep.last_speech_order} (Init)</span>
                    ) : rep.last_speech_order > 0 ? (
                      <span className="text-white font-semibold">#{rep.last_speech_order}</span>
                    ) : (
                      <span className="text-[#727272] font-medium">Never</span>
                    )
                  ) : (
                    rep.questions_count === 0 && rep.last_question_order > 0 ? (
                      <span className="text-[#1ED760] font-bold">#{rep.last_question_order} (Init)</span>
                    ) : rep.last_question_order > 0 ? (
                      <span className="text-white font-semibold">#{rep.last_question_order}</span>
                    ) : (
                      <span className="text-[#727272] font-medium">Never</span>
                    )
                  )}
                </div>

                {/* Stand Indicator */}
                <div className="col-span-1 text-center font-mono text-[10px]">
                  {isStanding ? (
                    <span className="font-bold text-[#1ED760]">STD</span>
                  ) : (
                    <span className="text-[#727272]">-</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default RecencyLadder;
