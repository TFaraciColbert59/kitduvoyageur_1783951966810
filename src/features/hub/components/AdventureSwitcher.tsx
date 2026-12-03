'use client';

import Icon from '@/components/ui/Icon';
import { Button } from '@/components/ui';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import * as Cmd from 'cmdk';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, Compass, RefreshCw, Search, Unlink2, X } from 'lucide-react';
import { Sheet } from '@/components/ui/Sheet';
import { CommunitySheetShell } from '@/features/community/v2/shared/CommunitySheetShell';
import { zIndex } from '@/lib/ui/zIndex';
import { useActiveAdventure } from '../context/ActiveAdventureContext';
import { useHapticFeedback } from '@/hooks/useHapticFeedback';
import styles from './AdventureSwitcher.module.css';
import {
  adventureKey,
  consumeSwitcherAutoOpen,
  filterAdventures,
  peekSwitcherAutoOpen,
  resolveAdventureHref,
  shouldToggleSwitcher,
  type AdventureEntry,
  type TripEntry,
} from '../context/adventureLists';

/** Viewport mobile réactif (matchMedia — jamais window.innerWidth éphémère). */
function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return isMobile;
}

/**
 * H2.3 — Sélecteur d'aventure du hub (généralisation d'ActiveTripSwitcher).
 *
 * Deux instances toujours montées (slot mobile + colonne desktop), chacune ne
 * pilote que le dialog de SA variante — mais les deux dialogs passent par un
 * PORTAL Radix : un élément `position: fixed` ne doit jamais être enfant d'un
 * panneau `.glass` (backdrop-filter = containing block + overflow hidden —
 * la palette desktop était clippée dans la sidebar). Échelle z-index :
 * overlays 10000 / contenu 10001, au-dessus de la tab bar (9999).
 *
 * Liste unique des activités à préparer, avec recherche, sélection active,
 * restauration de la dernière section et rechargement.
 */
export function AdventureSwitcher({
  forceOpenSignal = 0,
  variant = 'desktop',
  hideTrigger = false,
  activeTitle,
}: {
  forceOpenSignal?: number;
  /** Quel dialog cette instance contrôle (un seul Root Radix ouvert à la fois). */
  variant?: 'mobile' | 'desktop' | 'dock';
  /** Ne pas rendre les boutons déclencheurs (ouverture pilotée par le titre mobile). */
  hideTrigger?: boolean;
  /** Titre de l'activité active rendue côté serveur (évite un pied contradictoire avant sync contexte). */
  activeTitle?: string;
}) {
  const {
    activeAdventure,
    setActiveAdventure,
    clearActiveAdventure,
    isCurrentAdventure,
    groups,
    reloadAdventures,
    getLastSection,
    isPending,
  } = useActiveAdventure();
  const router = useRouter();
  const isMobile = useIsMobileViewport();
  const { triggerHaptic } = useHapticFeedback();

  const [open, setOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [switchError, setSwitchError] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /**
   * H-AUTO-41 — Un SEUL dialog Radix ouvert à la fois : l'instance est
   * montée deux fois (slot mobile + colonne desktop) et Radix modal marque
   * `aria-hidden` le portal sœur — deux Roots ouverts s'excluaient mutuellement
   * de l'arbre d'accessibilité. Chaque instance ne contrôle que sa variante.
   */
  const usesSheet = variant !== 'desktop';
  const controlsVariant = variant === 'dock' || (usesSheet ? isMobile : !isMobile);

  // H6.1 — Pilotage externe (retour Android) : signal croissant → ouvre.
  // Le réglage différé de controlsVariant (matchMedia) ne doit PAS rouvrir :
  // on ne réagit qu'à un CHANGEMENT réel de la valeur du signal.
  const controlsVariantRef = React.useRef(controlsVariant);
  useEffect(() => {
    controlsVariantRef.current = controlsVariant;
  }, [controlsVariant]);
  const lastSignal = React.useRef(forceOpenSignal);
  useEffect(() => {
    if (forceOpenSignal === lastSignal.current) return;
    lastSignal.current = forceOpenSignal;
    if (!controlsVariantRef.current) return;
    if (usesSheet) setSheetOpen(true);
    else setOpen(true);
  }, [forceOpenSignal, usesSheet]);

  // H6.1 — Dialogue d'état (retour Android) : publie ouvert/fermé, écoute la fermeture.
  // Seule l'instance qui contrôle le viewport courant publie (évite qu'une
  // instance sœur fermée n'écrase l'état ouvert).
  useEffect(() => {
    if (!controlsVariant) return;
    window.dispatchEvent(
      new CustomEvent('hub:switcher-state', { detail: { open: open || sheetOpen } })
    );
  }, [open, sheetOpen, controlsVariant]);
  useEffect(() => {
    const close = () => {
      setOpen(false);
      setSheetOpen(false);
    };
    const openDock = () => setSheetOpen(true);
    window.addEventListener('hub:close-switcher', close);
    if (variant === 'dock') window.addEventListener('hub:open-switcher', openDock);
    return () => {
      window.removeEventListener('hub:close-switcher', close);
      window.removeEventListener('hub:open-switcher', openDock);
    };
  }, [variant]);

  // Appui long sur le tab Hub central hors surface hub : signal one-shot
  // consommé par L'INSTANCE du viewport courant (peek puis consume — sinon
  // l'instance mobile, montée en premier, avalait le signal sur desktop).
  const autoOpenDone = React.useRef(false);
  useEffect(() => {
    if (autoOpenDone.current || !controlsVariant) return;
    autoOpenDone.current = true;
    if (peekSwitcherAutoOpen() && consumeSwitcherAutoOpen()) {
      if (usesSheet) setSheetOpen(true);
      else setOpen(true);
    }
  }, [controlsVariant, usesSheet]);

  // Raccourci conservé (Ctrl/Cmd+K ou J). Escape : Radix ferme le dialog
  // ouvert via onOpenChange — aucun listener global dupliqué.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (shouldToggleSwitcher(e)) {
        e.preventDefault();
        if (!controlsVariant) return;
        if (usesSheet) setSheetOpen((v) => !v);
        else setOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [controlsVariant, usesSheet]);

  const filtered = useMemo(() => filterAdventures(groups, query), [groups, query]);

  const closeAll = useCallback(() => {
    setOpen(false);
    setSheetOpen(false);
    setQuery('');
    setSwitchError(false);
  }, []);

  /** Cookie posé → navigation avec paramètre explicite + refresh pour forcer le rendu serveur du nouveau voyage. */
  const goToAdventure = useCallback(
    (entry: AdventureEntry) => {
      const href =
        variant === 'dock'
          ? entry.nature === 'sortie'
            ? `/hub?trip=${encodeURIComponent(entry.id)}`
            : '/hub'
          : resolveAdventureHref(entry, getLastSection);
      closeAll();
      router.push(href);
      router.refresh();
    },
    [closeAll, getLastSection, router, variant]
  );

  const activate = useCallback(
    async (entry: TripEntry): Promise<void> => {
      setSwitchError(false);
      triggerHaptic('selection');
      const ok = await setActiveAdventure({
        nature: 'sortie',
        id: entry.id,
        slug: entry.slug || entry.id,
        title: entry.title,
      });
      if (!ok) {
        // Échec (offline / serveur) : le dialog reste ouvert, l'optimisme a été
        // annulé par le contexte — on l'affiche au lieu d'un "rien ne se passe".
        setSwitchError(true);
        return;
      }
      goToAdventure(entry);
    },
    [goToAdventure, setActiveAdventure, triggerHaptic]
  );

  const formatStatusMeta = (raw?: string | null): { label: string; tone: 'good' | 'warn' | 'neutral' } | null => {
    if (!raw) return null;
    const key = raw.trim().toLowerCase();
    if (key === 'active' || key === 'in_progress' || key === 'en_cours') return { label: 'En cours', tone: 'good' };
    if (key === 'planned' || key === 'planifie' || key === 'planifiée') return { label: 'Planifiée', tone: 'good' };
    if (key === 'draft' || key === 'brouillon') return { label: 'Brouillon', tone: 'warn' };
    if (key === 'completed' || key === 'done' || key === 'terminee' || key === 'terminée') return { label: 'Terminée', tone: 'neutral' };
    if (key === 'archived' || key === 'archivee') return { label: 'Archivée', tone: 'neutral' };
    return { label: raw, tone: 'neutral' };
  };

  const formatActivityLabel = (raw?: string | null): string | null => {
    if (!raw) return null;
    const key = raw.trim().toLowerCase();
    const map: Record<string, string> = {
      mixed: 'Mixte',
      bivouac: 'Bivouac',
      hiking: 'Randonnée',
      rando: 'Randonnée',
      trek: 'Trekking',
      trekking: 'Trekking',
      trail: 'Trail',
      alpinism: 'Alpinisme',
      mountaineering: 'Alpinisme',
      bikepacking: 'Bikepacking',
      cycling: 'Vélo',
      ski: 'Ski',
      ski_touring: 'Ski de rando',
      kayak: 'Nautique',
      roadtrip: 'Roadtrip',
      camping: 'Camping',
      climbing: 'Escalade',
    };
    return map[key] ?? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  };

  const renderEntry = (entry: TripEntry) => {
    const key = adventureKey(entry);
    const isCurrent = isCurrentAdventure(key);
    const statusMeta = formatStatusMeta(entry.status);
    const activityLabel = formatActivityLabel(entry.primary_activity);
    const value = `${entry.title} ${entry.status ?? ''} ${statusMeta?.label ?? ''} ${entry.primary_activity ?? ''} ${activityLabel ?? ''}`;
    return (
      <Cmd.CommandItem
        key={key}
        value={value}
        onSelect={() => activate(entry)}
        className={`${styles.entryItem} ${isCurrent ? styles.entryItemActive : ''}`}
      >
        <span className={styles.entryIcon} aria-hidden="true">
          <Compass size={16} strokeWidth={2.1} />
        </span>
        <span className={styles.entryBody}>
          <span className={styles.entryTitle}>{entry.title}</span>
          <span className={styles.entryBadges}>
            {statusMeta && (
              <span className={styles.statusBadge} data-tone={statusMeta.tone}>
                {statusMeta.label}
              </span>
            )}
            {activityLabel && <span className={styles.activityBadge}>{activityLabel}</span>}
          </span>
        </span>
        {isCurrent && (
          <span className={styles.activeCheck} aria-label="Activité active">
            <Check size={13} strokeWidth={2.6} aria-hidden="true" />
          </span>
        )}
      </Cmd.CommandItem>
    );
  };

  // H-AUTO-42 — Groupes cmdk natifs (jamais de wrapper <div> autour des
  // CommandItem dans CommandList) : cmdk 1.x + React 19 crashait au filtrage
  // (« appendChild … not of type Node ») quand la structure de la liste
  // changeait sous des divs non managés.
  const renderGroup = (title: string, entries: TripEntry[], emptyLabel: string) => (
    <Cmd.CommandGroup heading={`${title} · ${entries.length}`} className={styles.group}>
      {entries.length === 0 ? (
        <p className={styles.emptyMsg}>{emptyLabel}</p>
      ) : (
        entries.map(renderEntry)
      )}
    </Cmd.CommandGroup>
  );

  const footer = (
    <>
      {switchError && (
        <p className={styles.errorMsg} role="alert">
          <Icon name="alert-triangle" size={13} aria-hidden="true" />
          Impossible de changer d’activité — vérifiez la connexion puis réessayez.
        </p>
      )}
      <div className={styles.footerBar}>
        {activeAdventure || activeTitle ? (
          <button
            type="button"
            onClick={async () => {
              await clearActiveAdventure();
              closeAll();
              router.push('/hub?detached=1');
              router.refresh();
            }}
            disabled={isPending}
            className={`${styles.footerPill} ${styles.footerPillDanger}`}
          >
            <Unlink2 size={13} strokeWidth={2.1} aria-hidden="true" />
            <span>Détacher</span>
          </button>
        ) : (
          <span className={styles.footerMuted}>Aucune activité active</span>
        )}
        <button
          type="button"
          onClick={() => reloadAdventures()}
          className={styles.footerPill}
          aria-label="Recharger la liste des activités"
        >
          <RefreshCw size={13} strokeWidth={2.1} aria-hidden="true" />
          <span>Actualiser</span>
        </button>
      </div>
    </>
  );

  /** Contenu cmdk complet : input en entête + liste + pied (structure miroir desktop/sheet). */
  const listContent = (withSearchIcon: boolean) => (
    <Cmd.CommandRoot loop shouldFilter={false} className={styles.switcherRoot}>
      <div className={styles.searchBar}>
        {withSearchIcon && <Search size={15} strokeWidth={2.1} aria-hidden="true" />}
        <Cmd.CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Rechercher une activité…"
          autoFocus={variant !== 'dock'}
          className={styles.searchInput}
          aria-label="Rechercher une activité"
        />
        {query && (
          <button
            type="button"
            className={styles.searchClear}
            onClick={() => setQuery('')}
            aria-label="Effacer la recherche"
          >
            <X size={12} strokeWidth={2.4} aria-hidden="true" />
          </button>
        )}
      </div>
      <Cmd.CommandEmpty className={styles.emptyMsg}>
        Aucune activité ne correspond à « {query} ».
      </Cmd.CommandEmpty>
      <Cmd.CommandList className={styles.list}>
        {renderGroup('Mes activités', filtered.sorties, 'Aucune activité pour cette recherche.')}
      </Cmd.CommandList>
      {footer}
    </Cmd.CommandRoot>
  );

  const triggerLabel =
    activeAdventure?.nature === 'sortie' ? activeAdventure.title : 'Changer d’activité';

  return (
    <>
      {!hideTrigger && variant !== 'dock' && (
        <div className="hidden md:block">
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              if (!isMobile) setOpen((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lkv-primary)]"
            aria-haspopup="dialog"
            aria-expanded={open}
            title="Changer d'activité (Ctrl/Cmd+K ou J)"
          >
            <Icon name="compass" size={14} aria-hidden="true" />
            <span className="max-w-[160px] truncate hidden sm:inline">{triggerLabel}</span>
            <Icon name="chevrons-up-down" size={12} aria-hidden="true" />
          </Button>
        </div>
      )}

      {!hideTrigger && variant === 'dock' && (
        <button type="button" className={styles.dock} aria-haspopup="dialog" aria-expanded={sheetOpen}
          aria-label="Rechercher ou changer de sortie" title={triggerLabel}
          onClick={() => setSheetOpen(true)}>
          <span aria-hidden="true" />
        </button>
      )}

      {/* Palette desktop — Dialog Radix portal (focus trap + Escape gérés). */}
      {mounted && variant !== 'dock' && (
        <Dialog.Root
          open={open && !isMobile}
          onOpenChange={(v) => {
            setOpen(v);
            if (!v) setSwitchError(false);
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay
              className="fixed inset-0 bg-ink-900/30"
              style={{ zIndex: zIndex.modal }}
            />
            <Dialog.Content
              aria-label="Changer d'activité"
              onClick={(e) => e.stopPropagation()}
              style={{ zIndex: zIndex.modal }}
              className="fixed left-1/2 top-20 -translate-x-1/2 w-[min(520px,92vw)] rounded-[var(--lkv-radius-card)] shadow-lg border border-white/40 overflow-hidden"
            >
              {/* .glass sur un enfant : la classe impose position:relative et
                  écraserait .fixed sur le Content lui-même. */}
              <div className={styles.desktopPanel}>{listContent(true)}</div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}

      {!hideTrigger && variant !== 'dock' && (
        <div className="md:hidden min-w-0">
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              if (variant === 'mobile' && isMobile) setSheetOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lkv-primary)] max-w-full"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
          >
            <Icon name="compass" size={14} className="shrink-0" aria-hidden="true" />
            <span className="max-w-[110px] truncate">{triggerLabel}</span>
          </Button>
        </div>
      )}

      {variant === 'dock' ? <CommunitySheetShell
        open={sheetOpen}
        onClose={closeAll}
        initialDetent="medium"
        label="Changer de sortie"
        hideCapsule
        capsule={{ items: [{ id: 'hub-sorties', label: 'Sorties', icon: null }], active: 0, onChange: () => undefined }}
        panes={[<div key="sorties" data-cv2-nodrag>{listContent(true)}</div>]}
      /> : <Sheet
        open={usesSheet && controlsVariant && sheetOpen}
        onOpenChange={(v) => {
          setSheetOpen(v);
          if (!v) setSwitchError(false);
        }}
        title="Changer d'activité"
      >
        <div className={styles.desktopPanel}>{listContent(true)}</div>
      </Sheet>}
    </>
  );
}

export default AdventureSwitcher;
