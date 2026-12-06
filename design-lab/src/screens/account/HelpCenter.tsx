/** Centre d'aide (planche 36.3). Recherche locale dans les questions ; l'envoi à l'assistance est SIMULÉ (aucun message réel). */
import { useDemo } from '../../core/store';
import { AppHeader, LargeTitle } from '../../ds/Header';
import { Section, Row } from '../../ds/List';
import { SearchField } from '../../ds/Form';
import { Button } from '../../ds/Button';
import { Banner } from '../../ds/Banner';
import { EmptyState } from '../../ds/States';
import { useAccount } from './state';

const FAQ = [
  { id: 'offline-maps', q: 'Utiliser mes cartes hors ligne', a: 'Téléchargez une zone depuis Explorer, puis ouvrez-la sans réseau. Réponse de démonstration.' },
  { id: 'trip-members', q: 'Gérer les participants d’un voyage', a: 'Depuis le voyage, ouvrez la liste des participants pour ajouter ou retirer quelqu’un. Réponse de démonstration.' },
  { id: 'sync', q: 'Synchroniser mes données', a: 'La synchronisation se fait au retour du réseau ; l’état est indiqué dans Mes appareils. Réponse de démonstration.' },
  { id: 'privacy', q: 'Confidentialité de mes informations', a: 'Réglez la visibilité de votre profil et la zone d’exclusion dans Confidentialité. Réponse de démonstration.' },
  { id: 'a11y', q: 'Accessibilité et confort d’usage', a: 'Taille du texte, contraste, transparence et mouvement se règlent dans Accessibilité. Réponse de démonstration.' },
];

export default function HelpCenter() {
  const s = useDemo();
  const a = useAccount();
  const q = a.helpQuery.trim().toLowerCase();
  const hits = FAQ.filter((f) => !q || f.q.toLowerCase().includes(q));
  const offline = s.env.net === 'offline';

  const ask = () => s.toast({ tone: 'info', textFr: 'Demande simulée : aucun message n’est envoyé (démo)' });

  return (
    <div className="screen" data-testid="help-center">
      <AppHeader title="Centre d’aide" />
      <div className="screen-scroll">
        <LargeTitle title="Centre d’aide" sub="Trouvez rapidement une réponse ou contactez notre équipe." />
        <div className="px4 mt3 stack gap3">
          <SearchField label="Rechercher une aide" placeholder="Rechercher une aide" value={a.helpQuery}
            onChange={(v) => useAccount.getState().set((d) => { d.helpQuery = v; })} />
          {offline ? <Banner tone="warning" title="Hors ligne">Seuls les articles déjà présents sur l’appareil sont affichés ici.</Banner> : null}
        </div>

        {hits.length === 0 ? (
          <EmptyState icon="circle-help" title="Aucune réponse trouvée" testId="help-empty">Essayez un autre mot, ou écrivez à l’assistance.</EmptyState>
        ) : (
          <Section title="Questions fréquentes">
            {hits.map((f) => (
              <div key={f.id}>
                <Row icon="circle-help" title={f.q} chevron
                  onClick={() => useAccount.getState().set((d) => { d.faqOpen = d.faqOpen === f.id ? null : f.id; })} testId={`faq-${f.id}`} />
                {a.faqOpen === f.id ? <p className="t-sub c2 px4" style={{ margin: '0 0 8px' }} data-testid={`faq-answer-${f.id}`}>{f.a}</p> : null}
              </div>
            ))}
          </Section>
        )}

        <div className="px4 mt3">
          <Button block variant="primary" icon="message-circle" disabled={offline} onClick={ask} data-testid="help-contact">
            {offline ? 'Écrire à l’assistance (réseau requis)' : 'Écrire à l’assistance LKDV (simulé)'}
          </Button>
        </div>
      </div>
    </div>
  );
}
