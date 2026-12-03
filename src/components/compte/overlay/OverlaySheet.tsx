'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useOverlayEntry } from '@/hooks/useOverlayEntry';
import './compte-overlay.css';

export interface OverlaySheetProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  nested?: boolean;
  headerRight?: React.ReactNode;
  leading?: React.ReactNode;
  hideClose?: boolean;
  onHeadingClick?: () => void;
  heading?: React.ReactNode;
  dragY?: number;
  dragActive?: boolean;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function OverlaySheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
  className = '',
  nested = false,
  headerRight,
  leading,
  hideClose = false,
  onHeadingClick,
  heading,
  dragY = 0,
  dragActive = false,
}: OverlaySheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [bounds, setBounds] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  useOverlayEntry(true, {
    locksScroll: true,
    hidesTabbar: true,
    onDismiss: onClose,
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    const runtimeSheet = document.getElementById('sheet');
    const wasInert = runtimeSheet?.hasAttribute('inert') ?? false;
    if (runtimeSheet) runtimeSheet.setAttribute('inert', '');
    const frame = window.requestAnimationFrame(() => {
      const first = sheetRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? sheetRef.current)?.focus({ preventScroll: true });
    });
    return () => {
      window.cancelAnimationFrame(frame);
      if (runtimeSheet && !wasInert) runtimeSheet.removeAttribute('inert');
      const previous = restoreFocusRef.current;
      if (previous && typeof previous.focus === 'function') {
        window.setTimeout(() => previous.focus({ preventScroll: true }), 0);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const card = document.getElementById('card') ?? document.getElementById('phone') ?? document.querySelector('.phone');
    const measure = () => {
      const target = card ?? document.getElementById('card') ?? document.getElementById('phone') ?? document.querySelector('.phone');
      const next = target
        ? (() => {
            const rect = target.getBoundingClientRect();
            return {
              left: rect.left,
              top: rect.top,
              width: rect.width || window.innerWidth,
              height: rect.height || window.innerHeight,
            };
          })()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
      setBounds((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };
    measure();
    window.addEventListener('resize', measure);
    let ro: ResizeObserver | null = null;
    if (card && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(card);
    }
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, []);

  const onKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== 'Tab') return;
      const nodes = Array.from(sheetRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (!nodes.length) {
        event.preventDefault();
        sheetRef.current?.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    []
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lkdv-compte-overlay"
      data-nested={nested ? 'true' : 'false'}
      style={{
        zIndex: nested ? 580 : 560,
        ...(bounds
          ? { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height }
          : {}),
      }}
    >
      <button type="button" className="lkdv-overlay-scrim" aria-label="Fermer" onClick={onClose} />
      <div
        ref={sheetRef}
        className={`lkdv-overlay-sheet ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lkdv-overlay-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        style={{ transform: `translateY(${dragY}px)`, transition: dragActive ? 'none' : 'transform .28s var(--ease-glass)' }}
      >
        <header className="lkdv-overlay-header">
          {heading ? (
            <>
              <span id="lkdv-overlay-title" className="sr-only">{title}</span>
              <div className="lkdv-overlay-custom-heading">{heading}</div>
            </>
          ) : onHeadingClick ? (
            <button type="button" className="lkdv-overlay-heading is-clickable" onClick={onHeadingClick} aria-label="Revenir au compte">
              {leading ? <span className="lkdv-overlay-leading">{leading}</span> : null}
              <span className="lkdv-overlay-heading-text">
                <span className="lkdv-overlay-title-text" id="lkdv-overlay-title">{title}</span>
                {subtitle ? <span className="lkdv-overlay-subtitle">{subtitle}</span> : null}
              </span>
            </button>
          ) : (
            <div className="lkdv-overlay-heading">
              {leading ? <span className="lkdv-overlay-leading">{leading}</span> : null}
              <div className="lkdv-overlay-heading-text">
                <h2 id="lkdv-overlay-title">{title}</h2>
                {subtitle ? <p>{subtitle}</p> : null}
              </div>
            </div>
          )}
          <div className="lkdv-overlay-head-actions">
            {headerRight}
            {hideClose ? null : (
              <button type="button" className="lkdv-overlay-close" onClick={onClose} aria-label="Fermer">
                <X size={18} aria-hidden="true" />
              </button>
            )}
          </div>
        </header>
        <div className="lkdv-overlay-body">{children}</div>
        {footer ? <footer className="lkdv-overlay-footer">{footer}</footer> : null}
      </div>
    </div>,
    document.body
  );
}

export interface DrawerButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: React.ReactNode;
}

export function DrawerButton({ tone = 'secondary', icon, children, className = '', ...props }: DrawerButtonProps) {
  return (
    <button {...props} type={props.type ?? 'button'} className={`lkdv-drawer-btn is-${tone} ${className}`}>
      {icon}
      {children}
    </button>
  );
}

export function DrawerToggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`lkdv-drawer-toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span aria-hidden="true" />
    </button>
  );
}

export default OverlaySheet;
