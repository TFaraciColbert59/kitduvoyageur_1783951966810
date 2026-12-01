import { NextRequest } from 'next/server';
import { verifySignedDocumentUrl } from '@/features/affiliation/engine/affiliateEngine';
import { fail } from '@/lib/api/respond';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/documents/secure
 *
 * Vérifie la signature HMAC et l'expiration d'une URL de document sensible.
 * Fail-closed : toute URL malformée, expirée, altérée ou sans secret
 * configuré est rejetée en 403 avant tout accès stockage.
 */
export async function GET(request: NextRequest) {
  const verification = verifySignedDocumentUrl(request.url);
  if (!verification.isValid || !verification.filePath) {
    return fail('forbidden', verification.error ?? 'INVALID_SIGNATURE');
  }

  const filePath = verification.filePath.trim();
  if (!filePath || filePath.includes('..') || filePath.includes('\0') || filePath.startsWith('/')) {
    return fail('bad_request', 'Chemin de document invalide.');
  }

  return fail('not_found', 'Document sécurisé introuvable.');
}
