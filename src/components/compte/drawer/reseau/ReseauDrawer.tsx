'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Clock, Search, User, UserCheck, Users, X } from 'lucide-react';
import { DrawerEmpty, DrawerError, DrawerShell, DrawerSkeleton, type DrawerTab } from '@/components/ui/drawer/DrawerShell';
import { DrawerAuthRequired } from '../shell/DrawerAuthRequired';
import { useAuth } from '@/contexts/AuthContext';
import { showDynamicIsland } from '@/lib/dynamic-island';
import { UserRow } from './UserRow';
import type { FollowRequestItem, ReseauPayload, ReseauUser } from '@/features/compte/server/reseau';

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`http_${response.status}`);
  return (await response.json()) as T;
}

async function readApiError(response: Response, fallback: string): Promise<string> {
  const payload = (await response.json().catch(() => null)) as { error?: string } | null;
  return payload?.error?.trim() || fallback;
}

function notifyProfileUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lkdv:compte-profile-updated'));
  }
}

const FILTERS = [
  { id: 'all', label: 'Tous', icon: <Users size={15} aria-hidden="true" /> },
  { id: 'mutual', label: 'Mutuels', icon: <UserCheck size={15} aria-hidden="true" /> },
  { id: 'recent', label: 'Récents', icon: <Clock size={15} aria-hidden="true" /> },
] as const;

export function ReseauDrawer({ initialTab = 0 }: { initialTab?: number }) {
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState(initialTab === 1 ? 1 : 0);
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const followingQuery = useQuery({
    queryKey: ['reseau', 'following'],
    queryFn: () => getJson<ReseauPayload>('/api/compte/reseau/following'),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const followersQuery = useQuery({
    queryKey: ['reseau', 'followers'],
    queryFn: () => getJson<ReseauPayload>('/api/compte/reseau/followers'),
    enabled: Boolean(user),
    staleTime: 30_000,
  });
  const requestsQuery = useQuery({
    queryKey: ['reseau', 'requests'],
    queryFn: () => getJson<{ requests: FollowRequestItem[] }>('/api/compte/reseau/requests'),
    enabled: Boolean(user) && tab === 1,
    staleTime: 15_000,
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['reseau'] });

  const followMutation = useMutation({
    mutationFn: async ({ user: target, action }: { user: ReseauUser; action: 'follow' | 'unfollow' }) => {
      const response = await fetch('/api/compte/reseau/follow', {
        method: action === 'follow' ? 'POST' : 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: target.id }),
      });
      if (!response.ok) {
        const msg = await readApiError(
          response,
          action === 'follow' ? 'Impossible de suivre ce profil.' : 'Impossible de retirer cet abonnement.'
        );
        throw new Error(msg);
      }
      return (await response.json()) as { status?: 'following' | 'requested' | 'unfollowed' };
    },
    onMutate: async ({ user: target, action }) => {
      setBusyId(target.id);
      await queryClient.cancelQueries({ queryKey: ['reseau'] });
      const prevFollowing = queryClient.getQueryData<ReseauPayload>(['reseau', 'following']);
      const prevFollowers = queryClient.getQueryData<ReseauPayload>(['reseau', 'followers']);

      if (action === 'unfollow') {
        if (prevFollowing) {
          const nextUsers = prevFollowing.users.filter((item) => item.id !== target.id);
          queryClient.setQueryData<ReseauPayload>(['reseau', 'following'], {
            users: nextUsers,
            total: Math.max(0, nextUsers.length),
            mutuals: nextUsers.filter((item) => item.relation === 'mutual').length,
          });
        }
        if (prevFollowers) {
          const nextUsers = prevFollowers.users.map((item) =>
            item.id === target.id ? { ...item, relation: 'follows_you' as const } : item
          );
          queryClient.setQueryData<ReseauPayload>(['reseau', 'followers'], {
            users: nextUsers,
            total: prevFollowers.total,
            mutuals: nextUsers.filter((item) => item.relation === 'mutual').length,
          });
        }
      } else if (action === 'follow') {
        if (prevFollowers) {
          const nextUsers = prevFollowers.users.map((item) =>
            item.id === target.id ? { ...item, relation: 'mutual' as const } : item
          );
          queryClient.setQueryData<ReseauPayload>(['reseau', 'followers'], {
            users: nextUsers,
            total: prevFollowers.total,
            mutuals: nextUsers.filter((item) => item.relation === 'mutual').length,
          });
        }
      }

      return { prevFollowing, prevFollowers };
    },
    onSuccess: (data, { user: target, action }) => {
      notifyProfileUpdated();
      try {
        if (action === 'unfollow') {
          showDynamicIsland({ title: `${target.name} retiré de tes abonnements` });
        } else if (data?.status === 'requested') {
          showDynamicIsland({ title: `Demande envoyée à ${target.name}` });
        } else {
          showDynamicIsland({ title: `Tu suis maintenant ${target.name}` });
        }
      } catch {
        /* noop */
      }
    },
    onError: (error, _vars, context) => {
      if (context?.prevFollowing) {
        queryClient.setQueryData(['reseau', 'following'], context.prevFollowing);
      }
      if (context?.prevFollowers) {
        queryClient.setQueryData(['reseau', 'followers'], context.prevFollowers);
      }
      try {
        showDynamicIsland({
          title: error instanceof Error ? error.message : 'Action impossible',
          subtitle: 'Réessaie dans un instant.',
        });
      } catch {
        /* noop */
      }
    },
    onSettled: () => {
      setBusyId(null);
      void invalidate();
    },
  });

  const requestMutation = useMutation({
    mutationFn: async ({ request, action }: { request: FollowRequestItem; action: 'accept' | 'decline' }) => {
      setBusyId(request.id);
      const response = await fetch('/api/compte/reseau/requests', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ requestId: request.id, action }),
      });
      if (!response.ok) {
        const msg = await readApiError(response, 'Impossible de traiter la demande.');
        throw new Error(msg);
      }
      return response.json();
    },
    onSuccess: (_data, { request, action }) => {
      notifyProfileUpdated();
      try {
        showDynamicIsland({
          title:
            action === 'accept'
              ? `${request.user.name} accepté`
              : `Demande de ${request.user.name} refusée`,
        });
      } catch {
        /* noop */
      }
    },
    onError: (error) => {
      try {
        showDynamicIsland({
          title: error instanceof Error ? error.message : 'Impossible de traiter la demande',
        });
      } catch {
        /* noop */
      }
    },
    onSettled: () => {
      setBusyId(null);
      void invalidate();
    },
  });

  const activeQuery = tab === 0 ? followingQuery : followersQuery;
  const requests = requestsQuery.data?.requests ?? [];

  const newFollowers = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86_400_000;
    return (followersQuery.data?.users ?? []).filter((user) => {
      if (!user.followedAt) return false;
      const time = Date.parse(user.followedAt);
      return Number.isFinite(time) && time >= weekAgo;
    });
  }, [followersQuery.data]);

  const filterUsers = (users: ReseauUser[]) => {
    const needle = search.trim().toLowerCase();
    return users.filter((user) => {
      if (needle) {
        const haystack = `${user.name} ${user.handle} ${user.massif ?? ''}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      if (filter === 1 && user.relation !== 'mutual') return false;
      if (filter === 2 && !user.lastActivityAt) return false;
      return true;
    });
  };

  const renderNewFollowers = () => {
    if (search.trim() || filter > 0 || newFollowers.length === 0) return null;
    return (
      <section className="lkdv-reseau-new" aria-label="Nouveaux abonnés">
        <div className="lkdv-reseau-strip-head">
          <b>Nouveaux</b>
          <span>7 derniers jours</span>
        </div>
        <div className="lkdv-reseau-new-rows">
          {newFollowers.slice(0, 4).map((user) => (
            <div key={user.id} className="lkdv-reseau-new-row">
              <a className="lkdv-reseau-strip-avatar" href={`/profil/${encodeURIComponent(user.handle)}`} aria-label={`Profil de ${user.name}`}>
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatarUrl} alt="" loading="lazy" />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </a>
              <div className="lkdv-reseau-meta">
                <div className="lkdv-reseau-name">
                  <a href={`/profil/${encodeURIComponent(user.handle)}`}><b>{user.name}</b></a>
                  <span className="lkdv-reseau-new-badge">Nouveau</span>
                </div>
                <div className="lkdv-reseau-sub">@{user.handle}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderRequests = () => {
    if (requests.length === 0) return null;
    return (
      <section className="lkdv-reseau-requests" aria-label="Demandes d’abonnement">
        <div className="lkdv-reseau-strip-head">
          <b>Demandes</b>
          <span>{requests.length}</span>
        </div>
        {requests.map((request) => (
          <div key={request.id} className="lkdv-reseau-request">
            <span className="lkdv-reseau-avatar" aria-hidden="true">
              {request.user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={request.user.avatarUrl} alt="" loading="lazy" />
              ) : (
                request.user.name.charAt(0).toUpperCase()
              )}
            </span>
            <div className="lkdv-reseau-meta">
              <div className="lkdv-reseau-name"><b>{request.user.name}</b></div>
              <div className="lkdv-reseau-sub">@{request.user.handle} veut te suivre</div>
            </div>
            <div className="lkdv-reseau-request-actions">
              <button
                type="button"
                className="lkdv-reseau-follow is-accept"
                disabled={busyId === request.id}
                onClick={() => requestMutation.mutate({ request, action: 'accept' })}
                aria-label="Accepter la demande"
                title="Accepter"
              >
                <Check size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="lkdv-reseau-icon"
                disabled={busyId === request.id}
                onClick={() => requestMutation.mutate({ request, action: 'decline' })}
                aria-label="Refuser la demande"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        ))}
      </section>
    );
  };

  const renderList = (kind: 'following' | 'followers') => {
    const paneQuery = kind === 'following' ? followingQuery : followersQuery;
    if (paneQuery.isLoading) {
      return (
        <div className="lkdv-reseau-rows" aria-busy="true">
          {[0, 1, 2].map((index) => <span key={index} className="lkdv-reseau-skel" />)}
        </div>
      );
    }
    if (paneQuery.isError) return <DrawerError onRetry={() => void paneQuery.refetch()} />;
    const paneUsers = filterUsers(paneQuery.data?.users ?? []);
    if (paneUsers.length === 0) {
      return (
        <DrawerEmpty
          title={search || filter > 0 ? 'Aucun résultat' : kind === 'following' ? 'Tu ne suis personne' : 'Personne ne te suit encore'}
        />
      );
    }
    return (
      <div className="lkdv-reseau-rows">
        {paneUsers.map((item) => (
          <UserRow
            key={item.id}
            user={item}
            mode={kind}
            busy={busyId === item.id}
            onFollow={(target) => followMutation.mutate({ user: target, action: 'follow' })}
            onUnfollow={(target) => followMutation.mutate({ user: target, action: 'unfollow' })}
          />
        ))}
      </div>
    );
  };

  const renderPane = (kind: 'following' | 'followers') => (
    <div className="lkdv-reseau-pane" data-pane={kind}>
      <label className="lkdv-reseau-search">
        <Search size={15} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Rechercher un nom, un handle, un massif"
          aria-label="Rechercher dans le réseau"
        />
      </label>
      {kind === 'followers' ? renderRequests() : null}
      {kind === 'followers' ? renderNewFollowers() : null}
      {renderList(kind)}
    </div>
  );

  const activeUsers = activeQuery.data?.users ?? [];
  const filterCounts = activeQuery.data
    ? [
        activeQuery.data.total ?? activeUsers.length,
        activeQuery.data.mutuals ?? activeUsers.filter((item) => item.relation === 'mutual').length,
        activeUsers.filter((item) => Boolean(item.lastActivityAt)).length,
      ]
    : [undefined, undefined, undefined];

  const tabs: DrawerTab[] = [
    {
      id: 'following',
      label: 'Abonnements',
      icon: <User size={18} aria-hidden="true" />,
      count: followingQuery.data?.total,
      render: () => renderPane('following'),
    },
    {
      id: 'followers',
      label: 'Abonnés',
      icon: <Users size={18} aria-hidden="true" />,
      count: followersQuery.data?.total,
      render: () => renderPane('followers'),
    },
  ];

  if (authLoading) {
    return (
      <div className="lkdv-drawer-shell">
        <DrawerSkeleton />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="lkdv-drawer-shell">
        <DrawerAuthRequired title="Connecte-toi pour voir ton réseau" />
      </div>
    );
  }

  return (
    <>
      <DrawerShell
        tabs={tabs}
        activeIndex={tab}
        onIndexChange={setTab}
        secondary={{
          items: FILTERS.map((item, idx) => ({
            id: item.id,
            label: item.label,
            icon: item.icon,
            count: filterCounts[idx],
          })),
          active: filter,
          onChange: setFilter,
          label: 'Filtres du réseau',
        }}
      />
      <style dangerouslySetInnerHTML={{ __html: RESEAU_CSS }} />
    </>
  );
}

export const RESEAU_CSS = `
.lkdv-reseau-pane{display:flex!important;flex-direction:column!important;gap:10px!important;padding:4px 0 10px!important;}
.lkdv-reseau-search{display:flex!important;align-items:center!important;gap:8px!important;height:40px!important;padding:0 12px!important;border-radius:14px!important;background:rgba(255,255,255,.55)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.1)!important;color:var(--label2)!important;flex:none!important;}
.lkdv-reseau-search input{flex:1!important;min-width:0!important;border:0!important;background:none!important;outline:none!important;font:500 13px var(--sf)!important;color:var(--label)!important;}
.lkdv-reseau-search input::placeholder{color:var(--label3)!important;}
.lkdv-reseau-strip,.lkdv-reseau-requests{display:flex!important;flex-direction:column!important;gap:7px!important;padding:10px 12px!important;border-radius:18px!important;background:rgba(255,255,255,.5)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08)!important;}
.lkdv-reseau-strip-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;font:600 12.5px var(--sf)!important;}
.lkdv-reseau-strip-head span{font:500 11px var(--sf)!important;color:var(--label2)!important;}
.lkdv-reseau-strip-avatars{display:flex!important;gap:6px!important;overflow-x:auto!important;scrollbar-width:none!important;padding:1px 0!important;}
.lkdv-reseau-strip-avatars::-webkit-scrollbar{display:none!important;}
.lkdv-reseau-strip-avatar{width:34px!important;height:34px!important;border-radius:50%!important;flex:none!important;display:grid!important;place-items:center!important;background:linear-gradient(155deg,#fff,#DDEBD8)!important;color:#17402C!important;font:700 12px var(--sf)!important;overflow:hidden!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12)!important;}
.lkdv-reseau-strip-avatar img{width:100%!important;height:100%!important;object-fit:cover!important;}
.lkdv-reseau-strip p{margin:0!important;font:400 11.5px/1.35 var(--sf)!important;color:var(--label2)!important;}
.lkdv-reseau-rows{display:flex!important;flex-direction:column!important;gap:6px!important;}
.lkdv-reseau-row{display:grid!important;grid-template-columns:44px minmax(0,1fr) auto!important;align-items:center!important;gap:10px!important;padding:8px 9px!important;border-radius:16px!important;background:rgba(255,255,255,.52)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.07)!important;}
.lkdv-reseau-avatar{width:44px!important;height:44px!important;border-radius:50%!important;display:grid!important;place-items:center!important;overflow:hidden!important;background:linear-gradient(155deg,#fff,#DDEBD8)!important;color:#17402C!important;font:700 14px var(--sf)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12)!important;}
.lkdv-reseau-avatar img{width:100%!important;height:100%!important;object-fit:cover!important;}
.lkdv-reseau-meta{min-width:0!important;}
.lkdv-reseau-name{display:flex!important;align-items:center!important;gap:4px!important;min-width:0!important;}
.lkdv-reseau-name b{font:600 13.5px/1.2 var(--sf)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-reseau-name svg{color:var(--good,#3D7A52)!important;flex:none!important;}
.lkdv-reseau-sub{font:400 11.5px/1.3 var(--sf)!important;color:var(--label2)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-reseau-hint{display:flex!important;align-items:center!important;gap:4px!important;font:500 10.5px/1.3 var(--sf)!important;color:var(--label3)!important;}
.lkdv-reseau-actions{display:flex!important;align-items:center!important;gap:3px!important;}
.lkdv-reseau-follow{display:inline-flex!important;align-items:center!important;gap:4px!important;height:28px!important;padding:0 9px!important;border:0!important;border-radius:999px!important;background:var(--pg,rgba(23,64,44,.12))!important;color:var(--pg-ink,#17402C)!important;font:600 11px var(--sf)!important;cursor:pointer!important;white-space:nowrap!important;}
.lkdv-reseau-follow.on{background:rgba(23,43,36,.07)!important;color:var(--label2)!important;}
.lkdv-reseau-follow.confirm{background:rgba(179,58,44,.12)!important;color:#9C2F22!important;box-shadow:inset 0 0 0 .5px rgba(179,58,44,.2)!important;}
.lkdv-reseau-follow:disabled,.lkdv-reseau-icon:disabled{opacity:.45!important;cursor:default!important;}
.lkdv-reseau-icon{width:28px!important;height:28px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:50%!important;background:rgba(255,255,255,.5)!important;color:var(--label2)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.08)!important;cursor:pointer!important;text-decoration:none!important;}
.lkdv-reseau-icon.on{color:#8a6418!important;background:rgba(232,192,104,.25)!important;}
.lkdv-reseau-request{display:grid!important;grid-template-columns:40px minmax(0,1fr) auto!important;align-items:center!important;gap:8px!important;}
.lkdv-reseau-request .lkdv-reseau-avatar{width:40px!important;height:40px!important;}
.lkdv-reseau-request-actions{display:flex!important;align-items:center!important;gap:3px!important;}
.lkdv-reseau-skel{display:block!important;height:60px!important;border-radius:16px!important;background:linear-gradient(90deg,rgba(255,255,255,.35),rgba(255,255,255,.7),rgba(255,255,255,.35))!important;background-size:200% 100%!important;animation:lkdvDrawerShimmer 1.4s ease-in-out infinite!important;}
.lkdv-reseau-new,.lkdv-reseau-suggest{display:flex!important;flex-direction:column!important;gap:6px!important;padding:10px 12px!important;border-radius:18px!important;background:rgba(255,255,255,.48)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08)!important;}
.lkdv-reseau-new-rows{display:flex!important;flex-direction:column!important;gap:6px!important;}
.lkdv-reseau-new-row{display:grid!important;grid-template-columns:34px minmax(0,1fr) auto!important;align-items:center!important;gap:8px!important;}
.lkdv-reseau-new-row .lkdv-reseau-strip-avatar{width:34px!important;height:34px!important;}
.lkdv-reseau-new-badge{display:inline-flex!important;align-items:center!important;height:17px!important;padding:0 6px!important;border-radius:999px!important;background:rgba(61,122,82,.12)!important;color:#2C5E3E!important;font:600 8.5px var(--sf)!important;letter-spacing:.03em!important;text-transform:uppercase!important;}
.lkdv-reseau-follow{width:40px!important;height:32px!important;padding:0!important;justify-content:center!important;background:#17402C!important;color:#fff!important;box-shadow:0 4px 12px rgba(23,64,44,.22)!important;}
.lkdv-reseau-follow.on{background:linear-gradient(180deg,rgba(255,255,255,.78),rgba(255,255,255,.5))!important;color:#17402C!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.14),0 3px 10px rgba(23,43,36,.08)!important;}
.lkdv-reseau-follow.confirm{background:rgba(179,58,44,.12)!important;color:#9C2F22!important;box-shadow:inset 0 0 0 .5px rgba(179,58,44,.25)!important;}
.lkdv-reseau-icon{width:40px!important;height:32px!important;border-radius:999px!important;background:linear-gradient(180deg,rgba(255,255,255,.78),rgba(255,255,255,.5))!important;color:#17402C!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.14),0 3px 10px rgba(23,43,36,.08)!important;}
@media (max-width:380px){.lkdv-reseau-row{grid-template-columns:40px minmax(0,1fr) auto!important;gap:7px!important;}.lkdv-reseau-avatar{width:40px!important;height:40px!important;}.lkdv-reseau-icon:nth-of-type(3){display:none!important;}}
`;
