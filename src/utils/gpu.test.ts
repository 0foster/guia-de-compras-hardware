import { describe, it, expect } from 'vitest';
import { getAllGpus, getGpuBySlug, getAffiliateLinks, getAdjacentGpus, specsSources } from './gpu';
import { BRANDS, GENERATIONS } from './brands';
import gpuData from '../data/gpus.json';

describe('getAllGpus', () => {
  it('returns an array of GPUs', () => {
    const gpus = getAllGpus();
    expect(Array.isArray(gpus)).toBe(true);
    expect(gpus.length).toBeGreaterThan(0);
  });

  it('returns the 8 RTX 50-series desktop GPUs (5060 Ti in 8 GB and 16 GB)', () => {
    const slugs = getAllGpus().map((g) => g.slug);
    expect(slugs).toEqual([
      'rtx-5050',
      'rtx-5060',
      'rtx-5060-ti-8gb',
      'rtx-5060-ti',
      'rtx-5070',
      'rtx-5070-ti',
      'rtx-5080',
      'rtx-5090',
    ]);
  });

  it('every GPU has required fields', () => {
    const gpus = getAllGpus();
    for (const gpu of gpus) {
      expect(gpu.slug).toBeDefined();
      expect(gpu.name).toBeDefined();
      expect(gpu.shortName).toBeDefined();
      expect(gpu.vram).toBeGreaterThan(0);
      expect(gpu.targetResolution).toBeDefined();
      expect(Array.isArray(gpu.targetResolution)).toBe(true);
      expect(gpu.fps).toBeDefined();
      expect(gpu.fps['1080p']).toBeDefined();
      expect(gpu.fps['1440p']).toBeDefined();
      expect(gpu.fps['4K']).toBeDefined();
      expect(gpu.metaDescription).toBeDefined();
      expect(gpu.aiSummary).toBeDefined();
    }
  });

  it('GPUs are in ascending performance order (average FPS at 1440p)', () => {
    const gpus = getAllGpus();
    for (let i = 1; i < gpus.length; i++) {
      expect(gpus[i].fps['1440p'].avg).toBeGreaterThanOrEqual(gpus[i - 1].fps['1440p'].avg);
    }
  });

  it('every GPU has a brand, series, generation and official specs page', () => {
    for (const gpu of getAllGpus()) {
      expect(BRANDS).toContain(gpu.brand);
      expect(GENERATIONS).toContain(gpu.generation);
      expect(gpu.series).toBeTruthy();
      expect(gpu.specsUrl).toMatch(/^https:\/\//);
      expect(gpu.shaderUnits).toBeGreaterThan(0);
      expect(gpu.boostClock).toBeGreaterThan(0);
      // o nome completo começa pela marca
      expect(gpu.name.startsWith(gpu.brand)).toBe(true);
    }
  });

  it('a non-official recommended PSU always cites where it came from', () => {
    for (const gpu of getAllGpus()) {
      if (gpu.psuSource) expect(gpu.psuSource.url).toMatch(/^https:\/\//);
      expect(gpu.recommendedPsu).toBeGreaterThan(0);
    }
  });

  it('average FPS drops as resolution goes up', () => {
    for (const gpu of getAllGpus()) {
      expect(gpu.fps['1080p'].avg).toBeGreaterThan(gpu.fps['1440p'].avg);
      expect(gpu.fps['1440p'].avg).toBeGreaterThan(gpu.fps['4K'].avg);
    }
  });

  it('memory bandwidth matches the bus width and a real speed for each memory type', () => {
    // Velocidades (Gbps) existentes em cada tipo de memória nessas gerações.
    const speeds: Record<string, [number, number]> = { GDDR6: [17, 20], GDDR6X: [21, 23], GDDR7: [28, 30] };
    for (const gpu of getAllGpus()) {
      const gbps = (gpu.memoryBandwidth * 8) / gpu.memoryBus;
      const [min, max] = speeds[gpu.vramType];
      expect(gbps).toBeGreaterThanOrEqual(min);
      expect(gbps).toBeLessThanOrEqual(max + 0.01);
    }
  });

  it('documents the data sources', () => {
    expect(gpuData.sources.specs.NVIDIA.url).toMatch(/^https:\/\/www\.nvidia\.com\//);
    // toda marca presente no catálogo tem a fonte das especificações documentada
    for (const brand of new Set(getAllGpus().map((g) => g.brand))) {
      expect(specsSources[brand]?.url).toMatch(/^https:\/\//);
    }
    expect(gpuData.sources.benchmarks.url).toMatch(/^https:\/\/www\.techpowerup\.com\//);
    expect(gpuData.sources.benchmarks.testSystem).toBeTruthy();
  });
});

describe('getAdjacentGpus', () => {
  it('links each GPU to its neighbours in catalog order', () => {
    const gpus = getAllGpus();
    gpus.forEach((gpu, i) => {
      const { stepDown, stepUp } = getAdjacentGpus(gpu.slug);
      expect(stepDown?.slug).toBe(gpus[i - 1]?.slug);
      expect(stepUp?.slug).toBe(gpus[i + 1]?.slug);
    });
  });

  it('weakest has no step down, strongest has no step up, unknown slug has none', () => {
    const gpus = getAllGpus();
    expect(getAdjacentGpus(gpus[0].slug).stepDown).toBeUndefined();
    expect(getAdjacentGpus(gpus[gpus.length - 1].slug).stepUp).toBeUndefined();
    expect(getAdjacentGpus('rtx-9999')).toEqual({});
  });
});

describe('getGpuBySlug', () => {
  it('returns the correct GPU for a valid slug', () => {
    const gpu = getGpuBySlug('rtx-5070');
    expect(gpu).toBeDefined();
    expect(gpu?.shortName).toBe('RTX 5070');
  });

  it('returns undefined for an invalid slug', () => {
    const gpu = getGpuBySlug('rtx-9999');
    expect(gpu).toBeUndefined();
  });

  it('finds every GPU by its slug', () => {
    const gpus = getAllGpus();
    for (const gpu of gpus) {
      const found = getGpuBySlug(gpu.slug);
      expect(found).toBeDefined();
      expect(found?.name).toBe(gpu.name);
    }
  });
});

describe('getAffiliateLinks', () => {
  it('returns affiliate data for a valid slug', () => {
    const links = getAffiliateLinks('rtx-5070');
    expect(links).toBeDefined();
    expect(links?.amazon?.url).toMatch(/^https:\/\//);
  });

  it('returns undefined for an invalid slug', () => {
    const links = getAffiliateLinks('rtx-9999');
    expect(links).toBeUndefined();
  });

  it('every GPU has an affiliate entry', () => {
    for (const gpu of getAllGpus()) {
      expect(getAffiliateLinks(gpu.slug)).toBeDefined();
    }
  });

  it('never stores prices (only guaranteed store prices may be shown)', () => {
    for (const gpu of getAllGpus()) {
      const links = getAffiliateLinks(gpu.slug) as Record<string, unknown> | undefined;
      expect(links).not.toHaveProperty('priceRange');
      for (const store of ['amazon', 'mercadoLivre']) {
        expect((links?.[store] as Record<string, unknown> | undefined) ?? {}).not.toHaveProperty('displayPrice');
      }
    }
  });

  it('never ships placeholder links', () => {
    for (const gpu of getAllGpus()) {
      const links = getAffiliateLinks(gpu.slug);
      for (const store of [links?.amazon, links?.mercadoLivre]) {
        if (store) expect(store.url).not.toMatch(/PLACEHOLDER|SEU-TAG|SEU-ID/);
      }
    }
  });
});
