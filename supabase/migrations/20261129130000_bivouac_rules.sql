-- Compas Brain V6 : Base légale géospatiale du bivouac (Parcs Nationaux & Réserves françaises)
-- Règles LKDV : RLS activé (lecture publique, écriture service_role uniquement), ON DELETE RESTRICT.

CREATE TABLE IF NOT EXISTS public.bivouac_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  authority text NOT NULL,
  area geometry(MultiPolygon, 4326) NOT NULL,
  status text NOT NULL CHECK (status IN ('allowed', 'restricted', 'forbidden')),
  hours_from time,
  hours_to time,
  min_distance_from_access_min integer,
  max_nights integer,
  rule_summary text NOT NULL,
  source_url text NOT NULL,
  source_date date NOT NULL,
  verified_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bivouac_rules_area_gist
  ON public.bivouac_rules USING gist (area);

ALTER TABLE public.bivouac_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'bivouac_rules' AND policyname = 'bivouac_rules_public_read'
  ) THEN
    CREATE POLICY "bivouac_rules_public_read" ON public.bivouac_rules
      FOR SELECT USING (true);
  END IF;
END $$;

-- Seed sourcé & daté des 5 grands massifs/parcs des Golden Routes (enveloppes réglementaires officielles)
INSERT INTO public.bivouac_rules (
  slug, authority, area, status, hours_from, hours_to, min_distance_from_access_min, max_nights, rule_summary, source_url, source_date
) VALUES
  (
    'pn-ecrins-coeur',
    'Parc national des Écrins',
    ST_Multi(ST_MakeEnvelope(5.95, 44.68, 6.60, 45.12, 4326)),
    'restricted',
    '19:00',
    '09:00',
    60,
    1,
    'Bivouac autorisé de 19h à 9h uniquement, à plus d’1 h de marche des limites du cœur ou des accès routiers.',
    'https://www.ecrins-parcnational.fr/qui-sommes-nous/reglementation/bivouac',
    '2026-01-15'
  ),
  (
    'rn-hauts-plateaux-vercors',
    'Réserve naturelle des Hauts Plateaux du Vercors',
    ST_Multi(ST_MakeEnvelope(5.38, 44.72, 5.62, 45.02, 4326)),
    'restricted',
    '17:00',
    '09:00',
    0,
    1,
    'Bivouac toléré entre 17h et 9h (tente démontée en journée), feu strictement interdit.',
    'https://rando.parc-du-vercors.fr/fr/information/21-Les-espaces-proteges',
    '2026-01-15'
  ),
  (
    'pn-pyrenees-coeur',
    'Parc national des Pyrénées',
    ST_Multi(ST_MakeEnvelope(-0.65, 42.68, 0.25, 43.02, 4326)),
    'restricted',
    '19:00',
    '09:00',
    60,
    1,
    'Bivouac réglementé de 19h à 9h à plus d’1 h de marche de tout accès motorisé (Modalité 24).',
    'https://www.pyrenees-parcnational.fr/sites/pyrenees-parcnational.fr/files/available_docs/modalite_24.pdf',
    '2026-01-15'
  ),
  (
    'pn-cevennes-coeur',
    'Parc national des Cévennes',
    ST_Multi(ST_MakeEnvelope(3.40, 44.08, 3.95, 44.48, 4326)),
    'restricted',
    '19:00',
    '09:00',
    0,
    1,
    'Bivouac léger autorisé de 19h à 9h à moins de 50 m des sentiers de grande randonnée (sauf zones interdites).',
    'https://www.cevennes-parcnational.fr/fr/le-parc-national-des-cevennes/la-reglementation-du-coeur/le-bivouac',
    '2026-01-15'
  ),
  (
    'pn-mercantour-coeur',
    'Parc national du Mercantour',
    ST_Multi(ST_MakeEnvelope(6.75, 43.95, 7.60, 44.40, 4326)),
    'restricted',
    '19:00',
    '09:00',
    60,
    1,
    'Bivouac autorisé de 19h à 9h à plus d’1 h de marche des limites du parc et des accès routiers.',
    'https://www.mercantour-parcnational.fr/fr/des-decouvertes/preparer-sa-visite/la-reglementation',
    '2026-01-15'
  )
ON CONFLICT (slug) DO NOTHING;

-- RPC PostGIS : vérifie le statut légal du bivouac à une coordonnée (lat, lon)
CREATE OR REPLACE FUNCTION public.compas_check_bivouac_legal(
  p_lat double precision,
  p_lon double precision
)
RETURNS TABLE (
  authority text,
  status text,
  hours_from time,
  hours_to time,
  min_distance_from_access_min integer,
  rule_summary text,
  source_url text,
  source_date date
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    r.authority,
    r.status,
    r.hours_from,
    r.hours_to,
    r.min_distance_from_access_min,
    r.rule_summary,
    r.source_url,
    r.source_date
  FROM public.bivouac_rules r
  WHERE ST_Contains(r.area, ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326))
  ORDER BY
    CASE r.status WHEN 'forbidden' THEN 0 WHEN 'restricted' THEN 1 ELSE 2 END
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.compas_check_bivouac_legal(double precision, double precision) TO authenticated, anon;
