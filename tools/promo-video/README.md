# Pub LKDV — motion design 20 s · 9:16 · 100 % code

Vidéo 1080×1920 @60 fps générée entièrement par code à partir de **vraies captures de l'app** (serveur local + données Supabase réelles).

| Fichier | Rôle |
| :--- | :--- |
| `timeline.json` | **Source unique du rythme** : 120 BPM, 8 scènes, 71 cues (`t` + `sfx`). La vidéo ET l'audio lisent ce fichier → chaque tick tombe à l'échantillon près sur son événement visuel. |
| `capture.mjs` | Playwright → captures iPhone 430×932 @3x des écrans réels (bannière cookies et coach masqués). |
| `session.mjs` | Ouvre une session « essai sans compte » (connexion anonyme Supabase, déjà activée côté projet) pour les routes protégées. |
| `index.html` | Composition motion design : `renderFrame(t)` pure et déterministe (découpes d'UI réelles, téléphone, topo SVG procédurale, compteurs, confettis, iris, logo). |
| `render.mjs` | Rend chaque frame (Chromium headless) et streame en MJPEG vers ffmpeg/x264. Mode `stills` pour le contrôle visuel. |
| `audio.py` | Musique + SFX 100 % synthétisés (numpy/scipy) : kick, hats, clap, basse sidechainée, pad, arpège, ticks, pops, slams, whooshes, tap, compteurs, riser, impact. |
| `build.sh` | Pipeline complet → `out/lkdv-pub-9x16.mp4`. |

## Refaire la vidéo
```bash
npm run dev                                   # serveur sur :4000 (.env.local avec URL + clé anon Supabase)
node tools/promo-video/session.mjs /tmp/session.json
LKDV_SESSION=/tmp/session.json node tools/promo-video/capture.mjs /tmp/shots 3 \
  communaute=/communaute=14000 cordee=/clubs/cordee-des-alpes=14000 club_map=/clubs/photo-nature=16000 \
  tmb=/carnets/749e9e8c-9540-5a73-8b6c-6ab07264f62f=14000 islande=/carnets/9ba890ca-e071-5ab8-8624-6bd8a471a6c1=14000 \
  ferrata=/carnets/489aee92-659d-57aa-967d-9ac6fb650e49=12000 sortie=/sorties/1246b99a-58ab-4a3e-8d67-199d4b987caf=14000
pip install scipy numpy
SHOTS=/tmp/shots tools/promo-video/build.sh
```
Les découpes (`crop(...)` dans `index.html`) sont en coordonnées source @3x : si l'UI change, recapturer puis ajuster ces rectangles.

## Storyboard (grille 120 BPM)
0–1,5 s accroche « Prépare. Explore. Partage. » sur topo qui se dessine · 1,5 Communauté (stories qui jaillissent, like) · 3,5 Carte topo 3D (tracé + pins + altitude 4 807 m) · 6 Clubs (compteurs 708,8 km / 500 / 18, post qui sort de l'écran) · 8,5 Sorties (tap « S'inscrire » → Inscrit, 11/14, confettis) · 11 Carnets (jours J1–J5, cartes de jour) · 14 montage stroboscopique 8 cuts · 16,5 impact logo + « Le Kit du Voyageur ».
