import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import * as cheerio from 'cheerio';
import GpuSpecTable from './GpuSpecTable.astro';
import type { Gpu } from '../../utils/gpu';

const nvidia: Gpu = {
  slug: 'teste',
  name: 'NVIDIA GeForce Teste',
  shortName: 'Teste',
  brand: 'NVIDIA',
  series: 'RTX 50',
  generation: 'current',
  releaseYear: 2025,
  performanceTier: 3,
  targetResolution: ['1440p'],
  vram: 16,
  vramType: 'GDDR7',
  tdp: 300,
  shaderUnits: 8960,
  baseClock: 2340,
  boostClock: 2452,
  memoryBus: 256,
  memoryBandwidth: 896,
  pciExpress: '5.0',
  recommendedPsu: 800,
  displayOutputs: { hdmi: '2.1b', displayPort: '2.1b', totalOutputs: 4 },
  aiSummary: '',
  fps: { '1080p': { avg: 1 }, '1440p': { avg: 1 }, '4K': { avg: 1 } },
  inStock: true,
  metaDescription: '',
  specsUrl: 'https://www.nvidia.com/',
};

async function render(gpu: Gpu) {
  const container = await AstroContainer.create();
  const $ = cheerio.load(await container.renderToString(GpuSpecTable, { props: { gpu } }));
  // label → valor
  const rows = new Map<string, string>();
  $('div.flex.items-center.justify-between').each((_, el) => {
    const spans = $(el).find('span');
    rows.set($(spans[0]).text().trim(), $(spans[1]).text().trim());
  });
  return { html: $.html(), rows };
}

describe('GpuSpecTable', () => {
  it('mostra as quatro seções', async () => {
    const { html } = await render(nvidia);
    for (const s of ['Memória', 'Performance', 'Energia', 'Conectividade']) expect(html).toContain(s);
  });

  it('NVIDIA: CUDA cores, clock base e boost, consumo como TGP', async () => {
    const { rows } = await render(nvidia);
    expect(rows.get('CUDA cores')).toBe('8.960');
    expect(rows.get('Clock Base')).toBe('2340 MHz');
    expect(rows.get('Clock Boost')).toBe('2452 MHz');
    expect(rows.get('Consumo da placa (TGP)')).toBe('300 W');
    expect(rows.get('VRAM')).toBe('16 GB GDDR7');
    expect(rows.get('Largura de Banda')).toBe('896 GB/s');
    expect(rows.get('Fonte recomendada')).toBe('800 W');
    expect(rows.get('Total de Saídas')).toBe('4');
    expect(rows.has('Clock de Jogo')).toBe(false);
  });

  it('AMD: stream processors, clock de jogo, TBP e saídas que variam por modelo', async () => {
    const { rows } = await render({
      ...nvidia,
      brand: 'AMD',
      shaderUnits: 4096,
      baseClock: undefined,
      gameClock: 2400,
      boostClock: 2970,
      displayOutputs: { hdmi: '2.1b', displayPort: '2.1a' },
    });
    expect(rows.get('Stream processors')).toBe('4.096');
    expect(rows.get('Clock de Jogo')).toBe('2400 MHz');
    expect(rows.get('Consumo da placa (TBP)')).toBe('300 W');
    expect(rows.get('Total de Saídas')).toBe('Varia por modelo');
    expect(rows.has('Clock Base')).toBe(false);
  });

  it('Intel: Xe-cores e clock gráfico', async () => {
    const { rows } = await render({ ...nvidia, brand: 'Intel', shaderUnits: 20, baseClock: undefined, boostClock: 2670 });
    expect(rows.get('Xe-cores')).toBe('20');
    expect(rows.get('Clock Gráfico')).toBe('2670 MHz');
  });

  it('marca a fonte recomendada que veio de review', async () => {
    const { rows } = await render({ ...nvidia, psuSource: { name: 'Review X', url: 'https://x' } });
    expect(rows.get('Fonte recomendada (review)')).toBe('800 W');
  });
});
