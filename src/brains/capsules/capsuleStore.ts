import type { System0CapsuleRecord } from './naturalSelection';

export interface CapsuleStore {
  getByScopeKey(scopeKey: string): System0CapsuleRecord | null;
  upsert(capsule: System0CapsuleRecord): void;
  recordHit(scopeKey: string, estimatedTokensSaved: number, nowMs?: number): void;
  listAll(): System0CapsuleRecord[];
  deleteByScopeKey(scopeKey: string): boolean;
}

/**
 * Store mémoire isomorphe pour capsules Système 0 (serveur Edge, tests & miroir client).
 * Les capsules `deprecated` ne sont jamais servies sur `getByScopeKey`.
 */
export class InMemoryCapsuleStore implements CapsuleStore {
  private readonly byKey = new Map<string, System0CapsuleRecord>();

  getByScopeKey(scopeKey: string): System0CapsuleRecord | null {
    const rec = this.byKey.get(scopeKey);
    if (!rec || rec.trustTier === 'deprecated') return null;
    return rec;
  }

  upsert(capsule: System0CapsuleRecord): void {
    this.byKey.set(capsule.scopeKey, capsule);
  }

  recordHit(scopeKey: string, estimatedTokensSaved: number, nowMs = Date.now()): void {
    const rec = this.byKey.get(scopeKey);
    if (!rec) return;
    this.byKey.set(scopeKey, {
      ...rec,
      tokensSavedCount: rec.tokensSavedCount + Math.max(0, Math.round(estimatedTokensSaved)),
      lastUsedAtMs: nowMs,
    });
  }

  listAll(): System0CapsuleRecord[] {
    return [...this.byKey.values()];
  }

  deleteByScopeKey(scopeKey: string): boolean {
    return this.byKey.delete(scopeKey);
  }
}

export const sharedCapsuleStore = new InMemoryCapsuleStore();
