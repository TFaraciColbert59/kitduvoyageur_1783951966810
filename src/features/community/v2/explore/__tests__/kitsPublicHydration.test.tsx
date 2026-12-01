// @vitest-environment jsdom
import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KitRectangularPreviewV2 } from '../../create/forms/KitRectangularPreviewV2';

const KIT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const mockService = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@/lib/api/serviceClient', () => ({
  createServiceClient: () => mockService,
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => mockService,
}));

import { GET } from '@/app/api/kits/public/route';

afterEach(() => {
  cleanup();
  mockService.from.mockReset();
});

describe('GET /api/kits/public & KitRectangularPreviewV2 fallback', () => {
  it('retourne les items et poids des kits publics uniquement, sans exposer de champs utilisateur', async () => {
    mockService.from.mockImplementation((table: string) => {
      const chain: Record<string, unknown> = {
        select: () => chain,
        in: () => chain,
        eq: () => chain,
        limit: async () => ({
          data:
            table === 'materiel_kit_items'
              ? [
                  {
                    id: 'i1',
                    kit_id: KIT_ID,
                    name: 'Tente UL',
                    category: 'Abri',
                    weight_g: 950,
                    quantity: 1,
                    is_checked: true,
                  },
                ]
              : [],
          error: null,
        }),
        then: (resolve: (v: unknown) => unknown) =>
          Promise.resolve({
            data:
              table === 'materiel_kits'
                ? [
                    {
                      id: KIT_ID,
                      name: 'Kit Bivouac Ultralight 3 Saisons',
                      season: '3 saisons',
                      total_weight_g: 5400,
                      is_public: true,
                      is_trashed: false,
                    },
                  ]
                : [],
            error: null,
          }).then(resolve),
      };
      return chain;
    });

    const req = new NextRequest(`http://localhost/api/kits/public?ids=${KIT_ID},invalid-id`);
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.kits).toHaveLength(1);
    expect(body.kits[0]).toMatchObject({
      id: KIT_ID,
      name: 'Kit Bivouac Ultralight 3 Saisons',
      total_weight_g: 950,
    });
    expect(body.kits[0].items).toHaveLength(1);
    expect(body.kits[0].user_id).toBeUndefined();
  });

  it('affiche le poids et le nombre d’objets de repli sur KitRectangularPreviewV2 quand items est vide', () => {
    render(
      <KitRectangularPreviewV2
        items={[]}
        values={{ name: 'Kit Bivouac Ultralight 3 Saisons', model: 'bivouac', season: 'ete', goal: 'ultralight' }}
        fallbackWeightG={5400}
        fallbackItemCount={12}
      />,
    );
    expect(screen.getByText('Kit Bivouac Ultralight 3 Saisons')).toBeTruthy();
    expect(screen.getByText('5,40')).toBeTruthy();
    expect(screen.getByText(/Poids total · 5,4 kg/)).toBeTruthy();
    expect(screen.getByText((_, el) => el?.tagName === 'SMALL' && /12\s*objets/.test(el.textContent ?? ''))).toBeTruthy();
  });
});
