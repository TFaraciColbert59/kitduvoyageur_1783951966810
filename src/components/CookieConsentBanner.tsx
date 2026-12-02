'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getStoredConsent, storeConsent, CONSENT_VERSION } from '@/lib/cookieConsent';
import { isNative } from '@/lib/native/platform';

export { useCookieConsent } from '@/lib/cookieConsent';

function isCookieBannerHiddenRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return (
    pathname === '/explorer' ||
    pathname.startsWith('/explorer/') ||
    pathname === '/kit-studio' ||
    pathname.startsWith('/kit-studio/') ||
    pathname === '/connexion' ||
    pathname.startsWith('/connexion/')
  );
}

export default function CookieConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    // Dans l'application mobile native (iOS / Android), sur la carte 3D et dans le Kit Studio
    // (écran plein cadre avec son propre tiroir bas), aucune bannière cookie : elle recouvrirait
    // les seules commandes de l'écran. Le consentement se recueille sur les pages classiques
    // (et se réévalue immédiatement si l'utilisateur navigue depuis /explorer vers /hub).
    if (isNative() || isCookieBannerHiddenRoute(pathname)) {
      setVisible(false);
      return;
    }

    const stored = getStoredConsent();
    if (!stored || stored.version !== CONSENT_VERSION) {
      setVisible(true);
    } else {
      setVisible(false);
    }
  }, [pathname]);

  const acceptAll = () => {
    storeConsent({ necessary: true, analytics: true, marketing: true });
    setVisible(false);
  };

  const rejectAll = () => {
    storeConsent({ necessary: true, analytics: false, marketing: false });
    setVisible(false);
  };

  const saveCustom = () => {
    storeConsent({ necessary: true, analytics, marketing });
    setVisible(false);
  };

  if (!visible || isCookieBannerHiddenRoute(pathname)) {
    return null;
  }

  return (
    // Non-modal: toast flottant au-dessus de la bottom-nav, sans reflow de document (--cookie-banner-h reste 0px)
    <div
      role="region"
      aria-label="Gestion des cookies"
      aria-describedby="cookie-banner-desc"
      className="fixed bottom-0 left-0 right-0 z-[var(--z-toast,650)] pointer-events-none px-3"
      style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
    >
      <div
        className="pointer-events-auto max-w-[min(38rem,calc(100vw-24px))] mx-auto bg-[rgba(240,245,238,0.94)] backdrop-blur-[var(--glass-blur)] saturate-[var(--glass-saturation)] border border-[rgba(23,64,44,0.15)] text-[#172B24] rounded-2xl shadow-2xl overflow-hidden transition-transform duration-300 mb-[calc(var(--nav-offset)+var(--space-2))] sm:mb-[calc(20px+env(safe-area-inset-bottom))]"
      >
        {!showDetails ? (
          <div className="px-4 py-3 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[rgba(23,64,44,0.08)] flex items-center justify-center flex-shrink-0 text-[#17402C]">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.955 11.955 0 013.598 6 11.955 11.955 0 003 12c0 6.627 5.373 12 12 12s12-5.373 12-12c0-2.017-.5-3.92-1.382-5.593" />
                </svg>
              </div>
              <p id="cookie-banner-desc" className="flex-1 min-w-0 text-[#56665D] text-xs leading-snug">
                Cookies nécessaires et analytiques pour votre cordée.{' '}
                <Link href="/cookies" className="text-[#172B24] underline decoration-[#56665D] underline-offset-2 hover:decoration-[#172B24] font-medium">
                  En savoir plus
                </Link>
              </p>
            </div>
            <div className="mt-3 flex items-center gap-2 pl-11">
              <button
                onClick={acceptAll}
                className="flex-1 bg-[#226148] hover:bg-[#1b4d3a] text-white px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all active:scale-95 min-h-[var(--lkv-touch-min)] flex items-center justify-center"
              >
                Tout accepter
              </button>
              <button
                onClick={rejectAll}
                className="flex-1 bg-white/70 hover:bg-white text-[#172B24] border border-[rgba(23,64,44,0.15)] px-3 py-2 rounded-xl text-xs font-medium transition-all active:scale-95 min-h-[var(--lkv-touch-min)] flex items-center justify-center"
              >
                Refuser
              </button>
              <button
                onClick={() => setShowDetails(true)}
                className="w-[var(--lkv-touch-min)] flex-shrink-0 border border-[rgba(23,64,44,0.15)] hover:border-[rgba(23,64,44,0.3)] text-[#56665D] hover:text-[#172B24] px-0 py-2 rounded-xl text-xs transition-all active:scale-95 min-h-[var(--lkv-touch-min)] flex items-center justify-center"
                aria-label="Gérer mes préférences cookies"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 5a1 1 0 0 1 1 1v2a1 1 0 0 1-2 0V6a1 1 0 0 1 1-1zM12 12a1 1 0 0 1 1 1v5a1 1 0 0 1-2 0v-5a1 1 0 0 1 1-1z" />
                </svg>
              </button>
            </div>
          </div>
) : (
          <div className="p-4 sm:p-5 pointer-events-auto">
            <div className="flex items-center gap-2 mb-3">
              <button
                onClick={() => setShowDetails(false)}
                className="text-[#56665D] hover:text-[#172B24] transition-colors"
                aria-label="Retour"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h2 className="font-semibold text-[#172B24] text-sm">Personnaliser mes préférences</h2>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex items-center justify-between p-2.5 bg-black/5 rounded-xl">
                <div className="flex-1 pr-3">
                  <p className="text-[#172B24] text-xs font-medium">🔒 Nécessaires</p>
                  <p className="text-[#56665D] text-[10px] mt-0.5">Authentification, panier — toujours actifs</p>
                </div>
                <div className="w-9 h-5 bg-[#226148] rounded-full flex items-center justify-end pr-0.5 cursor-not-allowed opacity-60 flex-shrink-0">
                  <div className="w-4 h-4 bg-white rounded-full" />
                </div>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-black/5 rounded-xl">
                <div className="flex-1 pr-3">
                  <p className="text-[#172B24] text-xs font-medium">📊 Analytiques</p>
                  <p className="text-[#56665D] text-[10px] mt-0.5">Google Analytics — audience anonymisée</p>
                </div>
                <button
                  onClick={() => setAnalytics(!analytics)}
                  className={`w-9 h-5 rounded-full flex items-center transition-all flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#226148] focus:ring-offset-1 ${analytics ? 'bg-[#226148] justify-end pr-0.5' : 'bg-black/15 justify-start pl-0.5'}`}
                  aria-pressed={analytics}
                  aria-label="Activer les cookies analytiques"
                >
                  <div className="w-4 h-4 bg-white rounded-full " />
                </button>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-black/5 rounded-xl">
                <div className="flex-1 pr-3">
                  <p className="text-[#172B24] text-xs font-medium">🎯 Marketing</p>
                  <p className="text-[#56665D] text-[10px] mt-0.5">Publicités personnalisées</p>
                </div>
                <button
                  onClick={() => setMarketing(!marketing)}
                  className={`w-9 h-5 rounded-full flex items-center transition-all flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-[#226148] focus:ring-offset-1 ${marketing ? 'bg-[#226148] justify-end pr-0.5' : 'bg-black/15 justify-start pl-0.5'}`}
                  aria-pressed={marketing}
                  aria-label="Activer les cookies marketing"
                >
                  <div className="w-4 h-4 bg-white rounded-full " />
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={saveCustom}
                className="flex-1 bg-[#226148] hover:bg-[#1b4d3a] text-white px-3 py-2 rounded-xl text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-[#226148] focus:ring-offset-2 min-h-[44px]"
              >
                Enregistrer
              </button>
              <button
                onClick={rejectAll}
                className="bg-white/70 hover:bg-white text-[#172B24] border border-[rgba(23,64,44,0.15)] px-3 py-2 rounded-xl text-xs transition-all min-h-[44px]"
              >
                Tout refuser
              </button>
            </div>

            <p className="text-[#56665D] text-[10px] text-center mt-2">
              <Link href="/cookies" className="hover:text-[#172B24] transition-colors">Politique cookies</Link>
              {' · '}
              <Link href="/politique-confidentialite" className="hover:text-[#172B24] transition-colors">Confidentialité</Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
