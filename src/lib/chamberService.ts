import { 
  supabase, 
  isSupabaseConfigured, 
  getStoredRooms, 
  saveStoredRooms, 
  getStoredReps, 
  saveStoredReps, 
  getStoredBills,
  saveStoredBills,
  getStoredEvents, 
  saveStoredEvents,
  DEFAULT_CHAMBER_SETTINGS
} from './supabase';
import type { 
  Room, 
  Representative, 
  Bill, 
  RoundEvent, 
  EventType, 
  ChamberSettings,
  AmendmentState,
  TimerStatus,
  TimerMode,
  PlatformMetrics 
} from './supabase';
import { sortRepresentatives } from './precedence';
import { trackFloorIntervals } from './sessionSummary';

export const chamberService = {
  // Create Room & Initial Roster
  async createRoom(
    name: string,
    code: string,
    poPasscode: string = '',
    rosterEntries: Array<{ name: string; school: string; initialRecency?: number }> = []
  ): Promise<{ room: Room; representatives: Representative[] }> {
    const cleanCode = code.trim().toUpperCase();

    if (isSupabaseConfigured && supabase) {
      // 1. Insert room with sequence offset matching roster count
      const { data: roomData, error: roomError } = await supabase
        .from('rooms')
        .insert({
          code: cleanCode,
          name: name.trim(),
          po_passcode: poPasscode.trim(),
          status: 'in_session',
          current_legislation: '',
          current_speaker_id: null,
          active_bill_id: null,
          last_speech_side: null,
          recess_end_time: null,
          settings: DEFAULT_CHAMBER_SETTINGS,
          active_amendment: null,
          global_speech_sequence: rosterEntries.length,
          global_question_sequence: rosterEntries.length,
        })
        .select()
        .single();

      if (roomError || !roomData) {
        throw new Error(roomError?.message || 'Failed to create room in database');
      }

      // 2. Insert initial representatives with accurate starting recency orders
      const repsToInsert = rosterEntries.map((entry, index) => {
        const recencyNum = entry.initialRecency !== undefined && !isNaN(entry.initialRecency)
          ? entry.initialRecency
          : index + 1;
        return {
          room_id: roomData.id,
          name: entry.name.trim(),
          school: entry.school.trim(),
          speeches_count: 0,
          last_speech_order: recencyNum,
          questions_count: 0,
          last_question_order: recencyNum,
          active: true,
          is_present: true,
        };
      });

      let insertedReps: Representative[] = [];
      if (repsToInsert.length > 0) {
        const { data: repsData, error: repsError } = await supabase
          .from('representatives')
          .insert(repsToInsert)
          .select();

        if (repsError) throw repsError;
        insertedReps = (repsData || []) as Representative[];
      }

      return { room: roomData as Room, representatives: insertedReps };
    } else {
      // Local storage fallback
      const roomId = 'room_' + Math.random().toString(36).substring(2, 9);
      const newRoom: Room = {
        id: roomId,
        code: cleanCode,
        name: name.trim(),
        po_passcode: poPasscode.trim(),
        status: 'in_session',
        current_legislation: '',
        current_speaker_id: null,
        active_bill_id: null,
        last_speech_side: null,
        recess_end_time: null,
        settings: DEFAULT_CHAMBER_SETTINGS,
        active_amendment: null,
        global_speech_sequence: rosterEntries.length,
        global_question_sequence: rosterEntries.length,
        created_at: new Date().toISOString(),
      };

      const newReps: Representative[] = rosterEntries.map((entry, index) => {
        const recencyNum = entry.initialRecency !== undefined && !isNaN(entry.initialRecency)
          ? entry.initialRecency
          : index + 1;
        return {
          id: 'rep_' + Math.random().toString(36).substring(2, 9),
          room_id: roomId,
          name: entry.name.trim(),
          school: entry.school.trim(),
          speeches_count: 0,
          last_speech_order: recencyNum,
          questions_count: 0,
          last_question_order: recencyNum,
          active: true,
          is_present: true,
        };
      });

      const existingRooms = getStoredRooms().filter((r) => r.code !== cleanCode);
      saveStoredRooms([...existingRooms, newRoom]);

      const existingReps = getStoredReps().filter((r) => r.room_id !== roomId);
      saveStoredReps([...existingReps, ...newReps]);

      return { room: newRoom, representatives: newReps };
    }
  },

  // Fetch Room by Code
  async getRoomByCode(code: string): Promise<Room | null> {
    const cleanCode = code.trim().toUpperCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rooms')
        .select('*')
        .eq('code', cleanCode)
        .maybeSingle();

      if (error) {
        console.error('Error fetching room:', error);
        // A database/network failure must not look like a valid code that was
        // simply not found. The join screen can then give the user an action
        // they can take instead of asking them to retype a correct code.
        throw new Error('Unable to reach the chamber database. Please check the live Supabase connection and try again.');
      }
      return data as Room | null;
    } else {
      const rooms = getStoredRooms();
      return rooms.find((r) => r.code.toUpperCase() === cleanCode) || null;
    }
  },

  // Update Room Metadata (Legislation, Status, Speaker, Settings, Amendment)
  async updateRoom(roomId: string, updates: Partial<Room>): Promise<Room | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rooms')
        .update(updates)
        .eq('id', roomId)
        .select()
        .single();

      if (error) throw error;
      const updatedRoom = data as Room;
      try {
        const rooms = getStoredRooms();
        saveStoredRooms(rooms.map((r) => (r.id === roomId ? updatedRoom : r)));
      } catch {
        // safe fallback for storage quotas
      }
      return updatedRoom;
    } else {
      const rooms = getStoredRooms();
      const updated = rooms.map((r) => {
        if (r.id !== roomId) return r;
        if (r.status === 'adjourned') throw new Error('Reopen the session before changing floor activity.');
        const next = { ...r, ...updates };
        next.floor_intervals = trackFloorIntervals(r, next, updates.adjourned_at || new Date().toISOString());
        return next;
      });
      saveStoredRooms(updated);
      return updated.find((r) => r.id === roomId) || null;
    }
  },

  // Update Chamber Settings
  async updateChamberSettings(roomId: string, settings: ChamberSettings): Promise<Room | null> {
    return this.updateRoom(roomId, { settings });
  },

  // Update Chamber Timer (Zero continuous writes: only on Start, Pause, Reset, Preset)
  async updateRoomTimer(
    roomId: string,
    timerStatus: TimerStatus,
    remainingSeconds: number,
    duration: number,
    mode: TimerMode
  ): Promise<Room | null> {
    return this.updateRoom(roomId, {
      timer_status: timerStatus,
      timer_remaining_seconds: remainingSeconds,
      timer_duration: duration,
      timer_updated_at: new Date().toISOString(),
      timer_mode: mode,
    });
  },

  // Fetch Permanent Platform Metrics
  async getPlatformMetrics(): Promise<PlatformMetrics | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('platform_metrics')
        .select('*')
        .eq('id', 'global')
        .maybeSingle();

      if (error) {
        console.error('Error fetching platform metrics:', error);
        return null;
      }
      return data as PlatformMetrics | null;
    } else {
      const rooms = getStoredRooms();
      const reps = getStoredReps();
      const events = getStoredEvents();
      const speechCount = events.filter((e) => e.event_type.startsWith('speech_')).length;

      return {
        id: 'global',
        total_rooms_all_time: rooms.length,
        total_debaters_all_time: reps.length,
        total_speeches_all_time: speechCount,
        last_updated: new Date().toISOString(),
      };
    }
  },

  // ==========================================
  // DOCKET / BILLS MANAGEMENT
  // ==========================================
  getDocketOrder(roomId: string): string[] {
    try {
      const raw = localStorage.getItem(`betterpo_docket_order_${roomId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  },

  saveDocketOrder(roomId: string, billIds: string[]): void {
    try {
      localStorage.setItem(`betterpo_docket_order_${roomId}`, JSON.stringify(billIds));
    } catch (err) {
      console.error('Failed to save docket order:', err);
    }
  },

  sortBillsByDocketOrder(bills: Bill[], roomId: string): Bill[] {
    const order = this.getDocketOrder(roomId);
    if (!order || order.length === 0) return bills;

    const billMap = new Map<string, Bill>();
    bills.forEach((b) => billMap.set(b.id, b));

    const sorted: Bill[] = [];
    const seen = new Set<string>();

    for (const id of order) {
      const bill = billMap.get(id);
      if (bill) {
        sorted.push(bill);
        seen.add(id);
      }
    }

    for (const bill of bills) {
      if (!seen.has(bill.id)) {
        sorted.push(bill);
      }
    }

    return sorted;
  },

  async getBills(roomId: string, strict = false): Promise<Bill[]> {
    let rawBills: Bill[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bills')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching bills:', error);
        if (strict) throw error;
        rawBills = [];
      } else {
        rawBills = (data || []) as Bill[];
      }
    } else {
      rawBills = getStoredBills(roomId);
    }
    return this.sortBillsByDocketOrder(rawBills, roomId);
  },

  async addBill(
    roomId: string,
    billNumber: string,
    title: string,
    authorSchool: string = ''
  ): Promise<Bill> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bills')
        .insert({
          room_id: roomId,
          bill_number: billNumber.trim(),
          title: title.trim(),
          author_school: authorSchool.trim(),
          speech_count: 0,
          cycle_broken: false,
          status: 'upcoming',
        })
        .select()
        .single();

      if (error) throw error;
      const createdBill = data as Bill;
      try {
        const bills = getStoredBills();
        saveStoredBills([...bills.filter((b) => b.id !== createdBill.id), createdBill]);
      } catch {
        // safe fallback
      }
      return createdBill;
    } else {
      const newBill: Bill = {
        id: 'bill_' + Math.random().toString(36).substring(2, 9),
        room_id: roomId,
        bill_number: billNumber.trim(),
        title: title.trim(),
        author_school: authorSchool.trim(),
        speech_count: 0,
        cycle_broken: false,
        status: 'upcoming',
        created_at: new Date().toISOString(),
      };
      const bills = getStoredBills();
      saveStoredBills([...bills, newBill]);
      return newBill;
    }
  },

  async setDocketBills(
    roomId: string,
    billList: Array<{ billNumber: string; title: string; authorSchool?: string }>
  ): Promise<Bill[]> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('bills').delete().eq('room_id', roomId);
      const toInsert = billList.map((b, idx) => ({
        room_id: roomId,
        bill_number: b.billNumber.trim(),
        title: b.title.trim(),
        author_school: (b.authorSchool || '').trim(),
        status: (idx === 0 ? 'active' : 'upcoming') as 'active' | 'upcoming',
        speech_count: 0,
        cycle_broken: false,
      }));

      const { data, error } = await supabase.from('bills').insert(toInsert).select();
      if (error) throw error;
      const created = (data || []) as Bill[];
      if (created.length > 0) {
        this.saveDocketOrder(roomId, created.map((b) => b.id));
        try {
          await this.setActiveBill({ id: roomId } as Room, created[0]);
        } catch {
          // silent fallback if active bill set by caller
        }
      }
      return created;
    } else {
      const existing = getStoredBills().filter((b) => b.room_id !== roomId);
      const newBills: Bill[] = billList.map((b, idx) => ({
        id: 'bill_' + Math.random().toString(36).substring(2, 9),
        room_id: roomId,
        bill_number: b.billNumber.trim(),
        title: b.title.trim(),
        author_school: (b.authorSchool || '').trim(),
        full_text: '',
        status: idx === 0 ? 'active' : 'upcoming',
        speech_count: 0,
        cycle_broken: false,
        created_at: new Date(Date.now() + idx * 10).toISOString(),
      }));
      saveStoredBills([...existing, ...newBills]);
      if (newBills.length > 0) {
        this.saveDocketOrder(roomId, newBills.map((b) => b.id));
        await this.setActiveBill({ id: roomId } as Room, newBills[0]);
      }
      return newBills;
    }
  },

  async updateBill(billId: string, updates: Partial<Bill>): Promise<Bill | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('bills')
        .update(updates)
        .eq('id', billId)
        .select()
        .single();

      if (error) throw error;
      const updatedBill = data as Bill;
      try {
        const bills = getStoredBills();
        saveStoredBills(bills.map((b) => (b.id === billId ? updatedBill : b)));
      } catch {
        // safe fallback
      }
      return updatedBill;
    } else {
      const bills = getStoredBills();
      const updated = bills.map((b) => (b.id === billId ? { ...b, ...updates } : b));
      saveStoredBills(updated);
      return updated.find((b) => b.id === billId) || null;
    }
  },

  async setActiveBill(room: Room, bill: Bill): Promise<{ room: Room; bill: Bill }> {
    if (room.status === 'adjourned') throw new Error('Reopen the session before changing the docket.');
    const billLegislation = bill.bill_number && bill.title && !bill.title.toLowerCase().includes(bill.bill_number.toLowerCase())
      ? `${bill.bill_number}: ${bill.title}`
      : (bill.title || bill.bill_number);

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('bills')
        .update({ status: 'upcoming' })
        .eq('room_id', room.id)
        .eq('status', 'active');

      const { data: updatedBill, error: bErr } = await supabase
        .from('bills')
        .update({ status: 'active' })
        .eq('id', bill.id)
        .select()
        .single();

      if (bErr) throw bErr;

      const { data: updatedRoom, error: rErr } = await supabase
        .from('rooms')
        .update({
          active_bill_id: bill.id,
          current_legislation: billLegislation,
          last_speech_side: null,
          current_speaker_id: null, // Clear previous speaker so floor is clear for new bill
          active_amendment: null, // Clear any dangling amendment
          timer_status: 'reset',
          timer_remaining_seconds: 190,
          timer_duration: 190,
          timer_mode: 'speech',
          timer_updated_at: new Date().toISOString(),
        })
        .eq('id', room.id)
        .select()
        .single();

      if (rErr) throw rErr;

      try {
        const allStored = getStoredBills();
        const updatedStored = allStored.map((b) => {
          if (b.room_id !== room.id) return b;
          if (b.id === bill.id) return { ...b, status: 'active' as const };
          if (b.status === 'active') return { ...b, status: 'upcoming' as const };
          return b;
        });
        saveStoredBills(updatedStored);
        saveStoredRooms(getStoredRooms().map((r) => (r.id === room.id ? (updatedRoom as Room) : r)));
      } catch {
        // safe fallback
      }

      return { room: updatedRoom as Room, bill: updatedBill as Bill };
    } else {
      const allStored = getStoredBills();
      const updatedStored = allStored.map((b) => {
        if (b.room_id !== room.id) return b;
        if (b.id === bill.id) return { ...b, status: 'active' as const };
        if (b.status === 'active') return { ...b, status: 'upcoming' as const };
        return b;
      });
      saveStoredBills(updatedStored);

      const updatedRoom: Room = {
        ...room,
        active_bill_id: bill.id,
        current_legislation: billLegislation,
        last_speech_side: null,
        current_speaker_id: null, // Clear previous speaker so floor is clear for new bill
        active_amendment: null,
        timer_status: 'reset',
        timer_remaining_seconds: 190,
        timer_duration: 190,
        timer_mode: 'speech',
        timer_updated_at: new Date().toISOString(),
      };
      updatedRoom.floor_intervals = trackFloorIntervals(room, updatedRoom, new Date().toISOString());
      saveStoredRooms(getStoredRooms().map((r) => (r.id === room.id ? updatedRoom : r)));

      return { room: updatedRoom, bill: { ...bill, status: 'active' } };
    }
  },

  async toggleBreakCycle(billId: string, currentBroken: boolean): Promise<Bill | null> {
    return this.updateBill(billId, { cycle_broken: !currentBroken });
  },

  // ==========================================
  // REPRESENTATIVES & PRESENCE MANAGEMENT
  // ==========================================
  async getRepresentatives(roomId: string, strict = false): Promise<Representative[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('representatives')
        .select('*')
        .eq('room_id', roomId)
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching representatives:', error);
        if (strict) throw error;
        return [];
      }
      return (data || []) as Representative[];
    } else {
      const reps = getStoredReps(roomId);
      return reps.sort((a, b) => a.name.localeCompare(b.name));
    }
  },

  async addRepresentatives(
    roomId: string,
    entries: Array<{ name: string; school: string; initialRecency?: number }>
  ): Promise<Representative[]> {
    if (isSupabaseConfigured && supabase) {
      const toInsert = entries.map((e, index) => {
        const recencyNum = e.initialRecency !== undefined && !isNaN(e.initialRecency)
          ? e.initialRecency
          : index + 1;
        return {
          room_id: roomId,
          name: e.name.trim(),
          school: e.school.trim(),
          speeches_count: 0,
          last_speech_order: recencyNum,
          questions_count: 0,
          last_question_order: recencyNum,
          active: true,
          is_present: true,
        };
      });

      const { data, error } = await supabase
        .from('representatives')
        .insert(toInsert)
        .select();

      if (error) throw error;
      return (data || []) as Representative[];
    } else {
      const newReps: Representative[] = entries.map((e, index) => {
        const recencyNum = e.initialRecency !== undefined && !isNaN(e.initialRecency)
          ? e.initialRecency
          : index + 1;
        return {
          id: 'rep_' + Math.random().toString(36).substring(2, 9),
          room_id: roomId,
          name: e.name.trim(),
          school: e.school.trim(),
          speeches_count: 0,
          last_speech_order: recencyNum,
          questions_count: 0,
          last_question_order: recencyNum,
          active: true,
          is_present: true,
        };
      });

      const existing = getStoredReps();
      saveStoredReps([...existing, ...newReps]);
      return newReps;
    }
  },

  async updateRepresentativeRecency(repId: string, recency: number): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('representatives')
        .update({ last_speech_order: recency, last_question_order: recency })
        .eq('id', repId);
      if (error) throw error;
    } else {
      const stored = getStoredReps();
      const updated = stored.map((r) =>
        r.id === repId ? { ...r, last_speech_order: recency, last_question_order: recency } : r
      );
      saveStoredReps(updated);
    }
  },

  async toggleRepresentativeActive(repId: string, currentActive: boolean): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('representatives')
        .update({ active: !currentActive })
        .eq('id', repId);

      if (error) throw error;
    } else {
      const reps = getStoredReps();
      saveStoredReps(reps.map((r) => (r.id === repId ? { ...r, active: !currentActive } : r)));
    }
  },

  async toggleRepresentativePresence(repId: string, currentPresent: boolean): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('representatives')
        .update({ is_present: !currentPresent })
        .eq('id', repId);

      if (error) throw error;
    } else {
      const reps = getStoredReps();
      saveStoredReps(reps.map((r) => (r.id === repId ? { ...r, is_present: !currentPresent } : r)));
    }
  },

  // ==========================================
  // AMENDMENT WORKFLOW
  // ==========================================
  async startAmendment(
    room: Room,
    billId: string,
    authorId: string,
    authorName: string,
    amendmentText: string
  ): Promise<Room> {
    const amendment: AmendmentState = {
      id: 'amd_' + Math.random().toString(36).substring(2, 9),
      bill_id: billId,
      author_id: authorId,
      author_name: authorName,
      text: amendmentText.trim(),
      speeches_count: 0,
      last_speech_side: null,
      created_at: new Date().toISOString(),
      stage: 'pending_second',
    };

    const updatedRoom = await this.updateRoom(room.id, {
      active_amendment: amendment,
    });

    // Log to round events
    await this.logCustomEvent(
      room.id,
      authorId,
      'amendment_action',
      `Floor Amendment Introduced by ${authorName}: "${amendmentText.trim()}"`
    );

    return updatedRoom || { ...room, active_amendment: amendment };
  },

  async setAmendmentStage(room: Room, stage: NonNullable<AmendmentState['stage']>): Promise<Room> {
    if (!room.active_amendment) return room;
    const updatedRoom = await this.updateRoom(room.id, {
      active_amendment: { ...room.active_amendment, stage },
    });
    return updatedRoom || { ...room, active_amendment: { ...room.active_amendment, stage } };
  },

  async concludeAmendment(
    room: Room,
    passed: boolean,
    voteDetails?: string
  ): Promise<Room> {
    const amd = room.active_amendment;
    const resultText = passed ? 'ADOPTED' : 'REJECTED';
    const detailMsg = voteDetails ? ` (${voteDetails})` : '';

    if (amd) {
      await this.logCustomEvent(
        room.id,
        amd.author_id,
        'amendment_action',
        `Floor Amendment ${resultText}${detailMsg}: "${amd.text}"`
      );

      // If adopted, update the bill's title/notes in DB if desired
      if (passed && room.active_bill_id) {
        const bills = await this.getBills(room.id);
        const bill = bills.find(b => b.id === room.active_bill_id);
        if (bill) {
          await this.updateBill(bill.id, {
            title: `${bill.title} [As Amended]`,
          });
        }
      }
    }

    const updatedRoom = await this.updateRoom(room.id, {
      active_amendment: null,
    });

    return updatedRoom || { ...room, active_amendment: null };
  },

  // ==========================================
  // VOTING & MOTIONS LOGGING
  // ==========================================
  async logMotionVote(
    roomId: string,
    motionName: string,
    ayes: number,
    nays: number,
    abstains: number = 0,
    thresholdType: 'one_third' | 'majority' | 'two_thirds',
    passed: boolean,
    billId?: string | null
  ): Promise<RoundEvent> {
    const totalVotes = ayes + nays;
    const requiredThreshold = thresholdType === 'one_third'
      ? 'One-Third'
      : thresholdType === 'majority' ? 'Simple Majority (>50%)' : '2/3 Majority';
    const description = `VOTE on "${motionName}": Ayes: ${ayes}, Nays: ${nays}, Abstains: ${abstains} (Total: ${totalVotes}) [${requiredThreshold}] → ${
      passed ? 'PASSED / ADOPTED' : 'FAILED'
    }`;

    return this.logCustomEvent(roomId, '00000000-0000-0000-0000-000000000000', 'motion_vote', description, billId);
  },

  async logCustomEvent(
    roomId: string,
    representativeId: string,
    eventType: EventType,
    description: string,
    billId?: string | null
  ): Promise<RoundEvent> {
    const isMotion = eventType === 'motion_vote';
    const fallbackRepName = isMotion ? 'Motion Vote' : 'Chamber Action';

    if (isSupabaseConfigured && supabase) {
      const validRepId = representativeId && representativeId !== '00000000-0000-0000-0000-000000000000'
        ? representativeId
        : null;

      const insertPayload: Record<string, unknown> = {
        room_id: roomId,
        event_type: eventType,
        sequence_number: 0,
        legislation: description,
        bill_id: billId || null,
      };
      if (validRepId) {
        insertPayload.representative_id = validRepId;
      }

      let { data, error } = await supabase
        .from('round_events')
        .insert(insertPayload)
        .select()
        .single();

      // If inserting without representative_id failed due to not-null constraint on older database schemas,
      // fallback to using any representative ID from the room so the row still saves to the ledger
      if (error && !validRepId) {
        try {
          const { data: anyRep } = await supabase
            .from('representatives')
            .select('id')
            .eq('room_id', roomId)
            .limit(1);

          if (anyRep && anyRep.length > 0) {
            insertPayload.representative_id = anyRep[0].id;
            const retry = await supabase
              .from('round_events')
              .insert(insertPayload)
              .select()
              .single();

            if (!retry.error && retry.data) {
              data = retry.data;
              error = null;
            }
          }
        } catch (repErr) {
          console.warn('Fallback representative query error:', repErr);
        }
      }

      if (error) {
        console.warn('logCustomEvent error:', error);
      }

      const eventResult: RoundEvent = (data as RoundEvent) || {
        id: 'event_' + Math.random().toString(36).substring(2, 9),
        room_id: roomId,
        representative_id: validRepId || '00000000-0000-0000-0000-000000000000',
        event_type: eventType,
        sequence_number: 0,
        legislation: description,
        bill_id: billId || null,
        created_at: new Date().toISOString(),
        representative_name: fallbackRepName,
      };

      // Always persist to local storage & broadcast to other tabs/competitor boards immediately
      saveStoredEvents([
        eventResult,
        ...getStoredEvents(roomId).filter((e) => e.id !== eventResult.id),
      ]);

      return {
        ...eventResult,
        representative_name: fallbackRepName,
      };
    } else {
      const newEvent: RoundEvent = {
        id: 'event_' + Math.random().toString(36).substring(2, 9),
        room_id: roomId,
        representative_id: representativeId,
        event_type: eventType,
        sequence_number: 0,
        legislation: description,
        bill_id: billId || null,
        created_at: new Date().toISOString(),
        representative_name: fallbackRepName,
      };
      saveStoredEvents([newEvent, ...getStoredEvents(roomId)]);
      return newEvent;
    }
  },

  // ==========================================
  // FLOOR ACTION AWARD & CYCLE TRACKING
  // ==========================================
  async awardFloorAction(
    room: Room,
    rep: Representative,
    eventType: EventType,
    legislation: string
  ): Promise<{ room: Room; representative: Representative; event: RoundEvent }> {
    const isSpeech = eventType.startsWith('speech_');
    const nextSeq = isSpeech
      ? room.global_speech_sequence + 1
      : room.global_question_sequence + 1;

    const newSpeechesCount = isSpeech ? rep.speeches_count + 1 : rep.speeches_count;
    const newLastSpeechOrder = isSpeech ? nextSeq : rep.last_speech_order;

    const newQuestionsCount = !isSpeech ? rep.questions_count + 1 : rep.questions_count;
    const newLastQuestionOrder = !isSpeech ? nextSeq : rep.last_question_order;

    // Determine speech side for the cycle monitor
    let side: Room['last_speech_side'] = room.last_speech_side;
    if (eventType === 'speech_aff') side = 'aff';
    else if (eventType === 'speech_neg') side = 'neg';
    else if (eventType === 'speech_author') side = 'author';
    else if (eventType === 'speech_sponsor') side = 'sponsor';

    // If an amendment is actively on the floor and this is a speech, update amendment speech count
    let updatedAmd = room.active_amendment;
    if (updatedAmd && isSpeech) {
      updatedAmd = {
        ...updatedAmd,
        speeches_count: updatedAmd.speeches_count + 1,
        last_speech_side: eventType === 'speech_neg' ? 'neg' : 'aff',
      };
    }

    if (isSupabaseConfigured && supabase) {
      // 1. Update Room sequence & current speaker & last side
      const roomUpdates: Partial<Room> = {
        global_speech_sequence: isSpeech ? nextSeq : room.global_speech_sequence,
        global_question_sequence: !isSpeech ? nextSeq : room.global_question_sequence,
        current_speaker_id: isSpeech ? rep.id : room.current_speaker_id,
        current_legislation: legislation || room.current_legislation,
        last_speech_side: isSpeech ? side : room.last_speech_side,
        active_amendment: updatedAmd,
      };

      const { data: updatedRoom, error: roomErr } = await supabase
        .from('rooms')
        .update(roomUpdates)
        .eq('id', room.id)
        .select()
        .single();

      if (roomErr) throw roomErr;

      // 2. Increment active bill speech count if applicable (and not on amendment)
      if (room.active_bill_id && isSpeech && !room.active_amendment) {
        const { data: billData } = await supabase
          .from('bills')
          .select('speech_count')
          .eq('id', room.active_bill_id)
          .single();

        if (billData) {
          await supabase
            .from('bills')
            .update({ speech_count: billData.speech_count + 1 })
            .eq('id', room.active_bill_id);
        }
      }

      // 3. Update Representative
      const repUpdates: Partial<Representative> = {
        speeches_count: newSpeechesCount,
        last_speech_order: newLastSpeechOrder,
        questions_count: newQuestionsCount,
        last_question_order: newLastQuestionOrder,
      };

      const { data: updatedRep, error: repErr } = await supabase
        .from('representatives')
        .update(repUpdates)
        .eq('id', rep.id)
        .select()
        .single();

      if (repErr) throw repErr;

      // 4. Insert Round Event
      const { data: eventData, error: eventErr } = await supabase
        .from('round_events')
        .insert({
          room_id: room.id,
          representative_id: rep.id,
          bill_id: room.active_bill_id || null,
          event_type: eventType,
          sequence_number: nextSeq,
          legislation: room.active_amendment
            ? `[Amendment to ${room.current_legislation}] ${legislation || ''}`
            : legislation || room.current_legislation || '',
        })
        .select()
        .single();

      if (eventErr) throw eventErr;

      return {
        room: updatedRoom as Room,
        representative: updatedRep as Representative,
        event: {
          ...(eventData as RoundEvent),
          representative_name: rep.name,
          representative_school: rep.school,
        },
      };
    } else {
      // Local fallback
      const updatedRoom: Room = {
        ...room,
        global_speech_sequence: isSpeech ? nextSeq : room.global_speech_sequence,
        global_question_sequence: !isSpeech ? nextSeq : room.global_question_sequence,
        current_speaker_id: isSpeech ? rep.id : room.current_speaker_id,
        current_legislation: legislation || room.current_legislation,
        last_speech_side: isSpeech ? side : room.last_speech_side,
        active_amendment: updatedAmd,
      };
      saveStoredRooms(getStoredRooms().map((r) => (r.id === room.id ? updatedRoom : r)));

      if (room.active_bill_id && isSpeech && !room.active_amendment) {
        const bills = getStoredBills(room.id);
        const bill = bills.find((b) => b.id === room.active_bill_id);
        if (bill) {
          saveStoredBills(
            bills.map((b) => (b.id === bill.id ? { ...b, speech_count: b.speech_count + 1 } : b))
          );
        }
      }

      const updatedRep: Representative = {
        ...rep,
        speeches_count: newSpeechesCount,
        last_speech_order: newLastSpeechOrder,
        questions_count: newQuestionsCount,
        last_question_order: newLastQuestionOrder,
      };
      saveStoredReps(getStoredReps().map((r) => (r.id === rep.id ? updatedRep : r)));

      const newEvent: RoundEvent = {
        id: 'event_' + Math.random().toString(36).substring(2, 9),
        room_id: room.id,
        representative_id: rep.id,
        bill_id: room.active_bill_id || null,
        event_type: eventType,
        sequence_number: nextSeq,
        legislation: room.active_amendment
          ? `[Amendment to ${room.current_legislation}] ${legislation || ''}`
          : legislation || room.current_legislation || '',
        created_at: new Date().toISOString(),
        representative_name: rep.name,
        representative_school: rep.school,
      };
      saveStoredEvents([newEvent, ...getStoredEvents()]);

      return { room: updatedRoom, representative: updatedRep, event: newEvent };
    }
  },

  // Delete Floor Action from Audit Log and undo its consequences
  async deleteFloorAction(roomId: string, eventId: string): Promise<RoundEvent | null> {
    if (isSupabaseConfigured && supabase) {
      // 1. Fetch target event
      const { data: targetEvent, error: fetchErr } = await supabase
        .from('round_events')
        .select('*')
        .eq('id', eventId)
        .eq('room_id', roomId)
        .maybeSingle();

      if (fetchErr || !targetEvent) return null;

      // 2. Fetch all remaining events to accurately recalculate state
      const { data: allPastEvents } = await supabase
        .from('round_events')
        .select('*')
        .eq('room_id', roomId)
        .neq('id', eventId)
        .order('created_at', { ascending: false });

      const remainingEvents = allPastEvents || [];

      // 3. Roll back Representative counts if this was a debater action
      if (targetEvent.representative_id && targetEvent.representative_id !== '00000000-0000-0000-0000-000000000000') {
        const repEvents = remainingEvents.filter((e) => e.representative_id === targetEvent.representative_id);
        const repSpeeches = repEvents.filter((e) => e.event_type.startsWith('speech_'));
        const repQuestions = repEvents.filter((e) => e.event_type === 'question');

        await supabase
          .from('representatives')
          .update({
            speeches_count: repSpeeches.length,
            last_speech_order: repSpeeches.length > 0 ? repSpeeches[0].sequence_number : 0,
            questions_count: repQuestions.length,
            last_question_order: repQuestions.length > 0 ? repQuestions[0].sequence_number : 0,
          })
          .eq('id', targetEvent.representative_id);
      }

      // 4. Roll back bill speech count if applicable
      if (targetEvent.bill_id && targetEvent.event_type.startsWith('speech_')) {
        const billSpeechEvents = remainingEvents.filter(
          (e) => e.bill_id === targetEvent.bill_id && e.event_type.startsWith('speech_')
        );
        await supabase
          .from('bills')
          .update({ speech_count: billSpeechEvents.length })
          .eq('id', targetEvent.bill_id);
      }

      // 5. Roll back Room state (speaker, speech side, sequences, motions)
      const isSpeech = targetEvent.event_type.startsWith('speech_');
      const isMotion = targetEvent.event_type === 'motion_vote' || targetEvent.event_type === 'amendment_action';
      const priorSpeech = remainingEvents.find((e) => e.event_type.startsWith('speech_'));
      const priorQ = remainingEvents.find((e) => e.event_type === 'question');

      let newLastSide: Room['last_speech_side'] = null;
      if (priorSpeech) {
        if (priorSpeech.event_type === 'speech_neg') newLastSide = 'neg';
        else if (priorSpeech.event_type === 'speech_author') newLastSide = 'author';
        else if (priorSpeech.event_type === 'speech_sponsor') newLastSide = 'sponsor';
        else newLastSide = 'aff';
      }

      const { data: currentRoom } = await supabase
        .from('rooms')
        .select('*')
        .eq('id', roomId)
        .single();

      const roomUpdates: Partial<Room> = {
        last_speech_side: newLastSide,
        global_speech_sequence: priorSpeech ? priorSpeech.sequence_number : 0,
        global_question_sequence: priorQ ? priorQ.sequence_number : 0,
      };

      if (isSpeech && currentRoom?.current_speaker_id === targetEvent.representative_id) {
        roomUpdates.current_speaker_id = null;
        roomUpdates.timer_status = 'reset';
        roomUpdates.timer_remaining_seconds = 190;
        roomUpdates.timer_duration = 190;
        roomUpdates.timer_mode = 'speech';
      }

      if (isMotion) {
        const text = (targetEvent.legislation || '').toLowerCase();
        // Undo Recess
        if (text.includes('recess') && currentRoom?.status === 'recess') {
          roomUpdates.status = 'in_session';
        }
        // Undo Adjourn
        if (text.includes('adjourn') && currentRoom?.status === 'adjourned') {
          roomUpdates.status = 'in_session';
          roomUpdates.adjourned_at = null;
        }
        // Undo Table
        if (text.includes('table') && targetEvent.bill_id) {
          await supabase.from('bills').update({ status: 'active' }).eq('id', targetEvent.bill_id);
          roomUpdates.active_bill_id = targetEvent.bill_id;
          const { data: billData } = await supabase.from('bills').select('*').eq('id', targetEvent.bill_id).single();
          if (billData) {
            roomUpdates.current_legislation = billData.title || billData.bill_number;
          }
        }
        // Undo Bill Passage / Bill Conclusion Vote
        if ((text.includes('passage') || text.includes('vote on')) && targetEvent.bill_id) {
          if (currentRoom?.active_bill_id && currentRoom.active_bill_id !== targetEvent.bill_id) {
            await supabase.from('bills').update({ status: 'upcoming' }).eq('id', currentRoom.active_bill_id);
          }
          await supabase.from('bills').update({ status: 'active' }).eq('id', targetEvent.bill_id);
          roomUpdates.active_bill_id = targetEvent.bill_id;
          const { data: billData } = await supabase.from('bills').select('*').eq('id', targetEvent.bill_id).single();
          if (billData) {
            roomUpdates.current_legislation = billData.title || billData.bill_number;
          }
        }
      }

      // Check amendment rollback
      if (currentRoom?.active_amendment && isSpeech) {
        const amdSpeeches = remainingEvents.filter(
          (e) => e.event_type.startsWith('speech_') && e.legislation?.startsWith('[Amendment')
        );
        const priorAmdSpeech = amdSpeeches[0];
        roomUpdates.active_amendment = {
          ...currentRoom.active_amendment,
          speeches_count: amdSpeeches.length,
          last_speech_side: priorAmdSpeech
            ? (priorAmdSpeech.event_type === 'speech_neg' ? 'neg' : 'aff')
            : null,
        };
      }

      await supabase.from('rooms').update(roomUpdates).eq('id', roomId);
      await supabase.from('round_events').delete().eq('id', eventId);

      // Local storage cache sync
      try {
        saveStoredEvents(remainingEvents);
        if (targetEvent.representative_id) {
          const reps = getStoredReps(roomId);
          const repEvents = remainingEvents.filter((e) => e.representative_id === targetEvent.representative_id);
          const repSpeeches = repEvents.filter((e) => e.event_type.startsWith('speech_'));
          const repQuestions = repEvents.filter((e) => e.event_type === 'question');
          saveStoredReps(
            reps.map((r) =>
              r.id === targetEvent.representative_id
                ? {
                    ...r,
                    speeches_count: repSpeeches.length,
                    last_speech_order: repSpeeches.length > 0 ? repSpeeches[0].sequence_number : 0,
                    questions_count: repQuestions.length,
                    last_question_order: repQuestions.length > 0 ? repQuestions[0].sequence_number : 0,
                  }
                : r
            )
          );
        }
      } catch {
        // safe fallback
      }

      return targetEvent as RoundEvent;
    } else {
      // Local fallback
      const allEvents = getStoredEvents(roomId);
      const targetEvent = allEvents.find((e) => e.id === eventId);
      if (!targetEvent) return null;

      const remainingEvents = allEvents.filter((e) => e.id !== eventId);
      saveStoredEvents(remainingEvents);

      // Representative
      if (
        targetEvent.representative_id &&
        targetEvent.representative_id !== '00000000-0000-0000-0000-000000000000'
      ) {
        const reps = getStoredReps(roomId);
        const repEvents = remainingEvents.filter((e) => e.representative_id === targetEvent.representative_id);
        const repSpeeches = repEvents.filter((e) => e.event_type.startsWith('speech_'));
        const repQuestions = repEvents.filter((e) => e.event_type === 'question');

        saveStoredReps(
          reps.map((r) =>
            r.id === targetEvent.representative_id
              ? {
                  ...r,
                  speeches_count: repSpeeches.length,
                  last_speech_order: repSpeeches.length > 0 ? repSpeeches[0].sequence_number : 0,
                  questions_count: repQuestions.length,
                  last_question_order: repQuestions.length > 0 ? repQuestions[0].sequence_number : 0,
                }
              : r
          )
        );
      }

      // Bill
      if (targetEvent.bill_id && targetEvent.event_type.startsWith('speech_')) {
        const bills = getStoredBills(roomId);
        const billSpeechEvents = remainingEvents.filter(
          (e) => e.bill_id === targetEvent.bill_id && e.event_type.startsWith('speech_')
        );
        saveStoredBills(
          bills.map((b) =>
            b.id === targetEvent.bill_id ? { ...b, speech_count: billSpeechEvents.length } : b
          )
        );
      }

      // Room
      const isMotion = targetEvent.event_type === 'motion_vote' || targetEvent.event_type === 'amendment_action';
      const isSpeech = targetEvent.event_type.startsWith('speech_');
      const priorSpeech = remainingEvents.find((e) => e.event_type.startsWith('speech_'));
      const priorQ = remainingEvents.find((e) => e.event_type === 'question');

      let newLastSide: Room['last_speech_side'] = null;
      if (priorSpeech) {
        if (priorSpeech.event_type === 'speech_neg') newLastSide = 'neg';
        else if (priorSpeech.event_type === 'speech_author') newLastSide = 'author';
        else if (priorSpeech.event_type === 'speech_sponsor') newLastSide = 'sponsor';
        else newLastSide = 'aff';
      }

      const rooms = getStoredRooms();
      const thisRoom = rooms.find((r) => r.id === roomId);
      if (thisRoom) {
        const roomUpdates: Partial<Room> = {
          last_speech_side: newLastSide,
          global_speech_sequence: priorSpeech ? priorSpeech.sequence_number : 0,
          global_question_sequence: priorQ ? priorQ.sequence_number : 0,
        };

        if (isSpeech && thisRoom.current_speaker_id === targetEvent.representative_id) {
          roomUpdates.current_speaker_id = null;
          roomUpdates.timer_status = 'reset';
          roomUpdates.timer_remaining_seconds = 190;
          roomUpdates.timer_duration = 190;
          roomUpdates.timer_mode = 'speech';
        }

        if (isMotion) {
          const text = (targetEvent.legislation || '').toLowerCase();
          if (text.includes('recess') && thisRoom.status === 'recess') {
            roomUpdates.status = 'in_session';
          }
          if (text.includes('adjourn') && thisRoom.status === 'adjourned') {
            roomUpdates.status = 'in_session';
            roomUpdates.adjourned_at = null;
          }
          if (text.includes('table') && targetEvent.bill_id) {
            const bills = getStoredBills(roomId);
            saveStoredBills(bills.map((b) => (b.id === targetEvent.bill_id ? { ...b, status: 'active' } : b)));
            roomUpdates.active_bill_id = targetEvent.bill_id;
            const targetBill = bills.find((b) => b.id === targetEvent.bill_id);
            if (targetBill) roomUpdates.current_legislation = targetBill.title || targetBill.bill_number;
          }
          if ((text.includes('passage') || text.includes('vote on')) && targetEvent.bill_id) {
            const bills = getStoredBills(roomId);
            saveStoredBills(
              bills.map((b) => {
                if (b.id === targetEvent.bill_id) return { ...b, status: 'active' };
                if (b.id === thisRoom.active_bill_id) return { ...b, status: 'upcoming' };
                return b;
              })
            );
            roomUpdates.active_bill_id = targetEvent.bill_id;
            const targetBill = bills.find((b) => b.id === targetEvent.bill_id);
            if (targetBill) roomUpdates.current_legislation = targetBill.title || targetBill.bill_number;
          }
        }

        let updatedAmd = thisRoom.active_amendment;
        if (updatedAmd && isSpeech) {
          const amdSpeeches = remainingEvents.filter(
            (e) => e.event_type.startsWith('speech_') && e.legislation?.startsWith('[Amendment')
          );
          const priorAmdSpeech = amdSpeeches[0];
          updatedAmd = {
            ...updatedAmd,
            speeches_count: amdSpeeches.length,
            last_speech_side: priorAmdSpeech
              ? (priorAmdSpeech.event_type === 'speech_neg' ? 'neg' : 'aff')
              : null,
          };
          roomUpdates.active_amendment = updatedAmd;
        }

        const updatedRoom: Room = {
          ...thisRoom,
          ...roomUpdates,
        };
        saveStoredRooms(rooms.map((r) => (r.id === roomId ? updatedRoom : r)));
      }

      return targetEvent;
    }
  },

  // Undo Last Call (calls deleteFloorAction on the latest event)
  async undoLastFloorAction(roomId: string): Promise<RoundEvent | null> {
    const events = isSupabaseConfigured && supabase
      ? (await supabase.from('round_events').select('id').eq('room_id', roomId).order('created_at', { ascending: false }).limit(1)).data
      : getStoredEvents(roomId).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    if (!events || events.length === 0) return null;
    return this.deleteFloorAction(roomId, events[0].id);
  },

  // Get Round Events (Audit Ledger)
  async getAllRoundEvents(roomId: string): Promise<RoundEvent[]> {
    if (!isSupabaseConfigured || !supabase) return getStoredEvents(roomId);
    const events: RoundEvent[] = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await supabase.from('round_events').select('*').eq('room_id', roomId)
        .order('created_at', { ascending: true }).order('id', { ascending: true }).range(from, from + 499);
      if (error) throw error;
      events.push(...(data as RoundEvent[]));
      if (data.length < 500) return events;
    }
  },

  async getRoundEvents(roomId: string, limit = 50): Promise<RoundEvent[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('round_events')
        .select(`
          *,
          representatives (
            name,
            school
          )
        `)
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching round events from Supabase:', error);
      }

      const dbEvents: RoundEvent[] = (data || []).map((row: any) => ({
        ...row,
        representative_name: row.event_type === 'motion_vote'
          ? 'Motion Vote'
          : row.representative_id === '00000000-0000-0000-0000-000000000000' || !row.representative_id
          ? 'Chamber Action'
          : row.representatives?.name || 'Unknown',
        representative_school: row.event_type === 'motion_vote' ? '' : row.representatives?.school || '',
      })) as RoundEvent[];

      // Merge locally stored events (e.g. motions logged locally or offline)
      const localEvents = getStoredEvents(roomId);
      const dbIds = new Set(dbEvents.map((e) => e.id));
      const missingLocal = localEvents.filter((e) => !dbIds.has(e.id));

      const combined = [...missingLocal, ...dbEvents].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      return combined.slice(0, limit);
    } else {
      const events = getStoredEvents(roomId).sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      const reps = getStoredReps(roomId);
      return events.slice(0, limit).map((e) => {
        const found = reps.find((r) => r.id === e.representative_id);
        return {
          ...e,
          representative_name: e.event_type === 'motion_vote'
            ? 'Motion Vote'
            : e.representative_id === '00000000-0000-0000-0000-000000000000' || !e.representative_id
            ? 'Chamber Action'
            : found?.name || 'Unknown',
          representative_school: e.event_type === 'motion_vote' ? '' : found?.school || '',
        };
      });
    }
  },

  // Export Session CSV for Parliamentarians
  exportSessionCSV(room: Room, reps: Representative[], events: RoundEvent[], bills: Bill[] = []) {
    const sortedSpeeches = sortRepresentatives(reps, 'speech');
    const sortedQuestions = sortRepresentatives(reps, 'question');

    let csv = `ELEVATE CHAMBER - OFFICIAL PARLIAMENTARY AUDIT LEDGER\n`;
    csv += `Chamber Name,"${room.name}"\n`;
    csv += `Chamber Code,${room.code}\n`;
    csv += `Status,${room.status}\n`;
    csv += `Current Legislation,"${room.current_legislation || 'None'}"\n`;
    csv += `Export Timestamp,"${new Date().toISOString()}"\n\n`;

    if (bills.length > 0) {
      csv += `--- DOCKET & BILLS SUMMARY ---\n`;
      csv += `Bill Number,Title,Author School,Speeches Delivered,Cycle Broken,Status\n`;
      bills.forEach((b) => {
        csv += `"${b.bill_number}","${b.title}","${b.author_school}",${b.speech_count},${b.cycle_broken ? 'Yes' : 'No'},"${b.status}"\n`;
      });
      csv += `\n`;
    }

    csv += `--- SPEECH PRECEDENCE & RECENCY STANDINGS ---\n`;
    csv += `Rank,Score,Representative,School,Speeches Given,Last Speech Order,Active,Present\n`;
    sortedSpeeches.forEach((r) => {
      csv += `${r.rank},${r.score},"${r.name}","${r.school}",${r.speeches_count},${r.last_speech_order || 'Never'},${r.active ? 'Yes' : 'No'},${r.is_present ? 'In Chamber' : 'Away'}\n`;
    });

    csv += `\n--- QUESTIONING STANDINGS ---\n`;
    csv += `Rank,Score,Representative,School,Questions Given,Last Question Order,Active,Present\n`;
    sortedQuestions.forEach((r) => {
      csv += `${r.rank},${r.score},"${r.name}","${r.school}",${r.questions_count},${r.last_question_order || 'Never'},${r.active ? 'Yes' : 'No'},${r.is_present ? 'In Chamber' : 'Away'}\n`;
    });

    csv += `\n--- COMPLETE CHRONOLOGICAL AUDIT TIMELINE ---\n`;
    csv += `Timestamp,Sequence Number,Representative,School,Action Type,Legislation\n`;
    events.forEach((e) => {
      csv += `"${new Date(e.created_at).toLocaleTimeString()}",${e.sequence_number},"${e.representative_name || e.representative_id}","${e.representative_school || ''}","${e.event_type}","${e.legislation || ''}"\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ElevateChamber_${room.code}_Ledger.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
