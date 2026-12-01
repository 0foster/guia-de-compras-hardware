import { describe, it, expect } from 'vitest';
import * as cheerio from 'cheerio';
import { buildCatalog } from './catalog';
import referenceData from '../data/reference-gpus.json';
import { runAssistant, type Answers, type ReferenceGpu } from './assistant';
import { renderAssistantResult } from './assistant-render';

const catalog = buildCatalog();
const refs = referenceData.gpus as ReferenceGpu[];
const render = (a: Answers) => cheerio.load(renderAssistantResult(runAssistant(a, catalog, refs)));

describe('renderAssistantResult', () => {
  it('mostra a placa recomendada, com marca, situação no monitor e link para a página dela', () => {
    const $ = render({ resolution: '1440p', refreshRate: 144 });
    expect($('[data-assistant-result]').attr('data-assistant-result')).toBe('recommended');
    expect($('[data-assistant-pick]').text().trim()).toBe('NVIDIA RTX 5080');
    expect($('[data-assistant-pick] a').attr('href')).toBe('/gpus/rtx-5080');
    expect($.text()).toContain('Recomendada para você');
    expect($.text()).toContain('Aproveita o monitor');
  });

  it('mostra o ganho sobre a placa atual e a situação dela', () => {
    const $ = render({ resolution: '1440p', refreshRate: 144, currentGpu: 'rtx-3060' });
    expect($('[data-assistant-gain]').first().text()).toMatch(/^Da sua RTX 3060: \+\d+% em 1440p \(média de 24 jogos\)$/);
    expect($('[data-assistant-current]').text()).toContain('Hoje, sua RTX 3060 faz 46,9 FPS em 1440p');
  });

  it('"Ver todas as opções" leva aos filtros da home com tudo preenchido', () => {
    const $ = render({ resolution: '1440p', refreshRate: 144, psuWatts: 650, games: ['cyberpunk-2077'] });
    expect($('[data-assistant-all]').attr('href')).toBe('/?res=1440p&hz=144&jogos=cyberpunk-2077&fonte=650');
  });

  it('"Comparar" leva ao comparativo com a recomendada e as alternativas', () => {
    const $ = render({ resolution: '1440p', refreshRate: 60 });
    expect($('[data-assistant-compare]').attr('href')).toMatch(/^\/comparar\?gpus=rtx-5060,rx-7700-xt/);
  });

  it('lista os alertas', () => {
    const $ = render({ resolution: '1440p', refreshRate: 144, cpu: 'old', caseSize: 'compact' });
    expect($('[data-alert]').map((_, el) => $(el).attr('data-alert')).get()).toEqual(['psu-unknown', 'cpu', 'case']);
  });

  it('sem troca que valha a pena, explica o motivo', () => {
    const $ = render({ resolution: '4K', refreshRate: 144, currentGpu: 'rtx-5090' });
    expect($('[data-assistant-result]').attr('data-assistant-result')).toBe('none');
    expect($.text()).toContain('Nenhuma placa do site entrega pelo menos +25% sobre a sua RTX 5090');
    expect($('[data-assistant-compare]').length).toBe(0);
  });

  it('nenhuma aproveita o monitor: deixa claro que é a mais próxima', () => {
    const $ = render({ resolution: '4K', refreshRate: 240 });
    expect($.text()).toContain('A que chega mais perto do seu monitor');
  });

  it('não mostra preço', () => {
    const $ = render({ resolution: '1440p', refreshRate: 144, currentGpu: 'rtx-3060' });
    expect($.text()).not.toMatch(/R\$/);
  });
});
