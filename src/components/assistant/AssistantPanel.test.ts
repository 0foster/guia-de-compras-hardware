import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import * as cheerio from 'cheerio';
import AssistantPanel from './AssistantPanel.astro';

async function render() {
  const container = await AstroContainer.create();
  return cheerio.load(await container.renderToString(AssistantPanel));
}

describe('AssistantPanel', () => {
  it('começa fechado, com o botão "Qual placa comprar?"', async () => {
    const $ = await render();
    expect($('#assistente').length).toBe(1);
    expect($('[data-assistant-action="start"]').text().trim()).toBe('Qual placa comprar?');
    expect($('[data-assistant-form]').hasClass('hidden')).toBe(true);
  });

  it('tem as 7 perguntas, na ordem, com as 4 últimas opcionais', async () => {
    const $ = await render();
    const steps = $('[data-step]');
    expect(steps.map((_, el) => $(el).attr('data-step-key')).get()).toEqual(['resolution', 'hz', 'play', 'current', 'psu', 'cpu', 'case']);
    expect(steps.map((_, el) => $(el).attr('data-optional')).get()).toEqual(['false', 'false', 'false', 'true', 'true', 'true', 'true']);
  });

  it('cada pergunta de escolha já vem com uma resposta marcada ("Não sei" / "Um pouco de tudo")', async () => {
    const $ = await render();
    for (const name of ['a-resolution', 'a-hz', 'a-category', 'a-psu', 'a-cpu', 'a-case']) {
      expect($(`input[name="${name}"][value=""]`).attr('checked'), name).toBeDefined();
    }
  });

  it('a lista da placa atual tem as 40 placas (catálogo + antigas) por marca, mais "outra" e "não tenho"', async () => {
    const $ = await render();
    const select = $('#a-current');
    expect(select.find('optgroup').map((_, el) => $(el).attr('label')).get()).toEqual(['NVIDIA', 'AMD', 'Intel']);
    expect(select.find('optgroup option').length).toBe(40);
    expect(select.find('option[value="rtx-3060"]').text()).toBe('RTX 3060');
    expect(select.find('option[value="other"]').length).toBe(1);
    expect(select.find('option[value="none"]').length).toBe(1);
  });

  it('tem os 24 jogos para escolher', async () => {
    const $ = await render();
    expect($('input[name="a-games"]').length).toBe(24);
  });
});
