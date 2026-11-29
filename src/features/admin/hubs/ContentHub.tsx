'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Search, Sparkles } from 'lucide-react';
import type { AdminCountry, AdminDrawerState, AdminSnapshot } from '@/features/admin/types';
import {
  prefillGuideFromCountry,
  prefillKitFromCountry,
  resolveCountryDisplayName,
} from '@/features/admin/engine/prefillEngine';
import { AdminBentoCard, AdminHeroHeader } from '@/features/admin/ui/AdminPrimitives';

export function ContentHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onOpenDrawer,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [page, setPage] = useState(1);
  const pageSize = 40;

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.countries.filter((c) => {
      if (statusFilter === 'published' && c.status !== 'published') return false;
      if (statusFilter === 'draft' && c.status === 'published') return false;
      if (!q) return true;
      const name = resolveCountryDisplayName(c).toLowerCase();
      return (
        name.includes(q) ||
        c.country_iso_a2.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q)
      );
    });
  }, [snapshot.countries, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCountries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCountries = filteredCountries.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleCreateKitFromCountry = (c: AdminCountry) => {
    const { kitDraft, recommendedProductIds } = prefillKitFromCountry(c, snapshot.products);
    onOpenDrawer({
      kind: 'kit',
      isNew: true,
      kit: kitDraft,
      preselectedProductIds: recommendedProductIds,
      sourceLabel: resolveCountryDisplayName(c),
    });
  };

  const handleCreateGuideFromCountry = (c: AdminCountry) => {
    const guideDraft = prefillGuideFromCountry(c, snapshot.kits, snapshot.currentAdminId);
    onOpenDrawer({
      kind: 'guide',
      isNew: true,
      guide: guideDraft,
      sourceLabel: resolveCountryDisplayName(c),
    });
  };

  return (
    <div>
      <AdminHeroHeader
        title="Fiches Pays & Guides"
        subTabs={[
          { id: 'countries', label: 'Fiches Pays mondiales', count: snapshot.countries.length },
          { id: 'guides', label: 'Guides éditoriaux', count: snapshot.guides.length },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
        primaryActionLabel="Nouveau guide"
        onPrimaryAction={() => onOpenDrawer({ kind: 'guide', isNew: true })}
      />

      {subTab === 'countries' && (
        <div className="space-y-4">
          <div className="adm-bento-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <div className="relative flex-1 max-w-[380px]">
              <Search size={14.5} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8D8D9B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher parmi les 195 pays (nom, code ISO)…"
                className="adm-input !rounded-full !py-2 !pl-9 !text-[13px]"
              />
            </div>

            <div className="flex items-center gap-1 rounded-full bg-[#F4F3FA] p-1">
              {(
                [
                  ['all', 'Tous'],
                  ['published', 'Publiés'],
                  ['draft', 'Brouillons / À vérifier'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`rounded-full px-3 py-1 text-[12px] transition-all ${
                    statusFilter === id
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
                  <th>Destination</th>
                  <th>Code ISO</th>
                  <th>Meilleure période Trek</th>
                  <th>Budget / jour</th>
                  <th>Statut</th>
                  <th className="text-right">Ponts Préremplissage &amp; Édition</th>
                </tr>
              </thead>
              <tbody>
                {pagedCountries.map((c) => {
                  const name = resolveCountryDisplayName(c);
                  const period = String((c.climat ?? {}).meilleure_periode_trek ?? 'Toute l’année');
                  const budgetMoy = (c.budget ?? {}).budget_jour_moyen;
                  return (
                    <tr key={c.id}>
                      <td className="font-medium">{name}</td>
                      <td className="text-[#8D8D9B]">{c.country_iso_a2}</td>
                      <td className="max-w-[220px] truncate text-[#595966]">{period}</td>
                      <td className="text-[#595966]">{budgetMoy ? `${budgetMoy} €` : '—'}</td>
                      <td>
                        <span
                          className={
                            c.status === 'published' ? 'adm-badge-lavender-soft' : 'adm-badge-coral-soft'
                          }
                        >
                          {c.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCreateKitFromCountry(c)}
                            className="adm-badge-lavender-soft cursor-pointer hover:bg-[#D0CCFF]/55"
                            title="Créer un Kit prérempli pour ce pays"
                          >
                            <Sparkles size={11.5} /> + Kit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCreateGuideFromCountry(c)}
                            className="adm-badge-coral-soft cursor-pointer hover:bg-[#F39E9E]/45"
                            title="Créer un Guide prérempli pour ce pays"
                          >
                            <BookOpen size={11.5} /> + Guide
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDrawer({ kind: 'country', country: c })}
                            className="adm-corner-arrow !h-8 !w-8"
                            title="Éditer la fiche pays"
                          >
                            <ArrowUpRight size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[rgba(36,36,36,0.05)] px-5 py-3 text-[12px] text-[#595966]">
                <span>
                  Page {safePage} sur {totalPages} ({filteredCountries.length} pays)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="adm-primary-pill !py-1 disabled:opacity-40"
                  >
                    Précédent
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="adm-primary-pill !py-1 disabled:opacity-40"
                  >
                    Suivant
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'guides' && (
        <div className="grid grid-cols-12 gap-5">
          {snapshot.guides.map((g) => (
            <AdminBentoCard
              key={g.id}
              className="col-span-12 md:col-span-6"
              title={g.title}
              subtitle={`${g.category || 'Guide'} · ${g.destination || 'Général'} · ${g.read_time ?? 6} min`}
              onAction={() => onOpenDrawer({ kind: 'guide', guide: g })}
            >
              <div className="flex items-start gap-4">
                {g.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={g.image}
                    alt={g.alt || g.title}
                    className="h-20 w-24 shrink-0 rounded-2xl object-cover"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[13px] leading-relaxed text-[#595966]">
                    {g.excerpt || 'Guide terrain Le Kit du Voyageur.'}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(g.tags ?? []).slice(0, 4).map((t) => (
                      <span key={t} className="adm-badge-neutral !text-[10.5px]">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </AdminBentoCard>
          ))}
        </div>
      )}
    </div>
  );
}
