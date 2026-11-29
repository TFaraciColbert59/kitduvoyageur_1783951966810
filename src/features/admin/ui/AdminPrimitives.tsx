'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bell,
  ClipboardList,
  Download,
  PanelRightOpen,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import type { AdminHubId } from '@/features/admin/types';

export const ADMIN_HUBS: Array<{ id: AdminHubId; label: string; title: string }> = [
  { id: 'pilotage', label: 'Pilotage', title: 'Pilotage LKDV' },
  { id: 'catalogue', label: 'Catalogue & Kits', title: 'Catalogue & Kits' },
  { id: 'commandes', label: 'Commandes', title: 'Commandes & Expéditions' },
  { id: 'communaute', label: 'Communauté', title: 'Communauté & Modération' },
  { id: 'contenu', label: 'Pays & Guides', title: 'Fiches Pays & Guides' },
  { id: 'economie', label: 'Économie & Ops', title: 'Économie XP & Santé Ops' },
];

export function AdminTopBar({
  activeHub,
  onSelectHub,
  onOpenCommandPalette,
  onOpenAuditTab,
  alertCount,
  rightPanelOpen,
  onToggleRightPanel,
  refreshing,
  onRefresh,
}: {
  activeHub: AdminHubId;
  onSelectHub: (hub: AdminHubId) => void;
  onOpenCommandPalette: () => void;
  onOpenAuditTab: () => void;
  alertCount: number;
  rightPanelOpen: boolean;
  onToggleRightPanel: () => void;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  return (
    <header className="flex items-center justify-between gap-4 px-7 pt-5 pb-3">
      {/* Marque LKDV minimaliste style mhattrix */}
      <div className="flex items-center gap-3">
        <Link
          href="/"
          title="Retourner sur Le Kit du Voyageur"
          className="group flex items-center gap-2.5 text-[#242424] no-underline"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#242424] text-white transition-transform group-hover:scale-105">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M3.5 15.5V4.5L7.5 6.2V15.5M9.8 15.5V4.5L13.8 6.2V15.5M16.2 6.2V15.5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="text-[17px] font-medium tracking-[-0.02em] text-[#242424]">
            lkdv<span className="font-light text-[#8D8D9B]">.admin</span>
          </span>
        </Link>
      </div>

      {/* Utilitaires + Rail de navigation pilule + Cloche */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="adm-circle-btn"
          aria-label="Recherche globale et actions rapides (⌘K)"
          title="Recherche globale (⌘K)"
        >
          <Search size={16} strokeWidth={1.8} />
        </button>

        <button
          type="button"
          onClick={onOpenAuditTab}
          className="adm-circle-btn"
          aria-label="Journal d'audit et opérations"
          title="Journal d'audit"
        >
          <ClipboardList size={16} strokeWidth={1.8} />
        </button>

        <nav className="adm-nav-track" aria-label="Navigation principale administration">
          {ADMIN_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              data-active={activeHub === hub.id}
              onClick={() => onSelectHub(hub.id)}
              className="adm-nav-pill"
            >
              {hub.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onRefresh}
          className="adm-circle-btn"
          aria-label="Actualiser les données temps réel"
          title="Actualiser"
        >
          <RefreshCw size={15} strokeWidth={1.8} className={refreshing ? 'animate-spin' : ''} />
        </button>

        <button
          type="button"
          onClick={onToggleRightPanel}
          className="adm-circle-btn relative"
          aria-label="Alertes et flux en direct"
          title={rightPanelOpen ? 'Masquer le panneau direct' : 'Ouvrir le panneau direct'}
        >
          {rightPanelOpen ? <Bell size={16} strokeWidth={1.8} /> : <PanelRightOpen size={16} strokeWidth={1.8} />}
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#F39E9E] px-1 text-[10px] font-semibold text-white shadow-sm">
              {alertCount > 99 ? '99+' : alertCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}

export function AdminHeroHeader({
  title,
  subTabs,
  activeSubTab,
  onSelectSubTab,
  onSmartPrefill,
  smartPrefillLabel = 'Préremplissage IA',
  onExportCsv,
  primaryActionLabel,
  onPrimaryAction,
}: {
  title: string;
  subTabs: Array<{ id: string; label: string; count?: number }>;
  activeSubTab: string;
  onSelectSubTab: (id: string) => void;
  onSmartPrefill?: () => void;
  smartPrefillLabel?: string;
  onExportCsv?: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}) {
  return (
    <div className="px-1 pt-2 pb-4">
      <h1 className="text-[38px] leading-[1.06] font-normal tracking-[-0.028em] text-[#242424]">
        {title}
      </h1>

      <div className="mt-3 flex flex-wrap xl:flex-nowrap items-center justify-between gap-3 border-b border-[rgba(36,36,36,0.05)] pb-1">
        <div className="flex items-center gap-5 overflow-x-auto" role="tablist">
          {subTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeSubTab === tab.id}
              data-active={activeSubTab === tab.id}
              onClick={() => onSelectSubTab(tab.id)}
              className="adm-subtab"
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="ml-1.5 text-[11px] text-[#8D8D9B]">{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        <div className="adm-action-cluster mb-1 shrink-0">
          {onSmartPrefill && (
            <button type="button" onClick={onSmartPrefill} className="adm-ghost-pill whitespace-nowrap">
              <Sparkles size={13} strokeWidth={1.8} />
              <span>{smartPrefillLabel}</span>
            </button>
          )}
          {onExportCsv && (
            <button type="button" onClick={onExportCsv} className="adm-ghost-pill whitespace-nowrap">
              <Download size={13} strokeWidth={1.8} />
              <span>Exporter CSV</span>
            </button>
          )}
          {primaryActionLabel && onPrimaryAction && (
            <button type="button" onClick={onPrimaryAction} className="adm-primary-pill whitespace-nowrap">
              <Plus size={13.5} strokeWidth={2} />
              <span>{primaryActionLabel}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminBentoCard({
  title,
  subtitle,
  onAction,
  actionTitle = 'Ouvrir le détail',
  className = '',
  children,
}: {
  title: string;
  subtitle?: string;
  onAction?: () => void;
  actionTitle?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`adm-bento-card p-6 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-medium tracking-[-0.01em] text-[#242424]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[11.5px] text-[#8D8D9B]">{subtitle}</p>}
        </div>
        {onAction && (
          <button
            type="button"
            onClick={onAction}
            className="adm-corner-arrow shrink-0"
            aria-label={actionTitle}
            title={actionTitle}
          >
            <ArrowUpRight size={14} strokeWidth={1.9} />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/**
 * Reproduction fidèle des chiffres bicolores Urbanist (ex: `6.91%` avec `6.` et `%` en #242424
 * et les décimales `91` en gris perle #C2C3D0) + badge lavande/corail.
 */
export function AdminSplitNumber({
  main,
  faded,
  suffix = '',
  prefix = '',
  delta,
  deltaPositive = true,
  size = 'lg',
}: {
  main: string;
  faded?: string;
  suffix?: string;
  prefix?: string;
  delta?: string;
  deltaPositive?: boolean;
  size?: 'lg' | 'md';
}) {
  const fontSize = size === 'lg' ? 'text-[38px] leading-[1.02]' : 'text-[30px] leading-[1.06]';
  return (
    <div className="flex items-baseline gap-2.5">
      <span className={`${fontSize} font-light tracking-[-0.03em] text-[#242424]`}>
        {prefix}
        {main}
        {faded !== undefined && <span className="text-[#C2C3D0]">{faded}</span>}
        {suffix}
      </span>
      {delta && (
        <span className={deltaPositive ? 'adm-badge-lavender' : 'adm-badge-coral'}>
          {delta}
        </span>
      )}
    </div>
  );
}

export function AdminSlideOver({
  open,
  title,
  subtitle,
  badge,
  onClose,
  footer,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  badge?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[rgba(36,36,36,0.18)] backdrop-blur-[4px]">
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full max-w-[660px] flex-col border-l border-white bg-[rgba(252,251,255,0.96)] shadow-[0_24px_80px_rgba(36,36,36,0.14)] backdrop-blur-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[rgba(36,36,36,0.06)] px-7 py-5">
          <div>
            {badge && (
              <span className="adm-badge-lavender-soft mb-2">{badge}</span>
            )}
            <h2 className="text-[22px] font-medium tracking-[-0.02em] text-[#242424]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[12.5px] text-[#8D8D9B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="adm-circle-btn !h-9 !w-9 shrink-0"
            aria-label="Fermer le panneau"
          >
            <X size={15} />
          </button>
        </header>

        <div className="adm-thin-scroll flex-1 overflow-y-auto px-7 py-6">
          {children}
        </div>

        {footer && (
          <footer className="flex items-center justify-between gap-3 border-t border-[rgba(36,36,36,0.06)] bg-white/80 px-7 py-4">
            {footer}
          </footer>
        )}
      </aside>
    </div>
  );
}
