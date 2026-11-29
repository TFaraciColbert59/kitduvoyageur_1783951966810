-- Audit sécurité 2026-11-29 (lot 2) — rétrocompatible, appliqué immédiatement.
--
-- 1. hike_sessions_participant : la vue couvre désormais TOUTES les colonnes de la table
--    (ajout en fin de liste : variant_id, activity_session_id, rpe, waypoints_json, sport,
--    club_event_id). Le code lit les colonnes brûlantes uniquement par cette vue (garde-fou
--    tests/security/hike-sessions-raw-access.spec.ts), y compris l'export RGPD art. 20.
--    Même filtre qu'avant (propriétaire, participant de la sortie ou du carnet).
create or replace view public.hike_sessions_participant
with (security_invoker = false) as
select
  hs.id, hs.user_id, hs.route_id, hs.carnet_id, hs.started_at, hs.ended_at, hs.distance_km,
  hs.duration_seconds, hs.elevation_gain_m, hs.positions_geojson, hs.poi_events, hs.narratives,
  hs.created_at, hs.kit_id, hs.processing_status, hs.processor_version, hs.processed_at,
  hs.track_quality, hs.visibility, hs.updated_at, hs.positions_timed, hs.processing_started_at,
  hs.processing_attempts, hs.last_processing_error, hs.next_retry_at, hs.correlation_id,
  hs.trip_id, hs.title, hs.max_altitude_m, hs.weather, hs.notes, hs.route_workspace_id,
  hs.route_revision_id, hs.kit_snapshot,
  hs.variant_id, hs.activity_session_id, hs.rpe, hs.waypoints_json, hs.sport, hs.club_event_id
from public.hike_sessions hs
where hs.user_id = (select auth.uid())
   or (hs.carnet_id is not null and public.is_carnet_participant(hs.carnet_id))
   or exists (
     select 1 from public.hike_session_participants p
     where p.session_id = hs.id and p.user_id = (select auth.uid())
   );

revoke all on public.hike_sessions_participant from public, anon, authenticated;
grant select on public.hike_sessions_participant to authenticated;

-- 2. Fonctions déclencheurs SECURITY DEFINER : exécutables via /rest/v1/rpc par anon et
--    authenticated (droit EXECUTE par défaut de PUBLIC). Un déclencheur n'a pas besoin de ce
--    droit pour se déclencher (vérifié seulement à CREATE TRIGGER) : on le retire.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.prosecdef and p.prorettype = 'trigger'::regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.sig);
  end loop;
end $$;

-- 3. search_path figé (lint function_search_path_mutable) : une fonction sans search_path fixe
--    peut résoudre un objet piégé placé dans un schéma prioritaire.
do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('club_role_rank', 'trg_sync_materiel_kits_aliases', 'sync_public_events_to_club_events')
      and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  loop
    execute format('alter function %s set search_path = public, pg_temp', f.sig);
  end loop;
end $$;
