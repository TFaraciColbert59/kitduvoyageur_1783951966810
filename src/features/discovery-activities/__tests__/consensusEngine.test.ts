import { describe, expect, it } from 'vitest';
import {
  buildActivityColumnPatch,
  computeActivityTrustStatus,
  evaluateRevisionConsensus,
  sanitizeWebsiteUrl,
  shouldApplyRevisionImmediately,
} from '../consensusEngine';

describe('Discovery Activities Wiki × Reddit Consensus Engine', () => {
  it('applies immediately for creator, empty field, or new activity — requires vote on verified fields', () => {
    expect(
      shouldApplyRevisionImmediately({
        isCreator: true,
        oldValue: '12 €',
        activityTrustStatus: 'verifie_communaute',
        fieldName: 'price_label',
      })
    ).toBe(true);

    expect(
      shouldApplyRevisionImmediately({
        isCreator: false,
        oldValue: '',
        activityTrustStatus: 'verifie_communaute',
        fieldName: 'website_url',
      })
    ).toBe(true);

    expect(
      shouldApplyRevisionImmediately({
        isCreator: false,
        oldValue: 'Gratuit',
        activityTrustStatus: 'verifie_communaute',
        fieldName: 'price_label',
      })
    ).toBe(false);
  });

  it('auto-applies proposed revisions at score >= +2 and reverts applied revisions at score <= -2', () => {
    expect(evaluateRevisionConsensus({ currentStatus: 'proposed', score: 1 })).toEqual({
      nextStatus: 'proposed',
      shouldApplyField: false,
      shouldRevertField: false,
    });
    expect(evaluateRevisionConsensus({ currentStatus: 'proposed', score: 2 })).toEqual({
      nextStatus: 'applied',
      shouldApplyField: true,
      shouldRevertField: false,
    });
    expect(evaluateRevisionConsensus({ currentStatus: 'applied', score: -2 })).toEqual({
      nextStatus: 'reverted',
      shouldApplyField: false,
      shouldRevertField: true,
    });
  });

  it('computes community verification & contested trust statuses from Reddit score', () => {
    expect(
      computeActivityTrustStatus({ currentStatus: 'nouveau', score: 3, appliedRevisionsCount: 1 })
    ).toBe('verifie_communaute');
    expect(
      computeActivityTrustStatus({ currentStatus: 'verifie_communaute', score: -3, appliedRevisionsCount: 2 })
    ).toBe('conteste');
    expect(
      computeActivityTrustStatus({ currentStatus: 'ferme', score: 10, appliedRevisionsCount: 4 })
    ).toBe('ferme');
  });

  it('sanitizes website URLs and builds safe typed SQL column patches', () => {
    expect(sanitizeWebsiteUrl('south.is/reykjadalur')).toBe('https://south.is/reykjadalur');
    expect(sanitizeWebsiteUrl('javascript:alert(1)')).toBeNull();
    expect(buildActivityColumnPatch('price_eur', '14,50 €')).toEqual({ price_eur: 14.5 });
    expect(buildActivityColumnPatch('duration_min', '120 min')).toEqual({ duration_min: 120 });
    expect(buildActivityColumnPatch('website_url', 'bleau.info/cuvier')).toEqual({
      website_url: 'https://bleau.info/cuvier',
    });
  });
});
