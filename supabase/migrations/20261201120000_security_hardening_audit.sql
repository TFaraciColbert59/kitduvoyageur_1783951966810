-- Audit sécurité 2026-11-29 — trois fuites de données corrigées.
--
-- 1. user_field_signature (matview) : la migration 20260904020000 retirait
--    SELECT à anon/authenticated, mais la prod l'avait regagné (dérive de grants).
--    Toute personne munie de la clé publique pouvait lire les stats d'activité de
--    TOUS les comptes, consentement `signature_visibility = 'private'` contourné.
--    Seul chemin légitime : RPC get_user_signature (SECURITY DEFINER, consentement).
REVOKE ALL ON public.user_field_signature FROM anon, authenticated;

-- 2. share_tokens : policy `readers_read_share_tokens` (SELECT USING true, rôle
--    public), absente des migrations (créée hors code). Elle rendait chaque jeton
--    de partage de kit énumérable par n'importe qui. La lecture publique d'un
--    lien passe par /api/materiel/share (clé service, jeton validé côté serveur) ;
--    le propriétaire garde `share_tokens_select_owner`.
DROP POLICY IF EXISTS readers_read_share_tokens ON public.share_tokens;

-- 3. outing_session_metric_visible : `p_viewer_id` venait de l'appelant. Via
--    /rest/v1/rpc, on pouvait se faire passer pour le propriétaire et lire les
--    métriques privées (et, par carnet_aggregate_distance_km/elevation_m qui
--    s'appuient dessus, les cumuls de sorties privées). Le viewer est désormais
--    borné à auth.uid() dès qu'une requête PostgREST porte un JWT non service.
--    Les appelants internes (community_carnets_feed, get_kit_journal) passent
--    déjà auth.uid() : comportement identique pour eux.
CREATE OR REPLACE FUNCTION public.outing_session_metric_visible(p_session_id uuid, p_viewer_id uuid, p_metric text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with v as (
    select case
      when nullif(current_setting('request.jwt.claims', true), '') is null then p_viewer_id
      when coalesce(auth.jwt() ->> 'role', '') = 'service_role' then p_viewer_id
      else auth.uid()
    end as viewer_id
  )
  select exists (
    select 1
    from v, public.hike_sessions s
    left join public.outing_share_metrics osm on osm.session_id = s.id
    where s.id = p_session_id
      and (
        (
          v.viewer_id is not null
          and (
            s.user_id = v.viewer_id
            or exists (
              select 1 from public.hike_session_participants hp
              where hp.session_id = s.id and hp.user_id = v.viewer_id
            )
          )
        )
        or (
          (
            s.visibility in ('collective_anonymized', 'public')
            or (
              s.visibility in ('friends', 'followers')
              and v.viewer_id is not null
              and exists (
                select 1 from public.user_follows f
                where f.follower_id = v.viewer_id and f.following_id = s.user_id
              )
            )
          )
          and case
            when osm.session_id is null then p_metric in ('distance', 'elevation', 'elevationGain', 'maxAltitude', 'duration')
            else coalesce((osm.visibility ->> p_metric)::boolean, false)
          end
        )
      )
  );
$function$;
