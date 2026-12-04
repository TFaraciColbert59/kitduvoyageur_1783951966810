'use client';

import { LikeIcon } from '@/components/social-kit';
import React, { useEffect, useRef, useState } from 'react';
import { Award, BadgeCheck, Compass, Lock, UserCheck, UserPlus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { followErrorMessage, loadFollowState, setFollow } from '@/features/compte/client/followClient';
import { useAuth } from '@/contexts/AuthContext';
import { fetchSavedPosts } from '@/features/community/posts/queries';
import type { SavedPost } from '@/features/community/posts/types';
import { ActionPill } from '@/components/ui/ActionPill';
import { DrawerButton, OverlaySheet } from './OverlaySheet';
import { formatElevation, formatKm } from '@/lib/format/metrics';
import { GearMileagePanel } from '../drawer/gear/GearMileagePanel';
import {
  EffortExpertDrawer,
  type EffortExpertDrawerData,
  EffortFatigueDrawer,
  type EffortFatigueDrawerData,
  EffortGroupDrawer,
  type EffortGroupDrawerData,
  type EffortOutingSummary,
  type EffortPlannedOutingSummary,
  EffortPrivacyDrawer,
  type EffortPrivacyDrawerData,
  type EffortSubDrawerKind,
  type EffortUiState,
  EffortWhyDrawer,
  haptic,
} from './EffortSubDrawers';
import { SealCockpitContent } from './SealCockpitContent';

export interface BadgeRow { id: string; name?: string; description?: string; rarity?: string; earned?: boolean; earnedAt?: string; requirement?: string; requirementValue?: number; points?: number }
export interface GearRowData { id: string; realId?: string; name?: string; brand?: string; category?: string; weight_g?: number; price_cents?: number; condition?: string; photo_url?: string | null; is_lent?: boolean; loaned_to?: string | null; outings_count?: number }
export interface BootstrapOverlayData {
  stats?: { outings?: number; km?: number; dplus?: number; massifs?: number; countries?: number; nights?: number };
  badges?: BadgeRow[];
  gearItems?: GearRowData[];
  kits?: Array<{ id: string; name?: string }>;
  followers?: unknown[];
  following?: unknown[];
  tribu?: unknown[];
  species?: unknown[];
  trust?: { verified?: boolean; active?: number; onTimeRate?: number | null; rating?: number | null };
  profile?: { trustScore?: number; name?: string; handle?: string; avatarUrl?: string } | null;
  /** Lectures partielles : ne jamais afficher un zéro trompeur. */
  followersUnavailable?: boolean;
  followingUnavailable?: boolean;
  followListsUnavailable?: boolean;
  profileUnavailable?: boolean;
  statsUnavailable?: boolean;
  gearItemsUnavailable?: boolean;
  kitsUnavailable?: boolean;
  trustUnavailable?: boolean;
  carnetsUnavailable?: boolean;
  outingsUnavailable?: boolean;
  ordersUnavailable?: boolean;
  notificationsUnavailable?: boolean;
  clubsUnavailable?: boolean;
  storiesUnavailable?: boolean;
  badgesUnavailable?: boolean;
  challengesUnavailable?: boolean;
  highlightsUnavailable?: boolean;
  highlightContentUnavailable?: boolean;
  kitContentUnavailable?: boolean;
  kitVisualsUnavailable?: boolean;
  outingPhotosUnavailable?: boolean;
  /** Lot P4 — Empreinte & Effort (Niveau 0, Niveau 1, Niveau 2). */
  sealUnavailable?: boolean;
  effortState?: EffortUiState;
  effortDiagnosticId?: string | null;
  effortErrorMessage?: string | null;
  effortCachedAt?: string | null;
  lastOutingEffort?: EffortOutingSummary | null;
  nextPlannedOutingEffort?: EffortPlannedOutingSummary | null;
  effortGroupSummary?: EffortGroupDrawerData | null;
  effortFatigueSummary?: EffortFatigueDrawerData | null;
  effortPrivacySummary?: EffortPrivacyDrawerData | null;
  effortExpertSummary?: EffortExpertDrawerData | null;
  /** Données analytiques complémentaires déjà chargées par /api/compte/bootstrap */
  progressionSessions?: Array<{
    id: string;
    title: string;
    startedAt: string | null;
    endedAt: string | null;
    km: number;
    dplus: number;
    durationS: number;
    sport: string | null;
    massif: string | null;
  }>;
  outings?: Array<{
    id: string;
    title?: string;
    mass?: string;
    startedAt?: string;
    endedAt?: string;
    km?: number;
    dplus?: number;
    durationS?: number;
    sport?: string | null;
  }>;
  carnets?: unknown[];
  clubs?: unknown[];
  stamps?: unknown[];
}

export function SavedPostsDrawer({ onClose, onOpenPost }: { onClose: () => void; onOpenPost: (id: string) => void }) {
  const [items, setItems] = useState<SavedPost[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let cancelled = false;
    fetchSavedPosts().then((rows) => { if (!cancelled) setItems(rows); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);
  return (
    <OverlaySheet title="Enregistrements" onClose={onClose}>
      {loading ? <div className="lkdv-overlay-empty"><p>Chargement…</p></div> : items.length === 0 ? (
        <div className="lkdv-overlay-empty"><b>Aucun enregistrement</b><ActionPill label="Explorer" icon={<Compass />} onClick={onClose} /></div>
      ) : (
        <div className="lkdv-saved-grid">
          {items.map((item) => (
            <button key={item.id} type="button" className="lkdv-saved-card" onClick={() => onOpenPost(item.id)}>
              <span className="lkdv-saved-media">{item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : <span className="lkdv-saved-placeholder">LKDV</span>}</span>
              <span className="lkdv-saved-body"><b>{item.title}</b><small>{item.author?.name || 'Voyageur'} · {item.likesCount} <LikeIcon size={10} /><span className="sr-only">j’aime</span></small></span>
            </button>
          ))}
        </div>
      )}
    </OverlaySheet>
  );
}

export function BadgeDetailSheet({ badge, onClose }: { badge: BadgeRow; onClose: () => void }) {
  const earned = Boolean(badge.earned);
  return (
    <OverlaySheet title="Trophée" onClose={onClose} nested>
      <div className="lkdv-badge-detail">
        <span className={`lkdv-badge-detail-medal ${earned ? 'is-earned' : ''}`}>{earned ? <Award size={34} /> : <Lock size={26} />}</span>
        <h3>{badge.name || 'Trophée'}</h3>
        <span className="lkdv-badge-detail-rarity">{badge.rarity || 'Trophée LKDV'}</span>
        {badge.description ? <p>{badge.description}</p> : null}
        <dl>
          <div><dt>Statut</dt><dd>{earned ? 'Obtenu' : 'Verrouillé'}</dd></div>
          {earned && badge.earnedAt ? <div><dt>Date</dt><dd>{new Date(badge.earnedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</dd></div> : null}
          {badge.requirement ? <div><dt>Condition</dt><dd>{badge.requirement}{badge.requirementValue ? ` · ${badge.requirementValue}` : ''}</dd></div> : null}
          {badge.points ? <div><dt>Récompense</dt><dd>{badge.points} points</dd></div> : null}
        </dl>
      </div>
    </OverlaySheet>
  );
}

export function GearDetailSheet({ item, onClose }: { item: GearRowData; onClose: () => void }) {
  return (
    <OverlaySheet title="Matériel" onClose={onClose} nested>
      <div className="lkdv-gear-detail">
        <div className={`lkdv-gear-detail-hero${item.photo_url ? ' has-photo' : ''}`}>
          {item.photo_url ? <img src={item.photo_url} alt="" /> : <span>{item.name?.charAt(0).toUpperCase() || 'L'}</span>}
          <span className="lkdv-gear-detail-glass">
            <h3>{item.name || 'Objet'}</h3>
            <p>{[item.brand, item.category].filter(Boolean).join(' · ') || 'Matériel'}</p>
          </span>
        </div>
        <dl>
          <div><dt>Poids</dt><dd>{item.weight_g ? `${item.weight_g} g` : '—'}</dd></div>
          <div><dt>État</dt><dd>{item.condition || '—'}</dd></div>
          <div><dt>Sorties</dt><dd>{item.outings_count ?? 0}</dd></div>
          <div><dt>Prêt</dt><dd>{item.is_lent ? `À ${item.loaned_to || 'un membre'}` : 'Disponible'}</dd></div>
        </dl>
        <GearMileagePanel
          gearItemId={item.realId || item.id}
          gearName={item.name}
          gearCategory={item.category}
        />
      </div>
    </OverlaySheet>
  );
}

export function TrustDetailSheet({ data, trustScore, onClose }: { data: BootstrapOverlayData; trustScore?: number; onClose: () => void }) {
  const trust = data.trust;
  // Un profil ou des prêts illisibles ne valent pas zéro : on affiche « — »
  // et on n'invente ni un score ni un nombre de prêts actifs.
  const trustUnavailable =
    data.trustUnavailable === true ||
    data.profileUnavailable === true ||
    data.profile == null ||
    typeof trustScore !== 'number';
  const score = trustUnavailable ? null : trustScore;
  return (
    <OverlaySheet title="Indice de confiance" subtitle="Agrégat de tes prêts, sans classement." onClose={onClose} nested>
      <div className="lkdv-trust-detail">
        <div className="lkdv-trust-detail-score"><b>{score == null ? '—' : score}<small>/100</small></b><span>{trustUnavailable ? 'Vérification indisponible' : trust?.verified ? 'Profil vérifié' : 'Profil non vérifié'}</span></div>
        <div className="lkdv-trust-detail-gauge"><i style={{ width: `${score == null ? 0 : Math.max(0, Math.min(100, score))}%` }} /></div>
        <div className="lkdv-trust-detail-grid">
          <div><b>{trustUnavailable ? '—' : trust?.active ?? 0}</b><span>Prêts actifs</span></div>
          <div><b>{trustUnavailable || trust?.onTimeRate == null ? '—' : `${trust.onTimeRate} %`}</b><span>Retours à temps</span></div>
          <div><b>{trustUnavailable || trust?.rating == null ? '—' : trust.rating.toFixed(1)}</b><span>Note moyenne</span></div>
        </div>
        {trustUnavailable ? <p className="lkdv-trust-detail-empty">Indice momentanément indisponible.</p> : trust?.onTimeRate == null ? <p className="lkdv-trust-detail-empty">Aucun retour noté pour le moment.</p> : null}
      </div>
    </OverlaySheet>
  );
}

function radar(values: number[]): string {
  const scaled = values.map((value) => Math.log1p(Math.max(0, value)));
  const max = Math.max(1, ...scaled);
  return values.map((value, i) => {
    const angle = -Math.PI / 2 + (Math.PI * 2 * i) / values.length;
    const d = 8 + 70 * (scaled[i] / max);
    return `${(80 + Math.cos(angle) * d).toFixed(1)},${(80 + Math.sin(angle) * d).toFixed(1)}`;
  }).join(' ');
}

export interface SealDrawerProps {
  data: BootstrapOverlayData;
  onClose: () => void;
  onOpenSubDrawer?: (kind: EffortSubDrawerKind) => void;
  onRetryEffort?: () => void;
  effortStateOverride?: EffortUiState;
}

export function SealDrawer({
  data,
  onClose,
  onOpenSubDrawer,
  onRetryEffort,
  effortStateOverride,
}: SealDrawerProps) {
  const [internalSubDrawer, setInternalSubDrawer] = useState<EffortSubDrawerKind | null>(null);

  const sealUnavailable = data.sealUnavailable === true;
  const uiState: EffortUiState = effortStateOverride ?? data.effortState ?? 'ready';
  const lastOuting = sealUnavailable ? null : data.lastOutingEffort ?? null;
  const nextOuting = sealUnavailable ? null : data.nextPlannedOutingEffort ?? null;

  const triggerSubDrawer = (kind: EffortSubDrawerKind) => {
    haptic();
    if (onOpenSubDrawer) {
      onOpenSubDrawer(kind);
      return;
    }
    const globalApi =
      typeof window !== 'undefined' ? (window as any).__lkdvCompteOverlay : undefined;
    if (globalApi && typeof globalApi.openEffortSubDrawer === 'function') {
      globalApi.openEffortSubDrawer(kind);
      return;
    }
    setInternalSubDrawer(kind);
  };

  if (internalSubDrawer === 'effort-why') {
    return (
      <EffortWhyDrawer
        outing={lastOuting ?? nextOuting}
        state={uiState}
        diagnosticId={data.effortDiagnosticId}
        errorMessage={data.effortErrorMessage}
        cachedAt={data.effortCachedAt}
        onRetry={onRetryEffort}
        onClose={() => setInternalSubDrawer(null)}
      />
    );
  }
  if (internalSubDrawer === 'effort-group') {
    return (
      <EffortGroupDrawer
        groupData={sealUnavailable ? null : data.effortGroupSummary}
        state={uiState}
        diagnosticId={data.effortDiagnosticId}
        errorMessage={data.effortErrorMessage}
        cachedAt={data.effortCachedAt}
        onRetry={onRetryEffort}
        onClose={() => setInternalSubDrawer(null)}
      />
    );
  }
  if (internalSubDrawer === 'effort-fatigue') {
    return (
      <EffortFatigueDrawer
        fatigueData={sealUnavailable ? null : data.effortFatigueSummary}
        state={uiState}
        diagnosticId={data.effortDiagnosticId}
        errorMessage={data.effortErrorMessage}
        cachedAt={data.effortCachedAt}
        onRetry={onRetryEffort}
        onClose={() => setInternalSubDrawer(null)}
      />
    );
  }
  if (internalSubDrawer === 'effort-privacy') {
    return (
      <EffortPrivacyDrawer
        privacyData={
          sealUnavailable
            ? null
            : data.effortPrivacySummary ?? {
                dataLevel: lastOuting?.dataLevel ?? null,
                evidence: lastOuting?.evidence ?? [],
                consents: [],
              }
        }
        state={uiState}
        diagnosticId={data.effortDiagnosticId}
        errorMessage={data.effortErrorMessage}
        cachedAt={data.effortCachedAt}
        onRetry={onRetryEffort}
        onClose={() => setInternalSubDrawer(null)}
      />
    );
  }
  if (internalSubDrawer === 'effort-expert') {
    return (
      <EffortExpertDrawer
        expertData={
          sealUnavailable
            ? null
            : data.effortExpertSummary ??
              (lastOuting
                ? {
                    scoreVersion: lastOuting.scoreVersion || 'effort-score-v1',
                    snapshotHash: lastOuting.snapshotHash ?? null,
                    iea: lastOuting.iea ?? null,
                    erp: lastOuting.erp ?? null,
                    eFlatKm: lastOuting.eFlatKm ?? null,
                    rawDose: lastOuting.rawDose ?? null,
                    multipliers: lastOuting.multipliers ?? null,
                    ablations: [],
                    rawSegments: [],
                  }
                : null)
        }
        state={uiState}
        diagnosticId={data.effortDiagnosticId}
        errorMessage={data.effortErrorMessage}
        cachedAt={data.effortCachedAt}
        onRetry={onRetryEffort}
        onClose={() => setInternalSubDrawer(null)}
      />
    );
  }

  return (
    <OverlaySheet
      title="Empreinte & Effort"
      subtitle="100 % dérivé de tes sorties GPS vérifiées"
      onClose={onClose}
      className="lkdv-seal-drawer"
    >
      <SealCockpitContent
        data={data}
        sealUnavailable={sealUnavailable}
        uiState={uiState}
        lastOuting={lastOuting}
        nextOuting={nextOuting}
        onTriggerSubDrawer={triggerSubDrawer}
        onRetryEffort={onRetryEffort}
      />
    </OverlaySheet>
  );
}

export function ProfilePreviewDrawer({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { user } = useAuth();
  const viewerId = user?.id;
  const [profile, setProfile] = useState<{ id: string; full_name?: string; handle?: string; avatar_url?: string; bio?: string; location?: string; trust_score?: number } | null>(null);
  const [following, setFollowing] = useState(false);
  const [requested, setRequested] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);
  const [followError, setFollowError] = useState('');
  const [loading, setLoading] = useState(true);
  const readEpochRef = useRef(0);
  const followBusyRef = useRef(false);
  useEffect(() => {
    let cancelled = false;
    const epoch = ++readEpochRef.current;
    const supabase = createClient();
    followBusyRef.current = false;
    setFollowing(false);
    setRequested(false);
    setFollowBusy(false);
    setFollowError('');
    setLoading(true);
    void (async () => {
      const { data } = await supabase.from('public_profiles').select('id,full_name,handle,avatar_url,bio,location,trust_score').eq('id', userId).maybeSingle();
      if (cancelled) return;
      setProfile(data ?? null);
      if (data && viewerId && viewerId !== data.id) {
        try {
          const state = await loadFollowState(supabase, viewerId, data.id);
          if (cancelled || epoch !== readEpochRef.current) return;
          setFollowing(state === 'following');
          setRequested(state === 'requested');
        } catch {
          // La lecture en échec laisse le bouton neutre, sans écraser une
          // mutation qui aurait démarré pendant la requête.
        }
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [userId, viewerId]);
  const toggle = async () => {
    if (followBusyRef.current || !user || !profile || user.id === profile.id) return;
    followBusyRef.current = true;
    const epoch = ++readEpochRef.current;
    const wasFollowing = following;
    const wasRequested = requested;
    const action = following || requested ? 'unfollow' : 'follow';
    setFollowBusy(true);
    setFollowError('');
    setFollowing(action === 'follow');
    setRequested(false);
    try {
      const status = await setFollow(profile.id, action);
      if (epoch !== readEpochRef.current) return;
      setFollowing(status === 'following');
      setRequested(status === 'requested');
    } catch (error) {
      if (epoch !== readEpochRef.current) return;
      setFollowing(wasFollowing);
      setRequested(wasRequested);
      setFollowError(
        followErrorMessage(error, 'L’abonnement n’a pas été enregistré. Réessayez.')
      );
    } finally {
      // Une réponse périmée ne doit pas réarmer le verrou d'une requête plus
      // récente : seule la requête courante rend la main au bouton.
      if (epoch === readEpochRef.current) {
        followBusyRef.current = false;
        setFollowBusy(false);
      }
    }
  };
  return (
    <OverlaySheet title="Profil" subtitle={profile?.handle ? `@${profile.handle}` : undefined} onClose={onClose} nested>
      {loading ? <div className="lkdv-overlay-empty"><p>Chargement…</p></div> : !profile ? <div className="lkdv-overlay-empty"><b>Profil privé</b></div> : (
        <div className="lkdv-profile-preview">
          <div className="lkdv-profile-preview-head">
            {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span>{profile.full_name?.charAt(0) || 'L'}</span>}
            <div><h3>{profile.full_name || profile.handle || 'Voyageur'}</h3><p>@{profile.handle || 'voyageur'}{profile.location ? ` · ${profile.location}` : ''}</p><small><BadgeCheck size={13} /> Confiance {profile.trust_score ?? 0}/100</small></div>
          </div>
          {profile.bio ? <p className="lkdv-profile-preview-bio">{profile.bio}</p> : null}
          {user?.id !== profile.id ? (
            <div className="lkdv-apill-row is-start lkdv-profile-preview-actions">
              <ActionPill
                tone={following || requested ? 'glass' : 'primary'}
                label={requested ? 'Demande envoyée' : following ? 'Abonné' : 'Suivre'}
                text={requested ? 'Demande envoyée' : following ? 'Abonné' : 'Suivre'}
                aria-pressed={following || requested}
                icon={following || requested ? <UserCheck /> : <UserPlus />}
                busy={followBusy}
                onClick={() => void toggle()}
              />
            </div>
          ) : null}
          {followError ? (
            <p className="lkdv-profile-preview-bio" role="alert" style={{ color: 'var(--lkv-danger)' }}>
              {followError}
            </p>
          ) : null}
        </div>
      )}
    </OverlaySheet>
  );
}

export default SavedPostsDrawer;
