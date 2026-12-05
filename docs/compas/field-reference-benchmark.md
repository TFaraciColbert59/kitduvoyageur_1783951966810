# Retours terrain sourcés dans le Cortex

Repérage et sources vérifiés le 5 décembre 2026. Aucune activité, photo, trace ou donnée de compte d’un concurrent n’est importée.

| Produit | Mécanisme documenté | Leçon pour LKDV |
|---|---|---|
| [Komoot](https://support.komoot.com/hc/en-us/articles/10364710659994-Create-and-contribute-to-Highlights) | Avis et photos après passage sur un point ou un tronçon ; regroupement des doublons | Sur les activités non indexées déjà soumises au vote, demander ce qui a changé sur le segment parcouru plutôt qu’ajouter un deuxième système de vote. |
| [Strava](https://support.strava.com/en-us/articles/15401630-weekly-heatmap) | Fréquentation sur sept jours, distincte de la carte globale | Séparer popularité et fraîcheur ; le manque de relevés n’indique pas une fermeture, un passage fréquent ne prouve pas l’accès. |
| [AllTrails](https://support.alltrails.com/hc/en-us/articles/360056963411-Accessibility-guide-for-wheelchair-friendly-trails) | Détails d’accessibilité et recoupement entre gestionnaires, photos et avis récents | Présenter les contraintes observables au lieu d’un badge d’accessibilité universel. |
| [Ride with GPS](https://support.ridewithgps.com/hc/en-us/articles/4419010273179-Surface-Types) | Type de revêtement par section, avec distinction de l’inconnu | Reporter l’incertitude sur le tronçon affecté plutôt que sur l’itinéraire entier. |
| [Suricate](https://sentinelles.sportsdenature.fr/) | Signalement transmis au réseau de gestionnaires | Séparer observation communautaire, confirmation officielle et clôture. Aucun flux réutilisable n’est supposé. |

## Première intégration

`POST /api/cortex/evaluate` accepte facultativement `fieldReferenceTopics`. Compas et Explorer : `rail_access`, `trail_detour`, `sea_kayak` pour la préparation ou la vérification d’un trajet. Kit Studio : `gear_compatibility` en contrôle du matériel. La réponse distingue la référence historique de tout état actuel. L’appel sans ce champ est inchangé. Pas de modification d’interface, d’apprentissage ou de production de suggestions de trajet dans ce lot.

Avant toute connexion aux alertes : conserver source, lieu/tronçon, date d’observation, date de vérification, état et expiration ; attribuer le statut confirmé seulement à une source autorisée à le confirmer. Un vote ne doit ni lever un veto ni remplacer une fermeture officielle. Aucune collecte de traces concurrentes. Pour revenir en arrière, retirer ce paramètre côté appelant ou annuler ce commit.
