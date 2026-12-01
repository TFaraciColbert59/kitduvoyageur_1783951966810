-- =============================================================================
-- Migration: 20261201193000_perf_phase0_rls_initplan_and_hot_fk_indexes.sql
-- Phase 0 Task 0.5 — Instagram-Grade Performance & DB Hardening
--
-- 1. Rewrites all 46 Supabase `auth_rls_initplan` RLS policies to wrap
--    `auth.uid()`, `auth.role()`, and `auth.jwt()` in `(select ...)` so
--    Postgres evaluates them ONCE per query instead of ONCE per scanned row.
--    100% semantically identical; guarded by pg_policies lookup.
-- 2. Adds missing covering B-tree indexes on 25 hot user-facing foreign keys
--    (carnets, clubs, adventures) guarded by to_regclass checks.
-- =============================================================================

DO $$
DECLARE
  rec record;
  v_qual text;
  v_check text;
  v_sql text;
  target_pairs text[][] := ARRAY[
    ARRAY['clubs', 'clubs_g02_moderator_update'],
    ARRAY['club_members', 'club_members_g02_moderator_delete'],
    ARRAY['club_members', 'club_members_g02_moderator_insert'],
    ARRAY['club_members', 'club_members_g02_moderator_update'],
    ARRAY['club_join_requests', 'club_join_requests_select'],
    ARRAY['trip_live_positions', 'trip_live_positions_own_read'],
    ARRAY['trip_safety_contacts', 'trip_safety_contacts_owner_all'],
    ARRAY['hub_field_reports', 'hub_field_reports_insert'],
    ARRAY['hub_field_reports', 'hub_field_reports_read'],
    ARRAY['hub_field_report_confirmations', 'hub_field_report_confirmations_read'],
    ARRAY['club_collections', 'club_collections_insert'],
    ARRAY['club_collections', 'club_collections_read'],
    ARRAY['club_collection_routes', 'club_collection_routes_insert'],
    ARRAY['club_collection_routes', 'club_collection_routes_read'],
    ARRAY['club_highlights', 'club_highlights_insert'],
    ARRAY['club_highlights', 'club_highlights_read'],
    ARRAY['club_highlight_votes', 'club_highlight_votes_write'],
    ARRAY['club_gear_items', 'club_gear_items_insert'],
    ARRAY['club_gear_items', 'club_gear_items_read'],
    ARRAY['club_gear_items', 'club_gear_items_update'],
    ARRAY['club_gear_loans', 'club_gear_loans_insert'],
    ARRAY['club_gear_loans', 'club_gear_loans_read'],
    ARRAY['club_gear_loans', 'club_gear_loans_update'],
    ARRAY['club_standard_kits', 'club_standard_kits_insert'],
    ARRAY['club_standard_kits', 'club_standard_kits_read'],
    ARRAY['club_member_capability_overrides', 'club_member_cap_overrides_read'],
    ARRAY['club_member_capability_overrides', 'club_member_cap_overrides_write'],
    ARRAY['club_permission_audit', 'club_permission_audit_read'],
    ARRAY['club_role_capability_policies', 'club_role_cap_policies_read'],
    ARRAY['club_event_volunteer_shifts', 'club_volunteer_shifts_read'],
    ARRAY['club_event_volunteer_shifts', 'club_volunteer_shifts_write'],
    ARRAY['club_event_volunteer_assignments', 'club_volunteer_assignments_read'],
    ARRAY['club_event_volunteer_assignments', 'club_volunteer_assignments_write'],
    ARRAY['club_budget_entries', 'club_budget_entries_delete'],
    ARRAY['club_budget_entries', 'club_budget_entries_insert'],
    ARRAY['club_budget_entries', 'club_budget_entries_read'],
    ARRAY['club_budget_entries', 'club_budget_entries_update'],
    ARRAY['club_event_transports', 'club_event_transports_delete'],
    ARRAY['club_event_transports', 'club_event_transports_insert'],
    ARRAY['club_event_transports', 'club_event_transports_select'],
    ARRAY['club_event_transports', 'club_event_transports_update'],
    ARRAY['club_event_transport_bookings', 'club_event_transport_bookings_select'],
    ARRAY['club_event_transport_bookings', 'club_event_transport_bookings_write'],
    ARRAY['user_sport_capabilities', 'user_sport_capabilities_owner_all'],
    ARRAY['user_locomotion_assets', 'user_locomotion_assets_owner_all'],
    ARRAY['user_wellness_snapshots', 'user_wellness_snapshots_owner_all']
  ];
  idx int;
BEGIN
  FOR idx IN 1 .. array_length(target_pairs, 1) LOOP
    SELECT tablename, policyname, qual, with_check
    INTO rec
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = target_pairs[idx][1]
      AND policyname = target_pairs[idx][2];

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    v_qual := rec.qual;
    v_check := rec.with_check;

    IF v_qual IS NOT NULL THEN
      -- Protect already-wrapped scalar subqueries before wrapping bare calls
      v_qual := regexp_replace(v_qual, '\(\s*SELECT\s+auth\.uid\(\)(\s+AS\s+uid)?\s*\)', '__INITPLAN_UID__', 'gi');
      v_qual := regexp_replace(v_qual, '\(\s*SELECT\s+auth\.role\(\)(\s+AS\s+role)?\s*\)', '__INITPLAN_ROLE__', 'gi');
      v_qual := regexp_replace(v_qual, '\(\s*SELECT\s+auth\.jwt\(\)(\s+AS\s+jwt)?\s*\)', '__INITPLAN_JWT__', 'gi');
      v_qual := regexp_replace(v_qual, 'auth\.uid\(\)', '(select auth.uid())', 'g');
      v_qual := regexp_replace(v_qual, 'auth\.role\(\)', '(select auth.role())', 'g');
      v_qual := regexp_replace(v_qual, 'auth\.jwt\(\)', '(select auth.jwt())', 'g');
      v_qual := replace(v_qual, '__INITPLAN_UID__', '(select auth.uid())');
      v_qual := replace(v_qual, '__INITPLAN_ROLE__', '(select auth.role())');
      v_qual := replace(v_qual, '__INITPLAN_JWT__', '(select auth.jwt())');
    END IF;

    IF v_check IS NOT NULL THEN
      v_check := regexp_replace(v_check, '\(\s*SELECT\s+auth\.uid\(\)(\s+AS\s+uid)?\s*\)', '__INITPLAN_UID__', 'gi');
      v_check := regexp_replace(v_check, '\(\s*SELECT\s+auth\.role\(\)(\s+AS\s+role)?\s*\)', '__INITPLAN_ROLE__', 'gi');
      v_check := regexp_replace(v_check, '\(\s*SELECT\s+auth\.jwt\(\)(\s+AS\s+jwt)?\s*\)', '__INITPLAN_JWT__', 'gi');
      v_check := regexp_replace(v_check, 'auth\.uid\(\)', '(select auth.uid())', 'g');
      v_check := regexp_replace(v_check, 'auth\.role\(\)', '(select auth.role())', 'g');
      v_check := regexp_replace(v_check, 'auth\.jwt\(\)', '(select auth.jwt())', 'g');
      v_check := replace(v_check, '__INITPLAN_UID__', '(select auth.uid())');
      v_check := replace(v_check, '__INITPLAN_ROLE__', '(select auth.role())');
      v_check := replace(v_check, '__INITPLAN_JWT__', '(select auth.jwt())');
    END IF;

    v_sql := format('ALTER POLICY %I ON public.%I', rec.policyname, rec.tablename);
    IF v_qual IS NOT NULL THEN
      v_sql := v_sql || ' USING (' || v_qual || ')';
    END IF;
    IF v_check IS NOT NULL THEN
      v_sql := v_sql || ' WITH CHECK (' || v_check || ')';
    END IF;

    EXECUTE v_sql;
  END LOOP;
END $$;

-- =============================================================================
-- 2. Covering B-tree indexes on 25 hot unindexed foreign keys
-- =============================================================================
DO $$
DECLARE
  idx_specs text[][] := ARRAY[
    ARRAY['idx_carnet_comments_author_id', 'carnet_comments', 'author_id'],
    ARRAY['idx_carnet_favorites_user_id', 'carnet_favorites', 'user_id'],
    ARRAY['idx_carnet_live_positions_user_id', 'carnet_live_positions', 'user_id'],
    ARRAY['idx_carnet_media_carnet_id', 'carnet_media', 'carnet_id'],
    ARRAY['idx_club_activity_matches_user_id', 'club_activity_matches', 'user_id'],
    ARRAY['idx_club_budget_entries_club_id', 'club_budget_entries', 'club_id'],
    ARRAY['idx_club_challenge_progress_user_id', 'club_challenge_progress', 'user_id'],
    ARRAY['idx_club_channel_messages_club_id', 'club_channel_messages', 'club_id'],
    ARRAY['idx_club_channel_messages_author_id', 'club_channel_messages', 'author_id'],
    ARRAY['idx_club_collections_club_id', 'club_collections', 'club_id'],
    ARRAY['idx_club_collection_routes_club_id', 'club_collection_routes', 'club_id'],
    ARRAY['idx_club_collection_routes_collection_id', 'club_collection_routes', 'collection_id'],
    ARRAY['idx_club_event_attendance_user_id', 'club_event_attendance', 'user_id'],
    ARRAY['idx_club_event_participants_user_id', 'club_event_participants', 'user_id'],
    ARRAY['idx_club_event_route_sync_user_id', 'club_event_route_sync', 'user_id'],
    ARRAY['idx_club_event_transport_bookings_user_id', 'club_event_transport_bookings', 'user_id'],
    ARRAY['idx_club_event_transports_organizer_id', 'club_event_transports', 'organizer_id'],
    ARRAY['idx_club_event_volunteer_assignments_club_id', 'club_event_volunteer_assignments', 'club_id'],
    ARRAY['idx_club_event_volunteer_assignments_user_id', 'club_event_volunteer_assignments', 'user_id'],
    ARRAY['idx_club_event_volunteer_shifts_club_id', 'club_event_volunteer_shifts', 'club_id'],
    ARRAY['idx_adventure_gen_requests_plan_id', 'adventure_generation_requests', 'plan_id'],
    ARRAY['idx_adventure_plan_decisions_decided_by', 'adventure_plan_decisions', 'decided_by'],
    ARRAY['idx_adventure_plan_route_sel_route_id', 'adventure_plan_route_selections', 'route_id'],
    ARRAY['idx_adventure_plan_route_sel_selected_by', 'adventure_plan_route_selections', 'selected_by'],
    ARRAY['idx_adventure_shadow_runs_user_id', 'adventure_shadow_runs', 'user_id']
  ];
  i int;
BEGIN
  FOR i IN 1 .. array_length(idx_specs, 1) LOOP
    IF to_regclass('public.' || idx_specs[i][2]) IS NOT NULL THEN
      EXECUTE format(
        'CREATE INDEX IF NOT EXISTS %I ON public.%I (%I)',
        idx_specs[i][1],
        idx_specs[i][2],
        idx_specs[i][3]
      );
    END IF;
  END LOOP;
END $$;
