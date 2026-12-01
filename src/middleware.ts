import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { resolveLegacyRedirect } from '@/lib/hub/hubRedirects';
import { clientIpFromHeaders, rateLimit, rateLimitHeaders } from '@/lib/rate-limit';

const PROTECTED_ROUTES = ['/admin', '/checkout'];
const ADMIN_ROUTES = ['/admin'];

function isProtected(pathname: string) {
  return PROTECTED_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + '/')
  );
}

/**
 * L'app est réservée aux personnes connectées : toutes ses pages renvoient
 * vers /connexion sans session. Restent publiques : les pages légales et de
 * contact, la connexion et l'inscription. La racine / redirige vers /hub.
 */
const APP_ROUTES = [
  '/hub',
  '/communaute',
  '/messagerie',
  '/compte',
  '/compas',
  '/carnets/',
  '/clubs/',
  '/sorties',
  '/profil',
  '/panier',
];

/**
 * Redirections 301 instantanées pour les alias racine dépréciés (miroir de
 * `src/constants/routeRegistry.json`). Exécutées avant le contrôle de session
 * et sans compiler de page SSR.
 */
const INSTANT_REDIRECTS: Record<string, string> = {
  '/clubs': '/communaute',
  '/carnets': '/communaute',
  '/boutique': '/explorer',
  '/carte-interactive': '/explorer',
};

function isAppRoute(pathname: string) {
  return APP_ROUTES.some((r) =>
    r.endsWith('/') ? pathname.startsWith(r) : pathname === r || pathname.startsWith(r + '/')
  );
}

/** Présence d'une session Supabase (cookie `sb-…-auth-token`, découpé ou non). */
function hasSessionCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some((cookie) => /^sb-.+-auth-token(\.\d+)?$/.test(cookie.name) && Boolean(cookie.value));
}

function isAdmin(pathname: string) {
  return ADMIN_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + '/')
  );
}

const API_COMPUTE_PREFIXES = [
  '/api/ai/',
  '/api/compas/',
  '/api/explorer/v2/route-plan',
  '/api/adventure-intelligence/',
];

function isEdgeRateLimitExcluded(pathname: string): boolean {
  return pathname === '/api/csp-report' || pathname === '/api/health';
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // ─── Edge burst protection for /api/* ─────────────────────────────────────
  if (pathname.startsWith('/api/')) {
    if (isEdgeRateLimitExcluded(pathname)) {
      return NextResponse.next();
    }
    const ip = clientIpFromHeaders(request.headers);
    const isCompute = API_COMPUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
    const isWrite =
      request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS';
    const scope = isCompute ? 'edge-api-compute' : isWrite ? 'edge-api-write' : 'edge-api-read';
    const limit = isCompute ? 60 : isWrite ? 90 : 360;
    const rl = await rateLimit({
      key: `${scope}:${ip}`,
      limit,
      windowMs: 60_000,
      failMode: 'open',
      env: {},
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Trop de requêtes', details: `${scope}_rate_limited` },
        { status: 429, headers: rateLimitHeaders(rl) },
      );
    }
    return NextResponse.next();
  }

  // ─── Root redirect to /hub ────────────────────────────────────────────────
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/hub';
    return NextResponse.redirect(url, { status: 302 });
  }

  // ─── Instant 301 for deprecated top-level aliases (before auth/SSR) ──────
  const instantTarget = INSTANT_REDIRECTS[pathname];
  if (instantTarget) {
    const url = request.nextUrl.clone();
    url.pathname = instantTarget;
    return NextResponse.redirect(url, { status: 301 });
  }

  // ─── Profil public : /compte/<id|handle> → /profil/<id|handle> (301) ──────
  // L'ancienne page /compte/[userId] n'existait que pour rediriger cote client.
  // Les pages reelles de /compte sont reservees ; tout autre segment est un
  // profil public.
  const compteReserved = new Set([
    'modifier',
    'voyageur',
    'garder-mon-essai',
    'activites',
    'connecteurs',
    'montres',
    'sensors',
    'suivi-en-direct',
  ]);
  const compteProfile = pathname.match(/^\/compte\/([^/]+)$/);
  if (compteProfile && !compteReserved.has(compteProfile[1])) {
    const url = request.nextUrl.clone();
    url.pathname = `/profil/${compteProfile[1]}`;
    return NextResponse.redirect(url, 301);
  }

  // ─── Connexion obligatoire pour l'app ─────────────────────────────────────
  // Contrôle sans appel réseau (cookie de session) : la session elle-même est
  // vérifiée par l'app et par chaque route API.
  // En mode local de test du camp de base (LKDV_LOCAL_HUB_CAMP=1), /hub est accessible sans session.
  const isLocalHubCamp =
    process.env.LKDV_LOCAL_HUB_CAMP === '1' &&
    (pathname === '/hub' || pathname.startsWith('/hub/'));
  // Mode hermétique CI visuelle (NEXT_PUBLIC_CI=true)
  const isVisualCi = process.env.NEXT_PUBLIC_CI === 'true';
  if (isAppRoute(pathname) && !hasSessionCookie(request) && !isLocalHubCamp && !isVisualCi) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/connexion';
    loginUrl.search = '';
    loginUrl.searchParams.set('next', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  // ─── Auth protection ──────────────────────────────────────────────────────
  if (isProtected(pathname)) {
    let response = NextResponse.next({ request });

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet: any[]) {
            cookiesToSet.forEach(({ name, value }: any) =>
              request.cookies.set(name, value)
            );
            response = NextResponse.next({ request });
            cookiesToSet.forEach(({ name, value, options }: any) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/connexion';
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

        // Admin routes: verify role
    if (isAdmin(pathname)) {
      const { data: isAdminRole } = await supabase.rpc('is_admin');

      if (!isAdminRole) {
        const homeUrl = request.nextUrl.clone();
        homeUrl.pathname = '/';
        return NextResponse.redirect(homeUrl);
      }
    }

    return response;
  }

  // ─── H5/H-AUTO-42 : redirects 307 du hub (matrice pur, testée) ────────────────
  // La table statique + le cas dynamique /materiel/depart/[id] vivent dans
  // src/lib/hub/hubRedirects.ts (resolver pur). Le clone d'URL conserve la
  // query d'origine (?route=… etc.) ; seuls les params posés sont ajoutés.
  const legacy = resolveLegacyRedirect(pathname);
  if (legacy) {
    const url = request.nextUrl.clone();
    url.pathname = legacy.destination;
    for (const [key, value] of Object.entries(legacy.setParams ?? {})) {
      url.searchParams.set(key, value);
    }
    // H5.3 — Télémétrie héritage : source + cible sur chaque 307.
    const redirect = NextResponse.redirect(url, { status: 307 });
    redirect.headers.set('x-hub-redirect-source', pathname);
    redirect.headers.set('x-hub-redirect-target', `${url.pathname}${url.search}`);
    return redirect;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/api/:path*',
    '/admin',
    '/admin/:path*',
    '/checkout/:path*',
    '/compte/:path*',
    // Connexion obligatoire : pages de l’app (APP_ROUTES).
    '/hub',
    '/hub/:path*',
    '/communaute',
    '/communaute/:path*',
    '/messagerie',
    '/messagerie/:path*',
    '/compte',
    '/compas',
    '/compas/:path*',
    '/clubs',
    '/carnets',
    '/boutique',
    '/carnets/:path*',
    '/clubs/:path*',
    '/sorties/:path*',
    '/profil',
    '/profil/:path*',
    '/panier',
    '/carte-interactive',
    // H5/H-AUTO-42 : chemins redirigés (le matcher explicite est requis, sinon
    // le redirect ne tire jamais). Littéral obligatoire : Next refuse le spread
    // dans config.matcher — la synchro avec LEGACY_REDIRECTS est testée
    // (tests/features/hub/hubRedirects.spec.ts, INV-5).
    // `/materiel` est supprimée : la racine et ses sous-routes historiques sont redirigées ici.
    '/materiel',
    '/materiel/inventaire',
    '/materiel/kits',
    '/materiel/preparation',
    '/materiel/depart',
    '/materiel/depart/:path*',
    '/materiel/disponibilite',
    '/materiel/alertes',
    '/materiel/forget',
    // Étape 2 — Hub unique : pages séparées supprimées
    '/voyage-ia',
    '/groupes',
    '/groupes/:path*',
    '/equipages',
    '/equipages/:path*',
    '/preparation',
    '/alertes',
    '/terrain',
    '/mes-aventures',
    '/recommandations',
    '/rapport-kit',
    // Fusion configurateurs : equipement = onglet du preparateur.
    '/ai-configurator',
    '/activite',
    '/encheres',
  ],
};