'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Search, Sparkles, X } from 'lucide-react';
import type { AdminDrawerState, AdminHubId, AdminSnapshot } from '@/features/admin/types';
import { resolveCountryDisplayName } from '@/features/admin/engine/prefillEngine';

interface PaletteHit {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  badge?: string;
  onSelect: () => void;
}

export function AdminCommandPalette({
  open,
  onClose,
  snapshot,
  onSelectHub,
  onOpenDrawer,
}: {
  open: boolean;
  onClose: () => void;
  snapshot: AdminSnapshot;
  onSelectHub: (hub: AdminHubId) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
}) {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const hits = useMemo<PaletteHit[]>(() => {
    const q = query.trim().toLowerCase();

    const quickActions: PaletteHit[] = [
      {
        id: 'act-new-prod',
        category: 'Action rapide',
        title: '+ Créer un nouveau produit prérempli',
        subtitle: 'Slug, SKU, TVA, marge et SEO auto-calculés',
        badge: 'Catalogue',
        onSelect: () => onOpenDrawer({ kind: 'product', isNew: true }),
      },
      {
        id: 'act-new-kit',
        category: 'Action rapide',
        title: '+ Composer un Kit depuis le catalogue',
        subtitle: 'Agrège poids, prix et saisons automatiquement',
        badge: 'Kits',
        onSelect: () => onOpenDrawer({ kind: 'kit', isNew: true }),
      },
      {
        id: 'act-new-guide',
        category: 'Action rapide',
        title: '+ Rédiger un Guide éditorial',
        subtitle: 'Temps de lecture et extrait auto-générés',
        badge: 'Guides',
        onSelect: () => onOpenDrawer({ kind: 'guide', isNew: true }),
      },
    ];

    const productHits: PaletteHit[] = snapshot.products.map((p) => ({
      id: `prod-${p.id}`,
      category: 'Produit',
      title: p.name,
      subtitle: `${p.brand} · ${p.price_eur} € · Stock ${p.stock}`,
      badge: p.category_main || p.category,
      onSelect: () => onOpenDrawer({ kind: 'product', product: p }),
    }));

    const kitHits: PaletteHit[] = snapshot.kits.map((k) => ({
      id: `kit-${k.id}`,
      category: 'Kit',
      title: k.nom,
      subtitle: `${k.nb_articles} articles · ${(k.poids_total_g / 1000).toFixed(1)} kg · ${Math.round(k.prix_cents / 100)} €`,
      badge: k.destination || 'Kit',
      onSelect: () => onOpenDrawer({ kind: 'kit', kit: k }),
    }));

    const orderHits: PaletteHit[] = snapshot.orders.slice(0, 60).map((o) => ({
      id: `ord-${o.id}`,
      category: 'Commande',
      title: `${o.order_number} — ${o.customer_name}`,
      subtitle: `${o.total_eur} € · ${o.status}`,
      badge: o.payment_method || 'Commande',
      onSelect: () => onOpenDrawer({ kind: 'order', order: o }),
    }));

    const countryHits: PaletteHit[] = snapshot.countries.map((c) => {
      const name = resolveCountryDisplayName(c);
      return {
        id: `ctry-${c.id}`,
        category: 'Pays',
        title: `${name} (${c.country_iso_a2})`,
        subtitle: `Statut : ${c.status}`,
        badge: 'Fiche Pays',
        onSelect: () => onOpenDrawer({ kind: 'country', country: c }),
      };
    });

    const userHits: PaletteHit[] = snapshot.users.slice(0, 80).map((u) => ({
      id: `usr-${u.id}`,
      category: 'Membre',
      title: u.full_name || u.email || 'Membre',
      subtitle: `${u.email || ''} · Trust ${u.trust_score ?? 50}/100`,
      badge: u.role || 'user',
      onSelect: () => onOpenDrawer({ kind: 'user', user: u }),
    }));

    const all = [...quickActions, ...productHits, ...kitHits, ...orderHits, ...countryHits, ...userHits];
    if (!q) return all.slice(0, 12);

    return all
      .filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.subtitle.toLowerCase().includes(q) ||
          h.category.toLowerCase().includes(q),
      )
      .slice(0, 18);
  }, [query, snapshot, onOpenDrawer]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[rgba(36,36,36,0.2)] pt-[11vh] backdrop-blur-[5px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Palette de recherche globale Admin"
        className="relative z-10 w-full max-w-[620px] overflow-hidden rounded-[26px] border border-white bg-[rgba(255,255,255,0.95)] shadow-[0_28px_90px_rgba(36,36,36,0.16)] backdrop-blur-2xl"
      >
        <div className="flex items-center gap-3 border-b border-[rgba(36,36,36,0.06)] px-5 py-4">
          <Search size={18} className="text-[#8D8D9B]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit, kit, commande, pays, membre ou action…"
            className="flex-1 bg-transparent text-[15px] text-[#242424] placeholder:text-[#8D8D9B] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="adm-circle-btn !h-8 !w-8"
            aria-label="Fermer la recherche"
          >
            <X size={14} />
          </button>
        </div>

        <div className="adm-thin-scroll max-h-[400px] overflow-y-auto p-2.5">
          {hits.map((hit) => (
            <button
              key={hit.id}
              type="button"
              onClick={() => {
                hit.onSelect();
                onClose();
              }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#D0CCFF]/25"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-medium text-[#8D8D9B]">{hit.category}</span>
                  {hit.badge && <span className="adm-badge-neutral !py-0.5 !text-[10px]">{hit.badge}</span>}
                </div>
                <p className="truncate text-[13.5px] font-medium text-[#242424]">{hit.title}</p>
                <p className="truncate text-[11.5px] text-[#8D8D9B]">{hit.subtitle}</p>
              </div>
              <ArrowUpRight size={15} className="shrink-0 text-[#8D8D9B]" />
            </button>
          ))}

          {hits.length === 0 && query.trim() && (
            <div className="px-4 py-8 text-center">
              <p className="text-[13px] text-[#8D8D9B]">Aucun résultat pour « {query} ».</p>
              <button
                type="button"
                onClick={() => {
                  onOpenDrawer({
                    kind: 'product',
                    isNew: true,
                    product: { name: query.trim() },
                    sourceLabel: 'Recherche rapide',
                  });
                  onClose();
                }}
                className="adm-ink-pill mt-3"
              >
                <Sparkles size={13.5} /> Créer le produit « {query.trim()} » prérempli
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[rgba(36,36,36,0.05)] bg-[#FAFAFD] px-5 py-2.5 text-[11px] text-[#8D8D9B]">
          <span>Raccourci : ⌘K / Ctrl+K · Échap pour fermer</span>
          <div className="flex gap-2">
            {(['pilotage', 'catalogue', 'commandes', 'contenu'] as AdminHubId[]).map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => {
                  onSelectHub(h);
                  onClose();
                }}
                className="hover:text-[#242424] hover:underline"
              >
                /{h}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
