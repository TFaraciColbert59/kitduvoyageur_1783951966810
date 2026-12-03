# Catalogue Technique Transversal — Sources Open-Data Mondiales & Calculs Locaux à `0 €`

> **Règle d'or LKDV** : Budget d'exploitation strict de **`0 €`**. Aucune clé API commerciale payante, aucun scraping illégal, aucun contournement de paywall. Toute intelligence météo, océanique, hydrologique, nivologique, aérienne, nocturne ou cartographique repose sur l'**Open-Data institutionnel/communautaire** mutualisé par cellule géographique (`geoCellStore` S2/Geohash sur Cloudflare Workers / Supabase) et sur le **calcul local déterministe** (TypeScript / Rust WASM `crates/lkdv-route-core` / tuiles DEM AWS Terrarium).

---

## 1. Océan, Houle, Vent Marin & Marées (`0 €` Mondial + Offline)

### 1.1 Houle Primaire/Secondaire, Période, Courants & SST — Open-Meteo Marine API
- **Endpoint** : `https://marine-api.open-meteo.com/v1/marine`
- **Variables horaires exactes (`&hourly=`)** :
  - Houle totale : `wave_height` (m), `wave_direction` (°), `wave_period` (s)
  - Houle primaire (swell longue distance) : `swell_wave_height`, `swell_wave_direction`, `swell_wave_period`, `swell_wave_peak_period`
  - Houle secondaire (trains croisés) : `secondary_swell_wave_height`, `secondary_swell_wave_direction`, `secondary_swell_wave_period`
  - Mer du vent (clapot local) : `wind_wave_height`, `wind_wave_direction`, `wind_wave_period`
  - Courants & Température d'eau : `ocean_current_velocity` (m/s ou km/h), `ocean_current_direction` (°), `sea_surface_temperature` (°C, Copernicus OSTIA/ Mercator)
- **Modèles sous-jacents** : Météo-France MFWAM (0,08° Europe/Monde), ECMWF WAM (9 km), NOAA WW3 / EWAM.
- **Licence & Quotas** : Données **CC BY 4.0** (attribution obligatoire Open-Meteo + Copernicus/Météo-France). Sans clé jusqu'à `10 000 appels/jour` en usage non-commercial ; mutualisation obligatoire côté LKDV via `geoCellStore` (`TTL = 60 min`, résolution côtière `~5 km` → 1 seul appel sert des milliers de surfeurs/marins sur un même spot) ; code serveur Open-Meteo open-source (AGPLv3) auto-hébergeable sur données brutes DWD/NOAA/Copernicus si montée en charge commerciale massive.

### 1.2 Bouées Temps Réel In-Situ (Vérité Terrain vs Modèle)
- **Amérique du Nord, Hawaï, Caraïbes & Atlantique/Pacifique** : **NOAA NDBC** (`https://www.ndbc.noaa.gov/data/realtime2/{STATION_ID}.txt` et `.spec` pour le spectre directionnel pur ! Domaine public US, `0 €`, sans clé, rafraîchi toutes les 30–60 min).
- **France Métropolitaine & Outre-Mer** : **CANDHIS (CEREMA)** & **MAREL / Ifremer** (jeux ouverts `data.gouv.fr` Licence Ouverte Etalab 2.0) + bouées Météo-France côtières.
- **Europe** : **EMODnet Physics** / **Copernicus Marine In-Situ TAC** (CC BY 4.0).
- **Fallback mondial** : Open-Meteo Marine (`swell_wave_*` + `wind_wave_*`).

### 1.3 Marées Mondiales & Coefficients (100 % Gratuit & Fonctionnel Hors-Ligne)
- **Piège à éviter** : Les APIs mondiales de marées prêtes à l'emploi (WorldTides, Stormglass) sont payantes, et le service temps réel `SUP Marée` du SHOM requiert un contrat/clé restreint.
- **Architecture LKDV `0 €` à 2 étages** :
  1. **Moteur Harmonique Local Pur TS/WASM (100 % Offline, Mondial)** : Évaluation locale de la somme harmonique de Darwin/Doodson $h(t) = Z_0 + \sum_{i=1}^{N} f_i H_i \cos(\omega_i t + (V_{0i} + u_i) - g_i)$ à partir d'un fichier statique compact (`< 450 Ko` compressé Brotli) des constantes harmoniques ($M_2, S_2, N_2, K_2, K_1, O_1, P_1, Q_1, M_4$) issues des bases publiques **TICON-3** (Global Tide Constants, licence ouverte scientifique/CC BY) et **NOAA CO-OPS Harmonic Constituents**.
     - Calcule instantanément hors-ligne : heures PM/BM, hauteur d'eau minute par minute, **règle des douzièmes** (vitesse du courant de marée à mi-marée), et **Coefficient de marée français (20 à 120)** dérivé de l'amplitude semi-diurne de Brest !
  2. **Enrichissement Station Temps Réel (Surcote/Décote barométrique)** :
     - USA / Pacifique : **NOAA CO-OPS Data API** (`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?...&format=json`, domaine public sans clé).
     - Royaume-Uni : **UK Environment Agency / Admiralty EasyTide free 7-day / BODC**.
     - Mondial communautaire : **Open Waters (`openwaters.io` / moteur Slackwater)** en complément station.

---

## 2. Webcams Live de Spots, Plages, Cols & Sommets (Matrice Légale `0 €`)

Les webcams sont le rituel n°1 des surfeurs, skieurs, parapentistes et routards de cols. Pour respecter `0 €` et zéro piratage de flux propriétaires (type Surfline Cam paywall), LKDV agrège **4 couches légales complémentaires** :

| Couche | Source & Mécanisme Technique | Coût / Licence | Limites & Règles d'Intégration |
| :--- | :--- | :--- | :--- |
| **1. Windy Webcams API v3** | `GET https://api.windy.com/webcams/api/v3/webcams?nearby={lat},{lon},{radius}` avec header `x-windy-api-key` | `0 €` (Tier Gratuit) | Jetons d'images expirant après **15 min** (cache serveur `TTL = 10 min`), pas d'étirement d'aspect ratio, offset max `1 000`, **attribution visible obligatoire** (*"Webcams provided by windy.com"*) + lien vers `urls.detail` ou player timelapse officiel intégré. |
| **2. OpenStreetMap Webcams** | Overpass : `node["man_made"="surveillance"]["surveillance:type"="camera"]["contact:webcam"]` ou `["url:webcam"]` | `0 €` (ODbL) | Liens directs vers caméras municipales, ports, clubs de voile, offices de tourisme et stations. |
| **3. Réseaux Publics Routiers & Montagne** | Flux institutionnels ouverts : DOT US (`Caltrans`, `WSDOT`, `UDOT`), `Vegvesen` (Norvège, >600 cams cols/fjords en Open Data CC BY !), `Digitraffic` (Finlande/Laponie cams routières & aurores CC 4.0 !), `DGT` (Espagne), `Autostrade/ANAS`, `DIR/Bison Futé`, embeds publics **Panomax / Roundshot / Skaping / Feratel** (via iframe officielle autorisée des stations). | `0 €` (Open Data / Embed officiel) | Couverture exceptionnelle sur tous les cols alpins/pyrénéens, fjords, plages municipales et ports. |
| **4. LKDV « Live Spot Snap » (Fallback Universel)** | Photo/courte boucle 3 s horodatée et géovérifiée sur place (`stripImageMetadata` + preuve rayon `< 500 m`) postée en 1 tap par un membre LKDV avec tag météo (*Glassy / Poudreuse / Sec*). | `0 €` (Interne LKDV) | Fonctionne sur **100 % des spots secrets ou sauvages de la planète** dépourvus d'électricité/webcam fixe, récompensé en XP éclaireur. |

---

## 3. Atmosphère, Vent, Air, Sol & Aérologie 3D (`0 €` Mondial)

### 3.1 Météo Haute Résolution & Niveaux de Pression — Open-Meteo Forecast API
- **Endpoint** : `https://api.open-meteo.com/v1/forecast` (fusion automatique `best_match` : AROME 1,3 km France, ICON-D2 2 km Europe centrale, HRRR 3 km USA, ECMWF IFS 9 km Monde).
- **Variables clés par métier** :
  - **Course / Cani-sports / Chaleur** : `temperature_2m`, `apparent_temperature`, `relative_humidity_2m`, `dew_point_2m`, `wind_speed_10m`, `wind_gusts_10m`, `uv_index`, `direct_radiation` → calcul local exact du **WBGT (Wet-Bulb Globe Temperature)** (formule Liljegren / Bernard) pour l'alerte coup de chaleur humain & coussinets/hyperthermie chien !
  - **Parapente / Planeur / Mer de nuages** : niveaux de pression `1000hPa`, `925hPa`, `850hPa`, `700hPa`, `500hPa` (`temperature_{p}hPa`, `dew_point_{p}hPa`, `wind_speed_{p}hPa`, `wind_direction_{p}hPa`, `geopotential_height_{p}hPa`, `cape`, `lifted_index`, `boundary_layer_height`) → tracé d'émagramme local, plafond thermique Cumulus, cisaillement et détection d'inversion thermique (mer de nuages en photo paysage !).
  - **Astrophoto / Montagne** : `cloud_cover_low` (0–3 km), `cloud_cover_mid` (3–8 km), `cloud_cover_high` (>8 km, voiles de cirrus), `visibility`, `freezing_level_height` (isotherme 0°C).
  - **Mycologie / Escalade (séchage rocher) / VTT (boue)** : `precipitation` avec `&past_days=14`, `evapotranspiration` (`et0_fao_evapotranspiration`), `soil_temperature_0_to_7cm`, `soil_moisture_0_to_7cm`, `soil_moisture_7_to_28cm`.

### 3.2 Qualité de l'Air & Pollens — Open-Meteo Air Quality API (CAMS Copernicus)
- **Endpoint** : `https://air-quality-api.open-meteo.com/v1/air-quality`
- **Variables** : `european_aqi`, `us_aqi`, `pm2_5`, `pm10`, `ozone`, `nitrogen_dioxide`, `dust` (sable Sahara), `alder_pollen`, `birch_pollen`, `grass_pollen`, `ragweed_pollen`.

### 3.3 Radar Pluie 15 min & Impacts de Foudre Temps Réel
- **Radar Précipitations Mondial** : **RainViewer Public API** (`https://api.rainviewer.com/public/weather-maps.json`, tuiles PNG radar passées + nowcast 30 min gratuites sans clé) + `minutely_15=precipitation` sur Open-Meteo (HRRR/ICON-D2/AROME).
- **Foudre** : `cape` + code WMO `95/96/99` + réseau communautaire **Blitzortung** (alerte immédiate Via Ferrata, crêtes, voile, golf/plage).

### 3.4 Balises Vent Temps Réel (Vol Libre, Kite, Voile, Montagne)
- **France (>600 balises sommets/décos)** : **FFVL Open Data** (`https://data.ffvl.fr/json/balises.json` + `https://data.ffvl.fr/json/relevesmeteo.json`, Licence Ouverte `data.gouv.fr`, rafraîchissement 5 min).
- **Réseau OpenWindMap / Pioupiou / WindBird** : `https://api.pioupiou.fr/v1/live/all` (Community License avec attribution obligatoire OpenWindMap).
- **Bouées & Stations Côtières Mondiales** : METAR aéroports côtiers (`aviationweather.gov/api/data/metar`, domaine public NOAA sans clé !) + bouées NDBC.

---

## 4. Hydrologie, Eau Vive, Canyoning & Qualité des Eaux de Baignade (`0 €`)

### 4.1 Débits des Rivières & Crues Éclair
- **France (Temps Réel 5–15 min)** : **Hub'Eau Hydrométrie API v2** (`https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr? grandeur_hydro=Q&...` et `H`, Licence Ouverte Etalab sans clé !) + **Vigicrues** flux JSON ouvert. Donne le débit exact en $\text{m}^3/\text{s}$ et la hauteur en mm.
- **États-Unis (>10 000 jauges temps réel)** : **USGS Water Services API** (`https://waterservices.usgs.gov/nwis/iv/?format=json&parameterCd=00060,00065`, domaine public US sans clé).
- **Suisse / Alpes** : **OFEV / BAFU Hydrodaten** (`existenz.ch` / Open Data Swiss) ; **Canada** : MSC GeoMet Hydrometric ; **UK** : Environment Agency Flood Monitoring API.
- **Fallback Mondial Universel (100 % de la planète)** : **Open-Meteo Flood API (Copernicus GloFAS v4)** (`https://flood-api.open-meteo.com/v1/flood?latitude=...&longitude=...&daily=river_discharge,river_discharge_mean,river_discharge_max&past_days=30&forecast_days=30`) — compare le débit du jour aux percentiles saisonniers pour détecter une rivière à sec ou en crue partout dans le monde !
- **Canyoning & Barrages** : Aucun open-data mondial n'expose 100 % des lâchers automatiques de micro-centrales hydroélectriques en temps réel → **Règle vitale LKDV** : détecter dans OSM toute présence amont de `waterway=dam|weir` ou `power=plant|generator` (`generator:source=hydro`) dans le bassin versant et afficher systématiquement la bannière rouge + numéro d'appel du barrage local (EDF Info Eau en France / panneaux réglementaires).

### 4.2 Qualité Bactériologique des Eaux de Baignade
- **Europe (UE + Suisse + UK + Albanie, >22 000 sites mer/lacs/rivières)** : **EEA Bathing Water Quality** (`https://water.discomap.eea.europa.eu/arcgis/rest/services/BathingWater/BathingWater_Dyna_WM/MapServer` + tables `WISE_BWD` CC BY 4.0 : *Excellent / Good / Sufficient / Poor*).
- **Royaume-Uni (alertes rejets quotidiens)** : Environment Agency Bathing Water API (Open Government Licence).
- **USA (plages)** : EPA BEACON / Water Quality Portal (domaine public).

---

## 5. Relief 3D, Pentes Avalanche, Ensoleillement Parois & Espace Aérien (`0 €`)

### 5.1 Calculs Géométriques Locaux depuis AWS Terrarium DEM (`0 €`, 100 % Offline)
À partir des tuiles `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png` déjà intégrées dans LKDV (`R*256 + G + B/256 - 32768`), LKDV calcule côté client (WebGL shader / WebWorker / WASM) :
1. **Calque Pentes Avalanche (`30°–35°` jaune, `35°–40°` orange, `40°–45°` rouge, `>45°` violet)** via gradient de Horn (3×3) — équivalent exact du calque payant Fatmap/Whympr/Iphigénie à `0 €` !
2. **Orientation (Aspect N/NE/E/SE/S/SW/W/NW)** de chaque versant ou falaise d'escalade.
3. **Raycasting d'Ombre Topographique Horaire (Sun/Shade Map)** : croise la position solaire exacte (azimut/élévation SunCalc) avec le MNT environnant sur un rayon de 15 km pour prédire **à quelle minute exacte une falaise d'escalade, un spot bivouac ou une plage passe à l'ombre ou au soleil**, ou si le soleil se lève derrière tel pic (photo paysage) !

### 5.2 Bulletins d'Estimation du Risque d'Avalanche (BERA / EAWS)
- **Europe / Alpes (Standard CAAMLv6 JSON ouvert)** : **EAWS / ALBINA** (`avalanche.report`, `slf.ch` Suisse, `varsom.no` RegObs API ouverte Norvège, `lawinen.at`) + contours officiels des micro-régions sur GitLab `eaws/eaws-regions` (licence ouverte).
- **France (Alpes, Pyrénées, Corse)** : **Météo-France Données Publiques BRA** (`portail-api.meteofrance.fr` API gratuite + archives `data.gouv.fr` Licence Ouverte).
- **Amérique du Nord** : **Avalanche.org Public API** (USA) & **Avalanche Canada API** (flux publics par massif).

### 5.3 Espace Aérien (Parapente, Planeur, Drone FPV) — Vigilance Licence !
- **Attention licence OpenAIP** : L'API OpenAIP (`api.core.openaip.net`) est sous licence **CC BY-NC 4.0** (non-commerciale par défaut).
- **Sources 100 % Open-Data Commercial-Friendly (`0 €`) prioritaires pour LKDV** :
  - **France** : **SIA (Service de l'Information Aéronautique)** datasets XML/AIXM sur `data.gouv.fr` + **DGAC / Géoportail Zones de restrictions UAS (drones de loisir)** en WMS/WMTS ouvert Etalab !
  - **USA** : **FAA Open Data (ArcGIS GeoJSON : UAS Facility Maps, Special Use Airspace, Class B/C/D/E)** — domaine public.
  - **Trafic temps réel** : **OpenSky Network** / **adsb.lol** (open-data ODbL sans restriction commerciale sur `adsb.lol` !) + obstacles câbles/lignes HT dans OSM (`power=line|minor_line`, `aerialway=*`, `man_made=mast`).

---

## 6. Ciel Nocturne, Aurores, Incendies & Biodiversité (`0 €`)

- **Pollution Lumineuse (Échelle de Bortle 1–9)** : **NASA GIBS WMTS Black Marble / VIIRS Nighttime Lights** (`https://gibs.earthdata.nasa.gov/wmts/`, sans clé, domaine public NASA) + grille compressée **World Atlas of Artificial Night Sky Brightness (Falchi et al., CC BY)**.
- **Aurores Boréales & Tempêtes Géomagnétiques (Impact GPS Drone !)** : **NOAA SWPC JSON** (`https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json`, `planetary_k_index_1m.json`, et grille **OVATION Aurora 30-min forecast** `ovation_aurora_latest.json` — domaine public US sans clé !).
- **Éphémérides Astronomiques Offline** : Calcul local pur JS/TS (algorithmes Jean Meeus : phases et illumination % Lune, lever/coucher Lune, élévation du bulbe galactique de la Voie Lactée, crépuscule civil/nautique/astronomique `-18°`).
- **Feux de Forêt & Risque Incendie** : **NASA FIRMS / EONET** (points chauds satellites VIIRS/MODIS) + **Copernicus EFFIS (Fire Weather Index FWI)** WMS ouvert + Météo des Forêts (France).
- **Faune, Flore, Champignons & Sensibilité Écologique** : **iNaturalist API v1** + **GBIF API v1/v2** (2,5 Md+ occurrences, tuiles densité gratuites) + **Xeno-canto** (chants d'oiseaux) + **WDPA / INPN / Natura 2000** (`boundary=national_park|protected_area` dans OSM + WFS INPN `data.gouv.fr` pour les réserves interdites aux chiens, au bivouac, au drone ou à la chasse sous-marine !).
