'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Check,
  Clock,
  Compass,
  Eye,
  FileUp,
  PenLine,
  Plus,
  Search,
  X,
} from 'lucide-react';
import StoriesViewer, { type StorySlide } from '@/components/communaute/StoriesViewer';
import { createClient } from '@/lib/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { HighlightCard, type HighlightCardData } from '../cards/HighlightCard';
import { OutingCard, type OutingCardData } from '../cards/OutingCard';
import {
  OutingBulkAudienceSheet,
  type BulkAudienceResult,
  type BulkOutingItem,
} from '../sortie/OutingBulkAudienceSheet';
import type { StoredOutingVisibility } from '@/features/compte/domain/outingAudience';
import { StampTile } from '../cards/StampTile';
import { EmptyState } from '../memories/EmptyState';
import { SlotEmpty } from './SlotEmpty';
import { SlotUnavailable } from './SlotUnavailable';
import { YearFilter } from '../memories/YearFilter';
import { useHighlightViewer } from '../memories/useHighlightViewer';
import {
  asRecord,
  asRows,
  asText,
  formatNumber,
  normalizeHighlight,
  normalizeOuting,
  normalizeStamp,
  outingsCountLabel,
  placeLabel,
  timeValue,
} from '../memories/memoriesModel';

export type MemoriesLens = 'timeline' | 'passport' | 'souvenirs';

export interface MemoriesSlotProps {
  lens?: MemoriesLens | string;
  /** Payload du bootstrap : `outings`, `stamps`, `highlights`. */
  payload?: unknown;
  /** Compatibilité avec les fixtures directes du brief (sans payload). */
  outings?: unknown;
  stamps?: unknown;
  /** Albums `story_highlights` uniquement — jamais le flux général. */
  highlights?: unknown;
  /**
   * Volontairement ignoré : la lentille Souvenirs ne liste QUE les albums
   * `story_highlights`. Le flux général des stories n'entre jamais ici.
   */
  stories?: unknown;
  /** Override hôte/tests de la visionneuse À la une. */
  onOpenHighlight?: (highlight: HighlightCardData) => void;
  /** Rôle explicite fourni par l'hôte ; `payload.viewer` reste le repli. */
  viewer?: 'owner' | 'visitor';
  [key: string]: unknown;
}

function triggerCompteAct(action: string, value?: string) {
  if (typeof window === 'undefined') return;
  const runtime = window as unknown as {
    __lkdvCompteAct?: (act: string, val?: string) => void;
  };
  runtime.__lkdvCompteAct?.(action, value);
}

/**
 * Slot Souvenirs — Chronologie, Passeport terrain et albums À la une.
 * Design System Apple Liquid Glass LKDV :
 * - En-tête clair par lentille + synthèse métrique honnête (jamais de faux 0) ;
 * - Cartes cliquables (ouverture directe du drawer Sortie) + badges visibilité ;
 * - Contraste garanti sur le filtre d'années + recherche rapide + ajout GPX/manuel.
 */
export function MemoriesSlot({
  lens,
  payload,
  outings: outingsProp,
  stamps: stampsProp,
  highlights: highlightsProp,
  onOpenHighlight,
  viewer,
}: MemoriesSlotProps) {
  const activeLens: MemoriesLens = lens === 'passport' || lens === 'souvenirs' ? lens : 'timeline';
  const source = asRecord(payload);
  const outingsUnavailable =
    !Array.isArray(outingsProp) && source.outingsUnavailable === true;
  const stampsUnavailable =
    !Array.isArray(stampsProp) &&
    (source.statsUnavailable === true || source.statsDependenciesUnavailable === true);
  const highlightsUnavailable =
    !Array.isArray(highlightsProp) && source.highlightsUnavailable === true;
  const highlightContentUnavailable =
    !Array.isArray(highlightsProp) && source.highlightContentUnavailable === true;
  const outingPhotosUnavailable =
    !Array.isArray(outingsProp) && source.outingPhotosUnavailable === true;

  const declaredViewer =
    viewer ??
    (source.viewer === 'owner' || source.viewer === 'visitor'
      ? source.viewer
      : undefined);
  const profileVisibility =
    asRecord(source.visibility).profile === 'prive' ? 'prive' : 'public';
  const owner = declaredViewer
    ? declaredViewer === 'owner'
    : source.authenticated === true && profileVisibility !== 'prive';

  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [visibilityOverrides, setVisibilityOverrides] = useState<
    Record<string, StoredOutingVisibility>
  >({});
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [bulkItems, setBulkItems] = useState<BulkOutingItem[] | null>(null);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const manageButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('lkdv:compte-map-year', {
        detail: selectedYear === 'all' ? null : selectedYear,
      })
    );
  }, [selectedYear]);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const { slides, openingId, error, open, close } = useHighlightViewer({ onOpenHighlight });

  const normalizedOutings = asRows(source.outings ?? outingsProp)
    .map(normalizeOuting)
    .filter((outing): outing is OutingCardData => outing !== null)
    .sort((a, b) => timeValue(b) - timeValue(a) || a.title.localeCompare(b.title));
  const outings = normalizedOutings.map((outing) => ({
    ...outing,
    visibility: visibilityOverrides[outing.id] ?? outing.visibility,
  }));

  useEffect(() => {
    if (activeLens === 'timeline') return;
    setSelecting(false);
    setSelected(new Set());
    setAddMenuOpen(false);
  }, [activeLens]);

  useEffect(() => {
    if (owner) return;
    setSelecting(false);
    setSelected(new Set());
    setBulkItems(null);
    setBulkNotice(null);
    setAddMenuOpen(false);
  }, [owner]);

  const outingIdsKey = outings.map((outing) => outing.id).join('|');
  useEffect(() => {
    if (!selecting) return;
    setSelected((current) => {
      const known = new Set(outingIdsKey ? outingIdsKey.split('|') : []);
      const next = new Set([...current].filter((id) => known.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [outingIdsKey, selecting]);

  const stamps = asRows(source.stamps ?? stampsProp)
    .map(normalizeStamp)
    .filter((stamp) => stamp !== null);
  const highlights = asRows(source.highlights ?? highlightsProp)
    .map(normalizeHighlight)
    .filter((highlight): highlight is HighlightCardData => highlight !== null)
    .sort((a, b) => a.position - b.position);

  const profile = asRecord(source.profile);
  const ownerName = asText(profile.name) || asText(profile.handle);
  const ownerAvatar = asText(profile.avatarUrl) || undefined;

  const years = [...new Set(outings.map((outing) => outing.year))]
    .filter((year): year is number => year !== null)
    .sort((a, b) => b - a);
  const activeYear = selectedYear !== 'all' && years.includes(selectedYear) ? selectedYear : 'all';
  const yearFilteredOutings =
    activeYear === 'all' ? outings : outings.filter((outing) => outing.year === activeYear);
  const needle = search.trim().toLowerCase();
  const visibleOutings = needle
    ? yearFilteredOutings.filter((outing) =>
        `${outing.title} ${outing.mass} ${outing.monthLabel}`.toLowerCase().includes(needle)
      )
    : yearFilteredOutings;

  // Synthèse honnête : jamais de 0 km ni 0 m D+ inventé ; cumul affiché dès 2 sorties.
  const totalKm = visibleOutings.reduce((acc, o) => acc + (o.km ?? 0), 0);
  const totalDplus = visibleOutings.reduce((acc, o) => acc + (o.dplus ?? 0), 0);
  const timelineSubtitleParts = [outingsCountLabel(visibleOutings.length)];
  if (visibleOutings.length > 1 && totalKm > 0) {
    timelineSubtitleParts.push(`${formatNumber(totalKm)} km`);
  }
  if (visibleOutings.length > 1 && totalDplus > 0) {
    timelineSubtitleParts.push(`${formatNumber(totalDplus)} m D+`);
  }

  const toggleSelecting = () => {
    setAddMenuOpen(false);
    setSelecting((current) => !current);
    setSelected(new Set());
    setBulkNotice(null);
  };
  const toggleSelected = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const allVisibleSelected =
    visibleOutings.length > 0 &&
    visibleOutings.every((outing) => selected.has(outing.id));
  const toggleSelectAll = () => {
    setSelected(
      allVisibleSelected
        ? new Set()
        : new Set(visibleOutings.map((outing) => outing.id))
    );
  };
  const selectedOutings = outings.filter((outing) => selected.has(outing.id));
  const openBulkAudience = () => {
    if (selectedOutings.length === 0) return;
    setBulkItems(
      selectedOutings.map((outing) => ({
        id: outing.id,
        title: outing.title,
        visibility: outing.visibility,
      }))
    );
  };
  const applyBulkResult = (result: BulkAudienceResult) => {
    setVisibilityOverrides((current) => {
      const next = { ...current };
      for (const entry of result.updated) next[entry.id] = entry.visibility;
      return next;
    });
    if (result.updated.length > 0 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('lkdv:outings-changed'));
    }
    if (result.failedIds.length > 0) {
      setSelected(new Set(result.failedIds));
      setBulkNotice(
        `${result.updated.length} sortie${
          result.updated.length > 1 ? 's' : ''
        } modifiée${result.updated.length > 1 ? 's' : ''}, ${
          result.failedIds.length
        } échec${result.failedIds.length > 1 ? 's' : ''}. Les sorties en échec restent sélectionnées.`
      );
      return;
    }
    setSelecting(false);
    setSelected(new Set());
    setBulkItems(null);
    setBulkNotice(
      `${result.updated.length} sortie${
        result.updated.length > 1 ? 's' : ''
      } modifiée${result.updated.length > 1 ? 's' : ''} : l’audience est à jour.`
    );
    if (typeof window !== 'undefined') {
      window.setTimeout(() => manageButtonRef.current?.focus(), 0);
    }
  };

  const groups: Array<[string, OutingCardData[]]> = [];
  for (const outing of visibleOutings) {
    const group = groups.find(([label]) => label === outing.monthLabel);
    if (group) group[1].push(outing);
    else groups.push([outing.monthLabel, [outing]]);
  }

  const allEmpty = outings.length === 0 && stamps.length === 0 && highlights.length === 0;
  const empty =
    activeLens === 'passport'
      ? stamps.length === 0
      : activeLens === 'souvenirs'
        ? highlights.length === 0
        : outings.length === 0;
  const emptyLabel =
    activeLens === 'passport'
      ? 'Aucun lieu validé.'
      : activeLens === 'souvenirs'
        ? 'Aucune story à la une.'
        : 'Aucune sortie enregistrée.';

  const openHighlight = useCallback(
    (highlight: HighlightCardData, trigger: HTMLButtonElement) => {
      triggerRef.current = trigger;
      void open(highlight);
    },
    [open]
  );

  const { user: authUser } = useAuth();
  const [likedStoryIds, setLikedStoryIds] = useState<Set<string>>(() => new Set());

  const handleToggleStoryLike = useCallback(
    async (slide: StorySlide, nextLiked: boolean) => {
      const sid = slide.storyId;
      if (!sid) return;
      setLikedStoryIds((prev) => {
        const next = new Set(prev);
        if (nextLiked) next.add(sid);
        else next.delete(sid);
        return next;
      });
      if (!authUser?.id) return;
      try {
        const supabase = createClient();
        if (nextLiked) {
          await supabase.from('story_likes').upsert({ story_id: sid, user_id: authUser.id });
        } else {
          await supabase.from('story_likes').delete().eq('story_id', sid).eq('user_id', authUser.id);
        }
      } catch {
        /* best-effort */
      }
    },
    [authUser?.id],
  );

  const handleReplyStory = useCallback(
    async (slide: StorySlide, _author: { id: string; name: string }, text: string): Promise<boolean> => {
      if (!authUser?.id || !text.trim()) return false;
      try {
        const supabase = createClient();
        const { error } = await supabase.from('story_replies').insert({
          story_id: slide.storyId,
          sender_id: authUser.id,
          content: text.trim(),
        });
        return !error;
      } catch {
        return false;
      }
    },
    [authUser?.id],
  );

  const closeViewer = useCallback(() => {
    close();
    triggerRef.current?.focus();
  }, [close]);

  if (activeLens === 'timeline' && outingsUnavailable) {
    return (
      <SlotUnavailable
        label="Sorties momentanément indisponibles."
        slot="souvenirs"
        lens={activeLens}
      />
    );
  }

  if (activeLens === 'passport' && stampsUnavailable) {
    return (
      <SlotUnavailable
        label="Passeport momentanément indisponible."
        slot="souvenirs"
        lens={activeLens}
      />
    );
  }

  if (activeLens === 'souvenirs' && highlightsUnavailable) {
    return (
      <SlotUnavailable
        label="Albums momentanément indisponibles."
        slot="souvenirs"
        lens={activeLens}
      />
    );
  }

  let content: React.ReactNode = null;

  if (!empty && activeLens === 'passport') {
    const verifiedCount = stamps.filter((s) => s.verified).length;
    content = (
      <div className="lkdv-mem-wrap">
        <header className="lkdv-mem-header">
          <div className="lkdv-mem-header-txt">
            <div className="lkdv-mem-title-row">
              <span className="lkdv-mem-role-ico" aria-hidden="true">
                <Compass size={15} strokeWidth={2.1} />
              </span>
              <h2 className="lkdv-mem-heading">Passeport terrain</h2>
            </div>
            <p className="lkdv-mem-sub">
              <span>{placeLabel(stamps.length)}</span>
              {verifiedCount > 0 ? (
                <span> · {verifiedCount} vérifié{verifiedCount > 1 ? 's' : ''} GPS</span>
              ) : null}
            </p>
          </div>
        </header>

        <ul aria-label="Tampons du passeport" className="lkdv-stamp-grid">
          {stamps.map((stamp) => (
            <StampTile key={stamp.id} stamp={stamp} />
          ))}
        </ul>
      </div>
    );
  } else if (!empty && activeLens === 'souvenirs') {
    content = (
      <div className="lkdv-mem-wrap">
        <header className="lkdv-mem-header">
          <div className="lkdv-mem-header-txt">
            <div className="lkdv-mem-title-row">
              <span className="lkdv-mem-role-ico" aria-hidden="true">
                <Bookmark size={14} strokeWidth={2.2} />
              </span>
              <h2 className="lkdv-mem-heading">Stories à la une</h2>
            </div>
            <p className="lkdv-mem-sub">
              {highlights.length} album{highlights.length > 1 ? 's' : ''} épinglé
              {highlights.length > 1 ? 's' : ''}
            </p>
          </div>
        </header>

        {highlightContentUnavailable ? (
          <p role="note" className="lkdv-mem-notice">
            Le contenu des albums est momentanément indisponible.
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="lkdv-mem-notice is-error">
            {error}
          </p>
        ) : null}

        <ul aria-label="Stories à la une" className="lkdv-hl-grid">
          {highlights.map((highlight) => (
            <HighlightCard
              key={highlight.id}
              highlight={highlight}
              opening={openingId === highlight.id}
              onClick={(trigger) => openHighlight(highlight, trigger)}
            />
          ))}
        </ul>
      </div>
    );
  } else if (!empty) {
    content = (
      <div className="lkdv-mem-wrap">
        <header className="lkdv-mem-header">
          <div className="lkdv-mem-header-txt">
            <div className="lkdv-mem-title-row">
              <span className="lkdv-mem-role-ico" aria-hidden="true">
                <Clock size={14} strokeWidth={2.2} />
              </span>
              <h2 className="lkdv-mem-heading">Chronologie</h2>
            </div>
            <p className="lkdv-mem-sub">{timelineSubtitleParts.join(' · ')}</p>
          </div>

          {owner && outings.length > 0 ? (
            <div className="lkdv-mem-header-acts">
              <button
                type="button"
                className={`lkdv-mem-pill-btn${addMenuOpen ? ' is-open' : ''}`}
                aria-expanded={addMenuOpen}
                aria-label="Ajouter une sortie"
                onClick={() => {
                  setSelecting(false);
                  setSelected(new Set());
                  setAddMenuOpen((open) => !open);
                }}
              >
                {addMenuOpen ? <X size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
              </button>
              <button
                ref={manageButtonRef}
                type="button"
                aria-pressed={selecting}
                onClick={toggleSelecting}
                className={`lkdv-mem-vis-btn${selecting ? ' is-active' : ''}`}
              >
                {selecting ? <Check size={13} strokeWidth={2.4} aria-hidden="true" /> : <Eye size={13} strokeWidth={2} aria-hidden="true" />}
                <span>{selecting ? 'Terminer' : 'Gérer la visibilité'}</span>
              </button>
            </div>
          ) : null}
        </header>

        {owner && addMenuOpen ? (
          <div className="lkdv-mem-add-bar" role="group" aria-label="Ajouter une sortie">
            <button
              type="button"
              className="lkdv-mem-add-opt"
              onClick={() => {
                setAddMenuOpen(false);
                triggerCompteAct('openTraceImport');
              }}
            >
              <FileUp size={15} strokeWidth={2} aria-hidden="true" />
              <span>Importer un GPX</span>
            </button>
            <button
              type="button"
              className="lkdv-mem-add-opt"
              onClick={() => {
                setAddMenuOpen(false);
                triggerCompteAct('openManualActivity');
              }}
            >
              <PenLine size={15} strokeWidth={2} aria-hidden="true" />
              <span>Sortie manuelle</span>
            </button>
          </div>
        ) : null}

        {outingPhotosUnavailable ? (
          <p role="note" className="lkdv-mem-notice">
            Photos de sortie momentanément indisponibles.
          </p>
        ) : null}

        {owner && selecting ? (
          <div className="lkdv-mem-select-bar">
            <span className="lkdv-mem-select-count">
              {selected.size} sélectionnée{selected.size > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={toggleSelectAll}
              className="lkdv-mem-select-all"
            >
              {allVisibleSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
            </button>
          </div>
        ) : null}

        {bulkNotice ? (
          <p
            role={bulkNotice.includes('échec') ? 'alert' : 'status'}
            className={`lkdv-mem-notice${bulkNotice.includes('échec') ? ' is-error' : ''}`}
          >
            {bulkNotice}
          </p>
        ) : null}

        <div className="lkdv-mem-controls">
          <YearFilter
            years={years}
            active={activeYear}
            onChange={(year) => {
              setSelectedYear(year);
              setSelected(new Set());
            }}
          />

          {outings.length >= 4 ? (
            <label className="lkdv-mem-search">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une sortie ou un massif…"
                aria-label="Rechercher dans la chronologie"
              />
              {search ? (
                <button
                  type="button"
                  className="lkdv-mem-search-clear"
                  aria-label="Effacer la recherche"
                  onClick={() => setSearch('')}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              ) : null}
            </label>
          ) : null}
        </div>

        <p role="status" aria-live="polite" className="sr-only">
          {outingsCountLabel(visibleOutings.length)}
        </p>

        {groups.length > 0 ? (
          <div className="lkdv-mem-groups">
            {groups.map(([label, group]) => (
              <section key={label} className="lkdv-mem-month">
                <div className="lkdv-mem-month-head">
                  <h3 className="lkdv-mem-month-title">{label}</h3>
                  <span className="lkdv-mem-month-n" aria-hidden="true">
                    {group.length}
                  </span>
                </div>
                <ul aria-label={`Sorties de ${label}`} className="lkdv-mem-list">
                  {group.map((outing) => (
                    <OutingCard
                      key={outing.id}
                      outing={outing}
                      selectable={selecting}
                      selected={selected.has(outing.id)}
                      onToggle={toggleSelected}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState label="Aucune sortie ne correspond à ta recherche." />
        )}

        {selecting && selected.size > 0 ? (
          <div className="lkdv-mem-bulk-cta-wrap">
            <button
              type="button"
              onClick={openBulkAudience}
              className="lkdv-mem-bulk-cta"
            >
              Changer la visibilité de {selected.size} sortie
              {selected.size > 1 ? 's' : ''}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  if (allEmpty && activeLens === 'timeline') {
    return (
      <div
        className="lkdv-slot-state"
        data-state="empty"
        data-testid="slot-content"
        data-slot="souvenirs"
        data-lens={activeLens}
      >
        <style dangerouslySetInnerHTML={{ __html: MEMORIES_CSS }} />
        <SlotEmpty
          title="Aucun carnet publié"
          action={
            <Link className="lkdv-slot-empty-cta" href="/communaute?create=carnet">
              Créer un carnet
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div
      className={empty ? 'lkdv-slot-state' : 'flex flex-col gap-3'}
      data-state={empty ? 'empty' : 'ready'}
      data-testid="slot-content"
      data-slot="souvenirs"
      data-lens={activeLens}
    >
      <style dangerouslySetInnerHTML={{ __html: MEMORIES_CSS }} />
      {empty ? <EmptyState label={emptyLabel} /> : content}
      {slides ? (
        <StoriesViewer
          users={[
            {
              id: authUser?.id ?? 'souvenirs-highlight',
              name: ownerName,
              avatarUrl: ownerAvatar,
              slides,
            },
          ]}
          startUser={0}
          myUserId={authUser?.id}
          likedStoryIds={likedStoryIds}
          onToggleLike={(slide, liked) => {
            void handleToggleStoryLike(slide, liked);
          }}
          onReply={(slide, author, text) => handleReplyStory(slide, author, text)}
          onClose={closeViewer}
        />
      ) : null}
      {bulkItems ? (
        <OutingBulkAudienceSheet
          items={bulkItems}
          initialIds={bulkItems.map((item) => item.id)}
          fixedSelection
          onClose={() => setBulkItems(null)}
          onApplied={applyBulkResult}
        />
      ) : null}
    </div>
  );
}

export const MEMORIES_CSS = `
.lkdv-mem-wrap{display:flex!important;flex-direction:column!important;gap:10px!important;padding:2px 0 6px!important;}
.lkdv-mem-header{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:2px 2px 0!important;}
.lkdv-mem-header-txt{min-width:0!important;display:flex!important;flex-direction:column!important;gap:2px!important;}
.lkdv-mem-title-row{display:flex!important;align-items:center!important;gap:6px!important;}
.lkdv-mem-role-ico{width:24px!important;height:24px!important;border-radius:999px!important;display:grid!important;place-items:center!important;background:rgba(23,64,44,.1)!important;color:#17402C!important;flex:none!important;}
.lkdv-mem-heading{margin:0!important;font:700 15.5px/1.15 var(--sf)!important;letter-spacing:-.015em!important;color:var(--label,#172B24)!important;}
.lkdv-mem-sub{margin:0!important;font:500 11.5px/1.3 var(--sf)!important;color:var(--label2,#56665D)!important;font-variant-numeric:tabular-nums!important;}
.lkdv-mem-header-acts{display:flex!important;align-items:center!important;gap:6px!important;flex:none!important;}
.lkdv-mem-pill-btn{width:34px!important;height:34px!important;border:0!important;border-radius:999px!important;display:grid!important;place-items:center!important;background:#17402C!important;color:#fff!important;box-shadow:0 4px 12px rgba(23,64,44,.22)!important;cursor:pointer!important;transition:transform .15s ease!important;}
.lkdv-mem-pill-btn.is-open{background:rgba(255,255,255,.76)!important;color:#172B24!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12)!important;}
.lkdv-mem-vis-btn{display:inline-flex!important;align-items:center!important;gap:5px!important;height:34px!important;padding:0 12px!important;border:0!important;border-radius:999px!important;background:rgba(255,255,255,.68)!important;color:#172B24!important;font:600 11.5px/1 var(--sf)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12),0 2px 8px rgba(23,43,36,.05)!important;cursor:pointer!important;white-space:nowrap!important;transition:transform .15s ease,background .16s ease!important;}
.lkdv-mem-vis-btn.is-active{background:#17402C!important;color:#fff!important;box-shadow:0 4px 12px rgba(23,64,44,.22)!important;}
.lkdv-mem-pill-btn:active,.lkdv-mem-vis-btn:active{transform:scale(.96)!important;}
.lkdv-mem-add-bar{display:grid!important;grid-template-columns:1fr 1fr!important;gap:7px!important;}
.lkdv-mem-add-opt{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;height:40px!important;padding:0 12px!important;border:0!important;border-radius:14px!important;background:rgba(255,255,255,.68)!important;color:#17402C!important;font:600 12px/1 var(--sf)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.96),0 0 0 .5px rgba(23,64,44,.12),0 4px 12px rgba(16,32,25,.05)!important;cursor:pointer!important;}
.lkdv-mem-add-opt:active{transform:scale(.97)!important;}
.lkdv-mem-select-bar{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:8px 12px!important;border-radius:14px!important;background:rgba(23,64,44,.08)!important;}
.lkdv-mem-select-count{font:600 12px var(--sf)!important;color:#17402C!important;}
.lkdv-mem-select-all{border:0!important;background:rgba(255,255,255,.78)!important;color:#17402C!important;height:28px!important;padding:0 10px!important;border-radius:999px!important;font:600 11px var(--sf)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.1)!important;cursor:pointer!important;}
.lkdv-mem-notice{margin:0!important;padding:8px 11px!important;border-radius:12px!important;background:rgba(150,186,142,.22)!important;color:#17402C!important;font:500 11.5px/1.4 var(--sf)!important;}
.lkdv-mem-notice.is-error{background:rgba(194,65,45,.12)!important;color:#992B1E!important;}
.lkdv-mem-controls{display:flex!important;flex-direction:column!important;gap:7px!important;}
.lkdv-mem-years{display:flex!important;gap:6px!important;overflow-x:auto!important;scrollbar-width:none!important;padding:1px 0!important;}
.lkdv-mem-years::-webkit-scrollbar{display:none!important;}
.lkdv-mem-year-btn{flex:0 0 auto!important;height:32px!important;padding:0 13px!important;border:0!important;border-radius:999px!important;background:rgba(255,255,255,.6)!important;color:#42534a!important;font:600 11.5px/1 var(--sf)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.92),0 0 0 .5px rgba(23,43,36,.09)!important;cursor:pointer!important;transition:background .16s ease,color .16s ease!important;}
.lkdv-mem-year-btn.is-num{font-variant-numeric:tabular-nums!important;}
.lkdv-mem-year-btn.on{background:#17402C!important;color:#ffffff!important;box-shadow:0 4px 12px rgba(23,64,44,.22)!important;}
.lkdv-mem-search{display:flex!important;align-items:center!important;gap:8px!important;height:36px!important;padding:0 12px!important;border-radius:999px!important;background:rgba(255,255,255,.62)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 0 0 .5px rgba(23,43,36,.09)!important;color:var(--label2)!important;}
.lkdv-mem-search input{flex:1!important;min-width:0!important;border:0!important;background:none!important;outline:none!important;font:500 12.5px var(--sf)!important;color:var(--label)!important;}
.lkdv-mem-search input::placeholder{color:var(--label3,rgba(23,43,36,.52))!important;}
.lkdv-mem-search-clear{width:22px!important;height:22px!important;border:0!important;border-radius:50%!important;background:rgba(23,43,36,.08)!important;color:#172B24!important;display:grid!important;place-items:center!important;cursor:pointer!important;padding:0!important;}
.lkdv-mem-groups{display:flex!important;flex-direction:column!important;gap:12px!important;}
.lkdv-mem-month{display:flex!important;flex-direction:column!important;gap:6px!important;}
.lkdv-mem-month-head{display:flex!important;align-items:center!important;justify-content:space-between!important;padding:0 4px!important;}
.lkdv-mem-month-title{margin:0!important;font:700 10.5px/1.2 var(--sf)!important;letter-spacing:.08em!important;text-transform:uppercase!important;color:#42534a!important;}
.lkdv-mem-month-n{font:600 10px/1 var(--sf)!important;color:#56665D!important;background:rgba(255,255,255,.54)!important;padding:3px 7px!important;border-radius:999px!important;font-variant-numeric:tabular-nums!important;}
.lkdv-mem-list{list-style:none!important;margin:0!important;padding:0!important;display:flex!important;flex-direction:column!important;gap:7px!important;}
.lkdv-outing-card{position:relative!important;display:flex!important;align-items:center!important;gap:10px!important;min-height:70px!important;padding:9px 10px!important;border-radius:18px!important;overflow:hidden!important;background:rgba(255,255,255,.6)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08),0 5px 16px rgba(16,32,25,.05)!important;transition:transform .16s ease,box-shadow .18s ease!important;}
.lkdv-outing-card:active{transform:scale(.988)!important;}
.lkdv-outing-card.is-selected{box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 2px #17402C,0 6px 18px rgba(23,64,44,.14)!important;}
.lkdv-outing-card.has-cover{aspect-ratio:16/9!important;min-height:150px!important;align-items:flex-end!important;padding:8px!important;}
.lkdv-outing-cover-bg{position:absolute!important;inset:0!important;}
.lkdv-outing-cover-img{width:100%!important;height:100%!important;object-fit:cover!important;display:block!important;}
.lkdv-outing-thumb{position:relative!important;width:48px!important;height:48px!important;flex:none!important;border-radius:13px!important;background:linear-gradient(145deg,rgba(222,238,224,.92),rgba(244,249,243,.86))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,64,44,.1)!important;display:grid!important;place-items:center!important;color:#17402C!important;}
.lkdv-outing-thumb-ico{display:grid!important;place-items:center!important;}
.lkdv-outing-body{display:flex!important;align-items:center!important;gap:8px!important;min-width:0!important;flex:1!important;}
.lkdv-outing-cover-glass{position:relative!important;z-index:2!important;display:flex!important;align-items:center!important;gap:8px!important;width:100%!important;min-width:0!important;padding:8px 10px!important;border-radius:14px!important;background:rgba(255,255,255,.72)!important;-webkit-backdrop-filter:blur(16px) saturate(165%)!important;backdrop-filter:blur(16px) saturate(165%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.92),0 2px 10px rgba(16,32,25,.1)!important;}
.lkdv-outing-txt{min-width:0!important;flex:1!important;display:flex!important;flex-direction:column!important;gap:2px!important;}
.lkdv-outing-title{margin:0!important;font:650 13.5px/1.22 var(--sf)!important;color:#172B24!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-outing-metrics{margin:0!important;font:650 11px/1.2 var(--sf)!important;color:#17402C!important;font-variant-numeric:tabular-nums!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-outing-meta{margin:0!important;font:400 11px/1.25 var(--sf)!important;color:#56665D!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-outing-right{display:flex!important;flex-direction:column!important;align-items:flex-end!important;gap:4px!important;flex:none!important;}
.lkdv-outing-gps{display:inline-flex!important;align-items:center!important;gap:3px!important;height:19px!important;padding:0 6px!important;border-radius:999px!important;background:#17402C!important;color:#fff!important;font:700 9.5px/1 var(--sf)!important;}
.lkdv-outing-vis{display:inline-flex!important;align-items:center!important;gap:3px!important;height:19px!important;padding:0 7px!important;border-radius:999px!important;background:rgba(23,43,36,.07)!important;color:#42534a!important;font:600 9.5px/1 var(--sf)!important;}
.lkdv-outing-vis.is-public{background:rgba(91,127,85,.14)!important;color:#17402C!important;}
.lkdv-outing-photos{font:600 10px/1 var(--sf)!important;color:#56665D!important;}
.lkdv-outing-chev{color:rgba(23,43,36,.42)!important;display:grid!important;place-items:center!important;flex:none!important;}
.lkdv-outing-hit{position:absolute!important;inset:0!important;z-index:5!important;border:0!important;background:transparent!important;cursor:pointer!important;padding:0!important;}
.lkdv-outing-hit:focus-visible{outline:2px solid #17402C!important;outline-offset:-2px!important;border-radius:18px!important;}
.lkdv-outing-check{position:absolute!important;right:10px!important;top:10px!important;width:24px!important;height:24px!important;border-radius:50%!important;display:grid!important;place-items:center!important;background:rgba(255,255,255,.86)!important;border:1.5px solid rgba(23,64,44,.28)!important;color:transparent!important;font:700 12px/1 var(--sf)!important;}
.lkdv-outing-check.on{background:#17402C!important;border-color:#17402C!important;color:#fff!important;}
.lkdv-mem-bulk-cta-wrap{position:sticky!important;bottom:8px!important;z-index:20!important;padding:6px!important;border-radius:18px!important;background:rgba(255,255,255,.78)!important;-webkit-backdrop-filter:blur(16px)!important;backdrop-filter:blur(16px)!important;box-shadow:0 8px 24px rgba(16,32,25,.14)!important;}
.lkdv-mem-bulk-cta{width:100%!important;min-height:44px!important;border:0!important;border-radius:999px!important;background:#17402C!important;color:#fff!important;font:600 12.5px var(--sf)!important;cursor:pointer!important;}
.lkdv-stamp-grid{list-style:none!important;margin:0!important;padding:0!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:8px!important;}
.lkdv-stamp-tile{position:relative!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;min-height:102px!important;padding:10px 6px!important;border-radius:18px!important;text-align:center!important;background:rgba(255,255,255,.58)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 0 0 .5px rgba(23,43,36,.08),0 4px 14px rgba(16,32,25,.05)!important;}
.lkdv-stamp-verified{position:absolute!important;right:7px!important;top:7px!important;width:16px!important;height:16px!important;border-radius:50%!important;display:grid!important;place-items:center!important;background:#17402C!important;color:#fff!important;font:700 9px/1 var(--sf)!important;}
.lkdv-stamp-seal{width:34px!important;height:34px!important;margin-bottom:2px!important;border-radius:50%!important;display:grid!important;place-items:center!important;border:1.5px dashed rgba(23,43,36,.32)!important;color:#56665D!important;font:700 13px/1 var(--sf)!important;}
.lkdv-stamp-seal.is-verified{border-style:solid!important;border-color:#17402C!important;background:rgba(23,64,44,.08)!important;color:#17402C!important;}
.lkdv-stamp-name{margin:0!important;width:100%!important;font:650 11.5px/1.2 var(--sf)!important;color:#172B24!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-stamp-kind{font:500 9.5px/1.15 var(--sf)!important;color:#56665D!important;}
.lkdv-stamp-count{font:600 10px/1.15 var(--sf)!important;color:#17402C!important;}
.lkdv-hl-grid{list-style:none!important;margin:0!important;padding:0!important;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:9px!important;}
.lkdv-hl-card-h{margin:0!important;}
.lkdv-hl-card{position:relative!important;display:block!important;width:100%!important;aspect-ratio:4/5!important;border:0!important;padding:0!important;border-radius:18px!important;overflow:hidden!important;background:linear-gradient(155deg,rgba(222,238,224,.9),rgba(244,249,243,.85))!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 0 0 .5px rgba(23,43,36,.09),0 6px 18px rgba(16,32,25,.08)!important;text-align:left!important;cursor:pointer!important;transition:transform .16s ease!important;}
.lkdv-hl-card:active{transform:scale(.975)!important;}
.lkdv-hl-cover{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;object-fit:cover!important;}
.lkdv-hl-fallback{position:absolute!important;inset:0!important;display:grid!important;place-items:center!important;color:#17402C!important;}
.lkdv-hl-glass{position:absolute!important;left:7px!important;right:7px!important;bottom:7px!important;display:flex!important;flex-direction:column!important;gap:2px!important;padding:8px 10px!important;border-radius:13px!important;background:rgba(255,255,255,.74)!important;-webkit-backdrop-filter:blur(16px) saturate(165%)!important;backdrop-filter:blur(16px) saturate(165%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 2px 8px rgba(16,32,25,.1)!important;}
.lkdv-hl-title{font:650 13px/1.2 var(--sf)!important;color:#172B24!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-hl-count{font:600 10px/1.2 var(--sf)!important;color:#56665D!important;}
@media (prefers-reduced-motion:reduce){.lkdv-outing-card,.lkdv-hl-card,.lkdv-mem-pill-btn,.lkdv-mem-vis-btn{transition:none!important;}}
`;

export default MemoriesSlot;
