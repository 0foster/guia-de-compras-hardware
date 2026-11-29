import { describe, it, expect } from 'vitest';
import { getAllGpus } from './gpu';
import { getCategories, getGames, getGameFpsByCategory, gameSource, reviewsFor, RESOLUTIONS } from './games';

describe('games data', () => {
  it('has the 24 games of the TechPowerUp suite', () => {
    expect(getGames()).toHaveLength(24);
    const slugs = getGames().map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('every game belongs to a known category', () => {
    const categorySlugs = new Set(getCategories().map((c) => c.slug));
    for (const game of getGames()) {
      expect(categorySlugs.has(game.category)).toBe(true);
    }
  });

  // Únicos travamentos no teste do TechPowerUp: RX 9060 XT (8 e 16 GB) em The Last of Us Pt. 1.
  const CRASHES = new Set(['the-last-of-us-pt-1/rx-9060-xt-8gb', 'the-last-of-us-pt-1/rx-9060-xt']);

  it('every game has FPS for every GPU at every resolution (null only for known crashes)', () => {
    for (const game of getGames()) {
      for (const gpu of getAllGpus()) {
        const key = `${game.slug}/${gpu.slug}`;
        expect(gpu.slug in game.fps, key).toBe(true);
        if (CRASHES.has(key)) {
          expect(game.fps[gpu.slug], key).toBeNull();
          continue;
        }
        for (const res of RESOLUTIONS) {
          expect(game.fps[gpu.slug]?.[res], `${key} / ${res}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('the average across the tested games matches the average FPS of each GPU', () => {
    // Conferência de leitura: o FPS médio do TechPowerUp é a média aritmética dos 24 jogos.
    // Jogo em que a placa travou (null) fica fora da média dela.
    for (const gpu of getAllGpus()) {
      for (const res of RESOLUTIONS) {
        const values = getGames()
          .map((g) => g.fps[gpu.slug])
          .filter((f) => f !== null)
          .map((f) => f[res]);
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        // As médias publicadas têm uma casa decimal: tolerância de 0,05.
        expect(Math.abs(mean - gpu.fps[res].avg), `${gpu.slug} ${res}: ${mean}`).toBeLessThanOrEqual(0.0501);
      }
    }
  });

  it('cites the TechPowerUp reviews; each GPU comes from exactly one of them', () => {
    expect(gameSource.reviews).toHaveLength(4);
    const covered = gameSource.reviews.flatMap((r) => r.covers).sort();
    expect(covered).toEqual(getAllGpus().map((g) => g.slug).sort());
    for (const r of gameSource.reviews) expect(r.url).toMatch(/^https:\/\/www\.techpowerup\.com\/review\//);
  });
});

describe('getGameFpsByCategory', () => {
  it('groups all games of a GPU by category, in category order', () => {
    const groups = getGameFpsByCategory('rtx-5070');
    expect(groups.map((g) => g.category.slug)).toEqual(getCategories().map((c) => c.slug));
    expect(groups.reduce((n, g) => n + g.games.length, 0)).toBe(24);
  });

  it('returns the right FPS for a known value', () => {
    const shooters = getGameFpsByCategory('rtx-5070').find((g) => g.category.slug === 'tiro');
    const cs2 = shooters?.games.find((g) => g.slug === 'counter-strike-2');
    expect(cs2?.fps).toEqual({ '1080p': 428.0, '1440p': 298.8, '4K': 157.8 });
  });

  it('returns nothing for an unknown GPU', () => {
    expect(getGameFpsByCategory('rtx-9999')).toEqual([]);
  });
});

describe('crashed games and review lookup', () => {
  it('a game the GPU crashed in comes with fps null', () => {
    const horror = getGameFpsByCategory('rx-9060-xt').flatMap((g) => g.games);
    expect(horror).toHaveLength(24);
    expect(horror.find((g) => g.slug === 'the-last-of-us-pt-1')!.fps).toBeNull();
  });

  it('reviewsFor returns only the review the GPU numbers came from', () => {
    expect(reviewsFor('rtx-4070').map((r) => r.title)).toEqual(['ASUS Radeon RX 9060 XT Prime OC 16 GB Review']);
    expect(reviewsFor('rtx-5070')).toHaveLength(1);
    expect(reviewsFor('rtx-9999')).toEqual([]);
  });
});
