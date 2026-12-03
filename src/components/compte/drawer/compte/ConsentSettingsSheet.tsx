'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Flame,
  HeartPulse,
  Loader2,
  MapPin,
  Plug,
  Route,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  CONSENT_USAGE_COPY,
  type ConsentProviderState,
  type ConsentSettingsPayload,
  type ConsentUsageState,
} from '@/features/compte/domain/consentSettings';
import {
  setHealthConsentScopes,
  type HealthConsentScope,
  type HealthConsentState,
} from '@/features/sensors';
import {
  createConsentTransport,
  initialHealthConsent,
} from '@/components/compte/sensors/consentClient';
import { HealthConsentPanel } from '@/components/compte/sensors/HealthConsentPanel';
import type { ConnectorCatalogResponse } from '@/lib/connectors/types';
import type { AggregateContributionPreferences } from '@/features/heatmaps/types';
import { OverlaySheet } from '../../overlay/OverlaySheet';
import { DrawerError, DrawerSkeleton } from '@/components/ui/drawer/DrawerShell';
import { ConnectorDiscoverySection } from '@/features/ai-assistant/ui/ConnectorDiscoverySection';
import { fetchJson } from './shared';

const QUERY_KEY = ['compte', 'consents'] as const;
const HEATMAP_PREFS_KEY = ['compte', 'heatmap-preferences'] as const;

const USAGE_ICONS: Record<ConsentUsageState['id'], React.ReactNode> = {
  personal_performance: <Activity size={17} aria-hidden="true" />,
  collective_terrain: <Users size={17} aria-hidden="true" />,
  live_location: <MapPin size={17} aria-hidden="true" />,
  group_location: <Users size={17} aria-hidden="true" />,
  external_readiness: <HeartPulse size={17} aria-hidden="true" />,
};

const PROVIDER_ICONS: Record<ConsentProviderState['kind'], React.ReactNode> = {
  health: <HeartPulse size={16} aria-hidden="true" />,
  gps: <MapPin size={16} aria-hidden="true" />,
  oauth: <Plug size={16} aria-hidden="true" />,
  sensor: <Smartphone size={16} aria-hidden="true" />,
};

interface Status {
  kind: 'success' | 'error' | 'info';
  message: string;
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function UsageRow({
  usage,
  pending,
  onToggle,
}: {
  usage: ConsentUsageState;
  pending: boolean;
  onToggle: (usage: ConsentUsageState) => void;
}) {
  const revokedAt = formatDate(usage.revokedAt);
  return (
    <article className={`lkdv-consent-usage${usage.granted ? ' is-on' : ''}${usage.disabled ? ' is-disabled' : ''}`}>
      <span className="lkdv-consent-ico" aria-hidden="true">
        {USAGE_ICONS[usage.id]}
      </span>
      <div className="lkdv-consent-copy">
        <div className="lkdv-consent-line">
          <b>{usage.label}</b>
          {usage.disabled ? <span className="lkdv-consent-chip is-off">Désactivé</span> : null}
          {!usage.disabled && revokedAt ? <span className="lkdv-consent-chip">Retiré le {revokedAt}</span> : null}
        </div>
        <small>{usage.summary}</small>
        <p>{usage.detail}</p>
      </div>
      {usage.disabled ? (
        <span className="lkdv-consent-locked">Indisponible</span>
      ) : (
        <button
          type="button"
          role="switch"
          aria-checked={usage.granted}
          aria-busy={pending || undefined}
          aria-label={`${usage.granted ? 'Révoquer' : 'Accorder'} le consentement : ${usage.label}`}
          className={`lkdv-compte-switch${usage.granted ? ' on' : ''}`}
          disabled={pending}
          onClick={() => onToggle(usage)}
        >
          {pending ? (
            <Loader2 size={13} className="lkdv-consent-spin" aria-hidden="true" />
          ) : (
            <i aria-hidden="true" />
          )}
        </button>
      )}
    </article>
  );
}

function ProviderRow({ provider }: { provider: ConsentProviderState }) {
  const usageLabels = provider.usageIds
    .map((usageId) => CONSENT_USAGE_COPY[usageId].label)
    .join(' · ');
  return (
    <article className="lkdv-consent-provider" data-connection="none">
      <span className="lkdv-consent-provider-ico" aria-hidden="true">
        {PROVIDER_ICONS[provider.kind]}
      </span>
      <div className="lkdv-consent-copy">
        <div className="lkdv-consent-line">
          <b>{provider.label}</b>
          <span className="lkdv-consent-chip is-off">Non connecté</span>
        </div>
        <small>
          {provider.platforms} · {provider.dependency}
        </small>
        <small className="lkdv-consent-usage-map">Usages visés : {usageLabels}</small>
        <p>{provider.reason}</p>
      </div>
      <span className="lkdv-consent-locked">Contrat absent</span>
    </article>
  );
}

/**
 * Sous-drawer « Appareils et services » du Compte.
 *
 * Le parent (`SettingsPane`) reste monté : fermer cette feuille restitue le
 * contexte et la position du drawer Compte. Seuls les usages du contrat
 * existant sont modifiables. Les fournisseurs sont affichés comme dépendances
 * non connectées, sans bouton ni consentement simulé.
 */
export function ConsentSettingsSheet({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<string | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const [healthState, setHealthState] = useState<HealthConsentState>(() => initialHealthConsent());
  const [healthPending, setHealthPending] = useState(false);

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => fetchJson<ConsentSettingsPayload>('/api/compte/consents'),
    staleTime: 0,
  });

  const connectorsQuery = useQuery({
    queryKey: ['compte', 'connectors-catalog'],
    queryFn: () => fetchJson<ConnectorCatalogResponse>('/api/connectors/catalog'),
    staleTime: 10_000,
    retry: false,
  });

  const heatmapQuery = useQuery({
    queryKey: HEATMAP_PREFS_KEY,
    queryFn: () => fetchJson<{ preferences: AggregateContributionPreferences }>('/api/heatmaps/preferences'),
    staleTime: 0,
  });

  useEffect(() => {
    let active = true;
    const transport = createConsentTransport();
    void transport.load().then((loaded) => {
      if (active && loaded) setHealthState(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleHealthScope = async (scope: HealthConsentScope, granted: boolean) => {
    if (healthPending) return;
    setHealthPending(true);
    const next = setHealthConsentScopes(healthState, [scope], granted, 'settings');
    setHealthState(next);
    try {
      const saved = await createConsentTransport().save(next);
      if (saved) setHealthState(saved);
      setStatus({
        kind: 'success',
        message: granted
          ? 'Autorisation Santé enregistrée.'
          : 'Autorisation Santé révoquée immédiatement.',
      });
    } finally {
      setHealthPending(false);
    }
  };

  const toggleConnectorPurpose = async (purpose: string, granted: boolean) => {
    if (pending) return;
    setPending(`conn:${purpose}`);
    setStatus(null);
    try {
      await fetchJson<{ catalog: ConnectorCatalogResponse }>('/api/connectors/consent', {
        method: 'POST',
        body: JSON.stringify({ purpose, granted }),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['compte', 'connectors-catalog'] }),
        queryClient.invalidateQueries({ queryKey: QUERY_KEY }),
      ]);
      setStatus({
        kind: 'success',
        message: granted
          ? 'Consentement connecteur enregistré.'
          : 'Consentement connecteur révoqué immédiatement.',
      });
    } catch (error) {
      setStatus({
        kind: 'error',
        message:
          error instanceof Error && error.message
            ? `Impossible de modifier ce consentement : ${error.message}`
            : 'Impossible de modifier ce consentement.',
      });
    } finally {
      setPending(null);
    }
  };

  const toggle = async (usage: ConsentUsageState) => {
    if (usage.disabled || pending) return;
    const granted = !usage.granted;
    setPending(usage.id);
    setStatus(null);
    try {
      const next = await fetchJson<ConsentSettingsPayload>('/api/compte/consents', {
        method: 'PATCH',
        body: JSON.stringify({ purpose: usage.id, granted }),
      });
      queryClient.setQueryData(QUERY_KEY, next);
      setStatus({
        kind: 'success',
        message: granted
          ? `Consentement accordé : ${usage.label}.`
          : `Consentement révoqué : ${usage.label}. La purge des données dérivées est demandée au traitement serveur.`,
      });
    } catch (error) {
      setStatus({
        kind: 'error',
        message:
          error instanceof Error && error.message
            ? `Le consentement n’a pas été enregistré : ${error.message}`
            : 'Le consentement n’a pas été enregistré.',
      });
    } finally {
      setPending(null);
    }
  };

  const patchHeatmapPref = async (
    patch: {
      globalHeatmapOptOut?: boolean;
      globalHeatmap?: boolean;
      routeRecommendations?: boolean;
      mobilityAggregates?: boolean;
    },
    label: string
  ) => {
    if (pending) return;
    setPending(`hm:${label}`);
    setStatus(null);
    try {
      const next = await fetchJson<{ preferences: AggregateContributionPreferences }>(
        '/api/heatmaps/preferences',
        {
          method: 'PATCH',
          body: JSON.stringify(patch),
        }
      );
      queryClient.setQueryData(HEATMAP_PREFS_KEY, next);
      setStatus({
        kind: 'success',
        message: `${label} mis à jour. Les caches d’agrégats sont recalculés selon ton choix.`,
      });
    } catch (error) {
      setStatus({
        kind: 'error',
        message:
          error instanceof Error && error.message
            ? `Préférence heatmap non enregistrée : ${error.message}`
            : 'Préférence heatmap non enregistrée.',
      });
    } finally {
      setPending(null);
    }
  };

  const triggerGlobalOptOut = async (revokeAllAggregates: boolean) => {
    if (pending) return;
    setPending('hm:opt-out');
    setStatus(null);
    try {
      const next = await fetchJson<{
        preferences: AggregateContributionPreferences;
        revokedAt: string;
      }>('/api/heatmaps/opt-out', {
        method: 'POST',
        body: JSON.stringify({ revokeAllAggregates }),
      });
      queryClient.setQueryData(HEATMAP_PREFS_KEY, { preferences: next.preferences });
      setStatus({
        kind: 'success',
        message: revokeAllAggregates
          ? 'Opt-out strict appliqué : contribution heatmap et agrégats retirés.'
          : 'Opt-out appliqué : tes sorties sont retirées de la heatmap mondiale.',
      });
    } catch (error) {
      setStatus({
        kind: 'error',
        message:
          error instanceof Error && error.message
            ? `Opt-out impossible : ${error.message}`
            : 'Opt-out impossible pour le moment.',
      });
    } finally {
      setPending(null);
    }
  };

  return (
    <OverlaySheet
      title="Appareils et services"
      subtitle="Consentements par usage, révocation et fournisseurs"
      onClose={onClose}
      nested
      className="lkdv-consent-sheet"
    >
      <style>{CONSENT_SHEET_CSS}</style>

      <div className="lkdv-consent-body">
        <section className="lkdv-consent-hero">
          <span className="lkdv-consent-hero-ico" aria-hidden="true">
            <ShieldCheck size={20} />
          </span>
          <div>
            <b>Tu gardes la main</b>
            <p>
              Chaque usage se règle séparément. La révocation est enregistrée immédiatement, puis la purge des
              données dérivées est demandée au traitement serveur. Aucune donnée de santé n’est lue ni transmise.
            </p>
          </div>
        </section>

        {status ? (
          <p className={`lkdv-consent-status is-${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>
            {status.message}
          </p>
        ) : null}

        {query.isLoading ? <DrawerSkeleton /> : null}
        {query.isError || !query.data ? (
          <DrawerError onRetry={() => void query.refetch()} />
        ) : null}

        {query.data ? (
          <>
            <section className="lkdv-consent-section" aria-labelledby="lkdv-consent-usages">
              <header className="lkdv-consent-section-head">
                <h3 id="lkdv-consent-usages">Usages</h3>
                <small>Contrat {query.data.policyVersion}</small>
              </header>
              <div className="lkdv-consent-list">
                {query.data.purposes.map((usage) => (
                  <UsageRow
                    key={usage.id}
                    usage={usage}
                    pending={pending === usage.id}
                    onToggle={(item) => void toggle(item)}
                  />
                ))}
              </div>
            </section>

            <section className="lkdv-consent-section" aria-labelledby="lkdv-consent-health">
              <header className="lkdv-consent-section-head">
                <h3 id="lkdv-consent-health">Données de santé & capteurs (S6.16)</h3>
                <small>Révocation scope par scope</small>
              </header>
              <HealthConsentPanel
                state={healthState}
                disabled={healthPending}
                onToggle={(scope, granted) => void toggleHealthScope(scope, granted)}
              />
            </section>
            <section className="lkdv-consent-section" aria-labelledby="lkdv-consent-heatmaps">
              <header className="lkdv-consent-section-head">
                <h3 id="lkdv-consent-heatmaps">Cartes de chaleur et agrégats</h3>
                <small>
                  {heatmapQuery.data?.preferences.globalHeatmapOptOut
                    ? 'Opt-out actif'
                    : 'Contrôle par finalité'}
                </small>
              </header>
              {heatmapQuery.isLoading ? <DrawerSkeleton /> : null}
              {heatmapQuery.isError ? (
                <p className="lkdv-consent-status is-error" role="alert">
                  Préférences d’agrégation indisponibles pour le moment.{' '}
                  <button
                    type="button"
                    style={{ textDecoration: 'underline', background: 'none', border: 0, cursor: 'pointer', color: 'inherit', fontWeight: 700 }}
                    onClick={() => void heatmapQuery.refetch()}
                  >
                    Réessayer
                  </button>
                </p>
              ) : null}
              {heatmapQuery.data ? (() => {
                const prefs = heatmapQuery.data.preferences;
                const revokedDate = formatDate(prefs.updatedAt ?? null);
                const aggregateItems: Array<{
                  id: 'globalHeatmap' | 'routeRecommendations' | 'mobilityAggregates';
                  label: string;
                  summary: string;
                  detail: string;
                  checked: boolean;
                  icon: React.ReactNode;
                  onToggle: () => void;
                }> = [
                  {
                    id: 'globalHeatmap',
                    label: 'Heatmap mondiale et communautaire',
                    summary: prefs.globalHeatmapOptOut
                      ? `Opt-out actif${revokedDate ? ` (${revokedDate})` : ''}`
                      : prefs.globalHeatmap
                        ? 'Contribution active'
                        : 'Désactivée',
                    detail:
                      'Autorise tes sorties publiques sans zone privée à alimenter les tuiles agrégées (seuil k-anonymat).',
                    checked: !prefs.globalHeatmapOptOut && prefs.globalHeatmap,
                    icon: <Flame size={17} aria-hidden="true" />,
                    onToggle: () => {
                      const enable = prefs.globalHeatmapOptOut || !prefs.globalHeatmap;
                      void patchHeatmapPref(
                        enable
                          ? { globalHeatmapOptOut: false, globalHeatmap: true }
                          : { globalHeatmapOptOut: true, globalHeatmap: false },
                        'Heatmap mondiale'
                      );
                    },
                  },
                  {
                    id: 'routeRecommendations',
                    label: 'Recommandations de parcours',
                    summary: prefs.routeRecommendations ? 'Contribution active' : 'Désactivée',
                    detail:
                      'Utilise tes passages agrégés pour mesurer la fréquentation générale des itinéraires publics.',
                    checked: prefs.routeRecommendations,
                    icon: <Route size={17} aria-hidden="true" />,
                    onToggle: () =>
                      void patchHeatmapPref(
                        { routeRecommendations: !prefs.routeRecommendations },
                        'Recommandations de parcours'
                      ),
                  },
                  {
                    id: 'mobilityAggregates',
                    label: 'Données de mobilité agrégées',
                    summary: prefs.mobilityAggregates ? 'Contribution active' : 'Désactivée',
                    detail:
                      'Partage statistique strictement anonyme sur l’état et la fréquentation des segments terrain.',
                    checked: prefs.mobilityAggregates,
                    icon: <Users size={17} aria-hidden="true" />,
                    onToggle: () =>
                      void patchHeatmapPref(
                        { mobilityAggregates: !prefs.mobilityAggregates },
                        'Données de mobilité agrégées'
                      ),
                  },
                ];
                return (
                  <div className="lkdv-consent-list">
                    {aggregateItems.map((item) => {
                      const busyItem = pending === `hm:${item.label}` || pending === 'hm:opt-out';
                      return (
                        <article
                          key={item.id}
                          className={`lkdv-consent-usage${item.checked ? ' is-on' : ''}`}
                        >
                          <span className="lkdv-consent-ico" aria-hidden="true">
                            {item.icon}
                          </span>
                          <div className="lkdv-consent-copy">
                            <div className="lkdv-consent-line">
                              <b>{item.label}</b>
                              {item.id === 'globalHeatmap' && prefs.globalHeatmapOptOut ? (
                                <span className="lkdv-consent-chip is-off">Opt-out</span>
                              ) : null}
                            </div>
                            <small>{item.summary}</small>
                            <p>{item.detail}</p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.checked}
                            aria-busy={busyItem || undefined}
                            aria-label={`${item.checked ? 'Désactiver' : 'Activer'} : ${item.label}`}
                            className={`lkdv-compte-switch${item.checked ? ' on' : ''}`}
                            disabled={Boolean(pending)}
                            onClick={item.onToggle}
                          >
                            <i aria-hidden="true" />
                          </button>
                        </article>
                      );
                    })}
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 2 }}>
                      <button
                        type="button"
                        className="lkdv-consent-chip is-off"
                        style={{ height: 28, padding: '0 10px', border: 0, cursor: 'pointer', fontSize: 11 }}
                        disabled={Boolean(pending)}
                        onClick={() => void triggerGlobalOptOut(false)}
                      >
                        Opt-out heatmap mondiale
                      </button>
                      <button
                        type="button"
                        className="lkdv-consent-chip is-off"
                        style={{ height: 28, padding: '0 10px', border: 0, cursor: 'pointer', fontSize: 11 }}
                        disabled={Boolean(pending)}
                        onClick={() => void triggerGlobalOptOut(true)}
                      >
                        Tout retirer des agrégats
                      </button>
                    </div>
                  </div>
                );
              })() : null}
            </section>

            <section className="lkdv-consent-section" aria-labelledby="lkdv-consent-providers">
              <header className="lkdv-consent-section-head">
                <h3 id="lkdv-consent-providers">Connecteurs tiers & fournisseurs</h3>
                <small>
                  {connectorsQuery.data
                    ? `${connectorsQuery.data.summary.connected} connecté(s) · ${connectorsQuery.data.summary.total} fournisseurs`
                    : 'Catalogue'}
                </small>
              </header>
              <p className="lkdv-consent-note">
                Les autorisations RGPD ci-dessus gouvernent les usages généraux. La gestion par fournisseur
                OAuth, les capteurs BLE/Santé et les montres s’effectue sur leurs écrans dédiés :
              </p>
              <div className="lkdv-apill-row is-start" role="navigation" aria-label="Gestion des appareils et services">
                <a className="lkdv-compte-pref on" href="/compte/connecteurs">
                  Connecteurs GPS &amp; Strava
                </a>
                <a className="lkdv-compte-pref on" href="/compte/sensors">
                  Capteurs BLE &amp; Santé
                </a>
                <a className="lkdv-compte-pref on" href="/compte/montres">
                  Montres connectées
                </a>
              </div>
              {connectorsQuery.data ? (
                <div className="lkdv-consent-list">
                  {connectorsQuery.data.connectors.map((connector) => (
                    <article key={connector.id} className="lkdv-consent-provider" data-connection={connector.status}>
                      <span className="lkdv-consent-provider-ico" aria-hidden="true">
                        <Plug size={16} />
                      </span>
                      <div className="lkdv-consent-copy">
                        <div className="lkdv-consent-line">
                          <b>{connector.label}</b>
                          <span className={`lkdv-consent-chip${connector.connected ? '' : ' is-off'}`}>
                            {connector.statusLabel}
                          </span>
                        </div>
                        <small>{connector.categoryLabel} · {connector.statusReason}</small>
                        {connector.requiredPurposes.length > 0 ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                            {connector.requiredPurposes.map((purpose) => {
                              const isGranted = connector.grantedPurposes.includes(purpose);
                              return (
                                <button
                                  key={purpose}
                                  type="button"
                                  disabled={pending === `conn:${purpose}`}
                                  onClick={() => void toggleConnectorPurpose(purpose, !isGranted)}
                                  className={`lkdv-consent-chip${isGranted ? '' : ' is-off'}`}
                                  style={{ cursor: 'pointer', border: 'none' }}
                                >
                                  {purpose}: {isGranted ? 'Accordé (révoquer)' : 'Désactivé (autoriser)'}
                                </button>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="lkdv-consent-list">
                  {query.data.providers.map((provider) => (
                    <ProviderRow key={provider.id} provider={provider} />
                  ))}
                </div>
              )}
            </section>

            <p className="lkdv-consent-footnote">
              Une révocation coupe immédiatement les collectes futures, synchronisations connecteurs et caches contrôlés,
              sans affecter les fichiers déjà exportés localement.
            </p>
          </>
        ) : null}

        <ConnectorDiscoverySection />
      </div>
    </OverlaySheet>
  );
}

const CONSENT_SHEET_CSS = `
.lkdv-consent-sheet {
  --label: #172B24 !important;
  --label2: #56665D !important;
  --label3: #6A786F !important;
  color: #172B24 !important;
}
.lkdv-consent-sheet .lkdv-overlay-body{padding:10px 14px 16px!important;}
.lkdv-consent-body{display:flex;flex-direction:column;gap:12px;font-family:var(--sf);color:#172B24!important;}
.lkdv-consent-hero{display:flex;align-items:flex-start;gap:10px;padding:12px;border-radius:18px;background:rgba(255,255,255,.76);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08);}
.lkdv-consent-hero-ico{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:12px;background:rgba(23,64,44,.08);color:#17402C;}
.lkdv-consent-hero b{display:block;font:650 13px/1.25 var(--sf);color:#172B24!important;}
.lkdv-consent-hero p{margin:3px 0 0;font:400 11px/1.45 var(--sf);color:#56665D!important;}
.lkdv-consent-section{display:flex;flex-direction:column;gap:7px;}
.lkdv-consent-section-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 2px;}
.lkdv-consent-section-head h3{margin:0;font:700 10.5px var(--sf);letter-spacing:.06em;text-transform:uppercase;color:#17402C!important;}
.lkdv-consent-section-head small{font:500 10px var(--sf);color:#6A786F!important;}
.lkdv-consent-list{display:flex;flex-direction:column;gap:6px;}
.lkdv-consent-usage,.lkdv-consent-provider{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:start;gap:9px;padding:11px;border-radius:16px;background:rgba(255,255,255,.7);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08);}
.lkdv-consent-usage.is-on{background:rgba(61,122,82,.075);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(61,122,82,.2);}
.lkdv-consent-usage.is-disabled,.lkdv-consent-provider{background:rgba(255,255,255,.55);}
.lkdv-consent-ico,.lkdv-consent-provider-ico{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:rgba(23,64,44,.07);color:#17402C;}
.lkdv-consent-copy{min-width:0;display:flex;flex-direction:column;gap:2px;}
.lkdv-consent-line{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}
.lkdv-consent-line b{font:650 12px/1.25 var(--sf);color:#172B24!important;}
.lkdv-consent-copy small{font:500 10.5px/1.35 var(--sf);color:#56665D!important;}
.lkdv-consent-copy .lkdv-consent-usage-map{color:#6A786F!important;font-size:9.5px;}
.lkdv-consent-copy p{margin:2px 0 0;font:400 10.5px/1.45 var(--sf);color:#6A786F!important;}
.lkdv-consent-chip{display:inline-flex;align-items:center;height:18px;padding:0 7px;border-radius:999px;background:rgba(61,122,82,.13);color:#2C5E3E;font:600 8.5px var(--sf);white-space:nowrap;}
.lkdv-consent-chip.is-off{background:rgba(185,138,46,.14);color:#7d5c14;}
.lkdv-consent-locked{display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:rgba(23,43,36,.055);color:var(--label3);font:600 8.5px var(--sf);white-space:nowrap;}
.lkdv-consent-note{margin:0;padding:0 2px;font:400 10.5px/1.45 var(--sf);color:var(--label3);}
.lkdv-consent-footnote{margin:0;padding:8px 10px;border-radius:12px;background:rgba(23,64,44,.05);font:400 10px/1.45 var(--sf);color:var(--label3);}
.lkdv-consent-status{margin:0;padding:7px 10px;border-radius:10px;font:600 10.5px/1.4 var(--sf);}
.lkdv-consent-status.is-success{background:rgba(61,122,82,.1);color:#2C5E3E;}
.lkdv-consent-status.is-error{background:rgba(179,58,44,.1);color:#9C2F22;}
.lkdv-consent-status.is-info{background:rgba(23,64,44,.07);color:#17402C;}
.lkdv-consent-usage .lkdv-compte-switch{position:relative;width:42px!important;height:25px!important;margin-top:3px;}
.lkdv-consent-usage .lkdv-compte-switch::after{content:"";position:absolute;inset:-10px -4px;}
.lkdv-consent-usage .lkdv-compte-switch i{width:21px!important;height:21px!important;}
.lkdv-consent-usage .lkdv-compte-switch[aria-busy="true"]{display:grid!important;place-items:center!important;}
.lkdv-consent-spin{color:#2C5E3E;animation:lkdv-consent-spin .9s linear infinite;}
@keyframes lkdv-consent-spin{to{transform:rotate(360deg);}}
@media (prefers-reduced-motion: reduce){.lkdv-consent-spin{animation:none;}}
`;

export default ConsentSettingsSheet;
