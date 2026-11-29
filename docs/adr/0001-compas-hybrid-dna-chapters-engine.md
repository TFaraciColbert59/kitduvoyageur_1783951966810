---
status: accepted
---

# Moteur Compas Hybride piloté par l'ADN Voyageur et structuré en Chapitres (1 à 365 jours)

La préparation de voyage Compas combine un dispatcheur stratégique IA isolé sur OpenCode Go (routage strict `public` vs ZDR `personal`/`health` avec en-tête de session requis) et un solveur déterministe multi-échelles couvrant de 1 à 365 jours en **Chapitres de Voyage**, sans aucun filtrage implicite des réservations ni des alternatives d'hébergement ou de bivouac. Ce choix garantit à la fois une personnalisation radicale d'un membre à l'autre (croisant publications communautaires, Pokédex, télémétrie GPS et matériel) et une faisabilité physique, budgétaire et géographique vérifiée même hors-ligne.

## Considered Options

- **100 % LLM génératif en passe unique** : rejeté car lent au-delà de 15 jours, sujet aux hallucinations géographiques et incapable de garantir les plafonds biomécaniques, thermiques et horaires.
- **Gabarits curés statiques + présélection restrictive (`selectEssentialBookings`)** : rejeté car produisait le même circuit pour tous les utilisateurs, plafonnait les séjours à 21 jours et masquait la majorité des nuitées et la totalité des activités dans l'onglet `Résas`.
- **Hybride IA Stratège (OpenCode Go) + Solveur Physique Multi-Chapitres + Couverture Exhaustive par Étape** : retenu.

## Consequences

- Toute aventure de plus de 14 jours ou multi-pays est découpée en **Chapitres de Voyage** navigables sans surcharger la frise ni le routage géométrique (routage terrestre intra-chapitre et arcs géodésiques intercontinentaux), avec **Prolongation d'Aventure** proposée en fin de parcours.
- La capacité physique et la sécurité agissent en veto dur, tandis que les rêves implicites détectés dans l'activité sociale ou le Pokédex sont préservés sous contrainte budgétaire en substituant des solutions terrain gratuites ou économiques aux offres coûteuses.
- Chaque nuitée, transport, activité et **Attention de Parcours** est exposée sans plafond dans `Résas` et `Budget`, avec bascule instantanée entre alternatives (*Bivouac/Éco 0 €*, *Calibré*, *Confort*).
