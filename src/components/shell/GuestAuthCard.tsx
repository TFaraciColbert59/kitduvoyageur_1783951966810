'use client';

import React from 'react';
import Link from 'next/link';

export interface GuestAuthCardProps {
  title: string;
  description: string;
  nextPath: string;
  ctaLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/**
 * Carte Liquid Glass Mode Clair affichée aux visiteurs non authentifiés sur
 * les surfaces privées (`/messagerie`, `/compte`) à la place d'un squelette infini.
 */
export function GuestAuthCard({
  title,
  description,
  nextPath,
  ctaLabel = 'Se connecter',
  secondaryHref = '/communaute',
  secondaryLabel = 'Découvrir la communauté',
}: GuestAuthCardProps) {
  const loginHref = `/connexion?next=${nextPath}`;

  return (
    <div className="flex min-h-[100dvh] w-full items-center justify-center bg-[color:var(--bg-body,#FBFAF6)] px-4 pb-24 pt-12 font-sans">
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
              d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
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

        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
          <Link
            href={loginHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#17402C] px-6 py-2.5 text-sm font-semibold text-[#FBFAF6] shadow-sm transition hover:bg-[#226148] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17402C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            {ctaLabel}
          </Link>
          <Link
            href={secondaryHref}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#17402C]/20 bg-[#FBFAF6]/80 px-5 py-2.5 text-sm font-semibold text-[#172B24] transition hover:bg-[#17402C]/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17402C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBFAF6]"
          >
            {secondaryLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default GuestAuthCard;
