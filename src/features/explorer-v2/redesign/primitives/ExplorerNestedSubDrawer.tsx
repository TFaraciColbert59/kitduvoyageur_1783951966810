'use client';

import React from 'react';
import { Drawer } from '@base-ui/react/drawer';
import type { HudContrastVariant } from './ExplorerNonModalSheet';
import '@/styles/explorer-hud-extremes.css';
import '@/styles/explorer-activity-lkdv.css';

export interface ExplorerNestedSubDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  hideHeader?: boolean;
  contrast?: HudContrastVariant;
  glovesMode?: boolean;
  maxHeight?: string;
  minHeight?: string;
  stickySubHeader?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Sous-tiroir Expert imbriqué (`@base-ui/react/drawer`) — Parité stricte LKDV Drawer V2
 * (/carnets/[id] & /clubs/[id] : enveloppe crème-blanc lumineuse, grabber 38×5px, zéro × redondant).
 */
export function ExplorerNestedSubDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  hideHeader = false,
  contrast = 'standard',
  glovesMode = false,
  maxHeight = '88dvh',
  minHeight,
  stickySubHeader,
  children,
}: ExplorerNestedSubDrawerProps) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} modal>
      <Drawer.Portal>
        <Drawer.Backdrop
          className="xp20-nested-backdrop fixed inset-0 z-[var(--z-modal)]"
          style={{
            background: 'rgba(13, 27, 21, 0.48)',
            backdropFilter: 'blur(4px)',
          }}
        />
        <Drawer.Viewport className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center">
          <Drawer.Popup
            aria-label={title}
            data-hud-contrast={contrast}
            data-gloves-mode={glovesMode ? 'true' : undefined}
            className="xp20-exp-scope lkdv-act-subdrawer-popup xp20-nested-popup flex w-full max-w-[430px] flex-col overflow-hidden outline-none"
            style={{
              maxHeight,
              minHeight,
              paddingBottom: 'max(18px, var(--safe-bottom, 0px))',
            }}
          >
            <Drawer.Close
              aria-label="Fermer le sous-tiroir"
              className="flex min-h-[36px] w-full shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent"
            >
              <span
                aria-hidden="true"
                style={{
                  display: 'block',
                  width: 38,
                  height: 5,
                  borderRadius: 999,
                  background: 'rgba(23, 43, 36, 0.24)',
                  boxShadow: '0 1px 0 rgba(255, 255, 255, 0.85)',
                }}
              />
            </Drawer.Close>

            {!hideHeader ? (
              <div
                className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-1"
                style={{ borderBottom: '0.5px solid rgba(23, 64, 44, 0.1)' }}
              >
                <div className="min-w-0 flex-1">
                  <Drawer.Title
                    className="truncate text-[16.5px] font-extrabold tracking-tight"
                    style={{ color: contrast === 'night-red' ? '#FFD7D2' : '#172B24' }}
                  >
                    {title}
                  </Drawer.Title>
                  {subtitle ? (
                    <Drawer.Description
                      className="mt-0.5 truncate text-[12px] font-medium"
                      style={{ color: contrast === 'night-red' ? 'rgba(255,215,210,0.75)' : '#56665D' }}
                    >
                      {subtitle}
                    </Drawer.Description>
                  ) : null}
                </div>
              </div>
            ) : (
              <Drawer.Title className="sr-only">{title}</Drawer.Title>
            )}

            {stickySubHeader ? (
              <div
                className="shrink-0 px-3 py-2"
                style={{ borderBottom: '0.5px solid rgba(23, 64, 44, 0.08)' }}
              >
                {stickySubHeader}
              </div>
            ) : null}

            <Drawer.Content
              data-base-ui-swipe-ignore="x"
              className="xp20-nested-body min-h-0 flex-auto overflow-y-auto px-4 pt-3.5"
              style={{ paddingBottom: 'max(28px, var(--safe-bottom, 0px))' }}
            >
              {children}
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
