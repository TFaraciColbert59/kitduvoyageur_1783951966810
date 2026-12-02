import React from 'react';

export interface RouteSkeletonShellProps {
  label: string;
  variant?: 'card-map' | 'detail' | 'reels' | 'live' | 'preview';
}

/**
 * Squelette géométrique Liquid Glass (Mode Clair palette verte) aligné sur
 * `src/app/carnets/[id]/loading.tsx` : barre haute, carte verre, grille/carte.
 * Composant serveur compatible client, zéro noir pur.
 */
export function RouteSkeletonShell({
  label,
  variant = 'card-map',
}: RouteSkeletonShellProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="min-h-screen w-full bg-[color:var(--bg-body,#FBFAF6)] px-3 pb-24 pt-[calc(14px+var(--safe-top,0px))]"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-3">
        {/* Barre haute à boutons pilules/ronds (géométrie carnets/[id]/loading) */}
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <div className="size-10 animate-pulse rounded-full bg-[#17402C]/12" />
            <div className="h-10 w-44 animate-pulse rounded-full bg-[#17402C]/10" />
          </div>
          <div className="flex items-center gap-2">
            <div className="size-10 animate-pulse rounded-full bg-[#17402C]/12" />
            <div className="size-10 animate-pulse rounded-full bg-[#17402C]/12" />
          </div>
        </div>

        {/* Carte principale Liquid Glass */}
        <div className="space-y-4 rounded-[28px] border border-[color:var(--glass-border,rgba(23,64,44,0.14))] bg-[color:var(--card-tint-strong,rgba(251,250,246,0.88))] p-4 shadow-[0_14px_36px_rgba(23,43,36,0.08)] backdrop-blur-xl">
          {variant === 'reels' ? (
            <div className="flex aspect-[9/14] w-full flex-col justify-between rounded-[22px] bg-[#17402C]/10 p-4">
              <div className="flex items-center gap-2.5">
                <div className="size-9 animate-pulse rounded-full bg-[#17402C]/20" />
                <div className="h-3.5 w-28 animate-pulse rounded-full bg-[#17402C]/20" />
              </div>
              <div className="space-y-2">
                <div className="h-3.5 w-3/4 animate-pulse rounded-full bg-[#17402C]/20" />
                <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#17402C]/15" />
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <div className="size-16 shrink-0 animate-pulse rounded-full bg-[#17402C]/14" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-3/4 animate-pulse rounded-full bg-[#17402C]/14" />
                  <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#17402C]/10" />
                </div>
              </div>
              <div className="h-3 w-11/12 animate-pulse rounded-full bg-[#17402C]/10" />
              {variant === 'detail' || variant === 'preview' ? (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="h-24 animate-pulse rounded-2xl bg-[#17402C]/10" />
                  <div className="h-24 animate-pulse rounded-2xl bg-[#17402C]/10" />
                </div>
              ) : (
                <div className="aspect-square w-full animate-pulse rounded-[22px] bg-[#17402C]/10" />
              )}
            </>
          )}
        </div>

        {/* Zone basse (carte / aperçu secondaire) */}
        {(variant === 'card-map' || variant === 'live') && (
          <div className="h-52 w-full animate-pulse rounded-[28px] border border-[color:var(--glass-border,rgba(23,64,44,0.12))] bg-[#17402C]/8 backdrop-blur-md" />
        )}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default RouteSkeletonShell;
