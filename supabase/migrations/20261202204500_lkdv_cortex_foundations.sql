-- ==============================================================================
-- LKDV Cortex & 13 Agents Auto-Distillants — Fondation SQL (Chantier 1)
-- Tables : cortex_explorer_twins, cortex_system0_capsules,
--          cortex_geo_cells_cache, cortex_proactive_proposals
-- Politique LKDV : RLS stricte (select auth.uid()), migration 100 % additive,
--                  ON DELETE CASCADE sur tables utilisateur (RGPD Art. 17 A14-v4),
--                  ZERO donnée médicale/santé Art. 9 dans cortex_explorer_twins.
-- ==============================================================================

-- 1. Jumeau Numérique unifié (< 8 Ko, double-vue localMetrics / aiCleanMetrics hors Strava)
CREATE TABLE IF NOT EXISTS public.cortex_explorer_twins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  twin_version integer NOT NULL DEFAULT 1 CHECK (twin_version >= 1),
  twin_payload jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (octet_length(twin_payload::text) <= 8192),
  etag text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.cortex_explorer_twins IS
  'Jumeau Numérique unifié (< 8 Ko) par membre. Aucune donnée de santé RGPD Art. 9. '
  'Double-vue localMetrics (toutes sources) et aiCleanMetrics (strictement hors Strava).';

-- 2. Coffre d''Intérêts Composés : Capsules Système 2 -> Système 0 (100 % public, zéro PII)
CREATE TABLE IF NOT EXISTS public.cortex_system0_capsules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id text NOT NULL,
  capsule_kind text NOT NULL CHECK (
    capsule_kind IN (
      'intent_pattern',
      'budget_matrix',
      'gear_recipe',
      'activity_gem_pack',
      'moderation_filter',
      'weather_micro_rule',
      'regulation_brief',
      'route_corridor_template'
    )
  ),
  scope_key text NOT NULL UNIQUE,
  trust_tier text NOT NULL DEFAULT 'probation' CHECK (
    trust_tier IN ('probation', 'verified', 'gold_offline', 'deprecated')
  ),
  alpha double precision NOT NULL DEFAULT 2.0 CHECK (alpha > 0),
  beta double precision NOT NULL DEFAULT 1.0 CHECK (beta > 0),
  trust_score double precision NOT NULL DEFAULT 0.40,
  compiled_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  source_model text NOT NULL DEFAULT 'deterministic',
  tokens_saved_count bigint NOT NULL DEFAULT 0 CHECK (tokens_saved_count >= 0),
  last_used_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cortex_capsules_agent_tier
  ON public.cortex_system0_capsules (agent_id, trust_tier, trust_score DESC);

CREATE INDEX IF NOT EXISTS idx_cortex_capsules_last_used
  ON public.cortex_system0_capsules (trust_tier, last_used_at ASC);

-- 3. Maillage Géographique Mutualisé (APIs externes + agrégats citoyens k >= 5, bivouacs floutés >= 250 m)
CREATE TABLE IF NOT EXISTS public.cortex_geo_cells_cache (
  cell_key text PRIMARY KEY,
  grid_level text NOT NULL CHECK (grid_level IN ('macro_region', 'meso_valley', 'micro_spot')),
  layer_kind text NOT NULL,
  window_bucket text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  distinct_users integer NOT NULL DEFAULT 0 CHECK (distinct_users >= 0),
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cortex_geo_cells_expiry
  ON public.cortex_geo_cells_cache (layer_kind, expires_at DESC);

-- 4. Boîte de Propositions Proactives 1-Tap ([ Appliquer ] / [ Ignorer ])
CREATE TABLE IF NOT EXISTS public.cortex_proactive_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  surface text NOT NULL CHECK (
    surface IN ('hub', 'explorer', 'compas', 'club', 'carnet', 'kit_studio', 'communaute')
  ),
  target_entity_type text NOT NULL,
  target_entity_id uuid,
  agent_ids text[] NOT NULL DEFAULT '{}'::text[],
  priority text NOT NULL DEFAULT 'high_value' CHECK (priority IN ('safety', 'high_value', 'tip')),
  headline text NOT NULL,
  impact_summary text NOT NULL,
  action_patch jsonb NOT NULL DEFAULT '{}'::jsonb,
  capsule_id uuid REFERENCES public.cortex_system0_capsules(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'applied', 'ignored', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_cortex_proposals_user_surface_status
  ON public.cortex_proactive_proposals (user_id, surface, status, created_at DESC);

-- RLS obligatoire sur les 4 tables
ALTER TABLE public.cortex_explorer_twins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cortex_system0_capsules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cortex_geo_cells_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cortex_proactive_proposals ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cortex_explorer_twins' AND policyname = 'cortex_twins_select_own'
  ) THEN
    CREATE POLICY "cortex_twins_select_own" ON public.cortex_explorer_twins
      FOR SELECT TO authenticated
      USING ((select auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cortex_system0_capsules' AND policyname = 'cortex_capsules_select_verified'
  ) THEN
    CREATE POLICY "cortex_capsules_select_verified" ON public.cortex_system0_capsules
      FOR SELECT TO anon, authenticated
      USING (trust_tier IN ('verified', 'gold_offline'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cortex_geo_cells_cache' AND policyname = 'cortex_geo_cells_select_fresh'
  ) THEN
    CREATE POLICY "cortex_geo_cells_select_fresh" ON public.cortex_geo_cells_cache
      FOR SELECT TO anon, authenticated
      USING (expires_at > now());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cortex_proactive_proposals' AND policyname = 'cortex_proposals_select_own'
  ) THEN
    CREATE POLICY "cortex_proposals_select_own" ON public.cortex_proactive_proposals
      FOR SELECT TO authenticated
      USING ((select auth.uid()) = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'cortex_proactive_proposals' AND policyname = 'cortex_proposals_update_own'
  ) THEN
    CREATE POLICY "cortex_proposals_update_own" ON public.cortex_proactive_proposals
      FOR UPDATE TO authenticated
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);
  END IF;
END $$;
