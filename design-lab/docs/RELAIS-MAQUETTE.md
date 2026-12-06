# Reprendre la maquette LKDV sans repartir de zéro

## Références et exécution

Base auditée : `63baecc081d03ec606e8296f61627c691f9c8581`, branche
`claude/lkdv-mobile-mockup-design-v6m3m9`. Les PNG de référence sont sur
`design/lkdv-liquid-glass`, dans `docs/design/lkdv-liquid-glass/`.
Ne copiez pas le PNG d’un écran comme fond interactif. Les fonds et tuiles
géographiques restent séparés du rendu des contrôles.

Depuis un checkout complet avec les dépendances du dépôt installées :

1. `npm run lab:dev` démarre la maquette isolée sur le port 4300.
2. Ouvrir `/catalog.html` pour changer les variantes, tester les interactions
   et accéder aux écrans enregistrés.
3. `npm run lab:typecheck`, puis
   `npx vitest run --config design-lab/vitest.config.ts` pour les contrôles ciblés.
4. `npm run lab:build` produit le site statique isolé sous `design-lab/dist`.

Le catalogue ajouté dans ce lot expose trois composants réels, leurs contrats
et quatre tests de comportement. Ce n’est ni le catalogue complet ni un audit
iPhone. Le commit de base comptait 41 écrans enregistrés et 88 profils générés,
pas 88 parcours intégralement testés. Aucun changement de production.

## Ordre et responsabilité des lots

| Lot | Responsable conseillé | Écrit dans | Critère de sortie |
|---|---|---|---|
| A. Orchestration et shell | Opus high, xhigh sur arbitrage | shell, contrats navigation, journal de décision | Retour système, reprise, tailles et safe areas ; verrouille APIs et tokens avant fan-out |
| B. Carte et activités | Sonnet high | map, profils et scénarios d’activité | La trace, les POI et filtres modifient vraiment la carte et la liste ; eau, neige, piste et indoor divergents |
| C. Préparation et navigation | Sonnet high | Compas, kit, hors-ligne, GPS simulé | Explorer → Compas → préparer → suivre → terminer, avec refus GPS et repli non vérifié |
| D. Vie après la sortie | Sonnet medium/high | carnet, feed, clubs et messagerie | Brouillon, publication simulée, suivi hors-ligne et retour au bon écran |
| E. Design system et mouvement | Sonnet high | composants et catalogue, une fois contrats A validés | Variantes testables, gestes interruptibles, fondu réduit, tableau des props, états et tokens |
| F. Qualité indépendante | Sonnet high ; Haiku pour inventaires | tests de référence, rapports seulement | Liens et couverture vérifiés, captures et écarts argumentés, jamais une auto-validation par le même agent |

Traiter l’auth, le commerce, le budget, le transport et les réglages en vagues
suivantes dans la même matrice de parcours. Un agent par surface d’écriture ;
intégration par l’orchestrateur, pas de fusion sur main.

## Contrat de fidélité

Par écran : source précise (nom du PNG/cadrage), viewport iPhone fixé, état de
démo, tokens et composants, capture réalisée, différence résiduelle et verdict.
Comparer au même cadrage et avec les mêmes contenus. Masquer uniquement les
zones dynamiques documentées (heure, tuiles réseau) pour les seuils
automatisés. Ne pas masquer les dimensions, safe areas, couches, alignements
de texte ni les contrôles. Une différence voulue pour l’accessibilité doit
être expliquée et validée manuellement.

Pour les animations, une capture fixe n’est pas une preuve : vérifier ouverture,
interruption, annulation et retour, mode réduit, clavier et changements de
viewport. Tester sur au moins un vrai iPhone avant de valider les gestes et le
flou. Documenter séparément les résultats Chromium/WebKit et iOS réel.
