import { describe, it, expect } from 'vitest';
import referenceData from '../data/reference-gpus.json';
import { getAllGpus } from './gpu';
import { getGames, RESOLUTIONS } from './games';

const refs = referenceData.gpus;

describe('placas antigas de referência (só para o assistente)', () => {
  it('são as 9 placas antigas medidas na mesma máquina de teste', () => {
    expect(refs.map((g) => g.slug)).toEqual([
      'rtx-2060', 'rtx-3050', 'rtx-3060', 'rtx-3060-ti', 'rtx-3070', 'rtx-3080', 'rtx-3090-ti', 'rx-6800-xt', 'rx-6900-xt',
    ]);
  });

  it('não se misturam com o catálogo', () => {
    const catalog = new Set(getAllGpus().map((g) => g.slug));
    for (const g of refs) expect(catalog.has(g.slug), g.slug).toBe(false);
  });

  it('têm FPS nos 24 jogos do site, em todas as resoluções', () => {
    const games = getGames().map((g) => g.slug).sort();
    for (const g of refs) {
      expect(Object.keys(g.gameFps).sort(), g.slug).toEqual(games);
      for (const fps of Object.values(g.gameFps)) {
        for (const res of RESOLUTIONS) expect(fps[res]).toBeGreaterThan(0);
      }
    }
  });

  it('a média dos 24 jogos bate com o FPS médio publicado (tolerância 0,05)', () => {
    for (const g of refs) {
      for (const res of RESOLUTIONS) {
        const values = Object.values(g.gameFps).map((f) => f[res]);
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        expect(Math.abs(mean - g.fps[res].avg), `${g.slug} ${res}: ${mean}`).toBeLessThanOrEqual(0.0501);
      }
    }
  });
});
