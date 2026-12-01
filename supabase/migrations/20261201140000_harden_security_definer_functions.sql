-- Hardening SECURITY DEFINER functions (plan 2.4):
-- 1. Lock search_path on public.sync_public_events_to_club_events().
-- 2. Explicitly REVOKE EXECUTE FROM PUBLIC (and non-caller roles) on all
--    SECURITY DEFINER functions created or redefined after 2026-10-20,
--    preserving only the minimum required GRANT EXECUTE per caller contract.

ALTER FUNCTION public.sync_public_events_to_club_events()
  SET search_path = public, pg_temp;

-- Trigger functions: never directly callable via PostgREST RPC
REVOKE ALL ON FUNCTION public.sync_public_events_to_club_events() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_club_member_privileged_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_member_permission_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_capability_override_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_role_policy_change() FROM PUBLIC, anon, authenticated;

-- Public & authenticated read-only spatial helpers (20261106_explorer_v2_security.sql)
REVOKE ALL ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.explorer_place(double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_place(double precision, double precision) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) TO anon, authenticated;

-- RLS predicate helper used on public-facing carnet policies (e.g. carnet_live_positions_select
-- in 20261108100004_carnet_v2_lot_d_nights_verdicts_live.sql applies to PUBLIC including anon;
-- returns false when auth.uid() is null).
REVOKE ALL ON FUNCTION public.is_carnet_participant(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_carnet_participant(uuid) TO authenticated, anon;

-- Authenticated-only RPCs
REVOKE ALL ON FUNCTION public.lkdv_redeem_club_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lkdv_redeem_club_invite(text) TO authenticated;

REVOKE ALL ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) TO authenticated;

REVOKE ALL ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) TO authenticated;

-- Private-schema helpers invoked directly by public SECURITY INVOKER wrappers
-- (public.confirmed_trip_overview, public.set_event_trip, public.cancel_club_event,
-- public.read_trip_step_execution), which require EXECUTE for authenticated callers.
REVOKE ALL ON FUNCTION trip_private.confirmed_trip_overview(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION trip_private.confirmed_trip_overview(text) TO authenticated;

REVOKE ALL ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION club_private.cancel_club_event(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION club_private.cancel_club_event(uuid) TO authenticated;

REVOKE ALL ON FUNCTION trip_private.read_trip_step_execution(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION trip_private.read_trip_step_execution(uuid) TO authenticated;
