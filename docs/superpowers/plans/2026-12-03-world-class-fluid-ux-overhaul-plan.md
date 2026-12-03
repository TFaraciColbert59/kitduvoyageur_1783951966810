# Plan d'Exécution — Refonte UI/UX « Instrument Spatial Liquid Glass »

1. **Lot 1 — Jauges Visuelles SVG & Micro-Animations (`ActivityVisualDial.tsx` + CSS surfaces)** :
   - Créer `src/features/explorer-v2/redesign/primitives/ActivityVisualDial.tsx` : cadran circulaire/arc SVG animé polymorphe (étoiles & onde houle pour Surf/Océan, thermomètre radial IFSS pour Canin, niveau à bulle 2D temps réel pour Vanlife, dôme céleste NPF pour Astrophoto, jauge Munter/BERA pour Montagne/Neige, anneau d'état pur pour Course/Vélo/Rando) + clic vers le sous-tiroir Conditions.
   - Polir les surfaces navigateur (sélection sauge, focus-visible forêt, scrollbars fines, `tabular-nums`) dans `explorer-hud-extremes.css`.

2. **Lot 2 — Vrai Adaptateur Web Bluetooth GATT (`webBluetoothAdapter.ts`)** :
   - Créer `src/features/sensors/webBluetoothAdapter.ts` implémentant `BleTransportAdapter` via `navigator.bluetooth` (`heart_rate` `0x180D`, `cycling_power` `0x1818`, `cycling_sc` `0x1816`, `running_sc` `0x1814`, batterie `0x180F`) avec fallback automatique vers `CapacitorBleTransportAdapter` sur iOS/Android natif.

3. **Lot 3 — Lanceur des 88 Activités Épuré (`ExplorerSportLaunchSheet.tsx` & `SportCatalogSubDrawer.tsx`)** :
   - Supprimer le bouton `×` redondant (grabber central `38×5px`), épurer les textes parasites, icônes familles prioritaires, cartes tactiles aérées avec retour haptique et badge visuel immédiat.

4. **Lot 4 — Cockpit Pré-Départ Focalisé & 4 Sous-Drawers Interactifs Réels (`ExplorerPreFlightSheet.tsx` + `subdrawers/`)** :
   - Zéro barre de renvoi vers d'autres activités ; suppression des boîtes imbriquées et de la carte contradictoire *« Sortie libre »* sur les sports stationnaires/eau/sous-terre.
   - 4 sous-drawers interactifs au tap :
     1. `ConditionsLiveSubDrawer.tsx` (houle/étoiles, vent, débit rivière, séchage rocher, couloirs 400 m, niveau 4-roues Van, mode rouge scotopique, webcams OSM `0 €`, pouls terrain 1-tap).
     2. `DevicesSensorsSubDrawer.tsx` (vrai scan/connexion `BleSensorManager` + télémétrie BPM/Watts/Cadence live + diagnostic `/api/watches/status` & bascule Montre/Téléphone + pont Santé).
     3. `GearKitSubDrawer.tsx` (vrai sélecteur de Kits utilisateur + checklist interactive `LKDV_GEAR_TAXONOMY` + suivi d'usure EPI normatif).
     4. `SafetyExpertSubDrawer.tsx` (vraie Balise `/api/live-tracking` avec lien révocable, cache Offline 1-tap, rayon privé EPZ, calibration Baro DEM, Auto-Pause, Audio, numéros d'urgence `112`/`196`/`114`).
   - Intégration automatique de `CortexProposalPill` pilotée par `evaluateCortex` (`LKDV Cortex` 13 agents).

5. **Lot 5 — Bilan Visuel & Ponts In-Place Sans Redirection (`ExplorerSummarySheet.tsx` & `ExplorerV2.tsx`)** :
   - Supprimer le `×` redondant quand l'encoche gère le sheet ; monter `CreateSheetV2` directement sur place (`dynamic(..., { ssr: false })`) avec `initialPrefillsByKind` pré-rempli par la sortie (Carnet, Publication, Story, Sortie, Kit, Club sans quitter la carte 3D).

6. **Lot 6 — Porte Qualité Mondiale (`impeccable detect`, `design:check`, `design:audit`, Vitest, ESLint, Build 8 Go RAM & Preuve `390×844`)** :
   - Mettre à jour et enrichir la suite de tests UI/Capteurs, exécuter le détecteur mécanique `impeccable detect`, vérifier `0` violation Design Bible, compiler en prod et inspecter visuellement sur mobile `390×844` via `browser`.
