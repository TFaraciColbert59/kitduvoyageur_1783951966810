-- Audit sécurité 2026-11-29 (lot 5) — fonctions SECURITY DEFINER : droits explicites.
--
-- Règle 2.4 (tests/ops/securityDefinerReview.spec.ts) : toute fonction SECURITY DEFINER créée
-- après le 20 oct. retire EXECUTE à PUBLIC (que PostgreSQL accorde par défaut), puis n'accorde
-- que le rôle voulu. 17 fonctions y échappaient. État prod relevé le 29 nov. avant écriture :
-- seules club_gear_request_loan / club_gear_transition_loan restaient exécutables par PUBLIC
-- (donc par anon) ; elles refusent un appel sans session, mais ce droit n'a pas lieu d'être.
-- Les autres gardent exactement leurs rôles actuels (aucun changement de comportement) ; les
-- déclencheurs n'ont besoin d'aucun rôle (droit vérifié seulement à CREATE TRIGGER).
-- Chaque instruction est conditionnelle : certaines fonctions (trip_private, club_private,
-- journaux de club) viennent de migrations du dépôt pas encore appliquées en prod.
do $$
begin
  if to_regprocedure('public.explorer_place(double precision, double precision)') is not null then
    revoke all on function public.explorer_place(double precision, double precision) from public, anon, authenticated;
    grant execute on function public.explorer_place(double precision, double precision) to anon, authenticated;
    grant execute on function public.explorer_place(double precision, double precision) to service_role;
  end if;
  if to_regprocedure('public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer)') is not null then
    revoke all on function public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) from public, anon, authenticated;
    grant execute on function public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) to anon, authenticated;
    grant execute on function public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) to service_role;
  end if;
  if to_regprocedure('public.explorer_routes(double precision, double precision, double precision, double precision, integer)') is not null then
    revoke all on function public.explorer_routes(double precision, double precision, double precision, double precision, integer) from public, anon, authenticated;
    grant execute on function public.explorer_routes(double precision, double precision, double precision, double precision, integer) to anon, authenticated;
    grant execute on function public.explorer_routes(double precision, double precision, double precision, double precision, integer) to service_role;
  end if;
  if to_regprocedure('public.is_carnet_participant(uuid)') is not null then
    revoke all on function public.is_carnet_participant(uuid) from public, anon, authenticated;
    grant execute on function public.is_carnet_participant(uuid) to anon, authenticated;
    grant execute on function public.is_carnet_participant(uuid) to service_role;
  end if;
  if to_regprocedure('public.outing_session_metric_visible(uuid, uuid, text)') is not null then
    revoke all on function public.outing_session_metric_visible(uuid, uuid, text) from public, anon, authenticated;
    grant execute on function public.outing_session_metric_visible(uuid, uuid, text) to anon, authenticated;
    grant execute on function public.outing_session_metric_visible(uuid, uuid, text) to service_role;
  end if;
  if to_regprocedure('public.lkdv_redeem_club_invite(text)') is not null then
    revoke all on function public.lkdv_redeem_club_invite(text) from public, anon, authenticated;
    grant execute on function public.lkdv_redeem_club_invite(text) to authenticated;
    grant execute on function public.lkdv_redeem_club_invite(text) to service_role;
  end if;
  if to_regprocedure('public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text)') is not null then
    revoke all on function public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) from public, anon, authenticated;
    grant execute on function public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) to authenticated;
    grant execute on function public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) to service_role;
  end if;
  if to_regprocedure('public.club_gear_transition_loan(uuid, uuid, text, text, text, text)') is not null then
    revoke all on function public.club_gear_transition_loan(uuid, uuid, text, text, text, text) from public, anon, authenticated;
    grant execute on function public.club_gear_transition_loan(uuid, uuid, text, text, text, text) to authenticated;
    grant execute on function public.club_gear_transition_loan(uuid, uuid, text, text, text, text) to service_role;
  end if;
  if to_regprocedure('trip_private.read_trip_step_execution(uuid)') is not null then
    revoke all on function trip_private.read_trip_step_execution(uuid) from public, anon, authenticated;
    grant execute on function trip_private.read_trip_step_execution(uuid) to authenticated;
    grant execute on function trip_private.read_trip_step_execution(uuid) to service_role;
  end if;
  if to_regprocedure('trip_private.confirmed_trip_overview(text)') is not null then
    revoke all on function trip_private.confirmed_trip_overview(text) from public, anon, authenticated;
    grant execute on function trip_private.confirmed_trip_overview(text) to authenticated;
    grant execute on function trip_private.confirmed_trip_overview(text) to service_role;
  end if;
  if to_regprocedure('trip_private.set_event_trip(text, uuid, uuid)') is not null then
    revoke all on function trip_private.set_event_trip(text, uuid, uuid) from public, anon, authenticated;
    grant execute on function trip_private.set_event_trip(text, uuid, uuid) to authenticated;
    grant execute on function trip_private.set_event_trip(text, uuid, uuid) to service_role;
  end if;
  if to_regprocedure('club_private.cancel_club_event(uuid)') is not null then
    revoke all on function club_private.cancel_club_event(uuid) from public, anon, authenticated;
    grant execute on function club_private.cancel_club_event(uuid) to authenticated;
    grant execute on function club_private.cancel_club_event(uuid) to service_role;
  end if;
  if to_regprocedure('public.guard_club_member_privileged_columns()') is not null then
    revoke all on function public.guard_club_member_privileged_columns() from public, anon, authenticated;
    grant execute on function public.guard_club_member_privileged_columns() to service_role;
  end if;
  if to_regprocedure('public.log_club_member_permission_change()') is not null then
    revoke all on function public.log_club_member_permission_change() from public, anon, authenticated;
    grant execute on function public.log_club_member_permission_change() to service_role;
  end if;
  if to_regprocedure('public.log_club_capability_override_change()') is not null then
    revoke all on function public.log_club_capability_override_change() from public, anon, authenticated;
    grant execute on function public.log_club_capability_override_change() to service_role;
  end if;
  if to_regprocedure('public.log_club_role_policy_change()') is not null then
    revoke all on function public.log_club_role_policy_change() from public, anon, authenticated;
    grant execute on function public.log_club_role_policy_change() to service_role;
  end if;
  if to_regprocedure('public.sync_public_events_to_club_events()') is not null then
    revoke all on function public.sync_public_events_to_club_events() from public, anon, authenticated;
    grant execute on function public.sync_public_events_to_club_events() to service_role;
    alter function public.sync_public_events_to_club_events() set search_path = public, pg_temp;
  end if;
end;
$$;
