// Ouvre une session Supabase (compte démo ou essai anonyme) et écrit les
// cookies @supabase/ssr pour Playwright.
import { createServerClient } from '@supabase/ssr';
import fs from 'node:fs';

const env = Object.fromEntries(
  fs.readFileSync(new URL('../../.env.local', import.meta.url), 'utf8')
    .split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);
const jar = [];
const sb = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  cookies: { getAll: () => jar.map(({ name, value }) => ({ name, value })), setAll: (items) => { for (const c of items) { const i = jar.findIndex((j) => j.name === c.name); if (i >= 0) jar.splice(i, 1); jar.push(c); } } },
});
// Compte démo dédié si LKDV_DEMO_ENV pointe vers un fichier EMAIL=/PASSWORD= (jamais commité),
// sinon session « essai sans compte ».
let error;
if (process.env.LKDV_DEMO_ENV) {
  const creds = Object.fromEntries(fs.readFileSync(process.env.LKDV_DEMO_ENV, 'utf8').split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).trim()]));
  ({ error } = await sb.auth.signInWithPassword({ email: creds.EMAIL, password: creds.PASSWORD }));
} else {
  ({ error } = await sb.auth.signInAnonymously());
}
if (error) { console.error(error.message); process.exit(1); }
const out = process.argv[2] ?? 'session.json';
fs.writeFileSync(out, JSON.stringify(jar.map((c) => ({ name: c.name, value: c.value, domain: '127.0.0.1', path: '/', sameSite: 'Lax' }))));
console.log('cookies', jar.map((c) => c.name).join(','));
