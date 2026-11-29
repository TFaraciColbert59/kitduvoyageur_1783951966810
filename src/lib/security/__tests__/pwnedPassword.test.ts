import { describe, expect, it, vi } from 'vitest';
import { countInRange, isPasswordPwned } from '../pwnedPassword';

// SHA-1("password") = 5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8
const PREFIX = '5BAA6';
const SUFFIX = '1E4C9B93F3F0682250B6CF8331B7EE68FD8';

const reply = (body: string, ok = true) =>
  vi.fn(async () => ({ ok, text: async () => body }) as unknown as Response);

describe('mot de passe fuité (HIBP, k-anonymat)', () => {
  it('n’envoie que les 5 premiers caractères du hash, avec le rembourrage', async () => {
    const fetchImpl = reply(`${SUFFIX}:3861493\r\n`);
    await isPasswordPwned('password', fetchImpl as unknown as typeof fetch);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`https://api.pwnedpasswords.com/range/${PREFIX}`);
    expect(url).not.toContain(SUFFIX);
    expect((init.headers as Record<string, string>)['Add-Padding']).toBe('true');
  });

  it('suffixe présent → fuité', async () => {
    const fetchImpl = reply(`0000000000000000000000000000000000A:0\r\n${SUFFIX}:3861493\r\n`);
    expect(await isPasswordPwned('password', fetchImpl as unknown as typeof fetch)).toBe(true);
  });

  it('suffixe absent, ou seulement en ligne de rembourrage (compte 0) → pas fuité', async () => {
    expect(await isPasswordPwned('password', reply('ABCDEF:2\r\n') as unknown as typeof fetch)).toBe(false);
    expect(await isPasswordPwned('password', reply(`${SUFFIX}:0\r\n`) as unknown as typeof fetch)).toBe(false);
  });

  it('service en panne ou réseau coupé → null (on ne bloque pas)', async () => {
    expect(await isPasswordPwned('password', reply('', false) as unknown as typeof fetch)).toBeNull();
    const boom = vi.fn(async () => {
      throw new TypeError('network');
    });
    expect(await isPasswordPwned('password', boom as unknown as typeof fetch)).toBeNull();
  });

  it('countInRange lit le compte de la bonne ligne', () => {
    expect(countInRange('AAA:1\nBBB:42\n', 'BBB')).toBe(42);
    expect(countInRange('AAA:1\n', 'BBB')).toBe(0);
  });
});
