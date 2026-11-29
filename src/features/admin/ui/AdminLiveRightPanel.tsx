'use client';

import React, { useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Heart,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AdminCountry,
  AdminHubId,
  AdminModerationItem,
  AdminOrder,
  AdminShopProduct,
  AdminSnapshot,
} from '@/features/admin/types';
import { resolveCountryDisplayName } from '@/features/admin/engine/prefillEngine';

function formatShortTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
  } catch {
    return '';
  }
}

export function AdminLiveRightPanel({
  snapshot,
  activeHub,
  onClose,
  onNavigateHub,
  onOpenNewProduct,
  onOpenNewKit,
  onOpenOrder,
  onPrefillKitFromCountry,
  onPrefillGuideFromCountry,
  onResolveModeration,
  onQuickCreateByPrompt,
  onImportCsvClick,
}: {
  snapshot: AdminSnapshot;
  activeHub: AdminHubId;
  onClose: () => void;
  onNavigateHub: (hub: AdminHubId) => void;
  onOpenNewProduct: (seedName?: string) => void;
  onOpenNewKit: () => void;
  onOpenOrder: (order: AdminOrder) => void;
  onPrefillKitFromCountry: (country: AdminCountry) => void;
  onPrefillGuideFromCountry: (country: AdminCountry) => void;
  onResolveModeration: (item: AdminModerationItem, approve: boolean) => void;
  onQuickCreateByPrompt: (prompt: string) => void;
  onImportCsvClick: () => void;
}) {
  const [tab, setTab] = useState<'flux' | 'prefill'>('flux');
  const [quickPrompt, setQuickPrompt] = useState('');

  const topProduct: AdminShopProduct | undefined = snapshot.products[0];
  const topKit = snapshot.kits[0];
  const featuredCountries = snapshot.countries.filter((c) =>
    ['NP', 'IS', 'MA', 'NO', 'PE', 'NZ'].includes(c.country_iso_a2.toUpperCase()),
  );

  const pendingWireOrders = snapshot.orders
    .filter((o) => o.status === 'pending' || (o.payment_method === 'virement' && o.payment_state === 'pending'))
    .slice(0, 3);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    onQuickCreateByPrompt(quickPrompt.trim());
    setQuickPrompt('');
  };

  return (
    <aside className="adm-right-rail flex h-fit flex-col p-5">
      {/* Header à onglets numérotés pastel (1 Corail / 2 Lavande) + bouton × */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('flux')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12px] transition-all ${
              tab === 'flux'
                ? 'bg-white font-medium text-[#242424] shadow-[0_2px_10px_rgba(36,36,36,0.05)]'
                : 'text-[#8D8D9B] hover:text-[#242424]'
            }`}
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F39E9E] text-[10.5px] font-semibold text-white">
              1
            </span>
            <span>Flux live</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('prefill')}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[12px] transition-all ${
              tab === 'prefill'
                ? 'bg-white font-medium text-[#242424] shadow-[0_2px_10px_rgba(36,36,36,0.05)]'
                : 'text-[#8D8D9B] hover:text-[#242424]'
            }`}
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D0CCFF] text-[10.5px] font-semibold text-white">
              2
            </span>
            <span>Liaisons</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="adm-circle-btn !h-7 !w-7 shrink-0"
          aria-label="Replier le panneau latéral"
        >
          <X size={13} />
        </button>
      </div>

      {/* Accroche centrale fidèle à "Support and guidance here!" */}
      <div className="mt-6 mb-5 text-center">
        <p className="text-[11px] text-[#8D8D9B]">
          {tab === 'flux' ? 'Décisions & alertes en direct' : 'Zéro double saisie entre les tables'}
        </p>
        <h2 className="mt-1 text-[23px] leading-[1.18] font-medium tracking-[-0.02em] text-[#242424]">
          {tab === 'flux' ? (
            <>
              Pilotage rapide
              <br />
              &amp; flux terrain
            </>
          ) : (
            <>
              Ponts intelligents
              <br />
              &amp; préremplissage
            </>
          )}
        </h2>
      </div>

      {/* 3 Vignettes Pastel Floutées (Lavande / Corail / Rose-Lilas) */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onOpenNewProduct()}
          className="group relative flex h-[102px] flex-col justify-between overflow-hidden rounded-[18px] p-2.5 text-left transition-transform hover:-translate-y-0.5"
          style={{
            background: 'linear-gradient(150deg, #CEC9FF 0%, #DFDCFF 65%, #F0EEFF 100%)',
          }}
        >
          {topProduct?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={topProduct.image}
              alt=""
              className="pointer-events-none absolute -right-2 -bottom-2 h-14 w-14 rounded-xl object-cover opacity-55 transition-transform group-hover:scale-105"
            />
          )}
          <span className="relative z-10 text-[11.5px] font-semibold text-[#242424]">
            Catalogue
          </span>
          <span className="relative z-10 rounded-lg bg-white/75 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-[#242424] backdrop-blur-sm w-fit">
            {snapshot.kpis.totalProducts} réf.
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenNewKit}
          className="group relative flex h-[102px] flex-col justify-between overflow-hidden rounded-[18px] p-2.5 text-left transition-transform hover:-translate-y-0.5"
          style={{
            background: 'linear-gradient(150deg, #F39E9E 0%, #F8BCB4 65%, #FCE8E4 100%)',
          }}
        >
          {topKit?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={topKit.image}
              alt=""
              className="pointer-events-none absolute -right-2 -bottom-2 h-14 w-14 rounded-xl object-cover opacity-55 transition-transform group-hover:scale-105"
            />
          )}
          <span className="relative z-10 text-[11.5px] font-semibold text-[#242424]">
            Kits prêts
          </span>
          <span className="relative z-10 rounded-lg bg-white/75 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-[#242424] backdrop-blur-sm w-fit">
            {snapshot.kpis.totalKits} kits
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateHub('contenu')}
          className="group relative flex h-[102px] flex-col justify-between overflow-hidden rounded-[18px] p-2.5 text-left transition-transform hover:-translate-y-0.5"
          style={{
            background: 'linear-gradient(150deg, #E2CFF7 0%, #F3D6E4 65%, #FCF1F6 100%)',
          }}
        >
          <span className="relative z-10 text-[11.5px] font-semibold text-[#242424]">
            Pays
          </span>
          <span className="relative z-10 rounded-lg bg-white/75 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-[#242424] backdrop-blur-sm w-fit">
            {snapshot.kpis.totalCountries} pays
          </span>
        </button>
      </div>

      {/* Séparateur central fin */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[rgba(36,36,36,0.06)]" />
        <span className="text-[11px] text-[#8D8D9B]">
          {tab === 'flux'
            ? `${snapshot.moderation.length + pendingWireOrders.length} éléments prioritaires`
            : `Actif : ${activeHub}`}
        </span>
        <div className="h-px flex-1 bg-[rgba(36,36,36,0.06)]" />
      </div>

      {/* Corps scrollable : Flux Modération OU Ponts de Préremplissage */}
      <div className="adm-thin-scroll max-h-[370px] space-y-4 overflow-y-auto pr-1">
        {tab === 'flux' ? (
          <>
            {pendingWireOrders.map((ord) => (
              <div key={ord.id} className="group flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F39E9E]/25 text-[11px] font-semibold text-[#7A2929]">
                  €
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-[#242424]">{ord.customer_name}</p>
                    <span className="shrink-0 text-[10.5px] text-[#8D8D9B]">{formatShortTime(ord.created_at)}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#595966]">
                    Commande <strong>{ord.order_number}</strong> ({ord.total_eur} €) ·{' '}
                    {ord.payment_method === 'virement' ? 'Virement à confirmer' : 'En attente'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-3 text-[#8D8D9B]">
                    <button
                      type="button"
                      onClick={() => onOpenOrder(ord)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#242424] hover:underline"
                    >
                      <Pencil size={11.5} /> Inspecter &amp; traiter
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {snapshot.moderation.slice(0, 6).map((item) => (
              <div key={`${item.source}-${item.id}`} className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D0CCFF]/45 text-[11px] font-semibold text-[#3E378B]">
                  {item.author_name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[13px] font-medium text-[#242424]">{item.author_name}</p>
                    <span className="shrink-0 text-[10.5px] text-[#8D8D9B]">{formatShortTime(item.created_at)}</span>
                  </div>
                  <p className="mt-0.5 text-[12px] leading-snug text-[#595966]">
                    <span className="font-medium text-[#242424]">{item.title}</span> — {item.excerpt}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onResolveModeration(item, true)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#D0CCFF]/35 px-2.5 py-0.5 text-[11px] font-medium text-[#3E378B] transition-colors hover:bg-[#D0CCFF]/60"
                      title="Valider en 1 clic"
                    >
                      <Check size={11} /> Valider
                    </button>
                    <button
                      type="button"
                      onClick={() => onResolveModeration(item, false)}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F39E9E]/25 px-2.5 py-0.5 text-[11px] font-medium text-[#7A2929] transition-colors hover:bg-[#F39E9E]/45"
                      title="Écarter"
                    >
                      <Heart size={10.5} className="fill-[#F39E9E] text-[#F39E9E]" /> Rejeter
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateHub(item.source === 'contribution' ? 'economie' : 'communaute')}
                      className="text-[#8D8D9B] hover:text-[#242424]"
                      title="Voir dans le hub"
                    >
                      <Link2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {pendingWireOrders.length === 0 && snapshot.moderation.length === 0 && (
              <p className="py-8 text-center text-[12.5px] text-[#8D8D9B]">
                Toutes les files de modération et virements sont à jour.
              </p>
            )}
          </>
        ) : (
          <div className="space-y-2.5">
            <p className="text-[11.5px] text-[#595966]">
              Cliquez sur une destination réelle pour générer un <strong>Kit</strong> ou un{' '}
              <strong>Guide</strong> déjà prérempli (climat, produits, tags, lecture) :
            </p>
            {featuredCountries.slice(0, 5).map((country) => {
              const name = resolveCountryDisplayName(country);
              return (
                <div
                  key={country.id}
                  className="flex items-center justify-between gap-2 rounded-[16px] bg-white/85 px-3.5 py-2.5 shadow-[0_2px_8px_rgba(36,36,36,0.03)]"
                >
                  <div>
                    <p className="text-[13px] font-medium text-[#242424]">
                      {name}{' '}
                      <span className="text-[11px] font-normal text-[#8D8D9B]">({country.country_iso_a2})</span>
                    </p>
                    <p className="text-[11px] text-[#8D8D9B]">Préremplir depuis la fiche pays</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPrefillKitFromCountry(country)}
                      className="adm-badge-lavender-soft cursor-pointer hover:bg-[#D0CCFF]/55"
                    >
                      + Kit
                    </button>
                    <button
                      type="button"
                      onClick={() => onPrefillGuideFromCountry(country)}
                      className="adm-badge-coral-soft cursor-pointer hover:bg-[#F39E9E]/45"
                    >
                      + Guide
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pied de panneau fidèle à "Files · Images · Audio Chat · +" + barre d'envoi */}
      <div className="mt-5 pt-3 border-t border-[rgba(36,36,36,0.05)]">
        <div className="mb-2.5 flex items-center justify-between gap-1 whitespace-nowrap">
          <button
            type="button"
            onClick={onImportCsvClick}
            className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1.5 text-[11px] text-[#242424] shadow-[0_1px_4px_rgba(36,36,36,0.04)] hover:bg-white"
          >
            <FileSpreadsheet size={12} strokeWidth={1.8} />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenNewProduct()}
            className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1.5 text-[11px] text-[#242424] shadow-[0_1px_4px_rgba(36,36,36,0.04)] hover:bg-white"
          >
            <ImageIcon size={12} strokeWidth={1.8} />
            <span>Produit</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewKit}
            className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1.5 text-[11px] text-[#242424] shadow-[0_1px_4px_rgba(36,36,36,0.04)] hover:bg-white"
          >
            <Sparkles size={12} strokeWidth={1.8} />
            <span>Kit auto</span>
          </button>
          <button
            type="button"
            onClick={() => setTab(tab === 'flux' ? 'prefill' : 'flux')}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/85 text-[#242424] shadow-[0_1px_4px_rgba(36,36,36,0.04)] hover:bg-white"
            aria-label="Basculer vers les ponts de préremplissage"
          >
            <Plus size={12.5} />
          </button>
        </div>

        <form onSubmit={handleQuickSubmit} className="relative flex items-center">
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Créer et préremplir ex: Osprey Exos 58…"
            className="w-full rounded-full border border-white bg-white/92 py-2.5 pr-10 pl-4 text-[12.5px] text-[#242424] placeholder:text-[#8D8D9B] shadow-[0_2px_10px_rgba(36,36,36,0.04)] focus:outline-none focus:ring-2 focus:ring-[#D0CCFF]"
          />
          <button
            type="submit"
            aria-label="Lancer le préremplissage"
            className="absolute right-2 flex h-7 w-7 items-center justify-center rounded-full text-[#242424] transition-colors hover:bg-[#D0CCFF]/40"
          >
            <Send size={13.5} strokeWidth={1.8} />
          </button>
        </form>
      </div>
    </aside>
  );
}
