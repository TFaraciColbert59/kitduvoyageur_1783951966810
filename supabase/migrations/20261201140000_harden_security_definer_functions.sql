-- Hardening SECURITY DEFINER functions (plan 2.4):
-- 1. Lock search_path on public.sync_public_events_to_club_events().
-- 2. Explicitly REVOKE EXECUTE FROM PUBLIC on all SECURITY DEFINER functions
--    created or redefined after 2026-10-20 and preserve least-privilege GRANTs.

ALTER FUNCTION public.sync_public_events_to_club_events()
  SET search_path = public, pg_temp;

-- Trigger functions: never directly callable via PostgREST RPC
REVOKE ALL ON FUNCTION public.sync_public_events_to_club_events() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_club_member_privileged_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_member_permission_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_capability_override_change() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.log_club_role_policy_change() FROM PUBLIC, anon, authenticated;

-- Public & authenticated read-only spatial / carnet helpers
REVOKE ALL ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_pois(double precision, double precision, double precision, double precision, text[], integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.explorer_place(double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_place(double precision, double precision) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.explorer_routes(double precision, double precision, double precision, double precision, integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.is_carnet_participant(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_carnet_participant(uuid) TO authenticated, anon;

-- Authenticated-only RPC and private schema helpers
REVOKE ALL ON FUNCTION public.lkdv_redeem_club_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lkdv_redeem_club_invite(text) TO authenticated;

REVOKE ALL ON FUNCTION trip_private.confirmed_trip_overview(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION trip_private.confirmed_trip_overview(text) TO authenticated;

REVOKE ALL ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION trip_private.set_event_trip(text, uuid, uuid) TO authenticated;

REVOKE ALL ON FUNCTION club_private.cancel_club_event(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION club_private.cancel_club_event(uuid) TO authenticated;

REVOKE ALL ON FUNCTION trip_private.read_trip_step_execution(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION trip_private.read_trip_step_execution(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.club_gear_request_loan(uuid, uuid, integer, uuid, date, date, text) TO authenticated;

REVOKE ALL ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.club_gear_transition_loan(uuid, uuid, text, text, text, text) TO authenticated;
