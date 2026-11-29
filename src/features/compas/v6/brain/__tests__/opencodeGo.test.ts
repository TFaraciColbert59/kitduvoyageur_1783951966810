import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  OPENCODE_GO_PUBLIC_MODEL,
  OPENCODE_GO_ZDR_MODEL,
  opencodeGoProvider,
  sanitizePromptForContributor,
  selectOpenCodeGoModel,
} from '@/lib/ai/providers/opencodeGo';
import { parseReplanRulesDeterministic } from '../copilotSkills';

describe('OpenCode Go provider — sécurité dataClass, ZDR & repli gracieux', () => {
  const prevKey = process.env.OPENCODE_GO_API_KEY;

  afterEach(() => {
    if (prevKey === undefined) delete process.env.OPENCODE_GO_API_KEY;
    else process.env.OPENCODE_GO_API_KEY = prevKey;
  });

  it('se désactive proprement si OPENCODE_GO_API_KEY est absente', () => {
    delete process.env.OPENCODE_GO_API_KEY;
    expect(opencodeGoProvider.isAvailable()).toBe(false);
  });

  it('route strictement par dataClass : muse-spark-1.3-contributor uniquement sur public, glm-5.3-flash ZDR sur personal/health', () => {
    expect(selectOpenCodeGoModel('public')).toBe(OPENCODE_GO_PUBLIC_MODEL);
    expect(selectOpenCodeGoModel('personal')).toBe(OPENCODE_GO_ZDR_MODEL);
    expect(selectOpenCodeGoModel('health')).toBe(OPENCODE_GO_ZDR_MODEL);
    expect(selectOpenCodeGoModel(undefined)).toBe(OPENCODE_GO_ZDR_MODEL);
    expect(selectOpenCodeGoModel('personal')).not.toBe('muse-spark-1.3-contributor');
  });

  it('sanitise emails, téléphones et coordonnées GPS haute précision en défense en profondeur', () => {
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

  it('traduit une consigne libre en patch de contraintes déterministe (repli 0 €)', () => {
    const patch = parseReplanRulesDeterministic(
      'J3 est trop dur, baisse le budget de 150 € et passe en refuge'
    );
    expect(patch.targetDay).toBe(3);
    expect(patch.scaleEffortFactor).toBeLessThan(1);
    expect(patch.budgetDeltaEur).toBe(-150);
    expect(patch.nightsOverride).toBe('refuge');
    expect(patch.paceOverride).toBe('tranquille');
  });
});
