-- Run once on existing databases before deploying the adjournment UI.
begin;

alter table public.rooms
  add column if not exists adjourned_at timestamptz,
  add column if not exists floor_intervals jsonb not null default '[]'::jsonb;

-- Chamber motions have no representative. Preserve their audit records.
alter table public.round_events alter column representative_id drop not null;

-- A migration cannot reconstruct older floor timing. Start a baseline for any
-- bill already active so its post-migration duration is still measured.
update public.rooms
set floor_intervals = jsonb_build_array(jsonb_build_object(
  'bill_id', active_bill_id,
  'started_at', clock_timestamp(),
  'ended_at', null
))
where status = 'in_session' and active_bill_id is not null and floor_intervals = '[]'::jsonb;

create or replace function public.track_session_floor()
returns trigger language plpgsql set search_path = public as $$
declare
  intervals jsonb := old.floor_intervals;
  last_index integer;
  active_id uuid;
  transition_at timestamptz := coalesce(new.adjourned_at, clock_timestamp());
begin
  if old.status = 'adjourned' and coalesce(current_setting('betterpo.reopening', true), '') <> 'true' then
    -- Late timer or recognition writes cannot reactivate an adjourned floor.
    return old;
  end if;
  if new.status = 'adjourned' then
    new.adjourned_at := coalesce(new.adjourned_at, clock_timestamp());
    new.timer_status := 'paused';
    new.recess_end_time := null;
  end if;
  active_id := case when new.status = 'in_session' then new.active_bill_id else null end;
  last_index := jsonb_array_length(intervals) - 1;
  if last_index >= 0 and intervals->last_index->>'ended_at' is null then
    if intervals->last_index->>'bill_id' = active_id::text then
      new.floor_intervals := intervals;
      return new;
    end if;
    intervals := jsonb_set(intervals, array[last_index::text, 'ended_at'], to_jsonb(transition_at));
  end if;
  if active_id is not null then
    intervals := intervals || jsonb_build_array(jsonb_build_object('bill_id', active_id, 'started_at', transition_at, 'ended_at', null));
  end if;
  new.floor_intervals := intervals;
  return new;
end;
$$;

drop trigger if exists track_session_floor on public.rooms;
create trigger track_session_floor before update on public.rooms
  for each row execute function public.track_session_floor();

-- Prevent stale clients from changing tallies, legislation, or the ledger after closing.
create or replace function public.require_open_session()
returns trigger language plpgsql set search_path = public as $$
declare
  target_room uuid;
  current_status text;
begin
  if tg_op = 'DELETE' then target_room := old.room_id; else target_room := new.room_id; end if;
  select status into current_status from public.rooms where id = target_room for update;
  if current_status = 'adjourned' then raise exception 'Reopen the session before changing floor activity.'; end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;

drop trigger if exists require_open_session on public.representatives;
create trigger require_open_session before insert or update or delete on public.representatives
  for each row execute function public.require_open_session();
drop trigger if exists require_open_session on public.bills;
create trigger require_open_session before insert or update or delete on public.bills
  for each row execute function public.require_open_session();
drop trigger if exists require_open_session on public.round_events;
create trigger require_open_session before insert or update or delete on public.round_events
  for each row execute function public.require_open_session();

-- One transaction commits the motion, timestamp, frozen timer and final status.
-- The client-generated event ID makes retries safe, including a lost HTTP response.
create or replace function public.adjourn_session(p_room_id uuid, p_event_id uuid, p_adjourned_at timestamptz, p_description text)
returns public.rooms language plpgsql set search_path = public as $$
declare
  chamber public.rooms;
  remaining integer;
begin
  select * into strict chamber from public.rooms where id = p_room_id for update;
  if exists(select 1 from public.round_events where id = p_event_id and room_id = p_room_id) or chamber.status = 'adjourned' then
    return chamber;
  end if;
  if p_adjourned_at is null then raise exception 'Adjournment timestamp is required'; end if;
  remaining := coalesce(chamber.timer_remaining_seconds, 190);
  if chamber.timer_status = 'running' and chamber.timer_updated_at is not null then
    remaining := remaining - greatest(0, floor(extract(epoch from (p_adjourned_at - chamber.timer_updated_at)))::integer);
  end if;
  insert into public.round_events(id, room_id, representative_id, bill_id, event_type, sequence_number, legislation, created_at)
    values(p_event_id, p_room_id, null, chamber.active_bill_id, 'motion_vote', 0, p_description, p_adjourned_at);
  update public.rooms set status = 'adjourned', adjourned_at = p_adjourned_at,
    timer_status = 'paused', timer_remaining_seconds = remaining, timer_updated_at = p_adjourned_at, recess_end_time = null
    where id = p_room_id returning * into chamber;
  return chamber;
end;
$$;

create or replace function public.reopen_session(p_room_id uuid)
returns public.rooms language plpgsql set search_path = public as $$
declare chamber public.rooms;
begin
  select * into strict chamber from public.rooms where id = p_room_id for update;
  if chamber.status <> 'adjourned' then return chamber; end if;
  perform set_config('betterpo.reopening', 'true', true);
  update public.rooms set status = 'in_session', adjourned_at = null,
    timer_status = 'paused', timer_updated_at = clock_timestamp(), recess_end_time = null
    where id = p_room_id returning * into chamber;
  insert into public.round_events(room_id, representative_id, bill_id, event_type, sequence_number, legislation)
    values(p_room_id, null, chamber.active_bill_id, 'motion_vote', 0, 'Session reopened by the presiding officer');
  return chamber;
end;
$$;

grant execute on function public.adjourn_session(uuid, uuid, timestamptz, text) to anon, authenticated;
grant execute on function public.reopen_session(uuid) to anon, authenticated;

commit;
