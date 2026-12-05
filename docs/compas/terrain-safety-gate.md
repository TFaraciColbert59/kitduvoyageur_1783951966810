# Compas : porte de validation terrain, première étape randonnée et trek

## Comportement

- Une ancre connue, un refuge enregistré et une distance géométrique ne prouvent pas qu’un chemin est praticable. Tant qu’un repli n’est pas calculé et vérifié sur le terrain, Compas ne publie ni coordonnée de navigation, ni distance, ni ETA de secours. Les itinéraires outdoor qui l’exigent restent des brouillons.
- Les anciens Plans B marqués `verified_anchor` n’étaient pas une preuve de chemin. Ils ne sont ni activés ni affichés comme options sur la carte ou dans la chronologie.
- Une dérive horaire, une alerte météo, une douleur déclarée ou un incident eau/refuge ne déclenche pas un trajet de substitution non vérifié. Le cockpit conserve le plan et demande une revue.
- Cortex conserve un veto de sécurité tant qu’une nouvelle évaluation ne contredit pas les conditions qui l’ont déclenché. Il peut montrer une mitigation, mais la proposition n’est pas une validation. Le copilote texte ne remplace pas un briefing déterministe quand un invariant dur échoue.
- Compas calibre l’ETA avec les télémétries acceptées, sans les confondre avec des préférences. Un choix de variante conserve sa mise à jour distincte. La correction ne remet pas à zéro les profils existants.

## Cas d'acceptation

1. Refuge à moins de 2 km en ligne droite, mais aucun chemin confirmé : ne générer ni coordonnées, ni distance utile, ni ETA ; statut non vérifié.
2. Ancien pack avec une `verified_anchor` et alerte terrain : ne pas muter le plan et ne pas activer un repli.
3. Orage + suggestion de départ anticipé : la suggestion reste visible ; le veto reste actif. Aucun passage n’est présenté comme sûr par modification d’horaire seule.
4. Sortie fictive plus lente : la calibration de montée bouge dans le bon sens ; le classement reste stable. Trace bruitée : aucun des deux compteurs n’augmente. Choix explicite entre variantes : l’apprentissage de préférence fonctionne toujours.

## Sortie de la phase brouillon

Une future route de repli devra prouver un chemin continu entre la position de décision et une destination accessible : profil de routage, géométrie, vérification des fermetures et de l’accès, fraîcheur de chaque source et durée sous hypothèses explicites. Le statut inconnu doit rester représentable. La géométrie du trajet principal ou un point de refuge ne suffit pas. Avant un pilote, vérifier le comportement sur un parcours réel bénin, en mode miroir, sans déclencher ni simuler un danger sur le terrain.

Ce changement n’entraîne aucun modèle, ne couvre pas le routage maritime et ne modifie pas les règles de sécurité ou de confidentialité via l’apprentissage.
