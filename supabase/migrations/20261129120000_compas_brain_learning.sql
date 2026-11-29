-- Compas Brain V6 : Auto-apprentissage en ligne (Kalman 1D + LinUCB + Bradley-Terry) & snapshots vérifiés
-- Politique LKDV : RLS strict, ON DELETE RESTRICT/SET NULL (aucun DROP CASCADE).

CREATE TABLE IF NOT EXISTS public.compas_user_learning_state (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  solver_version text NOT NULL DEFAULT 'brain-v6.1',
  pace_up_factor double precision NOT NULL DEFAULT 1.00 CHECK (pace_up_factor BETWEEN 0.60 AND 1.65),
  pace_up_var double precision NOT NULL DEFAULT 0.04,
  pace_down_factor double precision NOT NULL DEFAULT 1.00 CHECK (pace_down_factor BETWEEN 0.60 AND 1.65),
  pace_down_var double precision NOT NULL DEFAULT 0.04,
  pack_sensitivity double precision NOT NULL DEFAULT 1.00 CHECK (pack_sensitivity BETWEEN 0.70 AND 1.50),
  calibration_sessions_count integer NOT NULL DEFAULT 0 CHECK (calibration_sessions_count >= 0),
  linucb_a_inv jsonb NOT NULL DEFAULT '[]'::jsonb,
  linucb_b jsonb NOT NULL DEFAULT '[]'::jsonb,
  linucb_updates_count integer NOT NULL DEFAULT 0 CHECK (linucb_updates_count >= 0),
  recent_eta_mae_ratio double precision NOT NULL DEFAULT 0.08,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.compas_feedback_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  trip_id uuid REFERENCES public.trips(id) ON DELETE SET NULL,
  hike_session_id uuid REFERENCES public.hike_sessions(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN (
    'step_completed', 'step_edited', 'step_skipped', 'plan_b_triggered',
    'booking_confirmed', 'carnet_rated', 'telemetry_calibrated', 'gear_incident', 'variant_chosen'
  )),
  context_vector double precision[] NOT NULL CHECK (array_length(context_vector, 1) = 16),
  reward double precision NOT NULL CHECK (reward BETWEEN -1.0 AND 1.0),
  predicted_duration_sec integer,
  observed_duration_sec integer,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.compas_plan_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL REFERENCES public.trips(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  solver_version text NOT NULL,
  lifecycle_state text NOT NULL CHECK (lifecycle_state IN (
    'DRAFT', 'VERIFIED', 'ABSTAINED', 'LOCKED_PRE_TRIP', 'ACTIVE_FIELD', 'REPLANNING', 'COMPLETED', 'ABORTED'
  )),
  invariants_passed boolean NOT NULL,
  invariant_report jsonb NOT NULL,
  copilot_mode text NOT NULL CHECK (copilot_mode IN ('opencode_go', 'deterministic_fallback')),
  plan_payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_compas_feedback_events_user_created
  ON public.compas_feedback_events (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_compas_plan_snapshots_trip_created
  ON public.compas_plan_snapshots (trip_id, created_at DESC);

ALTER TABLE public.compas_user_learning_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compas_feedback_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compas_plan_snapshots ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'compas_user_learning_state' AND policyname = 'learning_state_owner_all'
  ) THEN
    CREATE POLICY "learning_state_owner_all" ON public.compas_user_learning_state
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'compas_feedback_events' AND policyname = 'feedback_events_owner_all'
  ) THEN
    CREATE POLICY "feedback_events_owner_all" ON public.compas_feedback_events
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'compas_plan_snapshots' AND policyname = 'plan_snapshots_owner_all'
  ) THEN
    CREATE POLICY "plan_snapshots_owner_all" ON public.compas_plan_snapshots
      FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
  END IF;
END $$;
