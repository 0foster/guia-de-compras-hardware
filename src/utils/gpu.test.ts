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

  it('returns the 31 desktop GPUs of the last two generations, weakest first', () => {
    const slugs = getAllGpus().map((g) => g.slug);
    expect(slugs).toHaveLength(31);
    expect(new Set(slugs).size).toBe(31);
    expect(slugs[0]).toBe('rx-7600');
    expect(slugs[slugs.length - 1]).toBe('rtx-5090');
  });

  it('has every model of each series in the catalog', () => {
    const bySeries = (s: string) => getAllGpus().filter((g) => g.series === s).map((g) => g.slug).sort();
    expect(bySeries('RTX 50')).toEqual(['rtx-5050', 'rtx-5060', 'rtx-5060-ti', 'rtx-5060-ti-8gb', 'rtx-5070', 'rtx-5070-ti', 'rtx-5080', 'rtx-5090']);
    expect(bySeries('RTX 40')).toHaveLength(10);
    expect(bySeries('RX 9000')).toEqual(['rx-9060-xt', 'rx-9060-xt-8gb', 'rx-9070', 'rx-9070-xt']);
    expect(bySeries('RX 7000')).toHaveLength(7);
    expect(bySeries('Arc B')).toEqual(['arc-b580']);
    expect(bySeries('Arc A')).toEqual(['arc-a770']);
  });

  it('current generation = RTX 50, RX 9000 and Arc B', () => {
    for (const gpu of getAllGpus()) {
      expect(gpu.generation, gpu.slug).toBe(['RTX 50', 'RX 9000', 'Arc B'].includes(gpu.series) ? 'current' : 'previous');
    }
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

  it('every GPU has a written summary and a meta description, never with prices', () => {
    for (const gpu of getAllGpus()) {
      expect(gpu.aiSummary.length, gpu.slug).toBeGreaterThan(80);
      expect(gpu.aiSummary).not.toMatch(/R\$|US\$|\$\d/);
      expect(gpu.metaDescription.startsWith(gpu.shortName)).toBe(true);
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
