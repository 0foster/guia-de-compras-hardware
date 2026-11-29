import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import * as cheerio from 'cheerio';
import SeoMeta from './SeoMeta.astro';

const SITE = 'https://guia-de-compras-hardware.vercel.app';

async function render(props: Record<string, unknown>, path = '/gpus/rtx-5070/') {
  const container = await AstroContainer.create();
  const html = await container.renderToString(SeoMeta, {
    props,
    request: new Request(`${SITE}${path}`),
  });
  return cheerio.load(html);
}

describe('SeoMeta', () => {
  it('usa a imagem padrão do site quando a página não tem imagem própria', async () => {
    const $ = await render({ title: 'RTX 5070', description: 'x' });
    expect($('meta[property="og:image"]').attr('content')).toMatch(/\/og-default\.png$/);
    expect($('meta[name="twitter:card"]').attr('content')).toBe('summary_large_image');
    expect($('meta[property="og:image:width"]').attr('content')).toBe('1200');
  });

  it('usa a imagem da página quando ela existe', async () => {
    const $ = await render({ title: 'RTX 5070', description: 'x', ogImage: '/images/rtx-5070.png' });
    expect($('meta[property="og:image"]').attr('content')).toMatch(/\/images\/rtx-5070\.png$/);
  });
});
