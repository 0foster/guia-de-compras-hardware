import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import * as cheerio from 'cheerio';
import GpuCard from './GpuCard.astro';

describe('GpuCard', () => {
  it('renders the GPU short name', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070',
        shortName: 'RTX 5070',
        vram: 12,
        targetResolution: ['1440p'],
        aiSummary: 'GPU excelente para 1440p.',
        fpsAvgIdeal: 169,
        inStock: true,
      },
    });

    const $ = cheerio.load(html);
    expect($('h3').text()).toContain('RTX 5070');
  });

  it('renders VRAM badge', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070-ti',
        shortName: 'RTX 5070 Ti',
        vram: 16,
        targetResolution: ['1440p', '4K'],
        aiSummary: 'Sweet spot para gamers.',
        fpsAvgIdeal: 201,
        inStock: true,
      },
    });

    expect(html).toContain('16 GB');
  });

  it('renders resolution tags', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070-ti',
        shortName: 'RTX 5070 Ti',
        vram: 16,
        targetResolution: ['1440p', '4K'],
        aiSummary: 'Sweet spot para gamers.',
        fpsAvgIdeal: 201,
        inStock: true,
      },
    });

    expect(html).toContain('1440p');
    expect(html).toContain('4K');
  });

  it('shows "Consultar preço" when in stock and with a buy link', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070',
        shortName: 'RTX 5070',
        vram: 12,
        targetResolution: ['1440p'],
        aiSummary: 'GPU excelente.',
        fpsAvgIdeal: 169,
        inStock: true,
        hasBuyLink: true,
      },
    });

    expect(html).toContain('Consultar preço');
  });

  it('shows "Indisponível" when out of stock', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070',
        shortName: 'RTX 5070',
        vram: 12,
        targetResolution: ['1440p'],
        aiSummary: 'GPU excelente.',
        fpsAvgIdeal: 169,
        inStock: false,
      },
    });

    expect(html).toContain('Indisponível');
  });

  it('renders FPS average', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070',
        shortName: 'RTX 5070',
        vram: 12,
        targetResolution: ['1440p'],
        aiSummary: 'GPU excelente.',
        fpsAvgIdeal: 108.4,
        inStock: true,
      },
    });

    expect(html).toContain('108,4 FPS');
  });

  it('shows "Indisponível" when out of stock', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070',
        shortName: 'RTX 5070',
        vram: 12,
        targetResolution: ['1440p'],
        aiSummary: 'GPU excelente.',
        fpsAvgIdeal: 169,
        inStock: false,
      },
    });

    expect(html).toContain('Indisponível');
  });

  it('links to the correct detail page', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5090',
        shortName: 'RTX 5090',
        vram: 32,
        targetResolution: ['4K'],
        aiSummary: 'O topo absoluto.',
        fpsAvgIdeal: 265,
        inStock: true,
      },
    });

    const $ = cheerio.load(html);
    const link = $('a[href="/gpus/rtx-5090"]');
    expect(link.length).toBe(1);
  });

  it('sets correct data attributes for filtering', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(GpuCard, {
      props: {
        slug: 'rtx-5070-ti',
        shortName: 'RTX 5070 Ti',
        vram: 16,
        targetResolution: ['1440p', '4K'],
        aiSummary: 'Sweet spot.',
        fpsAvgIdeal: 201,
        inStock: true,
      },
    });

    const $ = cheerio.load(html);
    const card = $('[data-slug="rtx-5070-ti"]');
    expect(card.length).toBe(1);
    expect(card.attr('data-vram')).toBe('16');
    expect(card.attr('data-price-min')).toBeUndefined();
    expect(card.attr('data-resolution')).toBe('1440p,4K');
  });
});

describe('GpuCard: marca, geração e preço', () => {
  const base = { slug: 'x', shortName: 'RX 7800 XT', vram: 16, targetResolution: ['1440p'], aiSummary: '', fpsAvgIdeal: 90 };
  const render = async (props: Record<string, unknown>) => {
    const container = await AstroContainer.create();
    return cheerio.load(await container.renderToString(GpuCard, { props: { ...base, ...props } }));
  };

  it('mostra a marca e a etiqueta "Geração anterior"', async () => {
    const $ = await render({ brand: 'AMD', generation: 'previous' });
    expect($('[data-card-brand]').text()).toBe('AMD');
    expect($('[data-card-generation]').text().trim()).toBe('Geração anterior');
    expect($('article').attr('data-brand')).toBe('AMD');
  });

  it('geração atual não ganha etiqueta', async () => {
    const $ = await render({ brand: 'NVIDIA', generation: 'current' });
    expect($('[data-card-generation]').length).toBe(0);
  });

  it('"Consultar preço" só aparece quando há link de compra', async () => {
    expect((await render({ hasBuyLink: true })).text()).toContain('Consultar preço');
    expect((await render({ hasBuyLink: false })).text()).not.toContain('Consultar preço');
  });
});
