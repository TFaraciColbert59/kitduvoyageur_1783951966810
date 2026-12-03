'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';

export interface RouteErrorViewProps {
  title: string;
  description: string;
  reset: () => void;
  backHref: string;
  backLabel: string;
  error?: Error & { digest?: string };
}

/**
 * Écran d'erreur Liquid Glass partagé pour les `error.tsx` de l'App Router.
 * 100 % Mode Clair palette verte (#FBFAF6, #172B24, #17402C, #226148).
 */
export function RouteErrorView({
  title,
  description,
  reset,
  backHref,
  backLabel,
  error,
}: RouteErrorViewProps) {
  useEffect(() => {
    if (error) {
      console.error(error);
    }
  }, [error]);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[color:var(--bg-body,#FBFAF6)] px-4 py-12 font-sans">
      <div className="w-full max-w-md space-y-5 rounded-[28px] border border-[color:var(--glass-border,rgba(23,64,44,0.16))] bg-[color:var(--card-tint-strong,rgba(251,250,246,0.92))] p-7 text-center shadow-[0_18px_48px_rgba(23,43,36,0.1)] backdrop-blur-xl">
        <div
          aria-hidden="true"
          className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[#17402C]/15 bg-[#17402C]/8 text-[#17402C]"
        >
          <svg
            className="size-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
            />
          </svg>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-xl font-bold tracking-tight text-[#172B24]">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-[#172B24]/75">
            {description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#17402C] px-5 py-2.5 text-sm font-semibold text-[#FBFAF6] shadow-sm transition hover:bg-[#226148] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17402C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            Réessayer
          </button>
          <Link
            href={backHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#17402C]/20 bg-[#FBFAF6]/80 px-5 py-2.5 text-sm font-semibold text-[#172B24] transition hover:bg-[#17402C]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17402C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            {backLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RouteErrorView;
