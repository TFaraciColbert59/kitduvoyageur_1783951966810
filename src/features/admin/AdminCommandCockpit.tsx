'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type {
  AdminCountry,
  AdminDrawerState,
  AdminHubId,
  AdminModerationItem,
  AdminSnapshot,
} from '@/features/admin/types';
import {
  prefillGuideFromCountry,
  prefillKitFromCountry,
  prefillProductDerivedFields,
  resolveCountryDisplayName,
} from '@/features/admin/engine/prefillEngine';
import { ADMIN_HUBS, AdminTopBar } from '@/features/admin/ui/AdminPrimitives';
import { AdminLiveRightPanel } from '@/features/admin/ui/AdminLiveRightPanel';
import { AdminCommandPalette } from '@/features/admin/ui/AdminCommandPalette';
import { AdminEntityDrawers } from '@/features/admin/drawers/AdminEntityDrawers';
import { OverviewHub } from '@/features/admin/hubs/OverviewHub';
import { CatalogueHub } from '@/features/admin/hubs/CatalogueHub';
import { CommerceHub } from '@/features/admin/hubs/CommerceHub';
import { CommunityHub } from '@/features/admin/hubs/CommunityHub';
import { ContentHub } from '@/features/admin/hubs/ContentHub';
import { EconomyOpsHub } from '@/features/admin/hubs/EconomyOpsHub';

const DEFAULT_SUBTAB_BY_HUB: Record<AdminHubId, string> = {
  pilotage: 'all',
  catalogue: 'products',
  commandes: 'all',
  communaute: 'members',
  contenu: 'countries',
  economie: 'rewards',
};

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const content = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminCommandCockpit() {
  const searchParams = useSearchParams();
  const initialHubParam = searchParams?.get('hub') as AdminHubId | null;
  const initialTabParam = searchParams?.get('tab');

  const validInitialHub: AdminHubId =
    initialHubParam && ADMIN_HUBS.some((h) => h.id === initialHubParam)
      ? initialHubParam
      : 'pilotage';

  const [activeHub, setActiveHub] = useState<AdminHubId>(validInitialHub);
  const [subTabs, setSubTabs] = useState<Record<AdminHubId, string>>(() => ({
    ...DEFAULT_SUBTAB_BY_HUB,
    ...(initialTabParam ? { [validInitialHub]: initialTabParam } : {}),
  }));

  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyMutation, setBusyMutation] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [drawer, setDrawer] = useState<AdminDrawerState>({ kind: 'closed' });
  const [toastMsg, setToastMsg] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' = 'success') => {
    setToastMsg({ text, tone });
    setTimeout(() => setToastMsg(null), 3600);
  }, []);

  const loadSnapshot = useCallback(async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch('/api/admin/snapshot', { cache: 'no-store' });
      if (!res.ok) throw new Error('Chargement impossible');
      const data = (await res.json()) as AdminSnapshot;
      setSnapshot(data);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Erreur chargement Admin', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadSnapshot(false);
  }, [loadSnapshot]);

  // Raccourci global ⌘K / Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const navigateHub = useCallback((hub: AdminHubId, explicitTab?: string) => {
    setActiveHub(hub);
    if (explicitTab) {
      setSubTabs((prev) => ({ ...prev, [hub]: explicitTab }));
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('hub', hub);
      if (explicitTab) url.searchParams.set('tab', explicitTab);
      else url.searchParams.delete('tab');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const mutateEntity = useCallback(
    async (action: string, payload: Record<string, unknown>, successMsg: string): Promise<boolean> => {
      setBusyMutation(true);
      try {
        const res = await fetch('/api/admin/entities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, payload }),
        });
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) {
          notify(json?.error || 'Opération refusée', 'error');
          return false;
        }
        notify(successMsg, 'success');
        await loadSnapshot(true);
        return true;
      } catch {
        notify('Erreur réseau lors de la sauvegarde', 'error');
        return false;
      } finally {
        setBusyMutation(false);
      }
    },
    [loadSnapshot, notify],
  );

  // Ajustement optimiste instantané de stock (- / +)
  const handleStepProductStock = useCallback(
    (productId: string, delta: number) => {
      setSnapshot((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === productId ? { ...p, stock: Math.max(0, p.stock + delta) } : p,
          ),
        };
      });
      void fetch('/api/admin/entities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'product_stock_step', payload: { id: productId, delta } }),
      }).then(async (res) => {
        if (!res.ok) {
          notify('Impossible de mettre à jour le stock', 'error');
          await loadSnapshot(true);
        } else {
          notify(delta > 0 ? `Stock +${delta} enregistré` : `Stock ${delta} enregistré`);
          void loadSnapshot(true);
        }
      });
    },
    [loadSnapshot, notify],
  );

  const handleConfirmWireOrder = useCallback(
    async (orderId: string) => {
      setBusyMutation(true);
      try {
        const res = await fetch('/api/admin/orders/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId }),
        });
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) {
          notify(json?.error || 'Confirmation impossible', 'error');
          return;
        }
        notify('Encaissement virement confirmé (T38)', 'success');
        await loadSnapshot(true);
      } finally {
        setBusyMutation(false);
      }
    },
    [loadSnapshot, notify],
  );

  const handleResolveModeration = useCallback(
    (item: AdminModerationItem, approve: boolean) => {
      // Mise à jour optimiste immédiate
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              moderation: prev.moderation.filter(
                (m) => !(m.id === item.id && m.source === item.source),
              ),
            }
          : prev,
      );
      void mutateEntity(
        'moderation_resolve',
        { id: item.id, source: item.source, approve },
        approve ? 'Élément validé' : 'Élément rejeté',
      );
    },
    [mutateEntity],
  );

  const handlePrefillKitFromCountry = useCallback(
    (country: AdminCountry) => {
      if (!snapshot) return;
      const { kitDraft, recommendedProductIds } = prefillKitFromCountry(country, snapshot.products);
      setDrawer({
        kind: 'kit',
        isNew: true,
        kit: kitDraft,
        preselectedProductIds: recommendedProductIds,
        sourceLabel: resolveCountryDisplayName(country),
      });
    },
    [snapshot],
  );

  const handlePrefillGuideFromCountry = useCallback(
    (country: AdminCountry) => {
      if (!snapshot) return;
      const guideDraft = prefillGuideFromCountry(country, snapshot.kits, snapshot.currentAdminId);
      setDrawer({
        kind: 'guide',
        isNew: true,
        guide: guideDraft,
        sourceLabel: resolveCountryDisplayName(country),
      });
    },
    [snapshot],
  );

  const handleQuickCreateByPrompt = useCallback(
    (rawPrompt: string) => {
      if (!snapshot) return;
      const lower = rawPrompt.toLowerCase();

      // Si le texte mentionne "kit" ou un pays connu -> constructeur de Kit prérempli
      const matchedCountry = snapshot.countries.find((c) =>
        lower.includes(resolveCountryDisplayName(c).toLowerCase()),
      );

      if (lower.startsWith('kit') || (matchedCountry && lower.includes('kit'))) {
        if (matchedCountry) {
          handlePrefillKitFromCountry(matchedCountry);
        } else {
          setDrawer({
            kind: 'kit',
            isNew: true,
            kit: { nom: rawPrompt },
            sourceLabel: 'Barre rapide',
          });
        }
        return;
      }

      if (lower.startsWith('guide') && matchedCountry) {
        handlePrefillGuideFromCountry(matchedCountry);
        return;
      }

      // Sinon : préremplit un nouveau produit en découpant Marque + Modèle
      const tokens = rawPrompt.split(/\s+/);
      const brand = tokens.length > 1 ? tokens[0] : 'Le Kit du Voyageur';
      const model = tokens.length > 1 ? tokens.slice(1).join(' ') : rawPrompt;
      const { draft } = prefillProductDerivedFields(
        { brand, model, name: rawPrompt, price_eur: 129, stock: 10, weight_g: 550 },
        { overwriteAutoFields: true },
      );
      setDrawer({
        kind: 'product',
        isNew: true,
        product: draft,
        sourceLabel: 'Barre rapide',
      });
    },
    [snapshot, handlePrefillGuideFromCountry, handlePrefillKitFromCountry],
  );

  const handleImportCsvProducts = useCallback(
    async (file: File) => {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        notify('Fichier CSV vide ou sans lignes de données', 'error');
        return;
      }
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      let imported = 0;

      for (const line of lines.slice(1, 26)) {
        const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => {
          row[h] = cols[idx] ?? '';
        });
        const name = row.name || row.nom;
        if (!name) continue;
        const { draft } = prefillProductDerivedFields(
          {
            name,
            brand: row.brand || row.marque || 'Le Kit du Voyageur',
            category_main: row.category || row.categorie || 'Équipement du sac',
            price_eur: Number(row.price_eur || row.prix || 99),
            weight_g: Number(row.weight_g || row.poids || 500),
            stock: Number(row.stock || 10),
          },
          { overwriteAutoFields: true },
        );
        const res = await fetch('/api/admin/entities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'product_upsert', payload: draft }),
        });
        if (res.ok) imported += 1;
      }

      notify(`${imported} produit(s) importé(s) et préremplis depuis le CSV`);
      await loadSnapshot(true);
    },
    [loadSnapshot, notify],
  );

  if (loading || !snapshot) {
    return (
      <div className="flex min-h-screen flex-col px-7 pt-6">
        <div className="flex items-center justify-between">
          <div className="h-8 w-36 animate-pulse rounded-full bg-white/70" />
          <div className="h-11 w-[560px] animate-pulse rounded-full bg-white/70" />
        </div>
        <div className="mt-8 h-10 w-64 animate-pulse rounded-2xl bg-white/70" />
        <div className="mt-8 grid grid-cols-12 gap-5">
          <div className="col-span-8 h-[320px] animate-pulse rounded-[26px] bg-white/65" />
          <div className="col-span-4 h-[320px] animate-pulse rounded-[26px] bg-white/65" />
        </div>
      </div>
    );
  }

  const alertCount = snapshot.kpis.pendingModerationCount + snapshot.kpis.pendingOrders;

  return (
    <div className="min-h-screen pb-12">
      {/* Toast discret flottant */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-white bg-white/95 px-5 py-2.5 text-[13px] font-medium text-[#242424] shadow-[0_14px_40px_rgba(36,36,36,0.12)] backdrop-blur-xl"
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              toastMsg.tone === 'error' ? 'bg-[#F39E9E]' : 'bg-[#D0CCFF]'
            }`}
          />
          <span>{toastMsg.text}</span>
        </div>
      )}

      <AdminTopBar
        activeHub={activeHub}
        onSelectHub={(h) => navigateHub(h)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenAuditTab={() => navigateHub('economie', 'ops')}
        alertCount={alertCount}
        rightPanelOpen={rightPanelOpen}
        onToggleRightPanel={() => setRightPanelOpen((o) => !o)}
        refreshing={refreshing}
        onRefresh={() => void loadSnapshot(true)}
      />

      {/* Grille principale Desktop Split (Zone Bento gauche + Colonne Live droite) */}
      <div className="mx-auto max-w-[1680px] px-7 pt-1">
        <div className="grid grid-cols-12 items-start gap-6">
          <main className={rightPanelOpen ? 'col-span-12 lg:col-span-8 xl:col-span-9' : 'col-span-12'}>
            {activeHub === 'pilotage' && (
              <OverviewHub
                snapshot={snapshot}
                subTab={subTabs.pilotage}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, pilotage: t }))}
                onNavigateHub={navigateHub}
                onOpenDrawer={setDrawer}
                onStepProductStock={handleStepProductStock}
                onExportSummaryCsv={() =>
                  downloadCsv(
                    'lkdv-pilotage-mensuel.csv',
                    ['Mois', 'CA_EUR', 'Commandes', 'Activites'],
                    snapshot.monthlySeries.map((m) => [
                      m.month,
                      m.revenueEur,
                      m.ordersCount,
                      m.activityCount,
                    ]),
                  )
                }
              />
            )}

            {activeHub === 'catalogue' && (
              <CatalogueHub
                snapshot={snapshot}
                subTab={subTabs.catalogue}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, catalogue: t }))}
                onOpenDrawer={setDrawer}
                onStepProductStock={handleStepProductStock}
                onBulkProducts={async (ids, operation, category) => {
                  await mutateEntity(
                    'product_bulk',
                    { ids, operation, category },
                    `Action groupée appliquée sur ${ids.length} produits`,
                  );
                }}
                onImportCsvProducts={handleImportCsvProducts}
                onExportCatalogCsv={() =>
                  downloadCsv(
                    'lkdv-catalogue-produits.csv',
                    ['SKU', 'Nom', 'Marque', 'Categorie', 'Prix_EUR', 'Poids_g', 'Stock', 'Actif'],
                    snapshot.products.map((p) => [
                      p.product_id || p.slug,
                      p.name,
                      p.brand,
                      p.category_main || p.category,
                      p.price_eur,
                      p.weight_g,
                      p.stock,
                      p.is_active ? 'oui' : 'non',
                    ]),
                  )
                }
              />
            )}

            {activeHub === 'commandes' && (
              <CommerceHub
                snapshot={snapshot}
                subTab={subTabs.commandes}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, commandes: t }))}
                onOpenDrawer={setDrawer}
                onConfirmWireOrder={handleConfirmWireOrder}
                onExportOrdersCsv={() =>
                  downloadCsv(
                    'lkdv-commandes.csv',
                    ['Numero', 'Client', 'Email', 'Statut', 'Paiement', 'Total_EUR', 'Date'],
                    snapshot.orders.map((o) => [
                      o.order_number,
                      o.customer_name,
                      o.customer_email,
                      o.status,
                      o.payment_method || 'card',
                      o.total_eur,
                      o.created_at.slice(0, 10),
                    ]),
                  )
                }
              />
            )}

            {activeHub === 'communaute' && (
              <CommunityHub
                snapshot={snapshot}
                subTab={subTabs.communaute}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, communaute: t }))}
                onOpenDrawer={setDrawer}
                onResolveModeration={handleResolveModeration}
                onExportUsersCsv={() =>
                  downloadCsv(
                    'lkdv-membres.csv',
                    ['Nom', 'Email', 'Role', 'Fidelite', 'Trust_Score', 'Inscription'],
                    snapshot.users.map((u) => [
                      u.full_name || '',
                      u.email || '',
                      u.role || 'user',
                      u.loyalty_level || '',
                      u.trust_score ?? 50,
                      u.created_at.slice(0, 10),
                    ]),
                  )
                }
              />
            )}

            {activeHub === 'contenu' && (
              <ContentHub
                snapshot={snapshot}
                subTab={subTabs.contenu}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, contenu: t }))}
                onOpenDrawer={setDrawer}
              />
            )}

            {activeHub === 'economie' && (
              <EconomyOpsHub
                snapshot={snapshot}
                subTab={subTabs.economie}
                onSelectSubTab={(t) => setSubTabs((p) => ({ ...p, economie: t }))}
                onToggleRewardSwitch={async (field, nextVal) => {
                  const prevSwitches =
                    (snapshot.rewards.config.kill_switches as Record<string, boolean> | undefined) ?? {};
                  const res = await fetch('/api/admin/rewards', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'update_config',
                      key: 'kill_switches',
                      value: { ...prevSwitches, [field]: nextVal },
                    }),
                  });
                  if (res.ok) {
                    notify('Coupe-circuit mis à jour');
                    await loadSnapshot(true);
                  } else {
                    notify('Échec mise à jour coupe-circuit', 'error');
                  }
                }}
                onFinalizeRewardPeriod={async (periodId, eligibleRevenue) => {
                  const res = await fetch('/api/admin/rewards', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      action: 'finalize_period',
                      period_id: periodId,
                      eligible_revenue: eligibleRevenue,
                    }),
                  });
                  const j = (await res.json().catch(() => null)) as { error?: string } | null;
                  if (res.ok) {
                    notify(`Période ${periodId} clôturée`);
                    await loadSnapshot(true);
                  } else {
                    notify(j?.error || 'Impossible de clôturer la période', 'error');
                  }
                }}
                onResolveModeration={handleResolveModeration}
                onUpdateFeatureFlag={async (flagId, percentage) => {
                  await mutateEntity(
                    'feature_flag_update',
                    { flag_id: flagId, percentage },
                    `Flag ${flagId} réglé sur ${percentage}%`,
                  );
                }}
              />
            )}
          </main>

          {rightPanelOpen && (
            <div className="col-span-12 lg:col-span-4 xl:col-span-3">
              <AdminLiveRightPanel
                snapshot={snapshot}
                activeHub={activeHub}
                onClose={() => setRightPanelOpen(false)}
                onNavigateHub={(h) => navigateHub(h)}
                onOpenNewProduct={(seedName) =>
                  setDrawer({
                    kind: 'product',
                    isNew: true,
                    product: seedName ? { name: seedName } : undefined,
                  })
                }
                onOpenNewKit={() => setDrawer({ kind: 'kit', isNew: true })}
                onOpenOrder={(ord) => setDrawer({ kind: 'order', order: ord })}
                onPrefillKitFromCountry={handlePrefillKitFromCountry}
                onPrefillGuideFromCountry={handlePrefillGuideFromCountry}
                onResolveModeration={handleResolveModeration}
                onQuickCreateByPrompt={handleQuickCreateByPrompt}
                onImportCsvClick={() => navigateHub('catalogue', 'products')}
              />
            </div>
          )}
        </div>
      </div>

      {/* Palette ⌘K globale */}
      <AdminCommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        snapshot={snapshot}
        onSelectHub={(h) => navigateHub(h)}
        onOpenDrawer={setDrawer}
      />

      {/* Tiroirs contextuels préremplis */}
      <AdminEntityDrawers
        drawer={drawer}
        snapshot={snapshot}
        busy={busyMutation}
        onClose={() => setDrawer({ kind: 'closed' })}
        onOpenDrawer={setDrawer}
        onMutate={mutateEntity}
        onConfirmWireOrder={handleConfirmWireOrder}
        onNotify={notify}
      />
    </div>
  );
}
