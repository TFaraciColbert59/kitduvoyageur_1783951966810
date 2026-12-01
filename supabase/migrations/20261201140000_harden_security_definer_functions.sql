-- Hardening SECURITY DEFINER functions (plan 2.4):
-- 1. Lock search_path on public.sync_public_events_to_club_events().
-- 2. Explicitly REVOKE EXECUTE FROM PUBLIC (and non-caller roles) on all
--    SECURITY DEFINER functions created or redefined after 2026-10-20,
--    preserving only the minimum required GRANT EXECUTE per caller contract.
-- Guarded with to_regprocedure(...) + EXECUTE so the migration is safely
-- idempotent even when optional schemas/functions are not yet deployed.

DO $$
BEGIN
  IF to_regprocedure('public.sync_public_events_to_club_events()') IS NOT NULL THEN
    EXECUTE 'ALTER FUNCTION public.sync_public_events_to_club_events() SET search_path = public, pg_temp';
    EXECUTE 'REVOKE ALL ON FUNCTION public.sync_public_events_to_club_events() FROM PUBLIC, anon, authenticated';
  END IF;

  -- Trigger functions: never directly callable via PostgREST RPC
  IF to_regprocedure('public.guard_club_member_privileged_columns()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.guard_club_member_privileged_columns() FROM PUBLIC, anon, authenticated';
  END IF;

  IF to_regprocedure('public.log_club_member_permission_change()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.log_club_member_permission_change() FROM PUBLIC, anon, authenticated';
  END IF;

  IF to_regprocedure('public.log_club_capability_override_change()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.log_club_capability_override_change() FROM PUBLIC, anon, authenticated';
  END IF;

  IF to_regprocedure('public.log_club_role_policy_change()') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.log_club_role_policy_change() FROM PUBLIC, anon, authenticated';
  END IF;

  -- Public & authenticated read-only spatial helpers (20261106_explorer_v2_security.sql)
  IF to_regprocedure('public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) FROM PUBLIC';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) TO anon, authenticated';
  END IF;

  IF to_regprocedure('public.explorer_place(double precision, double precision)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.explorer_place(double precision, double precision) FROM PUBLIC';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.explorer_place(double precision, double precision) TO anon, authenticated';
  END IF;

  IF to_regprocedure('public.explorer_routes(double precision, double precision, double precision, double precision, integer)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) FROM PUBLIC';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) TO anon, authenticated';
  END IF;

  -- RLS predicate helper used on public-facing carnet policies
  IF to_regprocedure('public.is_carnet_participant(uuid)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.is_carnet_participant(uuid) FROM PUBLIC';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.is_carnet_participant(uuid) TO authenticated, anon';
  END IF;

  -- Authenticated-only RPCs
  IF to_regprocedure('public.lkdv_redeem_club_invite(text)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.lkdv_redeem_club_invite(text) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.lkdv_redeem_club_invite(text) TO authenticated';
  END IF;

  IF to_regprocedure('public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) TO authenticated';
  END IF;

  IF to_regprocedure('public.club_gear_transition_loan(uuid, uuid, text, text, text, text)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) TO authenticated';
  END IF;

  -- Private-schema helpers invoked directly by public SECURITY INVOKER wrappers
  IF to_regnamespace('trip_private') IS NOT NULL AND to_regprocedure('trip_private.confirmed_trip_overview(text)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION trip_private.confirmed_trip_overview(text) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION trip_private.confirmed_trip_overview(text) TO authenticated';
  END IF;

  IF to_regnamespace('trip_private') IS NOT NULL AND to_regprocedure('trip_private.set_event_trip(text, uuid, uuid)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) TO authenticated';
  END IF;

  IF to_regnamespace('club_private') IS NOT NULL AND to_regprocedure('club_private.cancel_club_event(uuid)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION club_private.cancel_club_event(uuid) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION club_private.cancel_club_event(uuid) TO authenticated';
  END IF;

  IF to_regnamespace('trip_private') IS NOT NULL AND to_regprocedure('trip_private.read_trip_step_execution(uuid)') IS NOT NULL THEN
    EXECUTE 'REVOKE ALL ON FUNCTION trip_private.read_trip_step_execution(uuid) FROM PUBLIC, anon';
    EXECUTE 'GRANT EXECUTE ON FUNCTION trip_private.read_trip_step_execution(uuid) TO authenticated';
  END IF;
END $$;
