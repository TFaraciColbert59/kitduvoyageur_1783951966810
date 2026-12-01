import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Auto-login du compte de démonstration.
 *
 * Désactivé par défaut : il faut DEMO_AUTO_LOGIN=true côté serveur et
 * NEXT_PUBLIC_DEMO_AUTO_LOGIN=true côté client. Les identifiants restent
 * uniquement dans les variables d'environnement serveur, jamais dans le bundle.
 */
export async function POST() {
  if (process.env.DEMO_AUTO_LOGIN !== 'true') {
    return NextResponse.json({ error: 'demo_disabled' }, { status: 404 });
  }

  const rawEmail = process.env.DEMO_LOGIN_EMAIL?.trim();
  const email = rawEmail && rawEmail !== '[SENSITIVE]' ? rawEmail : '';
  const rawPassword = process.env.DEMO_LOGIN_PASSWORD;
  const password = rawPassword && rawPassword !== '[SENSITIVE]' ? rawPassword : '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!email || (!password && !serviceKey)) {
    return NextResponse.json({ error: 'demo_unavailable' }, { status: 503 });
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) return NextResponse.json({ ok: true, already: true });

    if (password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error) return NextResponse.json({ ok: true });
    }

    if (serviceKey && url) {
      const admin = createAdminClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: link, error: linkError } = await admin.auth.admin.generateLink({
        type: 'magiclink',
        email,
      });
      const tokenHash = link?.properties?.hashed_token;
      if (!linkError && tokenHash) {
        const { error: otpError } = await supabase.auth.verifyOtp({
          type: 'magiclink',
          token_hash: tokenHash,
        });
        if (!otpError) return NextResponse.json({ ok: true });
      }
    }

    return NextResponse.json({ error: 'demo_login_failed' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'demo_login_failed' }, { status: 500 });
  }
}
