'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  CalendarDays,
  Check,
  CheckCircle2,
  CloudSun,
  Compass,
  CreditCard,
  ListChecks,
  Maximize2,
  MessageCircle,
  Minimize2,
  Plus,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import type { CompasV6BookingOffer, CompasV6Plan, FusionKitItem } from '../types';

const CompasMapView = dynamic(
  () => import('./CompasMapView').then((m) => m.CompasMapView),
  { ssr: false }
);

type TabId = 'synthese' | 'jours' | 'sac' | 'budget' | 'logistique' | 'securite';

const TABS: Array<{ id: TabId; label: string; Icon: typeof Compass }> = [
  { id: 'synthese', label: 'Synthèse', Icon: Compass },
  { id: 'jours', label: 'Jours', Icon: CalendarDays },
  { id: 'sac', label: 'Sac', Icon: Backpack },
  { id: 'budget', label: 'Budget', Icon: Wallet },
  { id: 'logistique', label: 'Résas', Icon: Ticket },
  { id: 'securite', label: 'Sécurité', Icon: ShieldCheck },
];

export function CompasLivingWorkspace({
  plan,
  onRefinePrompt,
  onOpenSettings,
  onNewTrip,
}: {
  plan: CompasV6Plan;
  onRefinePrompt: (prompt: string) => void;
  onOpenSettings: () => void;
  onNewTrip: () => void;
}) {
  const [tab, setTab] = useState<TabId>('synthese');
  const [sacLens, setSacLens] = useState<'all' | 'alerts' | 'todo'>('all');
  const [mapExpanded, setMapExpanded] = useState(false);
  const [packedMap, setPackedMap] = useState<Record<string, boolean>>({});
  const [followUp, setFollowUp] = useState('');
  const [checkoutBusyId, setCheckoutBusyId] = useState<string | null>(null);
  const [checkoutFeedback, setCheckoutFeedback] = useState<{
    message: string;
    checkoutUrl?: string;
    isError?: boolean;
  } | null>(null);

  const totalKm = useMemo(
    () => Math.round(plan.days.reduce((s, d) => s + (d.distanceKm ?? 0), 0)),
    [plan.days]
  );

  const kitStats = useMemo(() => {
    const total = plan.kit.length || 1;
    const ready = plan.kit.filter((k) => k.status === 'owned_ok' || packedMap[k.id]).length;
    const alerts = plan.kit.filter((k) => k.status !== 'owned_ok');
    return { readyPct: Math.round((ready / total) * 100), alerts };
  }, [plan.kit, packedMap]);

  const filteredKit = useMemo(() => {
    if (sacLens === 'alerts') return plan.kit.filter((k) => k.status !== 'owned_ok');
    if (sacLens === 'todo') return plan.kit.filter((k) => !packedMap[k.id]);
    return plan.kit;
  }, [plan.kit, sacLens, packedMap]);

  const handleIntegratedCheckout = async (offer: {
    offerId: string;
    vertical: CompasV6BookingOffer['vertical'];
    provider: string;
    title: string;
    amountEur: number;
    currency?: string;
    productId?: string | null;
  }) => {
    setCheckoutBusyId(offer.offerId);
    setCheckoutFeedback(null);
    try {
      const res = await fetch('/api/compas/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: plan.tripId,
          offerId: offer.offerId,
          vertical: offer.vertical,
          provider: offer.provider,
          title: offer.title,
          amountEur: offer.amountEur,
          currency: offer.currency ?? 'EUR',
          productId: offer.productId ?? null,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        checkoutUrl?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.success) {
        setCheckoutFeedback({
          message: json.error ?? 'Connexion requise pour finaliser le paiement dans LKDV.',
          isError: true,
        });
      } else {
        setCheckoutFeedback({
          message: json.message ?? 'Ajouté au checkout LKDV.',
          checkoutUrl: json.checkoutUrl ?? '/checkout',
        });
      }
    } catch {
      setCheckoutFeedback({
        message: 'Erreur réseau lors de la réservation.',
        isError: true,
      });
    } finally {
      setCheckoutBusyId(null);
    }
  };

  const renderGearStatusChip = (item: FusionKitItem) => {
    if (item.status === 'owned_ok') return <span className="cp6-chip" data-tone="good">En stock</span>;
    if (item.status === 'owned_worn') return <span className="cp6-chip" data-tone="bad">Usé · à remplacer</span>;
    if (item.status === 'owned_expired') return <span className="cp6-chip" data-tone="bad">Périmé</span>;
    if (item.status === 'owned_maintenance') return <span className="cp6-chip" data-tone="warn">Entretien requis</span>;
    if (item.status === 'owned_lent_out') return <span className="cp6-chip" data-tone="warn">Actuellement prêté</span>;
    return <span className="cp6-chip" data-tone="warn">À prévoir</span>;
  };

  return (
    <div className="cp6-workspace">
      {/* Zone Carte 3D interactive */}
      <div className="cp6-map-band" data-expanded={mapExpanded ? 'true' : 'false'}>
        <CompasMapView days={plan.days} expanded={mapExpanded} />
        <div className="cp6-map-overlay-top">
          <div className="cp6-brand-pill cp6-glass-capsule">
            <Compass size={15} />
            <span>{plan.title}</span>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label={mapExpanded ? 'Réduire la carte' : 'Agrandir la carte'}
              onClick={() => setMapExpanded((v) => !v)}
            >
              {mapExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label="Nouveau voyage"
              onClick={onNewTrip}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Drawer Principal Bible Design : Grabber centré (zéro ×) + CapsuleTabs 56px haut + Lentilles bas-droite */}
      <section className="cp6-sheet-main" aria-label={`Dossier voyage ${plan.title}`}>
        <button
          type="button"
          className="cp6-grabber"
          aria-label="Ajuster la hauteur de la carte"
          onClick={() => setMapExpanded((v) => !v)}
        >
          <span />
        </button>

        {/* Sélecteur 6 volets principaux en HAUT (CapsuleTabs 56px) */}
        <nav className="cp6-topnav" role="tablist" aria-label="Sections du voyage">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className="cp6-tab-btn"
              onClick={() => setTab(id)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {checkoutFeedback && (
          <div
            className={`cp6-panel ${checkoutFeedback.isError ? 'cp6-panel-warn' : 'cp6-panel-good'}`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
          >
            <span style={{ fontSize: 13, fontWeight: 600 }}>{checkoutFeedback.message}</span>
            {checkoutFeedback.checkoutUrl && (
              <Link
                href={checkoutFeedback.checkoutUrl}
                className="cp6-btn-primary"
                style={{ minHeight: 36, padding: '0 14px', fontSize: 13, textDecoration: 'none' }}
              >
                <CreditCard size={14} />
                Finaliser le paiement
              </Link>
            )}
          </div>
        )}

        {/* VOLET 1 : SYNTHÈSE */}
        {tab === 'synthese' && (
          <div className="cp6-list">
            <div className="cp6-kpi-grid">
              <div className="cp6-kpi">
                <strong>{plan.durationDays} j</strong>
                <span>{plan.startDate}</span>
              </div>
              <div className="cp6-kpi">
                <strong>{totalKm} km</strong>
                <span>{plan.partySize} pers.</span>
              </div>
              <div className="cp6-kpi">
                <strong>{plan.budgetPerPersonEur} €</strong>
                <span>par personne</span>
              </div>
              <div className="cp6-kpi">
                <strong>{kitStats.readyPct} %</strong>
                <span>sac prêt</span>
              </div>
            </div>

            {/* Alertes fusionnelles prioritaires (ex: bâtons usés + offre abonné) */}
            {kitStats.alerts.some((a) => a.explicitRecommendation) && (
              <div className="cp6-panel cp6-panel-warn">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, color: 'var(--cp6-warn)' }}>
                  <AlertTriangle size={16} />
                  Détecté dans ton matériel & ton cercle
                </div>
                {kitStats.alerts
                  .filter((a) => a.explicitRecommendation)
                  .slice(0, 3)
                  .map((a) => (
                    <p key={a.id} style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
                      • {a.explicitRecommendation}
                    </p>
                  ))}
                <button
                  type="button"
                  className="cp6-btn-ghost"
                  style={{ alignSelf: 'flex-start', minHeight: 36 }}
                  onClick={() => {
                    setTab('sac');
                    setSacLens('alerts');
                  }}
                >
                  Voir tout dans le sac ({kitStats.alerts.length})
                </button>
              </div>
            )}

            {/* Déductions explicites */}
            {plan.deductions.length > 0 && (
              <div className="cp6-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, color: 'var(--cp6-brand)' }}>
                    <Sparkles size={15} />
                    Déduit automatiquement pour toi
                  </span>
                  <button type="button" className="cp6-btn-ghost" style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }} onClick={onOpenSettings}>
                    Ajuster
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {plan.deductions.map((d) => (
                    <div key={d.key} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span>
                        <strong>{d.label}</strong> : {d.value}
                      </span>
                      <span style={{ color: 'var(--cp6-ink2)', textAlign: 'right' }}>{d.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="cp6-panel cp6-panel-good">
              <strong style={{ fontSize: 14, color: 'var(--cp6-good)' }}>Synthèse profil ({plan.profileAdaptedAs})</strong>
              {plan.highlights.map((h, i) => (
                <p key={i} style={{ margin: 0, fontSize: 13 }}>
                  ✓ {h}
                </p>
              ))}
              {plan.biomechanics && (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--cp6-ink2)' }}>
                  Effort calculé ({plan.biomechanics.engineUsed === 'rust_wasm_local' ? 'Rust/WASM' : 'Local'} · {plan.biomechanics.computeTimeMs} ms) : ~{Math.round(plan.biomechanics.totalDurationMin / 60)}h d’effort · {plan.biomechanics.totalKcal} kcal · sac {plan.biomechanics.packWeightKg} kg
                  {plan.biomechanics.packPenaltyMin > 0 ? ` (+${plan.biomechanics.packPenaltyMin} min liées au poids du sac)` : ''}.
                </p>
              )}
            </div>
          </div>
        )}

        {/* VOLET 2 : JOURS */}
        {tab === 'jours' && (
          <div className="cp6-list">
            {plan.days.map((d) => (
              <article key={d.day} className="cp6-item-row">
                <div className="cp6-item-head">
                  <strong style={{ fontSize: 15, color: 'var(--cp6-brand)' }}>
                    J{d.day} · {d.title}
                  </strong>
                  <span className="cp6-chip">{d.date ?? `Jour ${d.day}`}</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--cp6-ink2)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {d.distanceKm != null && <span>{d.distanceKm} km</span>}
                  {d.elevationGainM != null && <span>D+ {d.elevationGainM} m</span>}
                  <span>Trajet : {d.move}</span>
                </div>
                {d.notes && <p style={{ margin: 0, fontSize: 13 }}>{d.notes}</p>}
                {d.stayName && (
                  <div style={{ fontSize: 13, padding: '8px 10px', borderRadius: 12, background: 'var(--cp6-grouped)', display: 'flex', justifyContent: 'space-between' }}>
                    <span>Nuit : {d.stayName}</span>
                    {d.stayPriceEur != null && d.stayPriceEur > 0 && <strong>~{d.stayPriceEur} €</strong>}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {/* VOLET 3 : SAC INTELLIGENT FUSIONNEL */}
        {tab === 'sac' && (
          <div className="cp6-list">
            {filteredKit.map((item) => {
              const checked = Boolean(packedMap[item.id]);
              return (
                <article key={item.id} className="cp6-item-row">
                  <div className="cp6-item-head">
                    <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600, fontSize: 14 }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setPackedMap((m) => ({ ...m, [item.id]: !m[item.id] }))}
                      />
                      <span style={{ textDecoration: checked ? 'line-through' : 'none' }}>{item.name}</span>
                    </label>
                    {renderGearStatusChip(item)}
                  </div>

                  {item.explicitRecommendation && (
                    <p style={{ margin: 0, fontSize: 13, color: 'var(--cp6-ink2)' }}>
                      {item.explicitRecommendation}
                    </p>
                  )}

                  {/* Offres explicites des abonnés / clubs */}
                  {item.socialOffers.map((so) => (
                    <div key={so.id} className="cp6-social-offer">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <Users size={15} color="var(--cp6-brand)" />
                        <span>
                          <strong>{so.ownerName}</strong> ({so.relation}) ·{' '}
                          {so.listingMode === 'pret'
                            ? 'Prêt gratuit'
                            : so.listingMode === 'location'
                              ? `Location ${so.priceEur ? `${so.priceEur} €/j` : ''}`
                              : `Vente ${so.priceEur ? `${so.priceEur} €` : ''}`}{' '}
                          — {so.itemName}
                        </span>
                      </div>
                      <Link
                        href={`/messagerie?to=${encodeURIComponent(so.ownerId)}&item=${encodeURIComponent(so.itemName)}`}
                        className="cp6-btn-primary"
                        style={{ minHeight: 34, padding: '0 12px', fontSize: 12, textDecoration: 'none' }}
                      >
                        <MessageCircle size={13} />
                        Contacter
                      </Link>
                    </div>
                  ))}

                  {/* Alternative Boutique LKDV avec checkout intégré */}
                  {item.status !== 'owned_ok' && item.shopOffer && (
                    <div className="cp6-social-offer" style={{ background: 'var(--cp6-grouped)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                        <ShoppingBag size={15} color="var(--cp6-brand)" />
                        <span>
                          Boutique LKDV : <strong>{item.shopOffer.name}</strong>{' '}
                          {item.shopOffer.priceEur ? `(${Math.round(item.shopOffer.priceEur)} €)` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="cp6-btn-ghost"
                        style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}
                        disabled={checkoutBusyId === item.shopOffer.id}
                        onClick={() =>
                          void handleIntegratedCheckout({
                            offerId: item.shopOffer!.id,
                            vertical: 'gear',
                            provider: 'lkdv-shop',
                            title: item.shopOffer!.name,
                            amountEur: item.shopOffer!.priceEur ?? 39,
                            productId: item.shopOffer!.id,
                          })
                        }
                      >
                        <CreditCard size={13} />
                        {checkoutBusyId === item.shopOffer.id ? 'Ajout…' : 'Ajouter au checkout'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

            {/* Lentilles icônes bas-droite (Bible Design) */}
            <div className="cp6-bottom-right-lenses" role="group" aria-label="Filtrer le sac">
              <button
                type="button"
                className="cp6-lens-btn"
                aria-pressed={sacLens === 'all'}
                aria-label="Tout le sac"
                title="Tout le sac"
                onClick={() => setSacLens('all')}
              >
                <Backpack size={18} />
              </button>
              <button
                type="button"
                className="cp6-lens-btn"
                aria-pressed={sacLens === 'alerts'}
                aria-label="Alertes usure et offres abonnés"
                title="Alertes usure et offres abonnés"
                onClick={() => setSacLens('alerts')}
              >
                <AlertTriangle size={18} />
              </button>
              <button
                type="button"
                className="cp6-lens-btn"
                aria-pressed={sacLens === 'todo'}
                aria-label="Reste à préparer"
                title="Reste à préparer"
                onClick={() => setSacLens('todo')}
              >
                <ListChecks size={18} />
              </button>
            </div>
          </div>
        )}

        {/* VOLET 4 : BUDGET */}
        {tab === 'budget' && (
          <div className="cp6-list">
            {plan.budgetAlert && (
              <div className="cp6-panel cp6-panel-warn">
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--cp6-warn)' }}>
                  <AlertTriangle size={15} />
                  Alerte budget cible
                </strong>
                <p style={{ margin: 0, fontSize: 13 }}>{plan.budgetAlert}</p>
              </div>
            )}
            <div className="cp6-panel cp6-panel-good" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>Total estimé ({plan.partySize} pers.)</div>
                <strong style={{ fontSize: 24, color: 'var(--cp6-brand)' }}>{plan.totalBudgetEur} €</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>Par personne</div>
                <strong style={{ fontSize: 18, color: 'var(--cp6-good)' }}>{plan.budgetPerPersonEur} €</strong>
              </div>
            </div>

            {plan.budgetLines.map((line) => (
              <div key={line.id} className="cp6-item-row">
                <div className="cp6-item-head">
                  <strong style={{ fontSize: 14 }}>{line.label}</strong>
                  <strong style={{ fontSize: 15, color: 'var(--cp6-brand)' }}>{line.amountEur} €</strong>
                </div>
                {line.detail && <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>{line.detail}</span>}
              </div>
            ))}
          </div>
        )}

        {/* VOLET 5 : LOGISTIQUE & RÉSERVATIONS / PAIEMENT INTÉGRÉS */}
        {tab === 'logistique' && (
          <div className="cp6-list">
            <p style={{ margin: 0, fontSize: 13, color: 'var(--cp6-ink2)' }}>
              Réserve et paie tout directement depuis LKDV (transports, hébergements, activités et matériel).
            </p>
            {plan.bookings.map((b) => (
              <article key={b.id} className="cp6-item-row">
                <div className="cp6-item-head">
                  <div>
                    <strong style={{ fontSize: 14, display: 'block' }}>{b.title}</strong>
                    <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>{b.subtitle}</span>
                  </div>
                  <strong style={{ fontSize: 16, color: 'var(--cp6-brand)' }}>{b.amountEur} €</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    className="cp6-btn-primary"
                    style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                    disabled={checkoutBusyId === b.id}
                    onClick={() =>
                      void handleIntegratedCheckout({
                        offerId: b.id,
                        vertical: b.vertical,
                        provider: b.provider,
                        title: b.title,
                        amountEur: b.amountEur,
                        currency: b.currency,
                      })
                    }
                  >
                    <CreditCard size={14} />
                    {checkoutBusyId === b.id ? 'Ajout au checkout…' : 'Réserver & payer'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* VOLET 6 : SÉCURITÉ, MÉTÉO & FORMALITÉS */}
        {tab === 'securite' && (
          <div className="cp6-list">
            <div className="cp6-panel">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--cp6-brand)' }}>
                <CloudSun size={16} />
                Météo & saison
              </strong>
              <p style={{ margin: 0, fontSize: 13 }}>{plan.weatherSummary}</p>
            </div>

            <div className="cp6-panel">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--cp6-brand)' }}>
                <CheckCircle2 size={16} />
                Papiers & formalités
              </strong>
              {plan.formalities.map((f, i) => (
                <p key={i} style={{ margin: 0, fontSize: 13 }}>
                  <Check size={13} style={{ display: 'inline', marginRight: 6 }} />
                  {f}
                </p>
              ))}
            </div>

            <div className="cp6-panel cp6-panel-warn">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--cp6-warn)' }}>
                <ShieldCheck size={16} />
                Sécurité & hors-ligne
              </strong>
              {plan.safetyNotes.map((s, i) => (
                <p key={i} style={{ margin: 0, fontSize: 13 }}>
                  • {s}
                </p>
              ))}
              <Link href="/explorer" className="cp6-btn-ghost" style={{ alignSelf: 'flex-start', minHeight: 36, textDecoration: 'none' }}>
                Ouvrir la carte offline dans Explorer
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Barre Copilote flottante en bas pour ajuster en langage naturel ou ouvrir Réglages */}
      <form
        className="cp6-copilot-dock cp6-glass-capsule"
        onSubmit={(e) => {
          e.preventDefault();
          const q = followUp.trim();
          if (q.length < 2) return;
          setFollowUp('');
          onRefinePrompt(`${plan.prompt}. Ajustement : ${q}`);
        }}
      >
        <button
          type="button"
          className="cp6-icon-btn"
          aria-label="Ouvrir les réglages en dur"
          onClick={onOpenSettings}
        >
          <SlidersHorizontal size={17} />
        </button>
        <input
          type="text"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          placeholder="Ajuste ton voyage… (ex. on part à 4, ajoute 1 jour)"
          aria-label="Ajuster le voyage par message"
        />
        <button
          type="submit"
          className="cp6-icon-btn"
          data-primary="true"
          disabled={followUp.trim().length < 2}
          aria-label="Mettre à jour le voyage"
        >
          <ArrowUp size={17} />
        </button>
      </form>
    </div>
  );
}
