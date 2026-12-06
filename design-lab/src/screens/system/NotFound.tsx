/** Route inconnue : explique, propose un retour sûr. */
import { go } from '../../core/router';
import { AppHeader } from '../../ds/Header';
import { EmptyState } from '../../ds/States';
import { Button } from '../../ds/Button';
import type { ScreenProps } from '../types';
export default function NotFound({ route }: ScreenProps) {
  return (
    <div className="screen" data-testid="not-found">
      <AppHeader title="" onBack={() => go('explorer', [], { replace: true })} />
      <EmptyState icon="map-pin-off" title="Page introuvable" action={<Button onClick={() => go('explorer', [], { replace: true })}>Retour à Explorer</Button>}>
        L’adresse « {route.query.from ?? route.id} » ne correspond à aucun écran de la maquette.
      </EmptyState>
    </div>
  );
}
