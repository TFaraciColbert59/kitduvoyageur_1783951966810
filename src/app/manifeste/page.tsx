import { Metadata } from 'next';
import Icon from '@/components/ui/Icon';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AppShell from '@/components/shell/AppShell';
import Link from 'next/link';
import { Card, PageHeader } from '@/components/ui';
import { FlaskConical, Mountain, Users } from 'lucide-react';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lekitduvoyageur.fr';

export const metadata: Metadata = {
  title: 'Notre manifeste — Le Kit du Voyageur',
  description:
    'Un sac. Une carte. Le reste vient de vous : notre méthode pour un équipement testé, durable et partagé.',
  alternates: {
    canonical: `${siteUrl}/manifeste`,
  },
  openGraph: {
    title: 'Notre manifeste — Le Kit du Voyageur',
    description:
      'Un sac. Une carte. Le reste vient de vous : notre méthode pour un équipement testé, durable et partagé.',
    url: `${siteUrl}/manifeste`,
    type: 'website',
  },
};

const PRINCIPES = [
  {
    icone: FlaskConical,
    nom: 'Testé, pas promis',
    description:
      'Nous testons chaque objet en conditions réelles pendant six semaines minimum. Ceux qui restent trouvent leur place dans le kit. Les autres retournent d’où ils viennent.',
  },
  {
    icone: Mountain,
    nom: 'Léger et sans réseau',
    description:
      'Un sac de base à sec autour d’1,4 kg, pensé pour le sauvage et le hors-réseau. Le superflu ne part jamais.',
  },
  {
    icone: Users,
    nom: 'Partagé, pas possédé',
    description:
      'Occasion vérifiée, location, entraide : l’équipement circule entre voyageurs au lieu de dormir dans un placard.',
  },
];

export default function ManifestePage() {
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    name: 'Notre manifeste — Le Kit du Voyageur',
    description:
      'Un sac. Une carte. Le reste vient de vous : notre méthode pour un équipement testé, durable et partagé.',
    url: `${siteUrl}/manifeste`,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Le Kit du Voyageur',
      url: siteUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
        suppressHydrationWarning
      />

      {/* ── RESPONSIVE UNIQUE (1 seul H1, zéro blur empilé) ── */}
      <div data-lkv-material-theme="light" className="min-h-screen relative">
        <div className="hidden md:block">
          <Header />
        </div>
        <AppShell>
          <div className="mx-auto flex w-full max-w-[var(--page-max-w)] flex-col gap-4 px-3 pb-24 pt-3 md:gap-6 md:px-6 md:pb-20 md:pt-24 lg:px-8">
            <PageHeader
              variant="large"
              className="md:mb-3"
              title="Un sac. Une carte. Le reste vient de vous."
            />
            <p className="hidden max-w-2xl text-base text-[color:var(--lkv-text-secondary)] md:block">
              Le Kit du Voyageur est né à Grenoble, entre les massifs et les gares : aider chacun
              à partir mieux équipé, plus léger, et entouré.
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {PRINCIPES.map((principe) => (
                <Card
                  key={principe.nom}
                  as="article"
                  variant="interactive"
                  tone="sage"
                  className="flex flex-col gap-3 p-4 !bg-[color:var(--lkv-surface-card)] ![backdrop-filter:none] ![-webkit-backdrop-filter:none] md:gap-4 md:p-6"
                >
                  <div className="flex items-center gap-2 md:flex-col md:items-start md:gap-4">
                    <principe.icone size={20} className="text-[color:var(--lkv-text-primary)]" aria-hidden />
                    <h2 className="font-display text-[17px] font-bold text-[color:var(--lkv-text-primary)] md:text-xl">
                      {principe.nom}
                    </h2>
                  </div>
                  <p className="text-xs leading-relaxed text-[color:var(--lkv-text-secondary)] md:text-sm">
                    {principe.description}
                  </p>
                </Card>
              ))}
            </div>

            <div className="mt-2 flex flex-wrap gap-3 md:mt-4">
              <Link
                href="/explorer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[color:var(--lkv-primary)] px-5 text-sm font-semibold text-[color:var(--lkv-on-primary)] no-underline shadow-elevation-1"
              >
                <span>Voir la boutique</span>
                <Icon name="arrow-right" size={14} />
              </Link>
              <Link
                href="/explorer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[color:var(--lkv-border)] bg-[color:var(--lkv-surface-card)] px-5 text-sm font-semibold text-[color:var(--lkv-text-primary)] no-underline"
              >
                <span>Explorer les aventures</span>
                <Icon name="arrow-right" size={14} />
              </Link>
            </div>
          </div>
        </AppShell>
        <div className="hidden md:block">
          <Footer />
        </div>
      </div>
    </>
  );
}
