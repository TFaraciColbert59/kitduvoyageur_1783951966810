import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import '@/styles/admin-command.css';

const urbanist = localFont({
  src: [{ path: '../fonts/urbanist.woff2', weight: '300 800', style: 'normal' }],
  variable: '--font-admin-urbanist',
  display: 'swap',
  preload: true,
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lekitduvoyageur.fr';

export const metadata: Metadata = {
  title: 'Pilotage — Le Kit du Voyageur',
  description:
    "Cockpit d'administration Le Kit du Voyageur : catalogue, kits, commandes, communauté, pays, guides et économie XP.",
  alternates: {
    canonical: `${siteUrl}/admin`,
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/connexion?redirect=/admin');
  }

  const { data: isAdmin } = await supabase.rpc('is_admin');
  if (!isAdmin) {
    redirect('/');
  }

  return <div className={`${urbanist.variable} lkdv-admin-root`}>{children}</div>;
}
