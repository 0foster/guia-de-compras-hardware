import { describe, it, expect } from 'vitest';
import { buildCatalog } from './catalog';
import { getAllGpus, getAffiliateLinks } from './gpu';

const catalog = buildCatalog();

describe('buildCatalog', () => {
  it('includes every GPU in catalog order', () => {
    expect(catalog.gpus.map((g) => g.slug)).toEqual(getAllGpus().map((g) => g.slug));
  });

  it('carries the official specs and average FPS of each GPU', () => {
    const gpu = catalog.gpus.find((g) => g.slug === 'rtx-5070-ti')!;
    expect(gpu).toMatchObject({ vram: 16, tdp: 300, recommendedPsu: 750, shaderUnits: 8960, brand: 'NVIDIA', generation: 'current' });
    expect(gpu.fps).toEqual({ '1080p': 171.5, '1440p': 133.1, '4K': 79.5 });
    expect(gpu.targetResolution[0]).toBe('1440p');
  });

  it('has per-game FPS for all 24 games on every GPU (except games it crashed in)', () => {
    for (const gpu of catalog.gpus) {
      const crashed = gpu.slug.startsWith('rx-9060-xt');
      expect(Object.keys(gpu.gameFps), gpu.slug).toHaveLength(crashed ? 23 : 24);
      if (crashed) expect(gpu.gameFps).not.toHaveProperty('the-last-of-us-pt-1');
    }
    expect(catalog.gpus.find((g) => g.slug === 'rtx-5070')!.gameFps['counter-strike-2']).toEqual({
      '1080p': 428.0,
      '1440p': 298.8,
      '4K': 157.8,
    });
  });

  it('flags whether each GPU has a buy link', () => {
    for (const gpu of catalog.gpus) {
      const links = getAffiliateLinks(gpu.slug);
      expect(gpu.hasBuyLink).toBe(Boolean(links?.amazon || links?.mercadoLivre));
    }
    expect(catalog.gpus.find((g) => g.slug === 'rtx-5090')!.hasBuyLink).toBe(false);
    expect(catalog.gpus.find((g) => g.slug === 'rtx-5070')!.hasBuyLink).toBe(true);
  });

  it('carries the buy links (never prices)', () => {
    const gpu = catalog.gpus.find((g) => g.slug === 'rtx-5070')!;
    expect(gpu.buyLinks.amazon?.url).toMatch(/^https:\/\//);
    expect(gpu.buyLinks.amazon).not.toHaveProperty('displayPrice');
    expect(catalog.gpus.find((g) => g.slug === 'rtx-5090')!.buyLinks).toEqual({});
  });

  it('lists games (without FPS) and categories', () => {
    expect(catalog.games).toHaveLength(24);
    expect(catalog.games[0]).not.toHaveProperty('fps');
    expect(catalog.categories.map((c) => c.slug)).toEqual(['tiro', 'rpg', 'acao-aventura', 'terror', 'corrida']);
  });

  it('is small enough to embed in the page as JSON', () => {
    // 31 placas × 24 jogos × 3 resoluções; comprimido pelo servidor fica bem menor.
    const size = JSON.stringify(catalog).length;
    expect(size).toBeLessThan(80_000);
  });

  it('has the three brands and both generations', () => {
    expect(new Set(catalog.gpus.map((g) => g.brand))).toEqual(new Set(['NVIDIA', 'AMD', 'Intel']));
    expect(catalog.gpus.filter((g) => g.generation === 'current')).toHaveLength(13);
    expect(catalog.gpus.filter((g) => g.generation === 'previous')).toHaveLength(18);
  });

  it('a GPU that crashed in a game averages only the games it ran', () => {
    const rx = catalog.gpus.find((g) => g.slug === 'rx-9060-xt-8gb')!;
    const values = Object.values(rx.gameFps).map((f) => f['1080p']);
    expect(rx.fps['1080p']).toBe(Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10);
    expect(rx.fps['1080p']).toBe(95.2);
  });
});
