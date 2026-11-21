import { SelectionGroup } from '@/components/ui/selection-group';
import React, { useState } from 'react';
import { 
  X, 
  ChevronUp, 
  ChevronDown, 
  GripVertical 
} from 'lucide-react';
import type { Bill, Room } from '../lib/supabase';

interface DocketTrackerProps {
  isOpen: boolean;
  onClose: () => void;
  room: Room;
  bills: Bill[];
  onAddBill: (billNumber: string, title: string, authorSchool: string) => Promise<void>;
  onSetActiveBill: (bill: Bill) => Promise<void>;
  onUpdateBillStatus: (billId: string, status: Bill['status']) => Promise<void>;
  onReorderBills?: (reorderedBills: Bill[]) => Promise<void> | void;
  onOpenNominationModal?: () => void;
}

export const DocketTracker: React.FC<DocketTrackerProps> = ({
  isOpen,
  onClose,
  room,
  bills,
  onAddBill,
  onSetActiveBill,
  onUpdateBillStatus,
  onReorderBills,
  onOpenNominationModal,
}) => {
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [billNumber, setBillNumber] = useState<string>('');
  const [title, setTitle] = useState<string>('');
  const [authorSchool, setAuthorSchool] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'upcoming' | 'passed' | 'failed' | 'tabled'>('all');
  const [draggedBillId, setDraggedBillId] = useState<string | null>(null);
  const [dragOverBillId, setDragOverBillId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!billNumber.trim() || !title.trim()) return;

    setIsSubmitting(true);
    try {
      await onAddBill(billNumber, title, authorSchool);
      setBillNumber('');
      setTitle('');
      setAuthorSchool('');
      setShowAddForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveUp = (billId: string) => {
    const idx = bills.findIndex((b) => b.id === billId);
    if (idx <= 0) return;
    const newBills = [...bills];
    const temp = newBills[idx];
    newBills[idx] = newBills[idx - 1];
    newBills[idx - 1] = temp;
    if (onReorderBills) onReorderBills(newBills);
  };

  const handleMoveDown = (billId: string) => {
    const idx = bills.findIndex((b) => b.id === billId);
    if (idx === -1 || idx >= bills.length - 1) return;
    const newBills = [...bills];
    const temp = newBills[idx];
    newBills[idx] = newBills[idx + 1];
    newBills[idx + 1] = temp;
    if (onReorderBills) onReorderBills(newBills);
  };

  const handleDragStart = (e: React.DragEvent, billId: string) => {
    e.dataTransfer.setData('text/plain', billId);
    setDraggedBillId(billId);
  };

  const handleDragOver = (e: React.DragEvent, billId: string) => {
    e.preventDefault();
    if (draggedBillId !== billId) {
      setDragOverBillId(billId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetBillId: string) => {
    e.preventDefault();
    setDragOverBillId(null);
    if (!draggedBillId || draggedBillId === targetBillId) {
      setDraggedBillId(null);
      return;
    }

    const fromIdx = bills.findIndex((b) => b.id === draggedBillId);
    const toIdx = bills.findIndex((b) => b.id === targetBillId);
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedBillId(null);
      return;
    }

    const newBills = [...bills];
    const [moved] = newBills.splice(fromIdx, 1);
    newBills.splice(toIdx, 0, moved);
    setDraggedBillId(null);
    if (onReorderBills) onReorderBills(newBills);
  };

  const handleDragEnd = () => {
    setDraggedBillId(null);
    setDragOverBillId(null);
  };

  const filteredBills = bills.filter((b) => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in font-sans">
      <div className="bg-[#121212] border border-white/[0.07] rounded-lg w-full max-w-2xl p-6 sm:p-7 shadow-2xl relative max-h-[90vh] flex flex-col text-white">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/[0.07]">
          <div>
            <h3 className="font-bold text-white text-lg tracking-tight">Chamber Docket & Bills Tracker</h3>
            <p className="text-xs text-[#B3B3B3]">Arrange docket order, view voting outcomes, and advance legislation</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#B3B3B3] hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Action Controls & Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-3">
          {/* Status Filters */}
          <SelectionGroup
            aria-label="Bill status filter" value={filter} onValueChange={setFilter}
            itemClassName="capitalize" className="flex-wrap"
            options={(['all', 'active', 'upcoming', 'passed', 'failed', 'tabled'] as const).map(status => ({ value: status, label: status }))}
          />

          <div className="flex items-center gap-2">
            {onOpenNominationModal && (
              <button
                type="button"
                onClick={onOpenNominationModal}
                className="px-3.5 py-2 rounded-full bg-[#242424] hover:bg-[#2a2a2a] text-[#B3B3B3] hover:text-white border border-white/[0.07] font-semibold text-xs transition-colors active:scale-[0.98]"
                title="Open Docket Nominations & Voting Workflow"
              >
                <span>Nominate Docket</span>
              </button>
            )}
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-4 py-2 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold text-xs shadow-xs transition-all active:scale-[0.98]"
            >
              <span>Add Bill to Docket</span>
            </button>
          </div>
        </div>

        {/* Informational Banner */}
        <div className="bg-[#181818] border border-white/[0.07] rounded-md px-3.5 py-2 mb-3 text-[11px] text-[#B3B3B3] flex items-center justify-between gap-2 font-mono">
          <span>Drag bills or click ▲▼ to change docket order. Reordering does not affect the bill currently on the floor.</span>
        </div>

        {/* Add Bill Form */}
        {showAddForm && (
          <form onSubmit={handleAdd} className="bg-[#181818] border border-white/[0.07] rounded-lg p-4 sm:p-5 mb-4 space-y-3.5 animate-fade-in text-xs shadow-xs">
            <div className="font-bold text-white text-sm">New Docket Item</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#B3B3B3] mb-1">Bill Number</label>
                <input
                  type="text"
                  placeholder=""
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={billNumber}
                  onChange={(e) => setBillNumber(e.target.value)}
                  required
                  className="w-full bg-[#242424] border border-transparent rounded-md px-3 py-2 text-white placeholder-[#727272] focus:outline-none focus:border-[#1ED760] transition-colors"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-[#B3B3B3] mb-1">Bill Title</label>
                <input
                  type="text"
                  placeholder=""
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  className="w-full bg-[#242424] border border-transparent rounded-md px-3 py-2 text-white placeholder-[#727272] focus:outline-none focus:border-[#1ED760] transition-colors"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-full bg-transparent border border-[#727272] hover:border-white text-white font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 rounded-full bg-[#1ED760] hover:bg-[#1fdf64] text-black font-bold transition-all disabled:opacity-50 active:scale-[0.98]"
              >
                Save to Docket
              </button>
            </div>
          </form>
        )}

        {/* Bills List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {filteredBills.length === 0 ? (
            <div className="py-14 text-center space-y-2 border border-dashed border-white/[0.07] rounded-lg bg-[#181818]/50">
              <p className="text-white font-medium text-xs">No bills found in this docket category.</p>
              <p className="text-[#B3B3B3] text-[11px]">Click &quot;Add Bill to Docket&quot; above to introduce new legislation.</p>
            </div>
          ) : (
            filteredBills.map((bill) => {
              const docketIndex = bills.findIndex((b) => b.id === bill.id);
              const isFloorActive = room.active_bill_id === bill.id;
              const isBeingDragged = draggedBillId === bill.id;
              const isOver = dragOverBillId === bill.id;

              return (
                <div
                  key={bill.id}
                  draggable={true}
                  onDragStart={(e) => handleDragStart(e, bill.id)}
                  onDragOver={(e) => handleDragOver(e, bill.id)}
                  onDrop={(e) => handleDrop(e, bill.id)}
                  onDragEnd={handleDragEnd}
                  className={`p-3.5 sm:p-4 rounded-lg transition-all ${
                    isBeingDragged
                      ? 'opacity-30 border-2 border-dashed border-[#1ED760] scale-98'
                      : isOver
                      ? 'ring-2 ring-[#1ED760] bg-[#282828] scale-[1.01] shadow-md'
                      : isFloorActive
                      ? 'bg-[#181818] ring-2 ring-[#1ED760] shadow-xs'
                      : 'bg-[#181818] border-0 hover:bg-[#282828] shadow-xs'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-2.5">
                    <div className="flex items-start gap-2.5">
                      {/* Drag Handle & Order Stepper */}
                      <div className="flex flex-col items-center justify-center shrink-0 pr-2 border-r border-white/[0.07] select-none">
                        <button
                          type="button"
                          onClick={() => handleMoveUp(bill.id)}
                          disabled={docketIndex <= 0}
                          className="p-0.5 rounded text-[#727272] hover:text-white disabled:opacity-20 hover:bg-white/10 transition-colors"
                          title="Move bill up in docket order"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <div
                          className="flex items-center gap-0.5 cursor-grab active:cursor-grabbing text-[#727272] hover:text-white py-0.5"
                          title="Click and drag to reorder docket"
                        >
                          <GripVertical className="w-3 h-3 text-[#727272]" />
                          <span className="font-mono tabular-nums text-[10.5px] font-bold text-[#B3B3B3]">
                            #{docketIndex + 1}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleMoveDown(bill.id)}
                          disabled={docketIndex === -1 || docketIndex >= bills.length - 1}
                          className="p-0.5 rounded text-[#727272] hover:text-white disabled:opacity-20 hover:bg-white/10 transition-colors"
                          title="Move bill down in docket order"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Bill Content */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-[#1ED760] text-sm">
                            {bill.bill_number}
                          </span>

                          {isFloorActive ? (
                            <span className="text-xs font-bold font-mono uppercase tracking-wider text-[#1ED760]">
                              Active On Floor
                            </span>
                          ) : (
                            <span
                              className={`text-xs font-bold font-mono uppercase tracking-wider ${
                                bill.status === 'passed'
                                  ? 'text-emerald-400'
                                  : bill.status === 'failed'
                                  ? 'text-rose-400'
                                  : bill.status === 'tabled'
                                  ? 'text-[#B3B3B3]'
                                  : 'text-sky-400'
                              }`}
                            >
                              {bill.status}
                            </span>
                          )}

                          {bill.cycle_broken && (
                            <span className="text-xs font-bold font-mono text-amber-400">
                              Cycle Broken
                            </span>
                          )}
                        </div>

                        <div className="font-bold text-white text-sm">
                          {bill.title}
                        </div>
                        {bill.author_school && (
                          <div className="text-[11px] text-[#B3B3B3] font-mono">
                            Affiliation: {bill.author_school}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right text-xs font-mono text-[#B3B3B3] shrink-0 self-start sm:self-auto">
                      <span className="text-white font-bold">{bill.speech_count}</span> speeches given
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/[0.07] text-xs">
                    <div className="flex items-center gap-1.5">
                      {!isFloorActive && bill.status !== 'passed' && bill.status !== 'failed' && (
                        <button
                          onClick={() => onSetActiveBill(bill)}
                          className="px-3 py-1.5 rounded-full font-bold bg-[#1ED760] hover:bg-[#1fdf64] text-black transition-all shadow-xs active:scale-[0.98] text-xs"
                          title="Place this bill directly onto the chamber floor"
                        >
                          Set as Active Floor Bill
                        </button>
                      )}
                    </div>

                    {/* Voting Outcomes */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateBillStatus(bill.id, 'passed')}
                        className={`px-2.5 py-1 rounded-full font-semibold text-xs border transition-colors ${
                          bill.status === 'passed'
                            ? 'bg-emerald-500 text-black border-emerald-500 font-bold'
                            : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        }`}
                        title="Mark Bill as Passed by Chamber"
                      >
                        Passed
                      </button>
                      <button
                        onClick={() => onUpdateBillStatus(bill.id, 'failed')}
                        className={`px-2.5 py-1 rounded-full font-semibold text-xs border transition-colors ${
                          bill.status === 'failed'
                            ? 'bg-rose-500 text-white border-rose-500 font-bold'
                            : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        }`}
                        title="Mark Bill as Failed / Voted Down"
                      >
                        Failed
                      </button>
                      <button
                        onClick={() => onUpdateBillStatus(bill.id, 'tabled')}
                        className={`px-2.5 py-1 rounded-full font-semibold text-xs border transition-colors ${
                          bill.status === 'tabled'
                            ? 'bg-white/20 text-white border-white/30 font-bold'
                            : 'bg-white/5 hover:bg-white/10 text-[#B3B3B3] border border-white/10'
                        }`}
                        title="Table Bill"
                      >
                        Tabled
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
