'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Search, Truck } from 'lucide-react';
import type { AdminDrawerState, AdminOrder, AdminSnapshot } from '@/features/admin/types';
import {
  AdminBentoCard,
  AdminHeroHeader,
  AdminSplitNumber,
} from '@/features/admin/ui/AdminPrimitives';

const ORDER_STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'En attente', cls: 'adm-badge-coral-soft' },
  confirmed: { label: 'Confirmée', cls: 'adm-badge-lavender-soft' },
  shipped: { label: 'Expédiée', cls: 'adm-badge-lavender' },
  delivered: { label: 'Livrée', cls: 'adm-badge-lavender-soft' },
  cancelled: { label: 'Annulée', cls: 'adm-badge-neutral' },
};

export function CommerceHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onOpenDrawer,
  onConfirmWireOrder,
  onExportOrdersCsv,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onOpenDrawer: (state: AdminDrawerState) => void;
  onConfirmWireOrder: (orderId: string) => Promise<void>;
  onExportOrdersCsv: () => void;
}) {
  const [search, setSearch] = useState('');

  const wirePendingOrders = useMemo(
    () =>
      snapshot.orders.filter(
        (o) => o.status === 'pending' || (o.payment_method === 'virement' && o.payment_state === 'pending'),
      ),
    [snapshot.orders],
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.orders.filter((o) => {
      if (subTab === 'wire' && !(o.status === 'pending' || (o.payment_method === 'virement' && o.payment_state === 'pending'))) {
        return false;
      }
      if (subTab === 'confirmed' && o.status !== 'confirmed') return false;
      if (subTab === 'shipped' && o.status !== 'shipped' && o.status !== 'delivered') return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });
  }, [snapshot.orders, subTab, search]);

  const isWireActionable = (o: AdminOrder) =>
    o.status === 'pending' || (o.payment_method === 'virement' && o.payment_state === 'pending');

  return (
    <div>
      <AdminHeroHeader
        title="Commandes & Expéditions"
        subTabs={[
          { id: 'all', label: 'Toutes les commandes', count: snapshot.orders.length },
          { id: 'wire', label: 'À confirmer / Virements', count: wirePendingOrders.length },
          { id: 'confirmed', label: 'À expédier', count: snapshot.orders.filter((o) => o.status === 'confirmed').length },
          { id: 'shipped', label: 'Expédiées & Livrées', count: snapshot.kpis.deliveredOrders },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
        onExportCsv={onExportOrdersCsv}
      />

      {/* Bandeau résumé Bento */}
      <div className="mb-5 grid grid-cols-12 gap-4">
        <AdminBentoCard className="col-span-12 md:col-span-4" title="Chiffre d'affaires encaissé">
          <AdminSplitNumber
            main={snapshot.kpis.totalRevenueEur.toLocaleString('fr-FR')}
            suffix=" €"
            delta={`${snapshot.orders.length} cmd`}
            deltaPositive
            size="md"
          />
        </AdminBentoCard>
        <AdminBentoCard className="col-span-12 md:col-span-4" title="Panier moyen">
          <AdminSplitNumber
            main={String(snapshot.kpis.avgBasketEur)}
            suffix=" €"
            delta="Live"
            deltaPositive
            size="md"
          />
        </AdminBentoCard>
        <AdminBentoCard className="col-span-12 md:col-span-4" title="Virements / Attentes">
          <AdminSplitNumber
            main={String(wirePendingOrders.length)}
            delta={wirePendingOrders.length > 0 ? 'Action requise' : 'À jour'}
            deltaPositive={wirePendingOrders.length === 0}
            size="md"
          />
        </AdminBentoCard>
      </div>

      {/* Recherche + Table des commandes */}
      <div className="space-y-4">
        <div className="adm-bento-card flex items-center justify-between gap-3 px-5 py-3.5">
          <div className="relative flex-1 max-w-[400px]">
            <Search size={14.5} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#8D8D9B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer par n° commande, client, email ou produit…"
              className="adm-input !rounded-full !py-2 !pl-9 !text-[13px]"
            />
          </div>
          <span className="text-[12px] text-[#8D8D9B]">{filteredOrders.length} résultats affichés</span>
        </div>

        <div className="adm-bento-card overflow-hidden">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Commande</th>
                <th>Client</th>
                <th>Articles</th>
                <th>Paiement</th>
                <th>Total</th>
                <th>Statut &amp; Suivi</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((ord) => {
                const st = ORDER_STATUS_LABELS[ord.status] ?? {
                  label: ord.status,
                  cls: 'adm-badge-neutral',
                };
                return (
                  <tr key={ord.id}>
                    <td className="font-medium">
                      <button
                        type="button"
                        onClick={() => onOpenDrawer({ kind: 'order', order: ord })}
                        className="text-left hover:underline"
                      >
                        {ord.order_number}
                      </button>
                      <p className="text-[11px] font-normal text-[#8D8D9B]">
                        {new Date(ord.created_at).toLocaleDateString('fr-FR')}
                      </p>
                    </td>
                    <td>
                      <p className="font-medium text-[#242424]">{ord.customer_name}</p>
                      <p className="text-[11.5px] text-[#8D8D9B]">{ord.customer_email}</p>
                    </td>
                    <td>
                      <p className="truncate max-w-[220px] text-[12.5px] text-[#242424]">
                        {ord.items[0]?.name || `${ord.items.length} article(s)`}
                      </p>
                      {ord.items.length > 1 && (
                        <p className="text-[11px] text-[#8D8D9B]">+{ord.items.length - 1} autre(s)</p>
                      )}
                    </td>
                    <td className="text-[#595966] capitalize">{ord.payment_method || 'Carte'}</td>
                    <td className="font-medium">{ord.total_eur} €</td>
                    <td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={st.cls}>{st.label}</span>
                        {ord.carrier && (
                          <span className="adm-badge-neutral !text-[10.5px]">
                            <Truck size={11} /> {ord.carrier}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        {isWireActionable(ord) && (
                          <button
                            type="button"
                            onClick={() => void onConfirmWireOrder(ord.id)}
                            className="adm-badge-lavender-soft cursor-pointer"
                            title="Valider l'encaissement T38"
                          >
                            <Check size={12} /> Confirmer
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenDrawer({ kind: 'order', order: ord })}
                          className="adm-corner-arrow !h-8 !w-8"
                          title="Inspecter & préremplir transporteur"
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
        </div>
      </div>
    </div>
  );
}
