'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { AdminDrawerState, AdminHubId, AdminSnapshot } from '@/features/admin/types';
import {
  AdminBentoCard,
  AdminHeroHeader,
  AdminSplitNumber,
} from '@/features/admin/ui/AdminPrimitives';
import {
  AdminPairedBarChart,
  AdminRadialTickGauge,
  AdminSegmentedBarCard,
  AdminStepperRowsCard,
} from '@/features/admin/ui/AdminCharts';

function splitDecimalMetric(value: number, decimals = 1): { main: string; faded: string } {
  const fixed = value.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  return { main: `${Number(intPart).toLocaleString('fr-FR')}.`, faded: decPart };
}

export function OverviewHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onNavigateHub,
  onOpenDrawer,
  onStepProductStock,
  onExportSummaryCsv,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onNavigateHub: (hub: AdminHubId, tab?: string) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
  onStepProductStock: (productId: string, delta: number) => void;
  onExportSummaryCsv: () => void;
}) {
  const { kpis } = snapshot;

  // Formatage bicolore fidèle à mhattrix ("6.91%")
  const revK = splitDecimalMetric(kpis.totalRevenueEur / 1000, 2);
  const convSplit = splitDecimalMetric(kpis.conversionRatePct, 2);
  const basketSplit = splitDecimalMetric(kpis.avgBasketEur, 0);

  // Répartition commandes en %
  const ordTotal = Math.max(1, kpis.totalOrders);
  const ordPendingPct = Math.round((kpis.pendingOrders / ordTotal) * 100);
  const ordDeliveredPct = Math.round(((kpis.deliveredOrders + kpis.shippedOrders) / ordTotal) * 100);
  const ordOtherPct = Math.max(0, 100 - ordPendingPct - ordDeliveredPct);

  // Répartition catalogue en %
  const prodTotal = Math.max(1, kpis.totalProducts);
  const prodRupturePct = Math.round((kpis.outOfStockProducts / prodTotal) * 100);
  const prodActivePct = Math.round(
    ((kpis.activeProducts - kpis.lowStockProducts - kpis.outOfStockProducts) / prodTotal) * 100,
  );
  const prodLowPct = Math.max(0, 100 - prodRupturePct - prodActivePct);

  // 4 produits prioritaires (stock le plus bas ou top valeur) pour les steppers en 1 clic
  const priorityStockProducts = [...snapshot.products]
    .sort((a, b) => a.stock - b.stock)
    .slice(0, 4);

  const latestOps = snapshot.ops.reports[0];
  const dbMb = latestOps ? Math.round(latestOps.db_bytes / (1024 * 1024)) : 301;

  return (
    <div>
      <AdminHeroHeader
        title="Pilotage LKDV"
        subTabs={[
          { id: 'all', label: 'Vue globale' },
          { id: 'commerce', label: 'Revenus', count: kpis.totalOrders },
          { id: 'terrain', label: 'Communauté', count: kpis.totalSessions + kpis.totalPosts },
          { id: 'stocks', label: 'Stocks', count: kpis.lowStockProducts + kpis.outOfStockProducts },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
        smartPrefillLabel="Kit IA"
        onSmartPrefill={() => onOpenDrawer({ kind: 'kit', isNew: true, sourceLabel: 'Pilotage IA' })}
        onExportCsv={onExportSummaryCsv}
        primaryActionLabel="Nouveau produit"
        onPrimaryAction={() => onOpenDrawer({ kind: 'product', isNew: true })}
      />

      {subTab === 'stocks' ? (
        <AdminBentoCard
          title="Produits en vigilance stock"
          subtitle="Ajustez les quantités en 1 clic (- / +) ou ouvrez la fiche complète"
          onAction={() => onNavigateHub('catalogue')}
        >
          <table className="adm-table">
            <thead>
              <tr>
                <th>Produit</th>
                <th>Catégorie</th>
                <th>Prix</th>
                <th>Stock temps réel</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {[...snapshot.products]
                .sort((a, b) => a.stock - b.stock)
                .slice(0, 12)
                .map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.name}</td>
                    <td className="text-[#595966]">{p.category_main || p.category}</td>
                    <td>{p.price_eur} €</td>
                    <td>
                      <span
                        className={
                          p.stock <= 0
                            ? 'adm-badge-coral'
                            : p.stock <= (p.min_stock ?? 3)
                              ? 'adm-badge-coral-soft'
                              : 'adm-badge-lavender-soft'
                        }
                      >
                        {p.stock} unités
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onStepProductStock(p.id, 5)}
                          className="adm-badge-lavender-soft cursor-pointer"
                        >
                          +5 réassort
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenDrawer({ kind: 'product', product: p })}
                          className="adm-corner-arrow !h-7 !w-7"
                        >
                          <ArrowUpRight size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </AdminBentoCard>
      ) : (
        <div className="grid grid-cols-12 gap-5">
          {/* Ligne 1 Gauche (8 cols) — Exactement comme "Loan Rates" de la maquette */}
          <AdminBentoCard
            className="col-span-12 xl:col-span-8"
            title={subTab === 'terrain' ? 'Dynamique Communauté & Sorties GPS' : 'Performance Commerciale & Flux'}
            subtitle={`Mis à jour en direct · ${new Date(snapshot.generatedAt).toLocaleTimeString('fr-FR', {
              hour: '2-digit',
              minute: '2-digit',
            })}`}
            onAction={() => onNavigateHub(subTab === 'terrain' ? 'communaute' : 'commandes')}
          >
            <div className="grid grid-cols-3 gap-6 pt-1">
              <div>
                <p className="mb-2 text-[12px] text-[#595966]">Volume d&apos;affaires cumulé</p>
                <AdminSplitNumber
                  main={revK.main}
                  faded={revK.faded}
                  suffix="k€"
                  delta={`${kpis.revenueDeltaPct >= 0 ? '+' : ''}${kpis.revenueDeltaPct}%`}
                  deltaPositive={kpis.revenueDeltaPct >= 0}
                />
              </div>

              <div>
                <p className="mb-2 text-[12px] text-[#595966]">Conversion membres → achat</p>
                <AdminSplitNumber
                  main={convSplit.main}
                  faded={convSplit.faded}
                  suffix="%"
                  delta={kpis.pendingOrders > 0 ? `${kpis.pendingOrders} att.` : '+2.4%'}
                  deltaPositive={kpis.pendingOrders === 0}
                />
              </div>

              <div>
                <p className="mb-2 text-[12px] text-[#595966]">Panier moyen équipé</p>
                <AdminSplitNumber
                  main={basketSplit.main.replace('.', '')}
                  suffix=" €"
                  delta={`${kpis.totalKits} kits`}
                  deltaPositive
                />
              </div>
            </div>

            <AdminPairedBarChart points={snapshot.monthlySeries} />
          </AdminBentoCard>

          {/* Ligne 1 Droite (4 cols) — Exactement comme "Your Position" avec steppers - / + */}
          <div className="col-span-12 xl:col-span-4">
            <AdminStepperRowsCard
              title="Santé & Réassort Rapide"
              subtitle="Ajustement direct des stocks en 1 clic"
              headlineValue={`#${kpis.catalogHealthScore}`}
              headlineDelta="+100%"
              onCornerClick={() => onNavigateHub('catalogue')}
              rows={priorityStockProducts.map((p) => ({
                id: p.id,
                label: p.name,
                value: p.stock,
                target: Math.max(15, (p.min_stock ?? 3) * 5),
                onStep: (delta) => onStepProductStock(p.id, delta),
                onClickLabel: () => onOpenDrawer({ kind: 'product', product: p }),
              }))}
            />
          </div>

          {/* Ligne 2 Carte 1 (4 cols) — Flux Commandes (barre 3 segments) */}
          <div className="col-span-12 md:col-span-4">
            <AdminSegmentedBarCard
              title="Flux des Commandes"
              subtitle={`${kpis.totalOrders} commandes enregistrées`}
              primaryMetric={{ value: kpis.deliveredOrders + kpis.shippedOrders, label: 'Traitées' }}
              secondaryMetric={{ value: kpis.pendingOrders, label: 'À confirmer' }}
              onCornerClick={() => onNavigateHub('commandes')}
              segments={[
                { pct: ordPendingPct, label: 'En attente', tone: 'coral' },
                { pct: ordDeliveredPct, label: 'Livrées', tone: 'lavender' },
                { pct: ordOtherPct, label: 'Clôturées', tone: 'neutral' },
              ]}
            />
          </div>

          {/* Ligne 2 Carte 2 (4 cols) — État Catalogue & Destinations (barre 3 segments) */}
          <div className="col-span-12 md:col-span-4">
            <AdminSegmentedBarCard
              title="Catalogue & Destinations"
              subtitle={`${kpis.publishedCountries} pays · ${kpis.totalGuides} guides`}
              primaryMetric={{ value: kpis.activeProducts, label: 'Produits actifs' }}
              secondaryMetric={{ value: kpis.lowStockProducts + kpis.outOfStockProducts, label: 'Alertes' }}
              onCornerClick={() => onNavigateHub('catalogue')}
              segments={[
                { pct: prodActivePct, label: 'En stock', tone: 'lavender' },
                { pct: prodRupturePct, label: 'Rupture', tone: 'coral' },
                { pct: prodLowPct, label: 'Seuil bas', tone: 'neutral' },
              ]}
            />
          </div>

          {/* Ligne 2 Carte 3 (4 cols) — Jauge Radiale Graduée 180° */}
          <div className="col-span-12 md:col-span-4">
            <AdminRadialTickGauge
              title="Écosystème & Infrastructure"
              subtitle={`Base PostGIS ${dbMb} Mo · Budget 0 €`}
              metrics={[
                { value: kpis.totalUsers, label: 'Membres' },
                { value: kpis.totalClubs, label: 'Clubs' },
                { value: kpis.totalCarnets, label: 'Carnets' },
              ]}
              progressPct={Math.min(96, Math.max(68, kpis.catalogHealthScore))}
              centerBadge={`+${kpis.totalSessions} sorties`}
              centerCaption="Indice global d'activité LKDV"
              onCornerClick={() => onNavigateHub('economie', 'ops')}
            />
          </div>
        </div>
      )}
    </div>
  );
}
