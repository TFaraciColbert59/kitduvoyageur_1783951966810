/**
 * Mot de passe déjà fuité ? — API « Pwned Passwords » de Have I Been Pwned, par k-anonymat.
 *
 * La protection équivalente de Supabase Auth n'existe que sur un plan payant (budget LKDV : 0 €),
 * on la fait donc nous-mêmes. Seuls les 5 premiers caractères hexadécimaux du SHA-1 du mot de
 * passe quittent l'appareil ; la comparaison du suffixe se fait localement. L'en-tête
 * `Add-Padding` fait renvoyer une réponse de taille constante (pas de fuite par la taille).
 * Doc : https://haveibeenpwned.com/API/v3#PwnedPasswords (gratuit, sans clé).
 *
 * Fail-open volontaire : si le service est injoignable ou lent, on renvoie `null` et le
 * parcours continue (on ne bloque pas une inscription pour une panne tierce).
 */

const RANGE_URL = 'https://api.pwnedpasswords.com/range/';
const TIMEOUT_MS = 3000;

async function sha1Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

/** Nombre d'apparitions du suffixe dans une réponse « range » (lignes `SUFFIXE:COMPTE`). */
export function countInRange(body: string, suffix: string): number {
  for (const line of body.split('\n')) {
    const [candidate, count] = line.trim().split(':');
    if (candidate === suffix) return Number.parseInt(count ?? '0', 10) || 0;
  }
  return 0;
}

/**
 * `true` : mot de passe présent dans une fuite connue (à refuser).
 * `false` : absent. `null` : vérification impossible (réseau, délai, réponse inattendue).
 */
export async function isPasswordPwned(
  password: string,
  fetchImpl: typeof fetch = fetch
): Promise<boolean | null> {
  if (!password) return null;
  try {
    const hash = await sha1Hex(password);
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetchImpl(`${RANGE_URL}${prefix}`, {
        headers: { 'Add-Padding': 'true' },
        signal: controller.signal,
        cache: 'no-store',
      });
      if (!res.ok) return null;
      return countInRange(await res.text(), suffix) > 0;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}
