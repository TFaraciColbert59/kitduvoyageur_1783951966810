'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  Radio,
  Search,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { getCachedAuthUser } from '@/lib/supabase/authCache';
import { fetchUserClubMemberships } from '@/lib/supabase/clubMembersCache';
import { haptic } from '../../state/haptics';

export interface PlannerFollowerCandidate {
  id: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
}

export interface PlannerGroupMember extends PlannerFollowerCandidate {
  color: string;
  online: boolean;
  canEdit: boolean;
  lastAction?: string | null;
}

export type ClubMemberRole = 'owner' | 'admin' | 'guide' | 'member';

export interface PlannerClubContext {
  id: string;
  name: string;
  role: ClubMemberRole;
}

export interface PlannerClubPermissions {
  allowRealtimeEdit: boolean;
  allowWaypointAdd: boolean;
  allowGroupLaunch: boolean;
  requireGuideApproval: boolean;
  syncToSortieMembers: boolean;
}

export const MEMBER_COLORS = [
  '#226148',
  '#2C4C5E',
  '#8F671E',
  '#6B4C7A',
  '#3D6038',
  '#85261E',
] as const;

const ROLE_LABELS: Record<ClubMemberRole, string> = {
  owner: 'Fondateur',
  admin: 'Admin Club',
  guide: 'Guide / Encadrant',
  member: 'Membre',
};

export function defaultPermissionsForRole(role: ClubMemberRole | null): PlannerClubPermissions {
  if (role === 'owner' || role === 'admin') {
    return {
      allowRealtimeEdit: true,
      allowWaypointAdd: true,
      allowGroupLaunch: true,
      requireGuideApproval: false,
      syncToSortieMembers: true,
    };
  }
  if (role === 'guide') {
    return {
      allowRealtimeEdit: true,
      allowWaypointAdd: true,
      allowGroupLaunch: true,
      requireGuideApproval: true,
      syncToSortieMembers: true,
    };
  }
  return {
    allowRealtimeEdit: false,
    allowWaypointAdd: true,
    allowGroupLaunch: false,
    requireGuideApproval: true,
    syncToSortieMembers: true,
  };
}

export interface PlannerGroupTabProps {
  subLens: 'members' | 'club';
  members: PlannerGroupMember[];
  onInviteMember: (candidate: PlannerFollowerCandidate) => void;
  onRemoveMember: (id: string) => void;
  onToggleMemberEdit: (id: string) => void;
  realtimeConnected: boolean;
  recentEdits: ReadonlyArray<{ id: string; actorName: string; color: string; summary: string; at: string }>;
  selectedClub: PlannerClubContext | null;
  onSelectClub: (club: PlannerClubContext | null) => void;
  clubPermissions: PlannerClubPermissions;
  onChangeClubPermissions: (next: PlannerClubPermissions) => void;
}

export function PlannerGroupTab({
  subLens,
  members,
  onInviteMember,
  onRemoveMember,
  onToggleMemberEdit,
  realtimeConnected,
  recentEdits,
  selectedClub,
  onSelectClub,
  clubPermissions,
  onChangeClubPermissions,
}: PlannerGroupTabProps) {
  const [followers, setFollowers] = useState<PlannerFollowerCandidate[]>([]);
  const [clubs, setClubs] = useState<PlannerClubContext[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchingFollowers, setSearchingFollowers] = useState(false);
  const [unauth, setUnauth] = useState(false);
  const [query, setQuery] = useState('');

  // Charge les abonnés réels via la route serveur dédiée /api/users/search?scope=followers
  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    const timer = window.setTimeout(async () => {
      setSearchingFollowers(true);
      try {
        const params = new URLSearchParams({ scope: 'followers', limit: '25' });
        if (trimmed.length >= 2) params.set('q', trimmed);
        const res = await fetch(`/api/users/search?${params.toString()}`, {
          credentials: 'same-origin',
        });
        if (res.status === 401) {
          if (active) setUnauth(true);
          return;
        }
        if (!res.ok) return;
        const json = (await res.json()) as {
          users?: Array<{
            id: string;
            fullName?: string | null;
            avatarUrl?: string | null;
            location?: string | null;
            full_name?: string | null;
            display_name?: string | null;
            username?: string | null;
            avatar_url?: string | null;
          }>;
        };
        if (active && Array.isArray(json.users)) {
          setUnauth(false);
          setFollowers(
            json.users.map((u) => {
              const resolvedName =
                u.fullName?.trim() ||
                u.display_name?.trim() ||
                u.full_name?.trim() ||
                u.username?.trim() ||
                'Voyageur';
              const resolvedSub =
                u.username?.trim() ||
                u.location?.trim() ||
                null;
              return {
                id: u.id,
                name: resolvedName,
                username: resolvedSub,
                avatarUrl: u.avatarUrl ?? u.avatar_url ?? null,
              };
            }),
          );
        }
      } catch {
        /* hors-ligne */
      } finally {
        if (active) {
          setSearchingFollowers(false);
          setLoading(false);
        }
      }
    }, trimmed.length >= 2 ? 200 : 0);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  // Charge les clubs réels & rôles attribués
  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function loadClubs() {
      try {
        const authUser = await getCachedAuthUser(supabase);
        const userId = authUser?.id;
        if (!userId) return;

        const memberships = await fetchUserClubMemberships(supabase, userId);

        if (active && Array.isArray(memberships)) {
          const mapped: PlannerClubContext[] = memberships
            .slice(0, 20)
            .map((m) => {
              const id = m.club?.id || m.club_id;
              if (!id) return null;
              const rawRole = String(m.role ?? 'member').toLowerCase();
              const role: ClubMemberRole =
                rawRole === 'owner' || rawRole === 'founder'
                  ? 'owner'
                  : rawRole === 'admin'
                    ? 'admin'
                    : rawRole === 'guide' || rawRole === 'moderator'
                      ? 'guide'
                      : 'member';
              return { id, name: m.club?.name || 'Mon Club', role };
            })
            .filter((c): c is PlannerClubContext => Boolean(c));
          setClubs(mapped);
        }
      } catch {
        /* hors-ligne */
      }
    }

    void loadClubs();
    return () => {
      active = false;
    };
  }, []);

  const memberIds = useMemo(() => new Set(members.map((m) => m.id)), [members]);

  const filteredFollowers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return followers.filter((f) => {
      if (memberIds.has(f.id)) return false;
      if (!q) return true;
      return `${f.name} ${f.username ?? ''}`.toLowerCase().includes(q);
    });
  }, [followers, memberIds, query]);

  const canManageClubRules =
    !selectedClub ||
    selectedClub.role === 'owner' ||
    selectedClub.role === 'admin' ||
    selectedClub.role === 'guide';

  /* Sous-volet 2 : CONTEXTE SORTIE & RÔLES CLUB */
  if (subLens === 'club') {
    return (
      <div className="xp20-rp-pane">
        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Cadre Club &amp; rôle</span>
            {selectedClub ? (
              <span className="xp20-rp-badge-soft">
                <Shield size={11} aria-hidden="true" />
                {ROLE_LABELS[selectedClub.role]}
              </span>
            ) : null}
          </div>

          <div className="xp20-rp-chip-row">
            <button
              type="button"
              className={`xp20-rp-pill${selectedClub == null ? ' is-active' : ''}`}
              onClick={() => {
                haptic('tab');
                onSelectClub(null);
              }}
            >
              Sortie privée
            </button>
            {clubs.map((c) => {
              const active = selectedClub?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`xp20-rp-pill${active ? ' is-active' : ''}`}
                  onClick={() => {
                    haptic('tab');
                    onSelectClub(c);
                  }}
                >
                  <span>{c.name}</span>
                </button>
              );
            })}
          </div>
          {selectedClub && !canManageClubRules ? (
            <p className="xp20-rp-empty-copy">
              Rôle <strong>Membre</strong> : certains réglages d’édition et de lancement sont
              réservés aux encadrants et admins du club.
            </p>
          ) : null}
        </div>

        <div className="xp20-rp-card">
          <div className="xp20-rp-card-head">
            <span className="xp20-rp-eyebrow">Permissions &amp; Sortie</span>
          </div>

          <div className="xp20-rp-switches">
            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Inclure dans la Sortie &amp; le guidage</strong>
                  <span>Les invités deviennent membres de la sortie au lancement</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={clubPermissions.syncToSortieMembers}
                className={`xp20-rp-switch${clubPermissions.syncToSortieMembers ? ' is-on' : ''}`}
                onClick={() => {
                  haptic('tab');
                  onChangeClubPermissions({
                    ...clubPermissions,
                    syncToSortieMembers: !clubPermissions.syncToSortieMembers,
                  });
                }}
              >
                <span />
              </button>
            </div>

            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Édition collaborative temps réel</strong>
                  <span>Chaque membre modifie le tracé avec sa couleur distincte</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!canManageClubRules}
                aria-checked={clubPermissions.allowRealtimeEdit}
                className={`xp20-rp-switch${clubPermissions.allowRealtimeEdit ? ' is-on' : ''}`}
                onClick={() => {
                  haptic('tab');
                  onChangeClubPermissions({
                    ...clubPermissions,
                    allowRealtimeEdit: !clubPermissions.allowRealtimeEdit,
                  });
                }}
              >
                <span />
              </button>
            </div>

            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Ajout d’étapes par les membres</strong>
                  <span>Autorise les propositions de repères sur la carte</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!canManageClubRules}
                aria-checked={clubPermissions.allowWaypointAdd}
                className={`xp20-rp-switch${clubPermissions.allowWaypointAdd ? ' is-on' : ''}`}
                onClick={() => {
                  haptic('tab');
                  onChangeClubPermissions({
                    ...clubPermissions,
                    allowWaypointAdd: !clubPermissions.allowWaypointAdd,
                  });
                }}
              >
                <span />
              </button>
            </div>

            <div className="xp20-rp-switch-row">
              <div className="xp20-rp-switch-copy">
                <div>
                  <strong>Validation encadrant requise</strong>
                  <span>Un guide/admin valide le tracé avant le départ club</span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                disabled={!canManageClubRules}
                aria-checked={clubPermissions.requireGuideApproval}
                className={`xp20-rp-switch${clubPermissions.requireGuideApproval ? ' is-on' : ''}`}
                onClick={() => {
                  haptic('tab');
                  onChangeClubPermissions({
                    ...clubPermissions,
                    requireGuideApproval: !clubPermissions.requireGuideApproval,
                  });
                }}
              >
                <span />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* Sous-volet 1 : MEMBRES INVITÉS (ABONNÉS UNIQUEMENT) & TEMPS RÉEL */
  return (
    <div className="xp20-rp-pane">
      {/* Membres actifs dans le groupe */}
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Groupe ({members.length})</span>
          <span className={`xp20-rp-badge-soft${realtimeConnected ? ' is-live' : ''}`}>
            <Radio size={11} aria-hidden="true" />
            {realtimeConnected ? 'Temps réel actif' : 'Prêt'}
          </span>
        </div>

        {members.length === 0 ? (
          <div className="xp20-rp-empty-hint">
            <Users size={16} aria-hidden="true" />
            <span>
              Invitez uniquement vos abonnés ci-dessous pour co-éditer le tracé en temps réel et
              partir ensemble.
            </span>
          </div>
        ) : (
          <div className="xp20-rp-gear-list">
            {members.map((m) => (
              <div key={m.id} className="xp20-rp-member-row">
                <span
                  className="xp20-rp-member-avatar"
                  style={{ borderColor: m.color, color: m.color }}
                >
                  {m.name.charAt(0).toUpperCase()}
                  <i
                    className={`xp20-rp-presence-dot${m.online ? ' is-online' : ''}`}
                    style={m.online ? { backgroundColor: m.color } : undefined}
                  />
                </span>
                <div className="xp20-rp-gear-copy">
                  <strong>{m.name}</strong>
                  <span>
                    {m.online ? 'En ligne · ' : 'Invité · '}
                    {m.canEdit ? 'Éditeur distinct' : 'Lecteur'}
                  </span>
                </div>
                <button
                  type="button"
                  className={`xp20-rp-pill is-sm${m.canEdit ? ' is-active' : ''}`}
                  onClick={() => onToggleMemberEdit(m.id)}
                  title="Autoriser ou restreindre l’édition temps réel"
                >
                  {m.canEdit ? 'Édite' : 'Lit'}
                </button>
                <button
                  type="button"
                  className="xp20-rp-mini-ico is-danger"
                  aria-label={`Retirer ${m.name}`}
                  onClick={() => onRemoveMember(m.id)}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        {recentEdits.length > 0 ? (
          <div className="xp20-rp-collab-feed" aria-label="Modifications collaboratives récentes">
            {recentEdits.slice(0, 3).map((ev) => (
              <div key={ev.id} className="xp20-rp-collab-item">
                <span className="xp20-rp-collab-dot" style={{ backgroundColor: ev.color }} />
                <span>
                  <strong>{ev.actorName}</strong> · {ev.summary}
                </span>
                <small>{ev.at}</small>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Invitation strictement limitée aux abonnés */}
      <div className="xp20-rp-card">
        <div className="xp20-rp-card-head">
          <span className="xp20-rp-eyebrow">Inviter un abonné</span>
          {loading || searchingFollowers ? (
            <Loader2 size={13} className="xp20-route-spin" aria-hidden="true" />
          ) : null}
        </div>

        <div className="xp20-rp-search-bar">
          <Search size={14} className="xp20-rp-search-ico" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filtrer parmi vos abonnés…"
            aria-label="Rechercher un abonné à inviter"
          />
        </div>

        {unauth ? (
          <p className="xp20-rp-empty-copy">
            Connectez-vous pour inviter vos abonnés en édition temps réel.
          </p>
        ) : !loading && filteredFollowers.length === 0 ? (
          <p className="xp20-rp-empty-copy">
            {followers.length === 0
              ? 'Aucun abonné disponible — seules les personnes abonnées à votre profil peuvent être invitées.'
              : 'Aucun autre abonné ne correspond à votre recherche.'}
          </p>
        ) : (
          <div className="xp20-rp-gear-list">
            {filteredFollowers.slice(0, 8).map((f) => (
              <button
                key={f.id}
                type="button"
                className="xp20-rp-gear-row"
                onClick={() => {
                  haptic('pin');
                  onInviteMember(f);
                }}
              >
                {f.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={f.avatarUrl}
                    alt=""
                    className="xp20-rp-follower-avatar"
                    loading="lazy"
                  />
                ) : (
                  <span className="xp20-rp-check-dot">
                    <UserCheck size={12} aria-hidden="true" />
                  </span>
                )}
                <span className="xp20-rp-gear-copy">
                  <strong>{f.name}</strong>
                  <span>
                    {f.username
                      ? /\s/.test(f.username)
                        ? `${f.username} · Abonné`
                        : `@${f.username.replace(/^@/, '')} · Abonné`
                      : 'Abonné'}
                  </span>
                </span>
                <span className="xp20-rp-link-btn">
                  <UserPlus size={12} aria-hidden="true" />
                  <span>Inviter</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
