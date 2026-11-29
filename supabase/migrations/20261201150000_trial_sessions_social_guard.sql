-- Audit sécurité 2026-11-29 (lot 4) — sessions d'essai anonymes : aucune écriture sociale.
--
-- Règle posée le 8 oct. (20261008165901_anonymous_trial_sessions) : « rien de public ni de
-- social depuis un essai : contenus communautaires, messagerie, avis, signalements,
-- invitations ; le Compas (voyages, étapes, kit, budget) reste entier ». Les tables sociales
-- créées depuis y échappaient : une session anonyme (gratuite, jetable, illimitée) pouvait
-- commenter, liker, suivre, signaler en masse, écrire dans les salons de club ou inviter.
-- Même politique restrictive, sur ces tables seulement. Volontairement exclus : favoris et
-- préférences privées, vues de stories (lecture), carnet_views, kit_forks, outing_share_metrics.
do $$
declare
  t text;
begin
  foreach t in array array[
    -- carnets : interactions sociales
    'carnet_day_comments', 'carnet_day_likes', 'carnet_likes', 'carnet_follows',
    'carnet_moment_comments', 'carnet_moment_likes', 'carnet_collaborators',
    'carnet_live_positions',
    -- stories
    'story_comments', 'story_likes', 'story_reports', 'story_highlights',
    'story_highlight_items', 'story_close_friends',
    -- graphe social, partages, commentaires de sorties
    'user_follows', 'follow_requests', 'post_shares', 'hike_session_comments',
    -- signalements
    'post_reports', 'group_reports', 'kit_reports', 'kit_field_reports',
    'hub_field_reports', 'club_content_reports',
    -- clubs (contenus visibles par les membres, invitations)
    'club_channel_messages', 'club_channels', 'club_invites', 'club_highlights',
    'club_highlight_votes', 'club_recorded_activity_invites', 'club_event_registrations',
    'club_event_attendance',
    -- annonces publiques
    'listings'
  ] loop
    if to_regclass('public.' || t) is not null and not exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = t and policyname = 'essai_sans_ecriture_publique'
    ) then
      execute format(
        'create policy essai_sans_ecriture_publique on public.%I as restrictive for insert to authenticated with check (not public.is_anonymous_session())',
        t
      );
    end if;
  end loop;
end;
$$;
