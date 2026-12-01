import { describe, it, expect } from 'vitest';
import { buildCatalog } from './catalog';
import referenceData from '../data/reference-gpus.json';
import {
  answersToCriteria,
  currentGpuOptions,
  describeGain,
  gainOver,
  hardwareAlerts,
  metricFor,
  runAssistant,
  MIN_UPGRADE_GAIN,
  type Answers,
  type ReferenceGpu,
} from './assistant';

const catalog = buildCatalog();
const refs = referenceData.gpus as ReferenceGpu[];
const gpu = (slug: string) => catalog.gpus.find((g) => g.slug === slug)!;
const ref = (slug: string) => refs.find((g) => g.slug === slug)!;
const run = (a: Answers) => runAssistant(a, catalog, refs);

describe('answersToCriteria', () => {
  it('vira os mesmos critérios dos filtros da home', () => {
    expect(answersToCriteria({ resolution: '1440p', refreshRate: 144, games: ['cyberpunk-2077'], category: 'rpg', psuWatts: 650, cpu: 'old' })).toEqual({
      resolution: '1440p',
      refreshRate: 144,
      games: ['cyberpunk-2077'],
      psuWatts: 650,
    });
    expect(answersToCriteria({ resolution: '4K', category: 'rpg' })).toEqual({ resolution: '4K', category: 'rpg' });
  });

  it('sem resolução, considera 1080p (e o resultado avisa)', () => {
    expect(answersToCriteria({})).toEqual({ resolution: '1080p' });
    expect(run({}).alerts.map((a) => a.key)).toContain('assumed-monitor');
  });
});

describe('currentGpuOptions', () => {
  const groups = currentGpuOptions(catalog, refs);

  it('agrupa por marca, da mais forte para a mais simples, com as placas antigas junto', () => {
    expect(groups.map((g) => g.brand)).toEqual(['NVIDIA', 'AMD', 'Intel']);
    const nvidia = groups[0].options;
    expect(nvidia[0].slug).toBe('rtx-5090');
    expect(nvidia[nvidia.length - 1].slug).toBe('rtx-3050');
    expect(nvidia.find((o) => o.slug === 'rtx-3060')?.source).toBe('reference');
    expect(nvidia.find((o) => o.slug === 'rtx-5070')?.source).toBe('catalog');
  });

  it('tem as 31 do catálogo e as 9 antigas', () => {
    expect(groups.reduce((n, g) => n + g.options.length, 0)).toBe(40);
  });
});

describe('gainOver', () => {
  it('da RTX 3060 para a RX 9070 em 1440p: cerca de +144% (média de 24 jogos)', () => {
    const g = gainOver(gpu('rx-9070'), ref('rtx-3060'), { resolution: '1440p' }, catalog)!;
    expect(g.scope).toBe('average');
    expect(g.games).toBe(24);
    expect(Math.round(g.ratio * 100)).toBe(144);
    expect(describeGain(g)).toBe('+144% em 1440p (média de 24 jogos)');
  });

  it('usa os jogos escolhidos quando há', () => {
    const g = gainOver(gpu('rtx-5070'), ref('rtx-3060'), { resolution: '1440p', games: ['cyberpunk-2077'] }, catalog)!;
    expect(g.scope).toBe('games');
    expect(g.from).toBe(41.6);
    expect(describeGain(g)).toMatch(/no jogo escolhido\)$/);
  });

  it('jogo em que uma das placas travou fica fora das duas médias', () => {
    const g = gainOver(gpu('rtx-5070'), gpu('rx-9060-xt'), { resolution: '1440p' }, catalog)!;
    expect(g.games).toBe(23);
  });

  it('placa pior dá ganho negativo', () => {
    expect(gainOver(gpu('rtx-5050'), gpu('rtx-5070'), { resolution: '1440p' }, catalog)!.ratio).toBeLessThan(0);
  });
});

describe('runAssistant', () => {
  it('RTX 3060, monitor 1440p 144 Hz: recomenda uma placa que aproveita, com ganho de pelo menos +25%', () => {
    const r = run({ resolution: '1440p', refreshRate: 144, currentGpu: 'rtx-3060' });
    expect(r.kind).toBe('recommended');
    expect(r.pick!.gain!.ratio).toBeGreaterThanOrEqual(MIN_UPGRADE_GAIN);
    expect(['ideal', 'surplus']).toContain(r.pick!.evaluation.fit);
    expect(r.current?.fit).toBe('insufficient');
    expect(r.query).toBe('res=1440p&hz=144');
  });

  it('não recomenda placa igual ou pouco melhor que a atual (menos de +25%)', () => {
    const r = run({ resolution: '1440p', refreshRate: 144, currentGpu: 'rtx-5070' });
    const slugs = [r.pick, ...r.alternatives.map((a) => a.pick)].map((p) => p?.evaluation.gpu.slug);
    expect(slugs).not.toContain('rtx-5070');
    expect(slugs).not.toContain('rtx-5070-ti'); // +23% em 1440p
    expect(r.belowMinGain).toBeGreaterThan(0);
    for (const p of [r.pick!, ...r.alternatives.map((a) => a.pick)]) expect(p.gain!.ratio).toBeGreaterThanOrEqual(MIN_UPGRADE_GAIN);
  });

  it('com a placa mais forte do site, não há troca que valha a pena', () => {
    const r = run({ resolution: '4K', refreshRate: 144, currentGpu: 'rtx-5090' });
    expect(r.kind).toBe('none');
    expect(r.pick).toBeUndefined();
    expect(['ideal', 'playable', 'surplus']).toContain(r.current?.fit);
  });

  it('diz quando a placa atual já aproveita o monitor', () => {
    const r = run({ resolution: '1080p', refreshRate: 60, currentGpu: 'rtx-3070' });
    expect(r.current?.fit).toBe('surplus');
  });

  it('a fonte elimina as placas que pedem mais; sem fonte, avisa qual é a pedida', () => {
    const withPsu = run({ resolution: '1440p', refreshRate: 144, psuWatts: 550 });
    expect(withPsu.pick!.evaluation.gpu.recommendedPsu).toBeLessThanOrEqual(550);
    expect(withPsu.alerts.map((a) => a.key)).not.toContain('psu-unknown');
    const noPsu = run({ resolution: '1440p', refreshRate: 144 });
    expect(noPsu.alerts.find((a) => a.key === 'psu-unknown')?.text).toContain(`${noPsu.pick!.evaluation.gpu.recommendedPsu} W`);
  });

  it('placa atual fora da lista: sem ganho e com aviso', () => {
    const r = run({ resolution: '1440p', refreshRate: 144, currentGpu: 'other' });
    expect(r.pick!.gain).toBeUndefined();
    expect(r.alerts.map((a) => a.key)).toContain('current-unknown');
  });

  it('alternativa mais forte: a próxima com pelo menos +10%, de preferência de outra marca', () => {
    // 1440p 60 Hz: a recomendada é a RTX 5060 (65,6 FPS); a RX 9060 XT 8 GB (+5%) é pouco;
    // a primeira de outra marca com +10% ou mais é a RX 7700 XT (76,9 FPS).
    const r = run({ resolution: '1440p', refreshRate: 60 });
    expect(r.pick!.evaluation.gpu.slug).toBe('rtx-5060');
    const stronger = r.alternatives.find((a) => a.reason === 'stronger')!;
    expect(stronger.pick.evaluation.gpu.slug).toBe('rx-7700-xt');
    expect(r.alternatives.length).toBeLessThanOrEqual(2);
  });

  it('sem placa mais forte de outra marca, a alternativa é da mesma marca', () => {
    // 1440p 144 Hz: recomendada RTX 5080; acima dela só há NVIDIA (4090 e 5090).
    const r = run({ resolution: '1440p', refreshRate: 144 });
    expect(r.pick!.evaluation.gpu.slug).toBe('rtx-5080');
    expect(r.alternatives.find((a) => a.reason === 'stronger')!.pick.evaluation.gpu.slug).toBe('rtx-4090');
  });

  it('alternativa eficiente: a de mais FPS por watt entre as que aproveitam, se for melhor que a recomendada', () => {
    const r = run({ resolution: '1080p', refreshRate: 60 });
    const efficient = r.alternatives.find((a) => a.reason === 'efficient');
    if (efficient) {
      const e = efficient.pick.evaluation;
      const p = r.pick!.evaluation;
      expect(e.metric.value / e.gpu.tdp).toBeGreaterThan(p.metric.value / p.gpu.tdp);
    }
  });

  it('sem nenhuma que aproveite, mostra a que chega mais perto', () => {
    const r = run({ resolution: '4K', refreshRate: 240 });
    expect(r.kind).toBe('closest');
    expect(r.pick!.evaluation.gpu.slug).toBe('rtx-5090');
  });
});

describe('alertas de processador e gabinete', () => {
  it('processador antigo com placa de 1440p para cima', () => {
    expect(hardwareAlerts(gpu('rtx-5070'), { cpu: 'old' }).map((a) => a.key)).toEqual(['cpu']);
    expect(hardwareAlerts(gpu('rtx-5060'), { cpu: 'old' })).toEqual([]);
    expect(hardwareAlerts(gpu('rtx-5070'), { cpu: 'recent' })).toEqual([]);
  });

  it('processador antigo ou intermediário com monitor de 240 Hz', () => {
    expect(hardwareAlerts(gpu('rtx-5060'), { cpu: 'mid', refreshRate: 240 }).map((a) => a.key)).toEqual(['cpu']);
  });

  it('gabinete compacto com placa de 1440p para cima; médio só com a topo de linha', () => {
    expect(hardwareAlerts(gpu('rtx-5070'), { caseSize: 'compact' }).map((a) => a.key)).toEqual(['case']);
    expect(hardwareAlerts(gpu('rtx-5080'), { caseSize: 'mid' })).toEqual([]);
    expect(hardwareAlerts(gpu('rtx-5090'), { caseSize: 'mid' }).map((a) => a.key)).toEqual(['case']);
    expect(hardwareAlerts(gpu('rtx-5090'), { caseSize: 'large' })).toEqual([]);
  });

  it('sem resposta, nenhum alerta', () => {
    expect(hardwareAlerts(gpu('rtx-5090'), {})).toEqual([]);
  });
});

describe('metricFor', () => {
  it('placa antiga: média dos jogos na resolução do monitor', () => {
    expect(metricFor(ref('rtx-3060'), { resolution: '1440p' }, catalog)).toBe(46.9);
  });
});
