import 'server-only';

/**
 * Pont sécurisé de résolution de la clé OpenCode Go côté serveur.
 *
 * Priorité :
 * 1. `process.env.OPENCODE_GO_API_KEY` (production, staging, CI, dev explicite).
 * 2. En développement local UNIQUEMENT (`NODE_ENV !== 'production'` et hors Vitest
 *    par défaut), lecture en lecture seule du store local `~/.local/share/opencode/opencode.db`
 *    via `process.getBuiltinModule('node:sqlite')` — zéro import statique `node:*` afin de
 *    préserver la compatibilité bundle Cloudflare Workers / Next.js.
 *
 * Sécurité :
 * - Ne logue JAMAIS la clé ni ne l'inclut dans une erreur.
 * - Cache mémoire 60 s pour éviter les lectures disque répétées.
 */

const MIN_KEY_LENGTH = 8;
const CACHE_TTL_MS = 60_000;

interface CachedDevKey {
  value: string | null;
  expiresAt: number;
}

interface SqliteStatementLike {
  get(...params: unknown[]): Record<string, unknown> | undefined;
}

interface SqliteDatabaseLike {
  prepare(sql: string): SqliteStatementLike;
  close(): void;
}

interface NodeSqliteModuleLike {
  DatabaseSync?: new (filename: string, options?: { readOnly?: boolean }) => SqliteDatabaseLike;
}

interface NodeOsModuleLike {
  homedir?: () => string;
}

interface NodeFsModuleLike {
  existsSync?: (p: string) => boolean;
}

interface NodePathModuleLike {
  join?: (...parts: string[]) => string;
}

type NodeProcessWithBuiltin = typeof process & {
  getBuiltinModule?: <T = unknown>(id: string) => T | undefined;
};

let devBridgeCache: CachedDevKey | null = null;

/** Réinitialise le cache mémoire (principalement utile dans les tests unitaires). */
export function resetOpenCodeKeyCache(): void {
  devBridgeCache = null;
}

function getBuiltin<T>(id: string): T | null {
  if (typeof process === 'undefined') return null;
  const proc = process as NodeProcessWithBuiltin;
  if (typeof proc.getBuiltinModule !== 'function') return null;
  try {
    return (proc.getBuiltinModule<T>(id) ?? null) as T | null;
  } catch {
    return null;
  }
}

function extractTokenFromStoredValue(rawValue: string): string | null {
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object') return null;

      const rawExpires = parsed.expires;
      if (typeof rawExpires === 'number' && Number.isFinite(rawExpires) && rawExpires > 0) {
        const expiresMs = rawExpires < 1e12 ? rawExpires * 1000 : rawExpires;
        if (expiresMs <= Date.now()) {
          return null;
        }
      }

      const candidates = [parsed.access, parsed.apiKey, parsed.key, parsed.token];
      for (const candidate of candidates) {
        if (typeof candidate === 'string') {
          const clean = candidate.trim();
          if (clean.length >= MIN_KEY_LENGTH) return clean;
        }
      }
      return null;
    } catch {
      return null;
    }
  }

  return trimmed.length >= MIN_KEY_LENGTH ? trimmed : null;
}

/**
 * Helper interne testable : lit le credential actif `opencode` dans une base SQLite
 * OpenCode locale en mode lecture seule. Ne jette jamais d'exception et ne logue rien.
 */
export function readLocalOpenCodeCredential(dbPath?: string): string | null {
  if (typeof process === 'undefined') return null;
  if (process.env.NODE_ENV === 'production') return null;

  const sqliteMod = getBuiltin<NodeSqliteModuleLike>('node:sqlite');
  const fsMod = getBuiltin<NodeFsModuleLike>('node:fs');
  if (!sqliteMod?.DatabaseSync || !fsMod?.existsSync) {
    return null;
  }

  let resolvedPath = dbPath?.trim();
  if (!resolvedPath) {
    const osMod = getBuiltin<NodeOsModuleLike>('node:os');
    const pathMod = getBuiltin<NodePathModuleLike>('node:path');
    if (!osMod?.homedir || !pathMod?.join) return null;
    resolvedPath = pathMod.join(osMod.homedir(), '.local', 'share', 'opencode', 'opencode.db');
  }

  if (!fsMod.existsSync(resolvedPath)) {
    return null;
  }

  let db: SqliteDatabaseLike | null = null;
  try {
    db = new sqliteMod.DatabaseSync(resolvedPath, { readOnly: true });
    const row = db
      .prepare(
        `SELECT value FROM credential
         WHERE integration_id IN ('opencode', 'opencode-go')
           AND (active = 1 OR active IS NULL)
         ORDER BY active DESC, time_updated DESC
         LIMIT 1`
      )
      .get();

    if (!row || typeof row.value !== 'string') {
      return null;
    }
    return extractTokenFromStoredValue(row.value);
  } catch {
    return null;
  } finally {
    try {
      db?.close();
    } catch {
      // Fermeture silencieuse : aucune fuite d'information.
    }
  }
}

/**
 * Résout la clé API OpenCode Go pour le runtime serveur courant.
 * - Utilise `OPENCODE_GO_API_KEY` si présente (>= 8 caractères).
 * - Sinon, uniquement en dev local hors Vitest, interroge le store local avec cache 60 s.
 */
export function resolveOpenCodeGoApiKey(): string | null {
  if (typeof process === 'undefined') return null;

  const envKey = process.env.OPENCODE_GO_API_KEY?.trim();
  if (envKey && envKey.length >= MIN_KEY_LENGTH) {
    return envKey;
  }

  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  if (process.env.VITEST === 'true' && process.env.OPENCODE_DEV_BRIDGE_TEST !== 'true') {
    return null;
  }

  const now = Date.now();
  if (devBridgeCache && devBridgeCache.expiresAt > now) {
    return devBridgeCache.value;
  }

  const localKey = readLocalOpenCodeCredential();
  devBridgeCache = {
    value: localKey,
    expiresAt: now + CACHE_TTL_MS,
  };
  return localKey;
}
