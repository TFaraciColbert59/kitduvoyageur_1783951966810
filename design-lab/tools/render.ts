/**
 * Outil de développement (hors app, hors build) : rend une vue aérienne réelle (orthophoto IGN / Sentinel-2 + relief 3D)
 * pour produire les vignettes et fonds d'ambiance « photo » de la maquette. Piloté par scripts/render-imagery.mjs.
 * Paramètres : ?c=lon,lat&z=&p=&b= — signale window.__ready quand toutes les tuiles sont chargées.
 */
import * as maplibregl from 'maplibre-gl';
import { ONLINE_STYLE } from '../src/map/LabMap';
const q = new URLSearchParams(location.search);
const [lon, lat] = (q.get('c') ?? '6.76,45.39').split(',').map(Number);
const map = new maplibregl.Map({ container: 'm', style: ONLINE_STYLE, center: [lon, lat], zoom: Number(q.get('z') ?? 13), pitch: Number(q.get('p') ?? 60), bearing: Number(q.get('b') ?? 0), maxPitch: 85, attributionControl: false, interactive: false, canvasContextAttributes: { preserveDrawingBuffer: true } } as any);
map.on('idle', () => { (window as any).__ready = true; });
