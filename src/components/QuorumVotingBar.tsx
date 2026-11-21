import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import type { Representative } from '../lib/supabase';

interface QuorumVotingBarProps {
  representatives: Representative[];
  onLogVote: (
    motionName: string,
    ayes: number,
    nays: number,
    abstains: number,
    threshold: 'one_third' | 'majority' | 'two_thirds',
    passed: boolean,
    advanceNextBill?: boolean
  ) => Promise<boolean | void | { keepOpen: boolean; nextMotionName?: string; nextThreshold?: 'one_third' | 'majority' | 'two_thirds'; nextAdvanceBill?: boolean }>;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialMotionName?: string;
  initialThreshold?: 'one_third' | 'majority' | 'two_thirds';
  isPQFlow?: boolean;
  initialAdvanceNextBill?: boolean;
}

interface CommonMotionPreset {
  label: string;
  name: string;
  threshold: 'one_third' | 'majority' | 'two_thirds';
  advanceNextBill: boolean;
}

const COMMON_MOTIONS: CommonMotionPreset[] = [
  {
    label: 'Previous Question',
    name: 'Previous Question (Close Debate)',
    threshold: 'two_thirds',
    advanceNextBill: false,
  },
  {
    label: '5-Minute Recess',
    name: 'Motion to Recess (5 Minutes)',
    threshold: 'majority',
    advanceNextBill: false,
  },
  {
    label: 'Lay on Table',
    name: 'Motion to Lay on the Table',
    threshold: 'majority',
    advanceNextBill: false,
  },
  {
    label: 'Take from Table',
    name: 'Motion to Take from the Table',
    threshold: 'majority',
    advanceNextBill: false,
  },
  {
    label: 'Suspend Rules',
    name: 'Motion to Suspend the Rules',
    threshold: 'two_thirds',
    advanceNextBill: false,
  },
  {
    label: 'Extend CX',
    name: 'Motion to Extend Questioning (2 min)',
    threshold: 'majority',
    advanceNextBill: false,
  },
  {
    label: 'Appeal Chair',
    name: 'Motion to Appeal Decision of the Chair',
    threshold: 'majority',
    advanceNextBill: false,
  },
  {
    label: 'Adjourn',
    name: 'Motion to Adjourn',
    threshold: 'majority',
    advanceNextBill: false,
  },
];

export const QuorumVotingBar: React.FC<QuorumVotingBarProps> = ({
  representatives,
  onLogVote,
  isOpen,
  onOpenChange,
  initialMotionName = '',
  initialThreshold = 'majority',
  isPQFlow = false,
  initialAdvanceNextBill,
}) => {
  const [motionName, setMotionName] = useState<string>(initialMotionName || '');
  const [thresholdType, setThresholdType] = useState<'one_third' | 'majority' | 'two_thirds'>(initialThreshold);
  const [ayes, setAyes] = useState<number>(0);
  const [nays, setNays] = useState<number>(0);
  const [abstains, setAbstains] = useState<number>(0);
  const [advanceNextBill, setAdvanceNextBill] = useState<boolean>(initialAdvanceNextBill ?? isPQFlow);
  const [isLogging, setIsLogging] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setMotionName(initialMotionName || '');
      setThresholdType(initialThreshold || 'majority');
      setAdvanceNextBill(initialAdvanceNextBill ?? isPQFlow);
      setAyes(0);
      setNays(0);
      setAbstains(0);
    }
  }, [isOpen, initialMotionName, initialThreshold, initialAdvanceNextBill, isPQFlow]);

  // Quorum Calculations
  const safeReps = Array.isArray(representatives) ? representatives : [];
  const presentSenators = safeReps.filter((r) => r.is_present !== false && r.active !== false).length;

  // Simple Majority: > 50% of voting members present
  const simpleMajorityThreshold = Math.floor(presentSenators / 2) + 1;

  // 2/3 Majority: >= 2/3 of members present
  const twoThirdsThreshold = Math.ceil((2 * presentSenators) / 3);
  const oneThirdThreshold = Math.ceil(presentSenators / 3);

  // Target requirement
  const targetThreshold = thresholdType === 'one_third'
    ? oneThirdThreshold
    : thresholdType === 'majority' ? simpleMajorityThreshold : twoThirdsThreshold;
  const votePassed = ayes >= targetThreshold;

  const handleSelectPreset = (preset: CommonMotionPreset) => {
    setMotionName(preset.name);
    setThresholdType(preset.threshold);
    setAdvanceNextBill(preset.advanceNextBill);
  };

  const handleVoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!motionName.trim()) return;

    setIsLogging(true);
    try {
      const result = await onLogVote(
        motionName.trim(),
        ayes,
        nays,
        abstains,
        thresholdType,
        votePassed,
        advanceNextBill
      );

      if (result && typeof result === 'object' && result.keepOpen) {
        // Transition directly (e.g. PQ passed, now voting on bill passage)
        if (result.nextMotionName !== undefined) setMotionName(result.nextMotionName);
        if (result.nextThreshold !== undefined) setThresholdType(result.nextThreshold);
        if (result.nextAdvanceBill !== undefined) setAdvanceNextBill(result.nextAdvanceBill);
        setAyes(0);
        setNays(0);
        setAbstains(0);
      } else if (result === false) {
        setAyes(0);
        setNays(0);
        setAbstains(0);
      } else {
        onOpenChange?.(false);
        setMotionName('');
        setAyes(0);
        setNays(0);
        setAbstains(0);
      }
    } finally {
      setIsLogging(false);
    }
  };

  const isLegislationVote = motionName.toLowerCase().startsWith('vote on passage');
  const isPreviousQuestionStep = isPQFlow || motionName.toLowerCase().includes('previous question');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in font-sans">
      <div className="bg-[#121212] border border-white/[0.07] rounded-2xl w-full max-w-lg p-5 sm:p-6 shadow-2xl relative text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-white/[0.07]">
          <div>
            {isLegislationVote ? (
              <>
                <p className="text-xs text-[#B3B3B3] mb-1">
                  Step 2 of 2: Legislation Passage Vote — Previous Question Adopted
                </p>
                <h3 className="font-bold text-white text-base tracking-tight">
                  Vote on Legislation Passage
                </h3>
                <p className="text-xs text-[#B3B3B3]">
                  Simple majority (&gt;50%) required • {presentSenators} Senators Present ({simpleMajorityThreshold} needed to pass)
                </p>
              </>
            ) : isPreviousQuestionStep ? (
              <>
                <p className="text-xs text-[#B3B3B3] mb-1">
                  Step 1 of 2: Close Debate
                </p>
                <h3 className="font-bold text-white text-base tracking-tight">
                  Previous Question (Close Debate)
                </h3>
                <p className="text-xs text-[#B3B3B3]">
                  2/3 Majority required to close debate • {twoThirdsThreshold} of {presentSenators} senators needed
                </p>
              </>
            ) : (
              <>
                <h3 className="font-bold text-white text-base tracking-tight">
                  Chamber Motions & Voting
                </h3>
                <p className="text-xs text-[#B3B3B3]">
                  Live tally against {presentSenators} present voting senators
                </p>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange?.(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Quick Common Motion Presets (Hidden during PQ & Legislation vote flows) */}
        {!isPreviousQuestionStep && !isLegislationVote && (
          <div className="mb-4">
            <label className="block text-[11px] uppercase tracking-wider text-[#B3B3B3] font-bold mb-2">
              Quick Motion Presets
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_MOTIONS.map((preset) => {
                const isSelected = motionName === preset.name;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#1ED760] text-black font-bold shadow-xs'
                        : 'bg-[#242424] text-[#B3B3B3] hover:text-white hover:bg-[#2a2a2a] border border-white/[0.06]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleVoteSubmit} className="space-y-4 text-xs">
          {/* Motion Name */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#B3B3B3] font-bold mb-1.5">
              {isLegislationVote ? 'Legislation Under Vote' : 'Motion / Legislation Title'}
            </label>
            <input
              type="text"
              value={motionName}
              onChange={(e) => {
                const val = e.target.value;
                setMotionName(val);
                if (val.toLowerCase().includes('previous question')) {
                  setThresholdType('two_thirds');
                  setAdvanceNextBill(false);
                }
              }}
              required
              placeholder="e.g. Previous Question, Motion to Recess, Motion to Table..."
              className="w-full bg-[#242424] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-white placeholder-[#727272] focus:outline-none focus:border-[#1ED760] transition-colors font-sans text-sm"
              autoFocus
            />
          </div>

          {/* Required Threshold Selection */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#B3B3B3] font-bold mb-1.5">
              Majority Needed
            </label>
            <SelectionGroup
              aria-label="Required voting majority"
              value={thresholdType}
              onValueChange={setThresholdType}
              className="grid grid-cols-3 gap-1.5"
              itemClassName="h-full py-2.5 px-2 text-center"
              options={[
                { value: 'one_third', label: '1/3', description: <>{oneThirdThreshold} of {presentSenators}</> },
                { value: 'majority', label: 'Majority (>50%)', description: <>{simpleMajorityThreshold} of {presentSenators}</> },
                { value: 'two_thirds', label: '2/3 Majority', description: <>{twoThirdsThreshold} of {presentSenators}</> },
              ]}
            />
          </div>

          {/* Ayes / Nays / Abstain */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] uppercase tracking-wider text-[#B3B3B3] font-bold">
                Vote Tally
              </label>
              <button
                type="button"
                onClick={() => {
                  setAyes(presentSenators > 0 ? presentSenators : 20);
                  setNays(0);
                  setAbstains(0);
                }}
                className="text-[11px] font-mono text-[#1ED760] hover:underline font-bold cursor-pointer"
              >
                Unanimous Consent (Pass)
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <span className="block text-[11px] font-bold text-[#1ED760] mb-1">
                  Ayes (Yes)
                </span>
                <input
                  type="number"
                  min="0"
                  max={presentSenators}
                  value={ayes}
                  onChange={(e) => setAyes(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#242424] border border-[#1ED760]/40 rounded-xl px-3 py-2 text-center text-lg font-bold text-[#1ED760] focus:outline-none focus:border-[#1ED760] transition-colors"
                />
              </div>

              <div>
                <span className="block text-[11px] font-bold text-rose-400 mb-1">
                  Nays (No)
                </span>
                <input
                  type="number"
                  min="0"
                  max={presentSenators}
                  value={nays}
                  onChange={(e) => setNays(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#242424] border border-rose-500/40 rounded-xl px-3 py-2 text-center text-lg font-bold text-rose-400 focus:outline-none focus:border-rose-400 transition-colors"
                />
              </div>

              <div>
                <span className="block text-[11px] font-bold text-[#B3B3B3] mb-1">
                  Abstain
                </span>
                <input
                  type="number"
                  min="0"
                  max={presentSenators}
                  value={abstains}
                  onChange={(e) => setAbstains(parseInt(e.target.value) || 0)}
                  className="w-full bg-[#242424] border border-white/[0.07] rounded-xl px-3 py-2 text-center text-lg font-bold text-[#B3B3B3] focus:outline-none focus:border-white transition-colors"
                />
              </div>
            </div>
          </div>

          {/* Advance to next bill checkbox */}
          <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[#181818] border border-white/[0.07] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={advanceNextBill}
              onChange={(e) => setAdvanceNextBill(e.target.checked)}
              className="w-4 h-4 rounded text-[#1ED760] focus:ring-[#1ED760] accent-[#1ED760]"
            />
            <span className="text-xs text-[#B3B3B3]">
              Conclude current legislation & advance to next bill on docket
            </span>
          </label>

          {/* Realtime Outcome Banner */}
          <div className={`p-3 rounded-xl border flex items-center justify-between ${
            votePassed
              ? 'bg-[#181818] border-[#1ED760]/40 text-[#1ED760]'
              : 'bg-[#181818] border-rose-500/40 text-rose-400'
          }`}>
            <div>
              <div className="font-bold text-sm tracking-wide">
                {isLegislationVote
                  ? (votePassed ? 'LEGISLATION PASSES' : 'LEGISLATION VOTED DOWN')
                  : isPreviousQuestionStep
                  ? (votePassed ? 'PREVIOUS QUESTION PASSES (CLOSE DEBATE)' : 'PREVIOUS QUESTION FAILS')
                  : (votePassed ? 'MOTION ADOPTED (PASSES)' : 'MOTION FAILS')}
              </div>
              <div className="text-[11px] text-[#B3B3B3]">
                {ayes} Ayes vs. {targetThreshold} required ({thresholdType === 'one_third' ? '1/3' : thresholdType === 'majority' ? '>50% majority' : '2/3 majority'})
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.07]">
            <button
              type="button"
              onClick={() => onOpenChange?.(false)}
              className="px-4 py-2 rounded-full text-[#B3B3B3] hover:text-white border border-[#727272] hover:border-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLogging}
              className={`px-5 py-2.5 rounded-full font-bold text-xs shadow-xs active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer ${
                isLegislationVote
                  ? (votePassed ? 'bg-[#1ED760] hover:bg-[#1fdf64] text-black' : 'bg-rose-500 hover:bg-rose-600 text-white')
                  : 'bg-[#1ED760] hover:bg-[#1fdf64] text-black'
              }`}
            >
              {isLogging ? (
                'Recording...'
              ) : isLegislationVote ? (
                votePassed ? 'Pass Legislation & Advance to Next Bill →' : 'Fail Legislation & Advance to Next Bill →'
              ) : isPreviousQuestionStep && votePassed ? (
                'Adopt Previous Question & Vote on Legislation →'
              ) : advanceNextBill ? (
                'Record Vote & Advance Next Bill'
              ) : (
                'Record Motion Vote'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
