-- Audit sécurité 2026-11-29 (lot 3) — À APPLIQUER APRÈS LE DÉPLOIEMENT du code qui lit les
-- colonnes brûlantes par `hike_sessions_participant` (commit « fix(security): lot 2 »).
-- Appliquée avant, l'ancien code en prod (lecture sur la table) échouerait en 42501.
--
-- Rejoue l'intention de 20261111101000_carnet_public_trace_scope, perdue en prod (dérive de
-- grants constatée le 29 nov. : authenticated relisait positions_geojson, positions_timed,
-- poi_events, narratives, notes sur la table). Le droit est accordé colonne par colonne :
-- toutes les colonnes actuelles SAUF les cinq brûlantes (la liste de 2026-11-11 datait
-- d'avant variant_id, activity_session_id, route_workspace_id, route_revision_id,
-- kit_snapshot, rpe, waypoints_json, sport, club_event_id).
revoke select on public.hike_sessions from anon, authenticated;
grant select (
  id, user_id, route_id, carnet_id, started_at, ended_at, distance_km, duration_seconds,
  elevation_gain_m, created_at, kit_id, processing_status, processor_version, processed_at,
  track_quality, visibility, updated_at, processing_started_at, processing_attempts,
  last_processing_error, next_retry_at, correlation_id, trip_id, title, max_altitude_m,
  weather, variant_id, activity_session_id, route_workspace_id, route_revision_id,
  kit_snapshot, rpe, waypoints_json, sport, club_event_id
) on public.hike_sessions to authenticated;
