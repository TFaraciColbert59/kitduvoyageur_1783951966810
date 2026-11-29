import type { CompasActivity } from '../../engine/compasModel';
import type {
  GroundTruthBundle,
  OfflineFieldPack,
  UserLearningState,
  VerifiedMultiDayPlan,
} from './types';

const IDB_DB_NAME = 'lkdv_compas_offline_v1';
const IDB_STORE_NAME = 'field_packs';

/** Construit un Pack Terrain Offline compact (< 2 Mo) avant départ sans réseau. */
export function buildOfflineFieldPack(params: {
  tripId: string;
  destination: string;
  activity: CompasActivity;
  plan: VerifiedMultiDayPlan;
  groundTruth: GroundTruthBundle;
  learningState: UserLearningState;
}): OfflineFieldPack {
  return {
    schemaVersion: 1,
    tripId: params.tripId,
    generatedAtIso: new Date().toISOString(),
    destination: params.destination,
    activity: params.activity,
    days: params.plan.days.map((d) => d.state),
    refuges: params.groundTruth.refuges,
    waterPoints: params.groundTruth.waterPoints,
    escapeAnchors: params.groundTruth.escapeAnchors,
    weatherByDay: params.groundTruth.weatherByDay,
    learningState: {
      paceUpFactor: params.learningState.paceUpFactor,
      paceDownFactor: params.learningState.paceDownFactor,
      packSensitivity: params.learningState.packSensitivity,
    },
  };
}

/** Sérialise un pack offline en JSON compact (ex. export / debug / stockage). */
export function serializeOfflineFieldPack(pack: OfflineFieldPack): string {
  return JSON.stringify(pack);
}

/** Désérialise et valide la version de schéma d'un pack offline. */
export function deserializeOfflineFieldPack(raw: string): OfflineFieldPack | null {
  try {
    const parsed = JSON.parse(raw) as Partial<OfflineFieldPack>;
    if (parsed.schemaVersion !== 1 || !parsed.tripId || !Array.isArray(parsed.days)) {
      return null;
    }
    return parsed as OfflineFieldPack;
  } catch {
    return null;
  }
}

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(IDB_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
        db.createObjectStore(IDB_STORE_NAME, { keyPath: 'tripId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

/** Sauvegarde un Pack Terrain Offline dans IndexedDB (client-only, 0 €). */
export async function saveOfflineFieldPack(pack: OfflineFieldPack): Promise<boolean> {
  const db = await openOfflineDb();
  if (!db) return false;
  return new Promise((resolve) => {
    const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
    tx.objectStore(IDB_STORE_NAME).put(pack);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

/** Lit un Pack Terrain Offline depuis IndexedDB en mode avion. */
export async function loadOfflineFieldPack(tripId: string): Promise<OfflineFieldPack | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(IDB_STORE_NAME, 'readonly');
    const req = tx.objectStore(IDB_STORE_NAME).get(tripId);
    req.onsuccess = () => resolve((req.result as OfflineFieldPack | undefined) ?? null);
    req.onerror = () => resolve(null);
  });
}
