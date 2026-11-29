'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, Search, X } from 'lucide-react';
import type { AdminDrawerState, AdminModerationItem, AdminSnapshot } from '@/features/admin/types';
import { AdminBentoCard, AdminHeroHeader } from '@/features/admin/ui/AdminPrimitives';

export function CommunityHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onOpenDrawer,
  onResolveModeration,
  onExportUsersCsv,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
  onResolveModeration: (item: AdminModerationItem, approve: boolean) => void;
  onExportUsersCsv: () => void;
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'moderateur' | 'user'>('all');

  const orderCountByUser = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of snapshot.orders) {
      if (o.user_id) map.set(o.user_id, (map.get(o.user_id) ?? 0) + 1);
    }
    return map;
  }, [snapshot.orders]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.users.filter((u) => {
      const r = u.role || 'user';
      if (roleFilter !== 'all' && r !== roleFilter) return false;
      if (!q) return true;
      return (
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q)
      );
    });
  }, [snapshot.users, search, roleFilter]);

  return (
    <div>
      <AdminHeroHeader
        title="Communauté & Modération"
        subTabs={[
          { id: 'members', label: 'Membres', count: snapshot.users.length },
          { id: 'moderation', label: 'Signalements & Modération', count: snapshot.moderation.length },
          { id: 'clubs', label: 'Clubs actifs', count: snapshot.clubs.length },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
        onExportCsv={onExportUsersCsv}
      />

      {subTab === 'members' && (
        <div className="space-y-4">
          <div className="adm-bento-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="relative flex-1 max-w-[360px]">
              <Search size={14.5} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8D8D9B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un membre par nom ou email…"
                className="adm-input !rounded-full !py-2 !pl-9 !text-[13px]"
              />
            </div>

            <div className="flex items-center gap-1 rounded-full bg-[#F4F3FA] p-1">
              {(
                [
                  ['all', 'Tous'],
                  ['admin', 'Admins'],
                  ['moderateur', 'Modérateurs'],
                  ['user', 'Membres'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRoleFilter(id)}
                  className={`rounded-full px-3 py-1 text-[12px] transition-all ${
                    roleFilter === id
                      ? 'bg-white font-medium text-[#242424] shadow-sm'
                      : 'text-[#8D8D9B] hover:text-[#242424]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="adm-bento-card overflow-hidden">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Membre</th>
                  <th>Rôle</th>
                  <th>Fidélité</th>
                  <th>Confiance</th>
                  <th>Commandes</th>
                  <th>Inscription</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.slice(0, 80).map((u) => {
                  const ordCount = orderCountByUser.get(u.id) ?? 0;
                  const trust = u.trust_score ?? 50;
                  return (
                    <tr key={u.id}>
                      <td>
                        <p className="font-medium text-[#242424]">{u.full_name || 'Explorateur LKDV'}</p>
                        <p className="text-[11.5px] text-[#8D8D9B]">{u.email || '—'}</p>
                      </td>
                      <td>
                        <span
                          className={
                            u.role === 'admin'
                              ? 'adm-badge-lavender'
                              : u.role === 'moderateur'
                                ? 'adm-badge-lavender-soft'
                                : 'adm-badge-neutral'
                          }
                        >
                          {u.role || 'user'}
                        </span>
                      </td>
                      <td className="text-[#595966] capitalize">{u.loyalty_level || 'Découverte'}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#ECECF4]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, Math.max(8, trust))}%`,
                                backgroundColor: trust >= 40 ? '#D0CCFF' : '#F39E9E',
                              }}
                            />
                          </div>
                          <span className="text-[12px] text-[#595966]">{trust}</span>
                        </div>
                      </td>
                      <td>{ordCount}</td>
                      <td className="text-[#8D8D9B]">
                        {new Date(u.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => onOpenDrawer({ kind: 'user', user: u })}
                          className="adm-corner-arrow !h-8 !w-8"
                          title="Inspecter & modifier rôle / confiance"
                        >
                          <ArrowUpRight size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'moderation' && (
        <div className="space-y-3">
          {snapshot.moderation.length === 0 ? (
            <AdminBentoCard
              title="File de modération à jour"
              subtitle="Aucun signalement Post, Club ou contribution en souffrance."
            >
              <p className="py-6 text-[13px] text-[#8D8D9B]">
                Les signalements issus de <code>post_reports</code>, <code>club_reports</code> et{' '}
                <code>pending_contributions</code> apparaissent ici en temps réel.
              </p>
            </AdminBentoCard>
          ) : (
            snapshot.moderation.map((item) => (
              <div
                key={`${item.source}-${item.id}`}
                className="adm-bento-card flex items-center justify-between gap-4 px-6 py-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={
                        item.source === 'contribution' ? 'adm-badge-lavender-soft' : 'adm-badge-coral-soft'
                      }
                    >
                      {item.source === 'post_report'
                        ? 'Signalement Post'
                        : item.source === 'club_report'
                          ? 'Signalement Club'
                          : 'Contribution XP'}
                    </span>
                    <span className="text-[12px] font-medium text-[#242424]">{item.author_name}</span>
                    <span className="text-[11.5px] text-[#8D8D9B]">{item.subtitle}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] font-medium text-[#242424]">{item.title}</p>
                  <p className="mt-0.5 text-[12.5px] text-[#595966]">{item.excerpt}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveModeration(item, true)}
                    className="adm-primary-pill !bg-[#D0CCFF]/45 hover:!bg-[#D0CCFF]/70"
                  >
                    <Check size={14} /> Valider
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveModeration(item, false)}
                    className="adm-primary-pill !bg-[#F39E9E]/30 !text-[#7A2929] hover:!bg-[#F39E9E]/55"
                  >
                    <X size={14} /> Écarter
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'clubs' && (
        <div className="grid grid-cols-12 gap-4">
          {snapshot.clubs.map((club) => (
            <AdminBentoCard
              key={club.id}
              className="col-span-12 md:col-span-4"
              title={club.name}
              subtitle={`${club.sport || 'Outdoor'} · ${club.city || 'France'}`}
            >
              <div className="flex items-center justify-between pt-2">
                <span className="adm-badge-lavender-soft">
                  {club.members_count || 1} membre{(club.members_count || 1) > 1 ? 's' : ''}
                </span>
                <Link
                  href={`/clubs/${club.slug || club.id}`}
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#242424] hover:underline"
                >
                  Ouvrir le club <ArrowUpRight size={13.5} />
                </Link>
              </div>
            </AdminBentoCard>
          ))}
        </div>
      )}
    </div>
  );
}
