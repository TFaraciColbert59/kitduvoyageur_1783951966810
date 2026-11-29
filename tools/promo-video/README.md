# Film LKDV — motion design ~86 s · 9:16 · 60 fps · 100 % code

Vidéo 1080×1920 qui présente **toute l'app** (Explorer, Compas, Hub, Kit Studio, Communauté, Clubs & Sorties,
Carnets, Messages, Profil & Sécurité, Espace Pro) à partir de **vraies captures** de l'app (build de prod local,
compte démo « Alex Rivière »), sans aucun asset externe ni sample audio.

| Fichier | Rôle |
| :--- | :--- |
| `shots.mjs` | Spec des plans : route, attente, interactions réelles (tap, saisie, glisser tactile CDP), séquences (survol carte globe → Mont-Blanc via les **scènes Explorer** `?scene=`, rotation réelle du sac Kit Studio). |
| `capture.mjs` | Playwright → PNG iPhone 430×932 @3x + `<plan>.rects.json` (rectangles DOM exacts, rayons inclus). |
| `session.mjs` | Session Supabase pour les routes protégées : compte démo (`LKDV_DEMO_ENV`=fichier `EMAIL=`/`PASSWORD=`, jamais commité) ou essai anonyme. |
| `crops.mjs` | Découpes nommées résolues depuis les rectangles DOM (texte/aria-label) → coins exacts, bornées au-dessus de la barre d'onglets (fondu si tronquées). |
| `rects.mjs` | Outil d'exploration des rectangles d'une capture (pour écrire de nouvelles découpes). |
| `index.html` | Composition : 13 chapitres sur une grille 110 BPM, caméra 3D par chapitre + impulsions à chaque plan, flou de mouvement SVG, slates, légendes explicites, callouts, flipbooks, micro-animations. Chaque événement déclare son cue sonore (`window.CUES`). |
| `render.mjs` | `cues` (export des cues), `stills` (contrôle), `video k/n` (rendu par segments en parallèle). |
| `audio.py` | Musique + SFX synthétisés (numpy/scipy) à partir des cues : kick, hats, clap, basse sidechainée, pad, arpèges, ticks, pops, whips, clavier, cœurs, pings, riser, impact… |
| `prep.py` / `build.sh` | Préparation du dossier de build puis pipeline complet → `out/lkdv-film-9x16.mp4`. |

## Refaire le film
```bash
FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=8192" npx next build && npx next start -p 4000 -H 127.0.0.1
LKDV_DEMO_ENV=/chemin/demo.env node tools/promo-video/session.mjs /tmp/session.json
LKDV_SESSION=/tmp/session.json node tools/promo-video/capture.mjs /tmp/shots        # (ou un filtre regex en 2e argument)
pip install numpy scipy pillow
SHOTS=/tmp/shots JOBS=3 tools/promo-video/build.sh
```
Le build de **production** est nécessaire : en `next dev`, la recompilation à la volée des routes API relance
`/explorer` en boucle et la carte 3D ne s'affiche jamais. Les captures WebGL (survol, orbite, sac 3D) sont lentes
en rendu logiciel : les lancer en séquentiel.
