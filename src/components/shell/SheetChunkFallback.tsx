'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { ShimmerBlock } from '@/components/ui-layouts/shimmer-loader';

export interface SheetChunkFallbackProps {
  label?: string;
  variant?: 'sheet' | 'inline';
  className?: string;
}

/**
 * Coque Liquid Glass immédiate avec shimmer pour les composants chargés via
 * `next/dynamic` au clic (tiroirs, overlays, vues de section).
 */
export function SheetChunkFallback({
  label = 'Chargement…',
  variant = 'sheet',
  className,
}: SheetChunkFallbackProps) {
  if (variant === 'inline') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className={cn('space-y-2.5', className)}
      >
        <div className="min-h-[320px] space-y-3 rounded-3xl border border-[color:var(--glass-border,rgba(23,64,44,0.14))] bg-[color:var(--card-tint-strong,rgba(251,250,246,0.88))] p-5 backdrop-blur-xl shadow-elevation-1">
          <ShimmerBlock className="w-1/3" />
          <ShimmerBlock className="w-full" />
          <ShimmerBlock className="w-4/5" />
          <ShimmerBlock className="w-2/3" />
        </div>
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={cn(
        'fixed inset-0 z-50 flex items-end justify-center bg-[#172B24]/15 p-3 pb-[calc(16px+var(--safe-bottom,0px))] backdrop-blur-sm sm:items-center',
        className,
      )}
    >
      <div className="w-full max-w-lg space-y-4 rounded-[28px] border border-[color:var(--glass-border,rgba(23,64,44,0.16))] bg-[color:var(--card-tint-strong,rgba(251,250,246,0.94))] p-5 shadow-[0_18px_48px_rgba(23,43,36,0.14)] backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="mx-auto h-1 w-10 rounded-full bg-[#17402C]/20"
        />
        <div className="flex items-center justify-between gap-3">
          <ShimmerBlock className="w-40" h="h-5" />
          <div
            aria-hidden="true"
            className="size-8 rounded-full bg-[#17402C]/10"
          />
        </div>
        <div className="space-y-2.5 pt-1">
          <ShimmerBlock className="w-full" h="h-4" />
          <ShimmerBlock className="w-5/6" h="h-4" />
          <ShimmerBlock className="w-2/3" h="h-4" />
        </div>
        <p className="text-center text-xs font-medium text-[#172B24]/70">
          {label}
        </p>
      </div>
    </div>
  );
}

export default SheetChunkFallback;
