import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import * as cheerio from 'cheerio';
import BuyButton from './BuyButton.astro';

async function render(props: Record<string, unknown>) {
  const container = await AstroContainer.create();
  return cheerio.load(await container.renderToString(BuyButton, { props }));
}

describe('BuyButton', () => {
  it('mostra o aviso de afiliado da Amazon logo abaixo do botão', async () => {
    const $ = await render({ amazon: { url: 'https://link.amazon/x', inStock: true } });
    const disclosure = $('[data-affiliate-disclosure]');
    expect(disclosure.text()).toContain('Como Associado da Amazon, ganho com compras qualificadas');
    // vem depois do botão, não em cima dele
    expect($('a[rel*="sponsored"]').closest('div').nextAll('[data-affiliate-disclosure]').length).toBe(1);
  });

  it('sem link da Amazon, sem aviso e com "Links de compra em breve"', async () => {
    const $ = await render({});
    expect($('[data-affiliate-disclosure]').length).toBe(0);
    expect($.text()).toContain('Links de compra em breve');
  });
});
