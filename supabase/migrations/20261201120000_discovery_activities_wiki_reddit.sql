-- =============================================================================
-- Activités Découverte Collaboratives ("Wikipédia × Reddit") LKDV
-- Permet à tout voyageur d'ajouter une activité/spot découverte n'importe où,
-- de voter (upvote/downvote), de modifier chaque champ (prix, horaires, type,
-- nom, site web, accès, durée) avec historique Wiki + votes par révision,
-- d'irriguer le fil Communauté, Explorer et le moteur de parcours Compas V6.
-- =============================================================================

create table if not exists public.discovery_activities (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2 and char_length(name) <= 140),
  activity_type text not null default 'insolite' check (
    activity_type in (
      'panorama',
      'baignade',
      'cascade',
      'escalade',
      'via_ferrata',
      'kayak_paddle',
      'gastronomie_locale',
      'artisanat_culture',
      'insolite',
      'refuge_cabane',
      'bivouac_spot',
      'observation_faune',
      'surf_glisse',
      'velo_spot',
      'bien_etre_source',
      'autre'
    )
  ),
  description text not null default '' check (char_length(description) <= 2000),
  lat double precision not null check (lat >= -90 and lat <= 90),
  lon double precision not null check (lon >= -180 and lon <= 180),
  location_label text not null default '' check (char_length(location_label) <= 180),
  country_code text null check (country_code is null or char_length(country_code) = 2),
  price_label text not null default 'Gratuit' check (char_length(price_label) <= 80),
  price_eur numeric(10, 2) null check (price_eur is null or (price_eur >= 0 and price_eur <= 50000)),
  opening_hours text not null default 'Accès libre' check (char_length(opening_hours) <= 160),
  website_url text null check (website_url is null or char_length(website_url) <= 400),
  phone text null check (phone is null or char_length(phone) <= 50),
  access_notes text not null default '' check (char_length(access_notes) <= 600),
  duration_min integer null check (duration_min is null or (duration_min >= 5 and duration_min <= 1440)),
  best_seasons text[] not null default array['printemps', 'ete', 'automne']::text[],
  recommended_gear_ids text[] not null default array[]::text[],
  tags text[] not null default array[]::text[],
  cover_image_url text null check (cover_image_url is null or char_length(cover_image_url) <= 600),
  upvotes_count integer not null default 1,
  downvotes_count integer not null default 0,
  score integer not null default 1,
  verifications_count integer not null default 0,
  trust_status text not null default 'nouveau' check (
    trust_status in ('nouveau', 'verifie_communaute', 'conteste', 'ferme')
  ),
  revision_count integer not null default 1,
  linked_post_id uuid null references public.community_posts(id) on delete set null,
  created_by uuid null references auth.users(id) on delete set null,
  last_edited_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_discovery_activities_lat_lon
  on public.discovery_activities (lat, lon);
create index if not exists idx_discovery_activities_score_created
  on public.discovery_activities (score desc, created_at desc);
create index if not exists idx_discovery_activities_type
  on public.discovery_activities (activity_type);
create index if not exists idx_discovery_activities_created_by
  on public.discovery_activities (created_by);

-- Votes Reddit sur l'activité globale (+1 / -1)
create table if not exists public.discovery_activity_votes (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.discovery_activities(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (activity_id, user_id)
);

create index if not exists idx_discovery_activity_votes_activity
  on public.discovery_activity_votes (activity_id);
create index if not exists idx_discovery_activity_votes_user
  on public.discovery_activity_votes (user_id);

-- Révisions Wiki champ par champ (historique + propositions modifiables & votables)
create table if not exists public.discovery_activity_revisions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.discovery_activities(id) on delete cascade,
  author_id uuid null references auth.users(id) on delete set null,
  field_name text not null check (
    field_name in (
      'name',
      'activity_type',
      'description',
      'location_label',
      'price_label',
      'price_eur',
      'opening_hours',
      'website_url',
      'phone',
      'access_notes',
      'duration_min',
      'trust_status',
      'best_seasons',
      'recommended_gear_ids'
    )
  ),
  old_value text null,
  new_value text not null check (char_length(new_value) <= 2000),
  reason text not null default '' check (char_length(reason) <= 300),
  status text not null default 'proposed' check (status in ('proposed', 'applied', 'reverted')),
  upvotes_count integer not null default 1,
  downvotes_count integer not null default 0,
  score integer not null default 1,
  created_at timestamptz not null default now(),
  applied_at timestamptz null
);

create index if not exists idx_discovery_revisions_activity_created
  on public.discovery_activity_revisions (activity_id, created_at desc);
create index if not exists idx_discovery_revisions_status
  on public.discovery_activity_revisions (activity_id, status);

-- Votes Reddit sur chaque révision Wiki (+1 confirmer / -1 rejeter)
create table if not exists public.discovery_activity_revision_votes (
  id uuid primary key default gen_random_uuid(),
  revision_id uuid not null references public.discovery_activity_revisions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vote smallint not null check (vote in (-1, 1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (revision_id, user_id)
);

create index if not exists idx_discovery_rev_votes_revision
  on public.discovery_activity_revision_votes (revision_id);

-- =============================================================================
-- RLS (Row Level Security) avec pattern initPlan `(select auth.uid())`
-- =============================================================================
alter table public.discovery_activities enable row level security;
alter table public.discovery_activity_votes enable row level security;
alter table public.discovery_activity_revisions enable row level security;
alter table public.discovery_activity_revision_votes enable row level security;

-- Lecture publique de toutes les activités, révisions et scores
drop policy if exists "discovery_activities_select_public" on public.discovery_activities;
create policy "discovery_activities_select_public"
  on public.discovery_activities for select
  using (true);

drop policy if exists "discovery_activities_insert_auth" on public.discovery_activities;
create policy "discovery_activities_insert_auth"
  on public.discovery_activities for insert
  to authenticated
  with check ((select auth.uid()) = created_by);

drop policy if exists "discovery_activities_update_auth" on public.discovery_activities;
create policy "discovery_activities_update_auth"
  on public.discovery_activities for update
  to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

drop policy if exists "discovery_activities_delete_owner" on public.discovery_activities;
create policy "discovery_activities_delete_owner"
  on public.discovery_activities for delete
  to authenticated
  using ((select auth.uid()) = created_by);

-- Votes globaux
drop policy if exists "discovery_votes_select_public" on public.discovery_activity_votes;
create policy "discovery_votes_select_public"
  on public.discovery_activity_votes for select
  using (true);

drop policy if exists "discovery_votes_insert_own" on public.discovery_activity_votes;
create policy "discovery_votes_insert_own"
  on public.discovery_activity_votes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "discovery_votes_update_own" on public.discovery_activity_votes;
create policy "discovery_votes_update_own"
  on public.discovery_activity_votes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "discovery_votes_delete_own" on public.discovery_activity_votes;
create policy "discovery_votes_delete_own"
  on public.discovery_activity_votes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Révisions Wiki
drop policy if exists "discovery_revisions_select_public" on public.discovery_activity_revisions;
create policy "discovery_revisions_select_public"
  on public.discovery_activity_revisions for select
  using (true);

drop policy if exists "discovery_revisions_insert_auth" on public.discovery_activity_revisions;
create policy "discovery_revisions_insert_auth"
  on public.discovery_activity_revisions for insert
  to authenticated
  with check ((select auth.uid()) = author_id);

drop policy if exists "discovery_revisions_update_auth" on public.discovery_activity_revisions;
create policy "discovery_revisions_update_auth"
  on public.discovery_activity_revisions for update
  to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- Votes sur révisions Wiki
drop policy if exists "discovery_rev_votes_select_public" on public.discovery_activity_revision_votes;
create policy "discovery_rev_votes_select_public"
  on public.discovery_activity_revision_votes for select
  using (true);

drop policy if exists "discovery_rev_votes_insert_own" on public.discovery_activity_revision_votes;
create policy "discovery_rev_votes_insert_own"
  on public.discovery_activity_revision_votes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "discovery_rev_votes_update_own" on public.discovery_activity_revision_votes;
create policy "discovery_rev_votes_update_own"
  on public.discovery_activity_revision_votes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "discovery_rev_votes_delete_own" on public.discovery_activity_revision_votes;
create policy "discovery_rev_votes_delete_own"
  on public.discovery_activity_revision_votes for delete
  to authenticated
  using ((select auth.uid()) = user_id);
