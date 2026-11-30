-- Index composite pour les lookups O(log N) par utilisateur sur les votes de révisions Wiki
-- (utilisé par GET /api/discovery-activities/[id] à grande échelle).
CREATE INDEX IF NOT EXISTS idx_discovery_rev_votes_user_rev
  ON public.discovery_activity_revision_votes (user_id, revision_id);
