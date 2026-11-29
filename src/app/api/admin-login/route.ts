import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { createClient as createAdminClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type PendingCookie = { name: string; value: string; options?: Record<string, unknown> };

function isLocalHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]';
}

async function adminDevSession(request: NextRequest): Promise<
  | { ok: true; pending: PendingCookie[] }
  | { ok: false; error: string; status: number }
> {
  const isDev = process.env.NODE_ENV === 'development';
  const demoAllowed = process.env.DEMO_AUTO_LOGIN === 'true' || isDev;
  if (!demoAllowed || !isLocalHost(request.nextUrl.hostname)) {
    return { ok: false, error: 'Connexion admin dev désactivée.', status: 403 };
  }

  const email = process.env.DEV_ADMIN_LOGIN_EMAIL?.trim() || 'superadmin@lekitduvoyageur.fr';
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey || !serviceKey) {
    return { ok: false, error: 'Connexion admin indisponible (configuration Supabase manquante).', status: 503 };
  }

  const cookieStore = await cookies();
  const pending: PendingCookie[] = [];
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (items: PendingCookie[]) => {
        pending.push(...items);
      },
    },
  });

  const admin = createAdminClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email,
  });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) {
    console.error('[admin-login] lien de connexion refusé :', linkError?.message ?? 'jeton absent');
    return { ok: false, error: 'Connexion admin impossible pour le moment.', status: 401 };
  }

  const { error: otpError } = await supabase.auth.verifyOtp({
    type: 'magiclink',
    token_hash: tokenHash,
  });
  if (otpError) {
    console.error('[admin-login] verifyOtp :', otpError.message);
    return { ok: false, error: 'Connexion admin impossible pour le moment.', status: 401 };
  }

  return { ok: true, pending };
}

function applyCookies(request: NextRequest, response: NextResponse, pending: PendingCookie[]) {
  const isHttps = request.nextUrl.protocol === 'https:';
  for (const cookie of pending) {
    response.cookies.set(cookie.name, cookie.value, {
      ...cookie.options,
      path: '/',
      sameSite: 'lax',
      secure: isHttps,
    });
  }
  return response;
}

export async function GET(request: NextRequest) {
  const session = await adminDevSession(request);
  if (!session.ok) {
    const target = new URL('/connexion', request.url);
    target.searchParams.set('demo', session.error);
    return NextResponse.redirect(target, { status: 303 });
  }
  return applyCookies(
    request,
    NextResponse.redirect(new URL('/admin', request.url), { status: 303 }),
    session.pending,
  );
}

export async function POST(request: NextRequest) {
  const session = await adminDevSession(request);
  if (!session.ok) {
    return NextResponse.json({ success: false, error: session.error }, { status: session.status });
  }
  return applyCookies(request, NextResponse.json({ success: true }), session.pending);
}
