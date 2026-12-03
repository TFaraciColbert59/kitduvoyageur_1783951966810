# Spécification Architecturale — Refonte UI/UX « Instrument Spatial Liquid Glass » (Déploiement Mondial)

**Date** : 2026-12-03  
**Auteur** : BillyBoy & Fondateur LKDV  
**Statut** : Approuvé en autonomie complète (`/goal` Déploiement Mondial)

---

## 1. Diagnostic Sans Concession de l'Existant

1. **Surcharge textuelle & « Box-in-Box Soup »** : empilement de cartes blanches imbriquées, paragraphes explicatifs, étiquettes MAJUSCULES redondantes et headers mangeant 35 % de la hauteur mobile (`390×844`).
2. **Rupture de focus après sélection** : afficher une barre de 9 autres sports (`Rando`, `Trail`, `VTT`…) et une carte *« Trace au fil de tes pas »* alors que l'utilisateur vient de sélectionner *Surf* ou *Spéléo* crée une contradiction cognitive immédiate.
3. **Faux contrôles experts** : `PreFlightExpertSubDrawer` simulait des cases BLE dans un `useState` local sans appeler `BleSensorManager` ni Web Bluetooth GATT, ignorait `/api/watches/status` et `/api/live-tracking/status`, et n'ouvrait aucun vrai sélecteur de Kit (`LKDV_GEAR_TAXONOMY`).
4. **Redirections destructrices** : `ExplorerSummarySheet` redirigeait vers `/communaute?create=...` via `<Link>` au lieu de monter `CreateSheetV2` sur place avec `initialPrefillsByKind`.
5. **Écarts Bible Design** : boutons `×` redondants à côté du grabber central `38×5px`.

---

## 2. Les 6 Lois de la Nouvelle Architecture UI/UX

1. **1 Sélection = 100 % Focus** : dès qu'une des 88 activités est choisie, zéro renvoi ni barre d'autres activités. Seul un bouton `←` discret permet de revenir au catalogue si besoin ; la fermeture et l'élévation passent par le grabber central `38×5px` (zéro `×` redondant).
2. **Visuel > Écriture (Double Lecture Noob ↔ Senior Expert)** :
   - **Niveau 1 (Drawer Principal — Lecture < 1 s pour débutant comme expert)** : un **Cadran Visuel SVG Interactif (`ActivityVisualDial`)** + **4 Tuiles Visuelles d'État (`2×2`)** sans sous-cartes ni paragraphes + **1 Pilule Proactive Automatique (`CortexProposalPill`)** + **CTA d'action sticky**.
   - **Niveau 2 (Sous-Drawers Spécialisés au Tap — Profondeur Laboratoire pour Senior Expert)** : chaque élément du Niveau 1 s'ouvre au tap dans un sous-tiroir `ExplorerNestedSubDrawer` dédié avec graphiques/contrôles réels.
3. **Vraie Connexion Matérielle & Réglages Réels** :
   - **Web Bluetooth GATT + Capacitor BLE** (`WebBluetoothTransportAdapter` branché sur `BleSensorManager` : scan et lecture live FC `0x180D`, Puissance `0x1818`, Cadence `0x1816`, Foulée `0x1814`, Batterie `0x180F`).
   - **Montres Connectées** : lecture réelle de `/api/watches/status` + bascule de source Téléphone ↔ Montre via `WatchLiveSyncEngine`.
   - **Balise Sécurité Live Tracking** : connexion réelle à `/api/live-tracking/status` & `/api/live-tracking/share-links` (lien invité chiffré SHA-256 révocable) + coordonnées SOS hors-ligne `112` / SMS `114` / `CROSS 196` / `PGHM`.
   - **Sac, Quiver & Usure EPI** : sélection réelle des kits disponibles + checklist interactive `LKDV_GEAR_TAXONOMY` et seuils normatifs d'usure (`EN 892`, `EN 13319`, `FFVL ParachecK`, PEBA km).
4. **Automatisation Maximale (`LKDV Cortex` 13 Agents)** : évaluation automatique de `evaluateCortex` (`src/brains`) sur la météo/houle/pente/heure courante et affichage non-intrusif d'une suggestion 1-tap `CortexProposalPill` uniquement quand elle apporte une vraie valeur sécurité ou confort.
5. **Interconnexion Globale Sur Place** : montage lazy `dynamic` de `CreateSheetV2` directement dans Explorer en fin de sortie (`initialPrefillsByKind` alimenté par la télémétrie réelle de la séance) — zéro rechargement de page.
6. **Pureté Liquid Glass & Craft Floor** : palette 100 % Mode Clair Vert Forêt & Ivoire (`#FBFAF6`, `#FFFFFF`, `#172B24`, `#17402C`, `#226148`), zéro noir pur, zéro eyebrow majuscule, chiffres tabulaires `tabular-nums`, haptique subtile et animations spring GPU 60 FPS (`transform`/`opacity`).
