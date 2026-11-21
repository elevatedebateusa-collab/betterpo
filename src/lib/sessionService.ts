import { supabase, isSupabaseConfigured, getStoredRooms, saveStoredRooms, getStoredEvents, saveStoredEvents } from './supabase';
import type { Room, Representative, Bill, RoundEvent } from './supabase';
import { freezeSession, trackFloorIntervals } from './sessionSummary';

export interface PendingAdjournment {
  eventId: string;
  room: Room;
  representatives: Representative[];
  bills: Bill[];
  events: RoundEvent[];
  description: string;
}

const key = (code: string) => `betterpo_pending_adjournment_${code.toUpperCase()}`;

export function getPendingAdjournment(code: string): PendingAdjournment | null {
  try { return JSON.parse(localStorage.getItem(key(code)) || 'null'); } catch { return null; }
}

export function prepareAdjournment(room: Room, representatives: Representative[], bills: Bill[], events: RoundEvent[], description: string): PendingAdjournment {
  const pending = { eventId: crypto.randomUUID(), room: freezeSession(room, new Date().toISOString()), representatives, bills, events, description };
  // Save the recoverable request before attempting the network write.
  localStorage.setItem(key(room.code), JSON.stringify(pending));
  return pending;
}

export async function syncAdjournment(pending: PendingAdjournment): Promise<Room> {
  let saved: Room = pending.room;
  if (isSupabaseConfigured && supabase) {
    let rpcSuccess = false;
    try {
      const { data, error } = await supabase.rpc('adjourn_session', {
        p_room_id: pending.room.id, p_event_id: pending.eventId,
        p_adjourned_at: pending.room.adjourned_at, p_description: pending.description,
      });
      if (!error && data) {
        saved = data as Room;
        rpcSuccess = true;
      }
    } catch {
      rpcSuccess = false;
    }

    if (!rpcSuccess) {
      // Direct table fallback
      const { data, error } = await supabase
        .from('rooms')
        .update({
          status: 'adjourned',
          adjourned_at: pending.room.adjourned_at,
          timer_status: 'paused',
        })
        .eq('id', pending.room.id)
        .select()
        .single();

      if (error || !data) {
        // Local fallback
        saved = pending.room;
      } else {
        saved = data as Room;
      }
    }
  } else {
    saved = pending.room;
    const rooms = getStoredRooms();
    saveStoredRooms([...rooms.filter(room => room.id !== saved.id), saved]);
    const events = getStoredEvents();
    if (!events.some(event => event.id === pending.eventId)) {
      saveStoredEvents([{
        id: pending.eventId, room_id: saved.id, representative_id: '', bill_id: saved.active_bill_id,
        event_type: 'motion_vote', sequence_number: 0, legislation: pending.description,
        created_at: saved.adjourned_at!,
      }, ...events]);
    }
  }
  localStorage.removeItem(key(saved.code));
  return saved;
}

export async function reopenSession(room: Room): Promise<Room> {
  // Flush a pending adjournment first so its vote remains in the immutable ledger.
  const pending = getPendingAdjournment(room.code);
  if (pending) room = await syncAdjournment(pending);
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('reopen_session', { p_room_id: room.id });
      if (!error && data) return data as Room;
    } catch {
      // fallback to direct table update
    }
    const { data } = await supabase
      .from('rooms')
      .update({
        status: 'in_session',
        adjourned_at: null,
        timer_status: 'paused',
      })
      .eq('id', room.id)
      .select()
      .single();
    if (data) return data as Room;
  }
  const at = new Date().toISOString();
  const next: Room = { ...room, status: 'in_session', adjourned_at: null, timer_status: 'paused', timer_updated_at: at, recess_end_time: null };
  next.floor_intervals = trackFloorIntervals(room, next, at);
  saveStoredRooms(getStoredRooms().map(stored => stored.id === room.id ? next : stored));
  return next;
}
