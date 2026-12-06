# Lecture visuelle A — 01-Recherches-visuelles (18) + 02-Ecrans-principaux (13)
Source : refs/docs/design/lkdv-liquid-glass/ (commit 5b1b5c5). Toutes les images ouvertes avec Read. Format ~850x1845 px (ratio ~1:2,17, iPhone). Hex = estimations visuelles. % = part de la hauteur écran.
Avertissement global : ce sont des rendus IA (photos). Aucune "carte" n'est une vraie carte : ce sont des photos aériennes 3D avec un tracé blanc dessiné. A reproduire avec MapLibre + terrain/hillshade réel, pas avec une image. Contrastes non mesurés : mes ratios (x:1) sont des estimations visuelles, à vérifier avec un outil WCAG.

## PARTIE 1 — 01-Recherches-visuelles

### 01-Recherche-visuelle — Accueil "Les Alpes, autrement." (photo plein écran)
1. Montre : photo de vallée alpine au coucher du soleil, plein cadre. Haut : logo LKDV + "LE KIT DU VOYAGEUR" (letter-spacing large), pill "VALMOREL • SAVOIE" centrée (capitales espacées), boussole ronde en verre (N/E/S/O). Milieu : 2 bulles d'annotation ("Col de la Madeleine", "Refuge") reliées à un tracé blanc fin. Bas : grande goutte de verre (y 61-78%, ~92% de large) "Votre prochaine échappée / Les Alpes, autrement. / 3 jours • 24 km" + bouton contour "Ouvrir". Navigation : 3 bulles rondes en bas (y 80-93%) : Explorer (icône montagne), boussole centrale plus grande (sans libellé), Votre monde (globe). Pas de barre d'onglets, 3 bulles flottantes.
2. Palette : ciel orange/rose #E8A870 / #C98A6A, vert prairie #5E8A2E, sapin #1F3A22, lac turquoise #2D8A8C, rocher #B89A78. Texte blanc #FFFFFF. Typo géométrique légère (titre ~38px-équivalent, sous-titre ~20). Rayon : goutte organique (pas de rayon constant), bulles = cercles. Verre : très réfractif, bords brillants, bulles quasi transparentes.
3. Composants : pill localisation, bouton compas verre circulaire, callout/leader-line sur carte, grosse carte-goutte, bouton contour, 3 boutons ronds en verre.
4. Verdict : PARTIEL. Bon : lumineuse, couleurs naturelles, verre limité aux contrôles + une carte héros, safe areas respectées (marges ~3% latérales), bulles d'annotation lisibles. Mauvais : goutte à contours déformés (pas iOS, coûteux, texte "Les Alpes, autrement." blanc sur prairie variable = contraste non garanti, ~3:1 sur zones claires), libellés des boutons ronds blancs sur herbe (moyen), nav à 3 bulles sans barre = inhabituelle, pas d'indication d'onglet actif, fond photo non carte.
5. Réutilisable : callouts "pill + trait" sur un tracé (nom de lieu), bouton boussole centrale, pill ville en capitales espacées.

### 02-Recherche-visuelle — Fond seul
1. Montre : la même photo que 01 sans aucune UI (fond vierge). Aucun composant.
2. Palette identique à 01 (ciel #E8A870-#4A4D6A, vert #4E7F2A, sapin #1B3320).
3. Composants : aucun.
4. Verdict : A ÉVITER comme référence UI (aucune information) ; utile uniquement pour montrer que la photo a des zones sombres (bas-droite sapin, ciel haut) = overlay nécessaire.
5. Réutilisable : rien, sauf confirmer que la photo plein écran sans scrim ne garantit pas le contraste.

### 03-Recherche-visuelle — Accueil minimal "Le jour se lève. Une heure dehors ?"
1. Montre : lac brumeux à l'aube. Haut : logo montagne (seul, sans texte), "Savoie 06:42" centré, bouton menu hamburger rond (x 87-95%, y 2-6%). Milieu-bas : eyebrow "Votre monde, maintenant", titre 2 lignes (~7% hauteur total), lien "Imaginer une échappée" avec icône vague. Bas : barre capsule organique (y 85-93%, 92% large) à 3 slots : Explorer (montagne), icône topo centrale lumineuse (sans libellé), Mon monde (feuille).
2. Palette : rose/orange doux ciel #D9A68F, bleu-gris #6B7390, eau turquoise #3E8A8C, herbe sombre #1E3A18. Texte blanc, typo géométrique légère (Light), titre ~34px-éq., sous-titre 15. Barre : verre sombre translucide + liseré blanc, bord inférieur lumineux.
3. Composants : header minimal, bouton menu rond verre, titre hero, lien texte avec icône, barre de nav capsule à 3 slots.
4. Verdict : PARTIEL. Bon : sobre, un seul élément en verre (la nav), nav flottante avec marges ~4%. Mauvais : le bas de la photo est assombri (vignette noire ~#0F2008) = "sombre" ; texte blanc fin sur herbe floue ~OK mais "Imaginer une échappée" petit (15px) ; icône centrale sans libellé (ambiguë, a11y) ; blanc fin = légèreté contraire à WCAG si fond clair.
5. Réutilisable : eyebrow + titre en 2 lignes, heure locale dans le header (06:42), nav à 3 slots avec slot central glyphe.

### 04-Recherche-visuelle — "Et si on sortait ?" (verre clair, eau)
1. Montre : lac cristallin, forêt, montagne enneigée sous ciel bleu. Haut : logo "LKDV", bouton profil rond, barre de recherche verre pleine largeur (y 8-12%). Centre-bas : énorme feuille de verre déformée (y 36-86%, 96% de large) contenant titre "Et si on sortait ?" (~5% hauteur, gras blanc) + 3 lignes d'action avec icônes lignes (Explorer près de moi / Créer une aventure / Démarrer une activité, titre gras ~3%, sous-titre fin) + carte "Votre prochaine aventure · Les Alpes · 12-15 juillet" avec vignette. Bas : barre onglets (3) Explorer (loupe), Compas (montagne, bosse centrale), Mon monde (personne).
2. Palette : bleu ciel #6BAAE0, turquoise #4FA6A0, vert #2E7A2E, texte blanc, verre = tint bleu-vert #8FBFC0 à ~40 %. Typo grasse pour titres, regular pour sous-titres. Verre : très épais, flou fort, reflets blancs.
3. Composants : search pill, panneau verre unique englobant 4 lignes, séparateurs fins, liste d'actions icône+texte, carte "prochaine aventure", barre d'onglets 3.
4. Verdict : À ÉVITER. Texte blanc sur eau claire/verre pâle : contraste visiblement <3:1 (sous-titres fins "Que voulez-vous faire aujourd'hui ?"), très grand panneau de verre derrière un paragraphe de contenu (contraire à la contrainte), panneau collé presque aux bords (marge ~2%), forme déformée gadget, la barre d'onglets se superpose à la feuille.
5. Réutilisable : structure d'actions 3 lignes icône|titre|sous-titre, carte "prochaine aventure" avec vignette, onglets Explorer/Compas/Mon monde (nomenclature).

### 05-Recherche-visuelle — Accueil clair "Que voulez-vous faire ?" (maquette lisible)
1. Montre : fond blanc cassé en bas, photo de lac en haut (0-48%), dégradé de fondu blanc vers fond. Header : logo montagne vert + "LKDV" gras, pill recherche bleu clair (x 31-86 %), profil. Légende photo "Lac de Roselend · Savoie". Titre "Aujourd'hui" (eyebrow vert) + "Que voulez-vous faire ?" (~3,2%, gras vert très sombre). 3 lignes cartes blanches arrondies (hauteur ~5,5%) : Trouver un endroit / Créer une aventure / Enregistrer une activité, chevron droit. Carte "À venir · Un week-end dans les Alpes" teintée gris-vert. Barre d'onglets capsule blanche en bas (y 92-98%) : Explorer (actif, pastille ronde verte + libellé vert gras), Compas (cercle contour), Mon monde (couches).
2. Palette : fond #EEF2EF → #F2F3EE, texte #1F2F26, vert actif #2F6B45, gris #7A8780, ciel #8EB8E8. Typo : titre gras ~28px, items semi-bold ~17px, sous-labels regular. Rayon cartes ~16px, nav ~28px (capsule). Ombre : très subtile (1px bord #DDE3DD). Verre : quasi absent (surfaces opaques).
3. Composants : search pill, cartes liste à chevron, carte rappel, barre d'onglets 3 capsule avec pastille active.
4. Verdict : À SUIVRE (structure), PARTIEL (rendu). Excellent contraste (texte #1F2F26 sur #F0F3F0 ≈ 13:1), lisibilité, marges 4 %, pas de verre excessif. Mais gris-bleuâtre un peu froid/éteint, grande zone presque blanche (~50 % de l'écran) = limite "grande toile blanche", et pas de Liquid Glass perceptible.
5. Réutilisable : liste d'actions en cartes blanches, nav capsule avec pastille ronde verte sur l'onglet actif, légende de photo en bas à gauche, fondu photo→fond.

### 06-Recherche-visuelle — Accueil éditorial clair "Où voulez-vous aller ?"
1. Montre : fond #F3F3EF très clair, header (status bar iOS 9:41 visible) logo montagne + "LKDV" capitales espacées + "LE KIT DU VOYAGEUR", 3 boutons carrés arrondis (recherche, cloche avec point vert, profil, 14,5 % x 4,4 % chacun). Eyebrow gris "Votre espace" + titre "Où voulez-vous aller ?" (léger, ~4%, vert très sombre #1E3A2E). Ligne "Aujourd'hui · Savoie" + icône filtres. Photo carrée pleine largeur (y 30-64 %) avec nom lieu "Lac de la Grande Léchère · À proximité", "6,8 km", "1 h 40". 3 actions sans cadre (Explorer / Préparer un voyage / Démarrer une activité) en colonnes séparées par traits fins. Barre de progression "Les Alpes · 12-15 juillet  3/5 préparatifs" (trait vert fin 4px). Nav capsule (y 90-96 %) 3 onglets : Explorer (actif : carré vert foncé #20402F, icône carte blanche + libellé), Compas, Mon monde.
2. Palette : #F3F3EF, #1F3A2C, vert barre #5F9A5A, gris #8A8F8A. Typo légère (Light/Regular), pas de gras, tailles : titre 32, labels 15-17. Rayon boutons ~14px, nav capsule 32px. Ombre quasi nulle. Verre : aucun.
3. Composants : boutons carrés icône, photo héros avec stats, 3 actions icône-libellé, ligne progression, capsule de nav.
4. Verdict : PARTIEL. Bon : lisibilité, sobriété, vraie hiérarchie, couleurs naturelles. Mauvais : aucun Liquid Glass ni profondeur (trop plat, grande toile blanche ~45 %), typo trop fine/grise (#8A8F8A sur #F3F3EF ≈ 3:1 pour "Votre espace", "Aujourd'hui"), éloigné de la promesse "super-app outdoor".
5. Réutilisable : stat inline "↕ 6,8 km | ⏱ 1 h 40" sur photo, progression "3/5 préparatifs", pastille carrée verte sombre pour onglet actif, status bar iOS réelle.

### 07-Recherche-visuelle — Explorer, carte 3D aérienne, version "verre sombre mat"
1. Montre : photo aérienne d'un lac (vallée, sapins, neige). Header : logo + pill "Savoie ˅" (x 66-84%) + bouton profil rond. Titre "Explorer" (~5 % hauteur, blanc léger). 2 chips (Près de moi, Relief 3D) (y 14-18%). Pile de contrôles à droite (Couches, +, −) (x 87-95%, y 20-35%). Tracé blanc crème de A à B avec pastilles A/B. Carte flottante "Échappée prochaine : Lac de la Grande Léchère, 6,8 km Distance / 1 h 40 Durée" + bouton "Voir le parcours →" (x 4-54%, y 52-72%). Feuille basse pleine largeur collée aux bords (y 75-100%) "Une envie de partir ? / Décrivez votre aventure / Démarrer une activité →" + nav 3 onglets : Explorer (actif, pastille), Compas, Mon monde.
2. Palette : verts sombres #1F3D22, #2E5A2A, lac #0F3F3A, blanc crème #F4EFD8 (tracé), verre #2A3A28 à 60 % opacité. Texte blanc, typo Light/Regular (titre 34, items 17, labels 13). Rayon : cartes 20px, chips pill, feuille ~24px haut. Verre : flou moyen, teinte sombre mate.
3. Composants : pill de région, chips à icône, pile boutons ronds (couches/zoom), carte info flottante, feuille basse avec champ IA + lien, nav capsule.
4. Verdict : PARTIEL/À ÉVITER selon la contrainte. Bon : tracé blanc très lisible, titres blancs lisibles sur verre sombre (≥7:1), hiérarchie claire, carte héros avec stats. Mauvais : ambiance sombre (vignette #0F2A18, moyenne luminosité ~25 %), feuille basse ouverte collée aux bords gauche/droite/bas (0 % de marge) = violation, nav dans la feuille donc empilement 3 couches de verre (carte, feuille, nav), texte "Distance"/"Durée" 13 px gris sur verre ~4,5:1 limite.
5. Réutilisable : pile verticale Couches/+/− à droite, A/B pastilles claires sur tracé, carte info avec 2 stats séparées par trait vertical + CTA secondaire pill.

### 08-Recherche-visuelle — Triptyque de 3 écrans (Aujourd'hui / Explorer / Votre aventure)
1. Montre 3 maquettes côte à côte (fond noir de présentation) sur la même photo aérienne du lac. Écran 1 "Aujourd'hui · Explorer, randonner, s'émerveiller." : header logo + pill "Savoie ˅" + pill météo "☀ 14°", carte "Près de vous · Une balade de 1 h 40 · 6,8 km", champ "Que voulez-vous faire ?" + 3 boutons (Explorer, Mon monde, Partir (vert plein)). Écran 2 "Explorer" : bouton retour rond, segmented control 3 segments "Essentiel | Détails | Expert" (y 16-21%), feuille basse flottante avec poignée (y 49-93%, marges ~3,5%) : titre "Lac de la Grande Léchère", stats (6,8 km, 1 h 40, +185 m), profil altimétrique (1 285→1 470 m) vert clair sur fond sombre, ligne "Conditions à vérifier", CTA vert plein "Préparer cette sortie →" + "Enregistrer | Planifier". Écran 3 "Votre aventure" : timeline verticale Départ 08 h 30 / Lac 09 h 50 / Retour 10 h 10, ligne "1 h 40 · ≈ 0 € · Équipement prêt", actions Matériel/Inviter/Modifier, CTA "Partir maintenant →".
2. Palette : verts #1E3A20, #2C4A2B, CTA vert #5F9A55→#3F7A3E (dégradé léger), texte blanc, profil #9ED87F. Typo Light 34 pour titres d'écran, items 15-17. Rayon feuille ~22px, CTA 28px (pill). Verre : sombre mat, poignée centrale 6x40 px.
3. Composants : segmented control 3 niveaux, feuille basse flottante, timeline étapes, CTA vert plein, boutons texte avec séparateurs, indicateur météo.
4. Verdict : PARTIEL (très bonne structure, mauvais thème). Bon : feuilles flottantes avec marges latérales/bas, segmented "Essentiel/Détails/Expert" = progressive disclosure, CTA vert unique par écran, hiérarchie propre. Mauvais : thème sombre (contrainte "pas sombre"), fond de présentation noir, la photo du lac sert de fond aux 3 écrans (aucune carte interactive).
5. Réutilisable : écran "Votre aventure" (timeline + coût + équipement prêt), profil altimétrique, segmented Essentiel/Détails/Expert, la feuille avec poignée et marges.

### 09-Recherche-visuelle — Explorer, variante "verre plus transparent"
1. Identique à 07 (mêmes éléments/positions) ; verre plus clair et plus perméable, la texture de la photo est visible à travers la carte flottante et la feuille basse.
2. Palette : mêmes verts, mais zones vitrées #3A5A38 à 45 % ; texte toujours blanc.
3. Composants : identiques à 07.
4. Verdict : À ÉVITER vs 07. Le texte "Une envie de partir ?" et "Voir le parcours" est posé sur des arbres texturés ; contraste instable (<4,5:1 sur zones claires) ; feuille basse toujours collée aux bords. Illustre le piège "texte noyé dans la carte".
5. Réutilisable : rien en plus de 07 ; comparaison utile : plus le verre est transparent, moins le texte est lisible.

### 10-Recherche-visuelle — Explorer, variante "verre réfractif / bords irisés"
1. Même écran que 07/09, avec bords de verre irisés vert-jaune et distorsion/réfraction forte du fond (les arbres se déforment sous le verre). Contrôles ronds avec liseré doré-vert.
2. Palette : plus saturée (vert #4C8F22, jaune-vert #C8D868 sur les contours), fond plus lumineux que 07.
3. Composants : identiques.
4. Verdict : À ÉVITER. Verre ostentatoire (bords chromatiques, texture déformée) = effet gadget, bruit visuel derrière le texte (légèrement plus lumineux, ce qui est bien pour la clarté générale mais pas pour la lisibilité), coûteux en GPU (réfraction). Seul point positif : photo plus lumineuse et verte (moins sombre que 07/09).
5. Réutilisable : luminosité de la carte (fond vert vif) ; ne pas reprendre le traitement des bords.

### 11-Recherche-visuelle — Accueil clair "Savoie / Découvrir les environs"
1. Montre : fond crème #FAF8F3 , header logo montagne vert + "LKDV", météo "☀ 14°" à droite. "Aujourd'hui" + "Savoie ˅" (titre ~5%, vert #1F4A32). Photo-bandeau lac (y 15-45 %, bas courbe concave) avec capsule de verre portant 4 boutons icônes (lieu, randonneur, tente, appareil photo) (y 33-41%). Liste 3 actions avec pastille ronde verte claire + connecteur vertical (timeline) : Découvrir les environs / Créer une aventure / Enregistrer une sortie (titre ~3%, sous-titre fin). "PROCHAINE AVENTURE" (eyebrow), "Sam. 24 mai | Lac de la Thuile", barre de progression 65 %. Nav capsule verre clair (y 87-95%) : Explorer (boussole contour), bouton central rond vert plein avec icône montagne+ , Mon monde.
2. Palette : #FAF8F3, vert #2F6B3A / #7BA85A, texte #1E3A28, verre = blanc cassé #EFF2E6. Typo Regular, titres ~28px, sous-titres ~15 gris #5A6A60. Rayon : nav 30px, pastilles cercles 12 %. Ombre douce diffuse, verre clair avec reflets verts.
3. Composants : bandeau photo, capsule 4 icônes en verre, liste à pastilles reliée par ligne verticale, barre de progression, nav à bouton central d'action (FAB intégré).
4. Verdict : À SUIVRE (le plus proche des contraintes). Lumineux, nuancé, verre limité à la capsule et à la nav, texte foncé sur crème (≈ 12:1), couleurs naturelles. Réserves : titre de photo "Savoie" sans info, 4 icônes du bandeau sans libellé (a11y), grande zone crème sous la nav (blanc ~10%), icône du bouton central ambiguë.
5. Réutilisable : timeline verticale de 3 actions avec pastilles, bouton central vert (action "Créer"), eyebrow "PROCHAINE AVENTURE" capitales espacées + date + progression, bandeau photo à bas concave.

### 12-Recherche-visuelle — Explorer, carte topo + feuille résultats
1. Montre : header logo + "| Explorer" + profil ; barre de recherche IA "Que voulez-vous faire ?" avec icône étincelle (✦) (y 7-12%). Photo aérienne avec courbes de niveau et altitudes (1 200 / 1 600 / 1 900 m) en italique incliné, tracé blanc épais A (point vert) → B. Barre latérale verticale de verre (x 82-96 %, y 17-42 %) : Relief / Lieux / Sorties (icônes + libellés). Feuille basse (y 52-100%, collée aux 3 bords) : poignée, "Une balade près de vous", segmented Marche (vert) / Vélo / Autre, stats "6,8 km · 1 h 40 · +185 m" (~3 % hauteur, blanc), profil altimétrique 1 120→1 480 m, CTA vert clair plein "▶ Partir", lien souligné "Préparer une aventure".
2. Palette : verts #14301C, #1F4A2A ; CTA #8EE388 → #6FD27C (vert pomme saturé, texte noir #111); verre sombre #1A2E22 à 70%. Typo : stats 28px medium, titre feuille 26, labels 15-16. Rayon : feuille ~28px haut, CTA pill, segmented pill.
3. Composants : barre IA, rail vertical Relief/Lieux/Sorties, segmented Marche/Vélo/Autre, bottom sheet, graphe d'altitude, CTA vert plein.
4. Verdict : PARTIEL. Bon : Rail vertical icône+libellé (accès couches/POI/sorties), segmented mode d'activité, stats larges lisibles, CTA évident. Mauvais : thème sombre, feuille collée aux bords et recouvrant 48 % de la carte, texte noir (#111) sur vert vif (zéro noir pur interdit), pas de barre d'onglets visible, doublon "Partir" vs "Préparer".
5. Réutilisable : courbes de niveau avec altitudes inclinées sur la carte, rail latéral à 3 entrées, segmented Marche/Vélo/Autre, stats inline + profil altimétrique rempli dégradé.

### 13-Recherche-visuelle — "Mon monde" en timeline sur photo d'automne
1. Montre : ciel sombre bleu-nuit en haut, feuillage d'automne orange à droite, montagnes éclairées, lac et prairies. Header logo, bouton recherche rond (verre), avatar photo rond (x 84-96 %). Titre "Mon monde" (~5 %). Timeline verticale (trait blanc fin, 3 nœuds) : "Maintenant — Une heure dehors ? + pill Explorer près de moi" / "Ce week-end — Les Alpes · 12–15 juillet, Prêt à 82 % (anneau)" + barre de verre 3 actions (Itinéraire, Matériel, Inviter) / "Prochain voyage" . Bas : 2 gros boutons (Créer une aventure en verre ; Partir en vert) (y 86-92%). Pas de barre d'onglets.
2. Palette : bleu nuit #1C2A3A, orange #D9642A, vert #3F7A4A (bouton), roche #D9A98A. Texte blanc, titre léger ~34px. Rayon pills 28px.
3. Composants : timeline verticale à nœuds, pill action verre, barre 3 actions, anneau de progression, CTA doubles.
4. Verdict : À ÉVITER (thème/contraste). Haut du fond très sombre ; titres blancs sur ciel de nuit OK mais "Les Alpes · 12–15 juillet" posé sur reflets du lac = contraste faible (~3:1) ; photo qui se substitue au contenu (mélange 4 scènes) = texte noyé ; palette automne orange hors charte "vert/roche/eau". Pas de navigation principale.
5. Réutilisable : concept de timeline verticale "Maintenant / Ce week-end / Prochain voyage", anneau "Prêt à 82 %", barre 3 actions Itinéraire/Matériel/Inviter.

### 14-Recherche-visuelle — Accueil forêt "Qu'avez-vous en tête ?" (pills éparses)
1. Montre : forêt sombre avec rais de lumière. Logo LKDV centré en haut. Titre centré "Qu'avez-vous en tête ?" (~4,2 %), "À Savoie · Aujourd'hui". Barre de recherche géante en verre (y 32-40 %, ~90 % large) "Une idée de sortie, un lieu…" + micro. 4 pills décalées en quinconce (Découvrir, Préparer un voyage, Partir maintenant, Retrouver ma tribu) avec chevrons. Lien "Une balade de 1 h 40 à proximité". Nav : pill centrée étroite (x 19-81 %, y 87-93%) à 2 entrées seulement : Mon monde | Explorer.
2. Palette : vert noir #0F1E12, rayon de lumière #D9C47A, mousse #3C5A1E, texte blanc. Typo Regular, titre 34 px. Verre : sombre légèrement irisé, bords chatoyants doré-vert.
3. Composants : search + micro, 4 chips d'action en quinconce, lien de suggestion, nav à 2 entrées.
4. Verdict : À ÉVITER. Fond forêt très sombre (le plus sombre de la série, ~15 % de luminosité), texte blanc sur verre sombre OK mais ambiance contraire à "lumineux", quinconce de pills asymétrique = ordre de lecture flou, nav à 2 seulement (incohérente avec 3/4 onglets ailleurs). 
5. Réutilisable : combinaison barre de recherche + micro + chips de raccourcis ; vocabulaire Découvrir/Préparer/Partir/Tribu.

### 15-Recherche-visuelle — Accueil globe + automne
1. Montre : globe 3D Europe (diamètre ~96 % de la largeur, y 16-60%) sur fond forêt d'automne orange et lac. Header : bouton profil rond (gauche), "LKDV" centré, cloche avec pastille orange (droite). Barre recherche + sélecteur "📍 Savoie ˅" (y 9-13%). Libellé "Votre monde / À proximité · Savoie". Barre de 3 actions en verre bombée (y 65-76%) : Explorer / Préparer / Partir. Carte "PROCHAINE AVENTURE · Les Alpes · 12–15 juillet" avec vignette. Bouton appareil photo (FAB) en bas centré.
2. Palette : océan #1E4E7A, vert #5E8A30, orange #D2642A, fond bleu nuit #1B2A38. Typo Light 30px / labels 17 medium. Verre : sombre-teinté orange (réfraction du feuillage).
3. Composants : globe 3D, search+localisation, barre de 3 actions, carte aventure, FAB caméra.
4. Verdict : À ÉVITER. Teinte orange-sombre par transparence du feuillage ("brûlé"), texte blanc posé sur orange ~3:1, FAB photo isolé sans libellé, globe en plein écran très grand (>50% écran) au détriment du contenu. Pas de nav principale (3 actions en bandeau seulement).
5. Réutilisable : globe 3D comme ancre ; marqueur point blanc avec halo sur la position ; bandeau "PROCHAINE AVENTURE".

### 16-Recherche-visuelle — Accueil globe + forêt vert (sombre)
1. Montre : globe 3D (y 10-47%, ~82 % de la largeur) sur forêt sombre avec rais de soleil. Header : logo, pill "Savoie ˅", cloche (pastille orange), profil. Titre "Qu'avez-vous en tête ?" (~4%, blanc léger). Champ "Une idée de sortie, un lieu…" + micro. Bloc 3 actions verticales icône/libellé (Explorer / Préparer / Partir) séparées par traits (y 62-69%). Ligne "Mon monde | Ma tribu" (sans cadre). Carte "PROCHAINE AVENTURE · Les Alpes · 12–15 juillet" avec vignette et chevron rond. Pas de barre d'onglets.
2. Palette : vert noir #0F2A18, vert #2F5A2E, lumière #D8D77A, océan #1F5A85. Texte blanc. Typo Light.
3. Composants : globe, search+micro, bloc 3 actions, 2 liens texte, carte aventure.
4. Verdict : PARTIEL. Bonne hiérarchie (globe → question → recherche → 3 verbes → aventure) ; mais fond très sombre ; zéro navigation permanente ; "Mon monde / Ma tribu" en texte flottant sans fond (texte blanc 15px sur fond forêt : contraste instable).
5. Réutilisable : pile verticale titre → champ → actions → carte aventure ; verbes Explorer/Préparer/Partir.

### 17-Recherche-visuelle — Accueil globe + forêt, version compacte
1. Montre : même écran que 16 mais plus dense : barre d'actions horizontale plus fine (icône + libellé en ligne), carte "Les Alpes · 12–15 juillet" réduite à une ligne (hauteur ~4,4 %), plus d'espace vide en bas (y 80-90% vide). Logo plus petit, le globe plus gros (~85 %).
2. Palette : vert très sombre, #0B1A0F à #1E3A1B, encore plus sombre que 16.
3. Composants : mêmes que 16, en version compacte (pills fines 4 %).
4. Verdict : À ÉVITER. Contraste mal maîtrisé (texte fin 15px blanc sur fond ~#142414), bouton de recherche trop fin (cible tactile < 44 pt), grande zone vide en bas, tailles de texte petites. Utile surtout comme comparaison : version 16 > 17.
5. Réutilisable : version "ligne" de la carte aventure (vignette + titre + dates + chevron).

### 18-Recherche-visuelle — Accueil globe + forêt claire "soleil du matin"
1. Montre : forêt baignée de lumière (vert pomme et jaune), globe au centre (y 16-48 %, ~72 % de large). Header : logo, pill "Savoie ˅", cloche, profil (verre clair). Titre "Qu'avez-vous en tête ?" (gris foncé #3A3A3A sur flou clair). Champ recherche + micro en verre clair. "Mon monde | Ma tribu" (texte foncé). Carte "Les Alpes · 12–15 juillet" avec vignette. Nav : capsule de 3 actions Explorer / Préparer / Partir (y 89-95%) en verre clair, marges ~3,5 %.
2. Palette : vert pomme #A5C85A, jaune lumière #E8E8A0, vert forêt #4E7A30, texte #2B2B2B, verre blanc #F5F7EA à 55 %. Typo Regular 30 px titre, 17 labels. Rayon capsule 28 px.
3. Composants : mêmes que 16-17 mais thème clair, nav 3 actions en bas.
4. Verdict : À SUIVRE (version la plus lumineuse). Texte foncé sur verre clair ≈ 9:1 ; palette verte/jaune naturelle, verre limité au champ, à la carte et à la nav ; marges latérales ~3,5 %. Réserves : texte "Mon monde | Ma tribu" sans fond directement sur arrière-plan flou clair (≈ 4:1), bokeh jaune qui interfère, gris foncé #3A3A3A (pas le vert-noir de la charte), globe saturé (bleu #1E64B4) un peu "jouet".
5. Réutilisable : thème clair (verre blanc translucide + texte vert-gris foncé), nav capsule 3 verbes en bas, champ recherche + micro, carte aventure ligne.

## PARTIE 2 — 02-Ecrans-principaux

### 01-Accueil-globe
1. Montre : forêt brumeuse verte, globe 3D Europe (y 11-50%, ~85 %), header logo / pill "📍 Savoie ˅" / profil. Champ "Où voulez-vous aller ?" + micro (verre, y 54-58 %). Vide (y 60-80 %), carte "Les Alpes · 12–15 juillet" ligne mince avec vignette (y 80-85 %). Nav capsule 4 onglets (y 88-94 %) : Explorer / Préparer / Partir / Mon monde (icônes lignes + libellés ~13px).
2. Palette : vert #3C5A4A, #6E8F7C brumeux, océan #2B5A8C. Texte blanc ; verre vert-gris #5B7A66 à 60 %. Typo Regular. Rayon capsule 28px, bords blancs 1px.
3. Composants : globe, champ recherche, carte ligne, barre d'onglets à 4 + séparateurs verticaux.
4. Verdict : PARTIEL. Bon : nav 4 onglets claire, écran sobre, marge latérale ~3 %. Mauvais : texte blanc fin sur verre vert moyen (~3,5:1), grande zone vide (y 60-80 %), libellés des onglets 13 px blanc sur vert moyen ; pas d'indicateur d'onglet actif.
5. Réutilisable : accueil = globe + 1 champ + 1 carte + nav 4 onglets.

### 02-Explorer
1. Montre : carte aérienne verte de lac avec courbes de niveau. Haut : logo, bouton "‹ Explorer" (retour), pill "Savoie ˅", bouton couches (y 4-8%). Recherche "Un lieu, une activité…" (y 10-13 %). 3 chips filtres : Randonnée ˅ / 2 h ˅ / Facile ˅ (y 15-18 %). Tracé crème avec points. Carte résultat flottante (x 3-97 %, y 66-86 %) : vignette 26 %, "Lac de la Grande Léchère", "6,8 km · 1 h 40 · +185 m", mini-profil 1 610→1 795 m, "Voir le parcours" + bouton signet. Nav 4 onglets (y 90-96 %).
2. Palette : verts clairs #6A9A4A (carte plus lumineuse), verre #4C6E50 à 60 %, texte blanc, tracé #F2E8C8. Typo Regular 21-24 px titre, stats 17. Rayon carte 22 px, chips pill.
3. Composants : bouton retour pill, chips filtres déroulants (activité/durée/difficulté), carte résultat, bouton signet, courbes de niveau + altitudes sur la carte.
4. Verdict : À SUIVRE. Carte la plus lumineuse (herbe vive, brume) ; verre cantonné aux contrôles et à une carte résultat ; marges latérales ~3 % et basse ; filtres en chips = bon pattern. Réserves : texte blanc sur verre vert moyen (~4:1) ; stats 17 px "6,8 km · 1 h 40" lisibles ; le texte "Un lieu, une activité…" gris-blanc ~3,5:1 ; fond est photo, pas carte.
5. Réutilisable : chips Activité/Durée/Difficulté, carte résultat avec vignette+mini profil+signet, altitude en italique sur courbes.

### 03-Compas
1. Montre : ciel bleu + montagnes (haut 0-30 %), titre-pill "‹ Préparer une aventure" (y 8-12 %), bouton lieu, profil. Bande carte-tracé (y 22-30 %) avec points gare/étapes/drapeau. Grande feuille de verre (y 29-93 %, marges 2 %) : "✦ Proposition personnalisée", titre éditable "3 jours dans les Alpes, sans voiture" avec crayon, timeline Jour 1 · Arrivée en train 08:42–11:17 Genève → Chamonix / Jour 2 · Le lac 12 km · 4 h 30 · D+ 560 m / Jour 3 · Retour 16:04–19:02, totaux "3 j | 24 km | 238 €", segmented Essentiel / Détails / Expert, boutons Matériel > / Participants >, CTA "✓ Enregistrer l'aventure".
2. Palette : bleu ciel #6FA6D8, vert #2F6B4A (verre teinté vert-gris #4C7060 à 70 %), texte blanc. Typo Regular 17-24 px, sous-lignes 15. Rayon feuille ~28 px.
3. Composants : timeline jour par jour avec icônes (train, randonneur, montagne), champ-titre éditable, 3 totaux, segmented 3 niveaux, 2 boutons carte, CTA.
4. Verdict : PARTIEL. Bon : exemple complet de plan avec progressive disclosure (Essentiel/Détails/Expert), icônes + valeurs. Mauvais : feuille énorme (64 % de l'écran) de verre sombre derrière un paragraphe de contenu dense (contraire à la contrainte), texte blanc fin ~4:1 sur verre vert, marge ~2 %, mini-carte réduite à une bande. Le nom de l'écran "Compas" ne ressemble pas au contenu ("Préparer une aventure").
5. Réutilisable : liste Jour 1/2/3 en timeline avec icône transport, ligne totaux icône+valeur (durée/distance/coût), champ titre avec stylo.

### 04-Navigation-GPS
1. Montre : carte aérienne 3D en navigation. Haut : logo, pill "Randonnée" (icône marcheur, centre), bouton pause rond. Bandeau instruction "↰ Dans 350 m · Tourner à gauche" (y 8,5-14 %, 95 % large). Tracé crème large et curseur flèche avec halo (x 50 %, y 50 %). Bas : feuille de stats (y 74-97 %, marges 2-3 %) avec 3 chiffres gros "3,2 km / 54:08 / +180 m" (~4 % hauteur) + labels, mini-profil avec progression (vert), "1,4 km restants", 3 boutons : Pause / Terminer (crème, plein) / Sécurité.
2. Palette : verts #3C6A2E, #1F4A22, verre #3B5A3A à 70 %, bouton Terminer #F0EBD8 avec texte vert foncé. Typo : chiffres ~34 px medium, labels 15. Rayon feuille 28 px, boutons pill 30 px.
3. Composants : bandeau de guidage, curseur position, panneau de métriques, boutons d'action trio, indicateur de progression.
4. Verdict : À SUIVRE. Écran le plus fonctionnel : carte dégagée (≈ 58 % visible), contrôles groupés en haut et en bas, grosses métriques lisibles, bouton principal contrasté (crème pleine), feuille avec marges. Réserves : verre sombre vert à 70 % (moyennement lumineux), texte "Distance/Durée/Dénivelé" 15 px blanc ~4:1, "Sécurité" mal hiérarchisé (même poids que Pause).
5. Réutilisable : bandeau instruction en haut (flèche + distance + consigne), métriques trio, mini-profil avec progression dans la même feuille, trio Pause/Terminer/Sécurité avec Terminer en plein.

### 05-Kit-Studio
1. Montre : rendu 3D photoréaliste de sac à dos kaki sur pierre (y 12-60 %), 2 points "+" (zones d'ajout). Header : retour rond, logo + "Kit Studio", pill "Enregistrer ✓". Panneau de verre (y 64-95 %, marges 2,5 %) : sélecteur de volume 15 L / 25 L / 45 L (actif) / 60 L / 80 L, 4 pastilles couleur (kaki, bleu-gris, sable, noir) + "7,2 kg · 45 L", barre "4/6 préparatifs", trio Modules / Inventaire / Optimiser.
2. Palette : kaki #4A5A3A, mur beige #B8A890, pierre #9A8F7E, verre #7A8A66 à 55 %. Texte blanc cassé. Typo Light. Rayon panneau 26 px, pastilles 100 %.
3. Composants : segmented 5 valeurs, pastilles de couleur, ligne progression, trio d'actions, hotspots "+".
4. Verdict : PARTIEL. Bon : produit au centre, 1 seul panneau, couleurs terreuses cohérentes, segmented simple. Mauvais : texte clair fin sur verre kaki/beige (≈ 3:1, surtout "Kit Studio" en gris sur mur beige, "15 L/25 L" blanc sur beige), pastille noire (#1A1A1A) = noir pur interdit, rendu bitmap (pas le Kit Studio 3D réel Three.js).
5. Réutilisable : sélecteur de volume en segmented, pastilles de couleurs, hotspots "+" sur le produit, barre "n/6 préparatifs".

### 06-Tribu
1. Montre : photo de 4 randonneurs assis face à la vallée (haut 0-52 %), header logo + titre "Tribu" + cloche (pastille) + messages. Titre hero "On part ensemble ?" (~5 %). Carte sortie (y 53-63 %) "Balade dimanche · Avesnois" avec 3 avatars + "+", "8 places", bouton "Rejoindre". 2 pills Clubs / Trouver des voyageurs. Post (avatar Élise, "Il y a 5 h", texte, vignette, ♥ 24, Commenter). Nav 4 onglets (y 90-97 %) Explorer / Préparer / Partir / Mon monde (Tribu absent).
2. Palette : bleu ciel #5A9ADA, vert #3F6A33 (bas), verre #6B8F5A à 50 %. Typo Regular, titre 30 px. Rayon 22 px.
3. Composants : carte sortie avec avatars empilés, pills, post compact, nav 4.
4. Verdict : PARTIEL. Bon : l'image humaine apporte de la chaleur, structure carte→pills→post. Mauvais : dégradé vert sombre en bas pour lisibilité (≈ #2C4A2A), 3 couches de verre empilées dans la moitié basse, texte clair ~3,5:1 sur verre moyen ; incohérence : l'écran "Tribu" n'a pas d'onglet Tribu dans la nav.
5. Réutilisable : carte "sortie" avec avatars + places + Rejoindre ; pills Clubs / Trouver des voyageurs.

### 07-Mon-monde
1. Montre : forêt brumeuse bleu-vert (très claire). Header logo, 2 boutons (réglages, profil). Titre "Mon monde" (~5 %). Avatar rond 18 % + "Tony · Explorateur". Timeline "À venir" avec carte "Les Alpes · 12–15 juillet" (vignette, progression 60 %). Ligne "126 km · 8 aventures". Panneau de verre en grille 2 x 3 (y 55-79 %) : Mes aventures / Mes activités / Mon matériel / Carnet / Atlas vivant / Progression, icônes lignes + libellés ~19 px. Nav 4 onglets (y 88-94 %), "Mon monde" actif (pastille de verre).
2. Palette : vert-bleu #6E8F82 / #A9C0B5 brume, verre #6F8F7A à 55 %. Texte blanc. Typo Regular ; titre 32.
3. Composants : avatar profil, timeline à nœuds, grille 2 x 3 de raccourcis, nav 4 avec onglet actif en pastille.
4. Verdict : À SUIVRE (structure) / PARTIEL (rendu). Bon : lumineux, brume douce, hiérarchie claire, onglet actif identifiable, grille de rubriques utile. Mauvais : texte blanc sur verre vert pâle ≈ 3:1 (le fond est clair donc le blanc passe mal), panneau grille assez grand (24 % de l'écran).
5. Réutilisable : grille 2 x 3 des rubriques de "Mon monde", ligne "126 km · 8 aventures", avatar + niveau ("Explorateur").

### 08-Fil-actualite
1. Montre : fond vert flou. Header : logo, "Tribu" centré, messages, "+" . Segmented "Pour vous | Abonnements | Clubs" (y 8-12 %). Rangée de stories (6 % de haut, cercles 15 % de large : Votre story, Lucie R., Marc L., Anaïs G., Julien P.). Carte post (avatar, "Élise M. · Lac de Roselend", "Il y a 2 h", photo 27 % de hauteur, légende, pill "6,8 km · Voir le parcours >", ♥ 142 / 18 / partage / signet). 2e post débute. Nav 5 onglets : Explorer / Préparer / Partir / Tribu (actif) / Mon monde.
2. Palette : vert #4C6E55, #5E8068, texte blanc, verre #6B8C72 à 50 %. Photos pleine saturation. Rayon carte 22 px, photo 16 px.
3. Composants : segmented 3, stories circulaires avec anneau, carte post, pill parcours, barre d'actions.
4. Verdict : PARTIEL. Bon : feed classique lisible, photos au centre, anneaux de stories ; nav 5 onglets cohérente avec Tribu. Mauvais : verre derrière CHAQUE carte (le fil entier est vert-gris), texte blanc fin sur verre vert (≈ 3,5:1 pour "Il y a 2 h", "Massif des Écrins"), nav 5 onglets chargée (libellés 13 px tassés, cibles ~58 px), fond de page = gradient vert uniforme.
5. Réutilisable : stories "Votre story" + anneaux, pill "6,8 km · Voir le parcours", segmented Pour vous/Abonnements/Clubs.

### 09-Messagerie
1. Montre : fond vert flou. Retour rond + logo. En-tête groupe (3 avatars, "Les Alpes · 4 voyageurs", bouton info). Pill épinglée "📌 [vignette] Boucle du lac · 12,4 km [carte] >". Chip date "Aujourd'hui". Bulles : Antoine 07:12 "On se retrouve à 8 h ?" (verre gris), moi "Je prends la tente." (vert plein #4A8A4E, à droite, "07:20 ✓✓"), Mélanie, pièce jointe "Itinéraire du week-end · GPX 2,8 Mo". Barre de saisie capsule (y 91-96 %) : "+", "Écrire un message…", micro, bouton envoi vert rond.
2. Palette : fond #5B7F66, bulles reçues #7C9A84 à 55 %, envoyées #4F8F4F. Texte blanc. Typo Regular 21 px message, 15 horodatage. Rayon bulles 22 px.
3. Composants : bulle texte, bulle propre vert, pièce jointe GPX, trip card épinglée, champ de message.
4. Verdict : PARTIEL. Bon : bulles simples, distinction envoyé/reçu par couleur et alignement, carte épinglée contextuelle (itinéraire), a un vrai rôle fonctionnel. Mauvais : texte blanc sur bulles vert pâle ≈ 3,3:1, horodatage 15 px gris-blanc ≈ 2,5:1 (échec AA), verre sur chaque bulle (excessif), zone vide énorme (y 60-90 %).
5. Réutilisable : carte épinglée "Boucle du lac · 12,4 km", pièce jointe GPX, bulle envoyée vert plein.

### 10-Clubs-et-sorties
1. Montre : fond vert flou. Header logo + cloche + profil. Titre "Clubs & sorties" (~5 %). Recherche + pill "Nord ˅" (y 14-18 %). Segmented "Sorties | Clubs | Mes groupes" (icônes). Chips Randonnée (actif) / Vélo / Bivouac. Mini-carte (y 32-42 %, vraie carte de style carte routière verte, avec point et bouton agrandir). Carte "Bouteille à la mer — Envie d'une sortie ? Trouvez un partenaire." Liste sorties : vignette carrée 31 %, titre ~23 px, date, "6,8 km · [Facile]" (chip verte), "12 participants", "Rejoindre", cœur. 2e sortie : "Intermédiaire" (chip jaune/ocre). Nav 4 onglets (y 90-97 %).
2. Palette : fond #4C7A58, #6B9A70 ; chips Facile #3B7A45, Intermédiaire #A58A30 ; texte blanc. Typo Regular. Rayon vignettes 20 px, chips 100 %.
3. Composants : search + pill région, segmented 3, chips activité, mini-carte, liste cartes sortie, chip difficulté (couleurs), bouton "Rejoindre".
4. Verdict : À SUIVRE (liste), PARTIEL (thème). Bon : liste lisible avec séparateurs fins, badges difficulté en couleur (vert/ocre), vignettes carrées, mini-carte cohérente (vraiment une carte vectorielle). Mauvais : texte blanc sur fond vert moyen ≈ 4:1, verre sur de nombreux éléments (3 niveaux de pills), chip jaune "Intermédiaire" texte jaune sur ocre (contraste ~3:1), nav sans onglet Tribu/Clubs (onglet "Explorer" actif pour un écran Clubs).
5. Réutilisable : chip difficulté (Facile vert / Intermédiaire ocre) ; ligne sortie vignette+titre+date+distance+participants+Rejoindre ; mini-carte inline avec bouton "plein écran".

### 11-Boutique
1. Montre : fond vert forêt flou (clair en haut). Header logo + panier + profil. Titre "Matériel" (~5 %). Recherche "Rechercher un équipement". Segmented "Neuf | Occasion | Location | Prêt". Eyebrow "Pour votre aventure dans les Alpes". 2 cartes produit (photo 42 % de largeur, "Sac LKDV 45 L", "189 €", description, bouton "Comparer", signet) ; "Tente 2 places 35 €/jour". Carte "Il vous manque 2 équipements — Kit Studio". Nav 3 onglets (y 89-96 %) : Mes kits / Boutique (actif) / Mes annonces.
2. Palette : fond #4F7A5E, cartes #5C8668 à 55 %, texte blanc, produit vert kaki #3F4A32. Typo Regular, prix 28 px medium. Rayon carte 22 px.
3. Composants : segmented 4, carte produit (ProductGlassCard), bouton comparer, rappel manque d'équipements, nav 3 (changement de nav selon la section).
4. Verdict : PARTIEL. Bon : cartes produit lisibles (photo + prix + description + action), segmented Neuf/Occasion/Location/Prêt (modèle économique), nav contextuelle. Mauvais : texte blanc sur vert moyen ~3,8:1, description 15 px blanche fine, verre derrière chaque paragraphe, titre "Matériel" alors que l'onglet est "Boutique", la nav 3 diffère de la nav globale 4 (perte d'accès aux autres sections).
5. Réutilisable : carte produit photo-gauche/texte-droite avec "Comparer" ; bandeau "Il vous manque 2 équipements → Kit Studio" (lien Kit/Boutique).

### 12-Carnet
1. Montre : fond vert flou. Header : retour, logo + titre "Carnet" centré, bouton "+". Carte voyage (vignette, "Les Alpes autrement", "12–15 juillet · 4 jours", partage). Segmented Chronologie | Carte. Rail d'étapes (Annecy, Roselend, Cormet, Val d'Isère) avec pointillés. Timeline : "12 juillet · Jour 1" + grande carte photo (53 % largeur, légende "07:42 · Lac de Roselend", note en italique, "6,8 km · 1 h 40 >") ; "13 juillet · Jour 2" carte réduite "Cormet de Roselend 2 196 m 9,1 km · 2 h 30" ; bouton "Ajouter un souvenir". Nav 4 onglets : Explorer (maison) / Voyages (carte) / Carnet (actif) / Mon monde.
2. Palette : #4E7A5E, vert clair #8EC87A (progression), texte blanc, photos riches. Typo Regular 21-24 px, italique pour les notes. Rayon 22 px.
3. Composants : carte voyage, segmented 2, stepper horizontal, timeline verticale par jour, carte souvenir, bouton ajouter.
4. Verdict : PARTIEL. Bon : timeline claire, photo comme contenu, bon usage de l'italique pour les notes. Mauvais : nav différente (Explorer avec icône maison, Voyages, Carnet) = 3e nomenclature, texte blanc sur vert moyen ≈ 3,5:1, verre derrière chaque carte, "Jour 1" pill 15 px faible contraste.
5. Réutilisable : stepper horizontal des étapes (Annecy → Val d'Isère), badges "Jour N", timeline verticale datée.

### 13-Atlas-du-vivant
1. Montre : fond vert flou. Header logo + boutons appareil photo / recherche. "‹ Atlas vivant". Photo héros d'un chamois (y 13-38 %, 95 % large, rayon 24 px). Titre "Chamois" (~4 %, gros), nom latin en italique "Rupicapra rupicapra", chip jaune "Observation à confirmer". Segmented Aperçu | Habitat | Mes observations. Texte descriptif (50 % largeur) + carte d'Europe en répartition (rouge-orangé #B05A3A sur vert). 3 lignes à chevron (Habitat · Montagne / Observation · À distance / Ajouter à ma collection +). Boutons bas "Identifier" / "Mes découvertes". Pas de barre d'onglets.
2. Palette : fond #4A7A55, texte blanc, chip jaune #C8A840 contour, carte répartition #B5574A. Typo Regular, nom 32 px medium. Rayon photo 24 px.
3. Composants : héros photo, chip statut (jaune), segmented 3, texte + mini carte d'aire, lignes à chevron, 2 boutons.
4. Verdict : PARTIEL. Bon : fiche naturaliste claire, carte de répartition (couleurs naturelles), usage du nom latin en italique. Mauvais : paragraphe de description (7 lignes, blanc 17 px) sur verre vert ≈ 4:1 limite, texte de 15 px, pas de nav (perte d'orientation), chip "Observation à confirmer" jaune pâle sur vert (contraste ~3:1).
5. Réutilisable : fiche espèce (photo, nom latin, statut, aire de répartition), boutons Identifier/Mes découvertes.

## SYNTHÈSE

### 1. Direction visuelle (éléments récurrents à adopter)
- Navigation : la barre capsule flottante basse (y ≈ 88-96 % ; hauteur ~6-7 % ; marge latérale ~3 % ; marge basse ~3 %) est présente dans ~20 images. Deux nomenclatures coexistent : (a) 3 onglets Explorer / Compas / Mon monde (04-08, 11) ; (b) 4 onglets Explorer / Préparer / Partir / Mon monde (02-Ecrans 01-03, 06-07, 10 ; 16-18 pour 3 + liens). Tribu apparaît seulement dans 08-Fil (5 onglets) et via Mon monde ; Boutique (3 sous-onglets Mes kits / Boutique / Mes annonces) et Carnet (Explorer / Voyages / Carnet / Mon monde) ont leur propre barre. Recommandation : nav principale 4 onglets Explorer / Préparer / Partir / Mon monde (libellés = verbes de parcours, icônes lignes Lucide : navigation, couches, marcheur, personne), Tribu et Boutique/Carnet/Atlas en sous-rubriques de Mon monde ou bouton secondaire ; onglet actif = pastille de verre claire + libellé plus gras (07, 10 de Ecrans).
- Feuilles : bottom sheets flottantes, rayon ~24-28 px, poignée 40x6 px, marges ≥ 3 % latérales et basse (08-Recherche triptyque écran 2/3, 04-Navigation, 02-Explorer) ; hauteur 25-35 % pour métriques, jamais > 50 %.
- Palette : base #FBFAF6 / #F3F3EF (fond crème), texte #1F3A2C-#1F2F26 (ratio ≈ 12:1), vert action #2F6B45 -> #5F9A5A, accents lac #2D8A8C / #3E8A8C, rocher #B89A78, neige #FFFFFF, tracé crème #F2E8C8 ; verre clair = blanc cassé à 55-70 % + liseré blanc 1 px.
- Typographie : sans-serif géométrique (Plus Jakarta/Manrope-like). Titre d'écran 30-34 px Light/Regular (ou 28 gras pour contraste, 05-Recherche) ; eyebrow 13-15 px capitales espacées pour "PROCHAINE AVENTURE" ; stats 28-34 px medium ; libellés d'onglets 12-13 px ; corps 15-17 px (à passer à ≥ 16/17 px pour AA).
- Chips : filtres déroulants à chevron (Randonnée ˅ / 2 h ˅ / Facile ˅), segmented Essentiel / Détails / Expert, badges difficulté Facile vert / Intermédiaire ocre.
- Cartes : "carte résultat" vignette 26 % + titre + 3 stats (6,8 km · 1 h 40 · +185 m) + mini-profil altimétrique + CTA + signet (02-Explorer) ; bandeau d'instruction GPS + trio de métriques (04) ; timeline verticale (13, 11, 07, 12, 03) ; rail latéral Relief / Lieux / Sorties (12-Recherche) ; courbes de niveau avec altitudes ; carte "PROCHAINE AVENTURE" (vignette + titre + dates + progression).
- CTA : 1 seul vert plein par écran (Partir, Préparer cette sortie), secondaire en verre ; texte de CTA foncé #17402C sur vert clair ou blanc sur vert #2F6B45 (pas noir pur).

### 2. Anti-patterns observés
- Texte blanc fin directement sur photo/verre translucide moyen (≈ 2,5-4:1) : 01, 04, 09, 10, 13, 15, 17 + presque tous les 02-Ecrans (verre vert 50-60 % sur fond vert).
- Thèmes sombres (vert-noir, forêt de nuit, ciel nocturne) : 03, 07, 08, 09, 12, 13, 14, 15, 16, 17.
- Bottom sheets collées aux bords (0 % marge) et très hautes (> 45 %) : 07, 09, 10, 12.
- Verre derrière chaque paragraphe/carte (fil, messagerie, boutique, carnet, clubs) = effet "tout est vitré".
- Verre ostentatoire (bords irisés, réfraction, goutte déformée) : 01, 04, 10, 14.
- Photos 3D générées au lieu de cartes : 07-12, 02/04-Ecrans, 08. Toute la chaîne est un fond d'image : à remplacer par MapLibre (hillshade, courbes de niveau, tracé).
- Grandes zones vides (14, 17, 09-Messagerie, 01-Ecrans) ou grandes toiles claires (05, 06).
- Noir pur ou presque : pastille #1A1A1A (05-Ecrans), texte #111 sur CTA vert (12), fond de présentation noir (08).
- Incohérence de navigation : 3 / 2 / 4 / 5 onglets, libellés qui changent (Compas / Préparer, Explorer avec maison, Boutique avec 3 sous-onglets), onglet actif manquant (01, 02-Ecrans), titre d'écran qui ne correspond pas à l'onglet ("Compas" = Préparer une aventure ; "Boutique" = "Matériel").
- Orange automne (13, 15) : teinte "brûlée" hors charte.
- Cibles/typo petites : 13 px sur verre (17), horodatages 15 px ≈ 2,5:1 (09-Ecrans).

### 3. Divergences entre variantes et choix
- 07 / 09 / 10 (Explorer verre sombre mat / transparent / réfractif) : choisir 07 pour le niveau de verre (mat, texte lisible), mais en version claire (voir 02-Ecrans/02-Explorer) ; 09 et 10 = à rejeter.
- 05 vs 06 vs 11 (accueil clair) : 11 pour l'ambiance (verre limité + crème + vert) et 05 pour la structure de cartes/nav ; 06 pour la sobriété mais trop plat.
- 14-18 (globe/forêt) : 18 (clair) > 16 > 17 > 14 > 15. Le globe sert d'ancre mais prend 35-45 % de l'écran ; à réserver à l'accueil.
- 02-Ecrans : meilleurs = 02-Explorer (carte claire + chips + carte résultat), 04-Navigation-GPS (métriques + bandeau), 07-Mon-monde (grille), 10-Clubs (liste + difficulté). Pires = 03-Compas (feuille 64 %), 09-Messagerie (contraste), 06-Tribu (3 couches).
- Choix global : base claire de 11 / 18 (fond #FBFAF6, verre clair, texte vert foncé) pour la lisibilité AA, avec la structure d'écrans de 02-Ecrans (Explorer, Navigation, Mon monde, Clubs) + feuilles flottantes de 08-Recherche (triptyque) ; remplacer les photos par MapLibre et conserver le verre uniquement sur nav, chips, rail latéral, carte résultat et bottom sheet — pas sur les paragraphes.
