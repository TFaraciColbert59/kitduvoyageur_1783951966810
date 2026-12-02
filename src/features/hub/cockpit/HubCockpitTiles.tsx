'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { m } from 'framer-motion';
import Icon from '@/components/ui/Icon';
import { CarnetClock } from './CarnetClock';
import { HubWeatherTile } from './HubWeatherTile';
import { formatWeight, type KitWeightSummary } from './kitMath';
import { evaluateDocumentExpiry } from './paperasseStatus';
import { stepStatusLabels, type StepExecution } from './stepExecution';
import type { CockpitData, CockpitExpense, CockpitReservation, CockpitStep } from './model';
import type { CockpitWidgetKey } from './cockpitReadiness';
import type { OfflineMapPack } from './offlineMapPack';
import { hubSectionHref } from '../registry/hubSectionRegistry';
import styles from './cockpit.module.css';

const Map = dynamic(() => import('./HubCockpitMap').then((mod) => mod.HubCockpitMap), {
  ssr: false,
  loading: () => <p className={styles.mapStatus} role="status">Chargement de la carte</p>,
});

const numberFmt = (value: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value);
const moneyFmt = ({ amount, currency }: { amount: number; currency: string }) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount);

function dateShort(date: string | null | undefined) {
  if (!date) return null;
  const time = Date.parse(`${date.slice(0, 10)}T12:00:00Z`);
  return Number.isFinite(time)
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(time)
    : null;
}

export interface HubCockpitTilesProps {
  data: CockpitData;
  fixture: boolean;
  day: number;
  dayMap: CockpitData;
  daySteps: CockpitStep[];
  dayMoments: NonNullable<CockpitData['carnet']>['moments'];
  clockHour: number;
  forecast: CockpitData['weather'];
  weatherPending: boolean;
  onLocateWeather: () => void;
  dailyBudget: {
    spent: { currency: string; amount: number }[];
    planned: { currency: string; amount: number }[];
    expenses: CockpitExpense[];
    estimate: boolean;
  } | null;
  dayKit: CockpitData['kit'];
  packedCount: number;
  kitWeights: KitWeightSummary;
  reservations: CockpitReservation[];
  activeDateIso: string;
  mapPack: OfflineMapPack | null;
  executionFor: (stepId: string) => StepExecution | undefined;
  onOpen: (widget: CockpitWidgetKey, detail?: string, opener?: HTMLElement | null) => void;
  onOpenShare?: () => void;
}

export function HubCockpitTiles({
  data,
  fixture,
  day,
  dayMap,
  daySteps,
  dayMoments,
  clockHour,
  forecast,
  weatherPending,
  onLocateWeather,
  dailyBudget,
  dayKit,
  packedCount,
  kitWeights,
  reservations,
  activeDateIso,
  mapPack,
  executionFor,
  onOpen,
  onOpenShare: _onOpenShare,
}: HubCockpitTilesProps) {
  const dayDist = daySteps.reduce((sum, st) => sum + (st.distance ?? 0), 0) || data.distance || 0;
  const dayElev = daySteps.reduce((sum, st) => sum + (st.elevation ?? 0), 0) || data.elevation || 0;

  // Budget summary
  const defaultCurrency = dailyBudget?.planned[0]?.currency ?? dailyBudget?.spent[0]?.currency ?? 'EUR';
  const spentDay = dailyBudget?.spent.find((r) => r.currency === defaultCurrency)?.amount ?? 0;
  const plannedDay = dailyBudget?.planned.find((r) => r.currency === defaultCurrency)?.amount ?? null;
  const budgetPct = plannedDay && plannedDay > 0 ? Math.min(100, Math.round((spentDay / plannedDay) * 100)) : 0;
  const budgetTone = plannedDay && spentDay > plannedDay ? 'bad' : budgetPct > 85 ? 'warn' : 'good';

  // Kit summary
  const kitPct = dayKit.length > 0 ? Math.round((packedCount / dayKit.length) * 100) : 0;

  // Paperasse summary
  const expiredDocs = (data.documents ?? []).filter(
    (d) => evaluateDocumentExpiry(d.expiration, activeDateIso).health === 'expired',
  ).length;
  const urgentRes = reservations.filter((r) => r.status === 'À réserver').length;

  if (!data.trip) return null;

  return (
    <div className={styles.bentoLayout}>
      {/* 1. CARTE INTERACTIVE PLEIN CADRE (zéro titre de carte) */}
      <section
        className={`${styles.glassTile} ${styles.tileMap}`}
        data-widget="carte"
        aria-label="Carte et trace"
      >
        <div className={styles.mapStageWrap} data-no-swipe="true">
          <div className={styles.mapInteractiveHost}>
            <Map
              data={dayMap}
              fixture={fixture}
              interactive
              onStep={(step) => onOpen('etapes', `step:${step.id}`)}
            />
          </div>

          <button
            className={styles.mapExpandBtn}
            type="button"
            aria-label="Ouvrir la carte complète"
            title="Ouvrir la carte complète"
            onClick={(event) => onOpen('carte', undefined, event.currentTarget)}
          >
            <Icon name="maximize-2" size={14} />
          </button>

          <div className={styles.mapHudOverlay} aria-hidden="true">
            {dayDist > 0 && (
              <span className={styles.mapHudPill}>
                <strong>{numberFmt(dayDist)}</strong> km
              </span>
            )}
            {dayElev > 0 && (
              <span className={styles.mapHudPill}>
                <strong>+{numberFmt(dayElev)}</strong> m
              </span>
            )}
            <span className={styles.mapHudPill}>
              <strong>{daySteps.length}</strong> étape{daySteps.length > 1 ? 's' : ''}
            </span>
            {mapPack && (
              <span className={styles.mapHudPill}>
                <Icon name="check" size={10} /> Hors ligne
              </span>
            )}
          </div>
        </div>
      </section>

      {/* 2. MÉTÉO INTERACTIVE : ICÔNE COLORÉE + TEMP ANIMÉE + JOURS À GAUCHE / TIMELINE À DROITE */}
      <HubWeatherTile
        forecast={forecast}
        weatherPending={weatherPending}
        fixture={fixture}
        onLocateWeather={onLocateWeather}
        onOpenMeteo={(detail, opener) => onOpen('meteo', detail, opener)}
      />

      {/* 3. ÉTAPES DU JOUR (zéro titre de carte, rail compact horizontal / fluide) */}
      <section
        className={`${styles.glassTile} ${styles.tileSteps}`}
        data-widget="etapes"
        aria-label={`Étapes du jour ${day}`}
      >
        <m.div
          key={day}
          className={styles.stepsHorizontalRail}
          data-no-swipe="true"
          initial={{ opacity: 0.72 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
        >
          {daySteps.length > 0 ? (
            daySteps.map((step, index) => {
              const exec = executionFor(step.id);
              const status = exec?.status ?? 'planned';
              return (
                <button
                  key={step.id}
                  type="button"
                  className={styles.stepCardBtn}
                  data-hub-item={step.id}
                  onClick={(e) => onOpen('etapes', step.id, e.currentTarget)}
                >
                  <span className={styles.stepNode} data-status={status} aria-hidden="true">
                    {status === 'completed' ? '✓' : index + 1}
                  </span>
                  <span className={styles.stepRowBody}>
                    <strong className={styles.stepRowTitle}>{step.title}</strong>
                    <span className={styles.stepRowMeta}>
                      {[
                        step.time,
                        step.distance ? `${numberFmt(step.distance)} km` : null,
                        step.elevation ? `+${numberFmt(step.elevation)} m` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || stepStatusLabels[status]}
                    </span>
                  </span>
                  <Icon className={styles.chevron} name="chevron-right" size={13} />
                </button>
              );
            })
          ) : (
            <div className={styles.emptyInline}>
              <p className={styles.meta}>
                {data.unavailableSections?.includes('steps')
                  ? 'Étapes indisponibles'
                  : `Aucune étape · J${day}`}
              </p>
              {!fixture && (
                <Link
                  href={`${hubSectionHref({ nature: 'sortie', slug: data.key || 'voyage' }, 'itinerary')}?jour=${day}`}
                  className={styles.softActionBtn}
                >
                  Planifier <Icon name="chevron-right" size={13} />
                </Link>
              )}
            </div>
          )}
        </m.div>
      </section>

      {/* 4. GRILLE OPÉRATIONNELLE 2×2 COMPACTE (KITS · BUDGET · CARNET · PAPERASSE — zéro titre) */}
      <div className={styles.opsGrid}>
        {/* KITS & SAC */}
        <button
          type="button"
          className={`${styles.glassTile} ${styles.tileOps} ${styles.opsCardBtn}`}
          data-widget="kit"
          aria-haspopup="dialog"
          aria-label={`Sac et kit : ${packedCount} sur ${dayKit.length} préparés`}
          onClick={(e) => onOpen('kit', undefined, e.currentTarget)}
        >
          <div className={styles.opsTopRow}>
            <span className={styles.opsIconPill} aria-hidden="true">
              <Icon name="backpack" size={14} />
            </span>
            <span className={styles.opsFigure}>
              {dayKit.length > 0 ? `${packedCount}/${dayKit.length}` : '—'}
            </span>
            {kitWeights.vitalUnpackedCount > 0 ? (
              <span className={styles.miniChip} data-tone="bad">
                {kitWeights.vitalUnpackedCount} vital
              </span>
            ) : kitWeights.totalWeightGrams > 0 ? (
              <span className={styles.monoChip}>{formatWeight(kitWeights.totalWeightGrams)}</span>
            ) : null}
          </div>
          <div className={styles.opsBottomStack}>
            {dayKit.length > 0 && (
              <div
                className={styles.meterTrack}
                role="progressbar"
                aria-label="Progression de préparation du sac"
                aria-valuenow={kitPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className={styles.meterFill}
                  data-tone={kitPct === 100 ? 'good' : 'tint'}
                  style={{ width: `${kitPct}%` }}
                />
              </div>
            )}
            <p className={styles.subCaption}>
              {data.kitName ?? (dayKit.length ? `${kitPct}% prêt` : 'Aucun kit')}
            </p>
          </div>
        </button>

        {/* BUDGET */}
        <button
          type="button"
          className={`${styles.glassTile} ${styles.tileOps} ${styles.opsCardBtn}`}
          data-widget="budget"
          aria-haspopup="dialog"
          aria-label={`Budget : ${moneyFmt({ amount: spentDay, currency: defaultCurrency })}`}
          onClick={(e) => onOpen('budget', undefined, e.currentTarget)}
        >
          <div className={styles.opsTopRow}>
            <span className={styles.opsIconPill} aria-hidden="true">
              <Icon name="wallet" size={14} />
            </span>
            <span className={styles.opsFigure}>
              {dailyBudget ? moneyFmt({ amount: spentDay, currency: defaultCurrency }) : '—'}
            </span>
          </div>
          <div className={styles.opsBottomStack}>
            {plannedDay != null && (
              <div
                className={styles.meterTrack}
                role="progressbar"
                aria-label="Progression du budget du jour"
                aria-valuenow={budgetPct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span
                  className={styles.meterFill}
                  data-tone={budgetTone}
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            )}
            <p className={styles.subCaption}>
              {dailyBudget
                ? dailyBudget.expenses.length > 0
                  ? `${dailyBudget.expenses.length} dép. · J${day}`
                  : plannedDay != null
                    ? `sur ${moneyFmt({ amount: plannedDay, currency: defaultCurrency })}`
                    : `0 dép. · J${day}`
                : 'Non configuré'}
            </p>
          </div>
        </button>

        {/* CARNET & MOMENTS */}
        <section
          className={`${styles.glassTile} ${styles.tileOps}`}
          data-widget="carnet"
          aria-label="Carnet et moments"
        >
          <m.div
            key={day}
            className={styles.carnetBodyCompact}
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16 }}
          >
            <CarnetClock
              focusHour={clockHour}
              moments={dayMoments}
              onOpen={(value, element) => onOpen('carnet', `heure-${value}`, element)}
            />
            <button
              className={styles.momentAddBoxCompact}
              type="button"
              aria-label="Ajouter un moment"
              title="Ajouter un moment"
              data-hub-item="ajouter"
              onClick={(event) => onOpen('carnet', 'ajouter', event.currentTarget)}
            >
              <Icon name="plus" size={18} />
            </button>
          </m.div>
        </section>

        {/* PAPERASSE & RÉSERVATIONS */}
        <button
          type="button"
          className={`${styles.glassTile} ${styles.tileOps} ${styles.opsCardBtn}`}
          data-widget="paperasse"
          aria-haspopup="dialog"
          aria-label={`Paperasse et réservations : ${data.documents?.length ?? 0} documents`}
          onClick={(e) => onOpen('paperasse', undefined, e.currentTarget)}
        >
          <div className={styles.opsTopRow}>
            <span className={styles.opsIconPill} aria-hidden="true">
              <Icon name="folder" size={14} />
            </span>
            <span className={styles.opsFigure}>
              {reservations.length > 0 ? reservations.length : data.documents?.length ?? 0}
            </span>
            {expiredDocs > 0 ? (
              <span className={styles.miniChip} data-tone="bad">{expiredDocs} exp.</span>
            ) : urgentRes > 0 ? (
              <span className={styles.miniChip} data-tone="warn">{urgentRes} résa</span>
            ) : (
              <span className={styles.miniChip} data-tone="good">OK</span>
            )}
          </div>
          <div className={styles.opsBottomStack}>
            <p className={styles.subCaption}>
              {reservations.length > 0
                ? `${reservations[0].title}${dateShort(reservations[0].due) ? ` · ${dateShort(reservations[0].due)}` : ''}`
                : data.documents?.length
                  ? `${data.documents.length} doc${data.documents.length > 1 ? 's' : ''} prêts`
                  : 'Tout est en ordre'}
            </p>
          </div>
        </button>
      </div>
    </div>
  );
}
