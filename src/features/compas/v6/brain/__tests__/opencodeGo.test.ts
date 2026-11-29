import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  OPENCODE_GO_DEFAULT_MODEL,
  opencodeGoProvider,
  sanitizePromptForContributor,
} from '@/lib/ai/providers/opencodeGo';

describe('OpenCode Go provider — sécurité, sanitisation & repli gracieux', () => {
  const prevKey = process.env.OPENCODE_GO_API_KEY;

  afterEach(() => {
    if (prevKey === undefined) delete process.env.OPENCODE_GO_API_KEY;
    else process.env.OPENCODE_GO_API_KEY = prevKey;
  });

  it('se désactive proprement si OPENCODE_GO_API_KEY est absente', () => {
    delete process.env.OPENCODE_GO_API_KEY;
    expect(opencodeGoProvider.isAvailable()).toBe(false);
    expect(OPENCODE_GO_DEFAULT_MODEL).toBe('opencode-go/muse-spark-1.3-contributor');
  });

  it('sanitise emails, téléphones et coordonnées GPS haute précision avant envoi Contributor', () => {
    const raw =
      'Contact alice.dupont@example.com ou +33 6 12 34 56 78 près de 45.123456, 6.987654.';
    const clean = sanitizePromptForContributor(raw);
    expect(clean).not.toContain('alice.dupont@example.com');
    expect(clean).not.toContain('12 34 56 78');
    expect(clean).not.toContain('45.123456');
    expect(clean).toContain('[email-redacted]');
    expect(clean).toContain('[phone-redacted]');
    expect(clean).toContain('[gps-rounded]');
  });
});
