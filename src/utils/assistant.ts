/**
 * Lógica do assistente "qual placa comprar?" (regras em docs/assistente-regras.md).
 *
 * Pura (sem DOM): recebe as respostas do visitante e devolve a recomendação,
 * o ganho sobre a placa atual, alternativas e alertas. Não escolhe placa por
 * conta própria: monta um `Criteria` e usa o motor de critérios.
 */
import type { Catalog, CatalogGpu } from './catalog';
import type { FpsByResolution, Resolution } from './games';
import { applyCriteria, classify, DEFAULT_REFRESH_RATE, efficiency, recommend, type Criteria, type Evaluation, type FitLevel } from './criteria';
import { criteriaToQuery } from './criteria-url';
import { BRANDS } from './brands';

/** Ganho mínimo sobre a placa atual para uma placa ser recomendada (+25%). */
export const MIN_UPGRADE_GAIN = 0.25;
/** A alternativa "mais forte" precisa render pelo menos isto a mais que a recomendada (+10%). */
export const STRONGER_MIN_GAIN = 0.1;
/** Monitor considerado quando o visitante não sabe a resolução. */
export const ASSUMED_RESOLUTION: Resolution = '1080p';
/** Opções de fonte (W) oferecidas na pergunta. */
export const PSU_CHOICES = [450, 500, 550, 600, 650, 750, 850, 1000] as const;

export type CpuTier = 'recent' | 'mid' | 'old';
export type CaseSize = 'compact' | 'mid' | 'large';
/** Placa atual: slug (catálogo ou placa antiga), "other" (não está na lista) ou "none" (não tem). */
export type CurrentGpuAnswer = string;

export const CPU_LABELS: Record<CpuTier, { label: string; examples: string }> = {
  recent: { label: 'Recente', examples: 'Ryzen 7000/9000, Intel 12ª geração ou mais nova' },
  mid: { label: 'Intermediário', examples: 'Ryzen 3000/5000, Intel 10ª ou 11ª geração' },
  old: { label: 'Antigo', examples: 'Ryzen 1000/2000, Intel 9ª geração ou mais antiga' },
};

export const CASE_LABELS: Record<CaseSize, string> = {
  compact: 'Compacto (mini-ITX)',
  mid: 'Médio',
  large: 'Grande',
};

export interface Answers {
  resolution?: Resolution;
  refreshRate?: number;
  /** Jogos escolhidos (prevalece sobre o tipo). */
  games?: string[];
  /** Tipo de jogo (quando não há jogos escolhidos). */
  category?: string;
  currentGpu?: CurrentGpuAnswer;
  psuWatts?: number;
  cpu?: CpuTier;
  caseSize?: CaseSize;
}

/** Placa antiga de referência (src/data/reference-gpus.json). */
export interface ReferenceGpu {
  slug: string;
  name: string;
  shortName: string;
  brand: string;
  vram: number;
  fps: Record<Resolution, { avg: number }>;
  gameFps: Record<string, FpsByResolution>;
}

/** O mínimo para comparar FPS: a placa do catálogo ou uma antiga. */
export interface ComparableGpu {
  slug: string;
  shortName: string;
  brand: string;
  gameFps: Record<string, FpsByResolution>;
}

export interface CurrentGpuOption {
  slug: string;
  shortName: string;
  /** "catalog" = está à venda no site; "reference" = placa antiga, só para comparar. */
  source: 'catalog' | 'reference';
}

/** Lista da pergunta "qual a sua placa hoje?": por marca, da mais nova/forte para a mais simples. */
export function currentGpuOptions(catalog: Catalog, refs: ReferenceGpu[]): { brand: string; options: CurrentGpuOption[] }[] {
  const all: (CurrentGpuOption & { brand: string; fps1440: number })[] = [
    ...catalog.gpus.map((g) => ({ slug: g.slug, shortName: g.shortName, brand: g.brand, source: 'catalog' as const, fps1440: g.fps['1440p'] })),
    ...refs.map((g) => ({ slug: g.slug, shortName: g.shortName, brand: g.brand, source: 'reference' as const, fps1440: g.fps['1440p'].avg })),
  ];
  return BRANDS.map((brand) => ({
    brand,
    options: all
      .filter((g) => g.brand === brand)
      .sort((a, b) => b.fps1440 - a.fps1440)
      .map(({ slug, shortName, source }) => ({ slug, shortName, source })),
  })).filter((g) => g.options.length > 0);
}

/** Respostas → critérios do motor (o mesmo formato dos filtros da home). */
export function answersToCriteria(a: Answers): Criteria {
  const c: Criteria = { resolution: a.resolution ?? ASSUMED_RESOLUTION };
  if (a.refreshRate) c.refreshRate = a.refreshRate;
  if (a.games?.length) c.games = [...a.games];
  else if (a.category) c.category = a.category;
  if (a.psuWatts) c.psuWatts = a.psuWatts;
  return c;
}

export interface Gain {
  /** Ex.: 0.44 = +44%. */
  ratio: number;
  resolution: Resolution;
  /** FPS das duas placas na mesma métrica (mesmos jogos). */
  from: number;
  to: number;
  /** Quantos jogos entraram na conta. */
  games: number;
  /** "jogos escolhidos", "tipo" ou "média geral". */
  scope: 'games' | 'category' | 'average';
}

/**
 * Ganho de `to` sobre `from` na resolução do monitor, pela mesma métrica do site
 * (jogos escolhidos > tipo > todos). Só entram jogos em que as duas placas rodaram.
 */
export function gainOver(to: ComparableGpu, from: ComparableGpu, c: Criteria, catalog: Catalog): Gain | null {
  const resolution = c.resolution ?? ASSUMED_RESOLUTION;
  const both = (slug: string) => Boolean(to.gameFps[slug] && from.gameFps[slug]);

  let scope: Gain['scope'] = 'average';
  let slugs = catalog.games.map((g) => g.slug).filter(both);
  const chosen = (c.games ?? []).filter(both);
  if (chosen.length) {
    scope = 'games';
    slugs = chosen;
  } else if (c.category) {
    const inCategory = catalog.games.filter((g) => g.category === c.category).map((g) => g.slug).filter(both);
    if (inCategory.length) {
      scope = 'category';
      slugs = inCategory;
    }
  }
  if (slugs.length === 0) return null;

  const mean = (g: ComparableGpu) => slugs.reduce((sum, s) => sum + g.gameFps[s][resolution], 0) / slugs.length;
  const fromFps = mean(from);
  const toFps = mean(to);
  return {
    ratio: toFps / fromFps - 1,
    resolution,
    from: Math.round(fromFps * 10) / 10,
    to: Math.round(toFps * 10) / 10,
    games: slugs.length,
    scope,
  };
}

export type AlertKey = 'cpu' | 'case' | 'psu-unknown' | 'current-unknown' | 'assumed-monitor';

export interface Alert {
  key: AlertKey;
  text: string;
}

export interface Pick {
  evaluation: Evaluation;
  /** Ganho sobre a placa atual (quando ela é conhecida). */
  gain?: Gain;
}

export interface AssistantResult {
  criteria: Criteria;
  /** Query string dos filtros da home com tudo preenchido. */
  query: string;
  /** "recommended": a mais simples que aproveita o monitor; "closest": nenhuma aproveita. */
  kind: 'recommended' | 'closest' | 'none';
  pick?: Pick;
  /** Até duas alternativas: uma mais forte e a mais eficiente (FPS por watt). */
  alternatives: { reason: 'stronger' | 'efficient'; pick: Pick }[];
  /** Situação da placa atual no monitor (quando ela é conhecida). */
  current?: { gpu: ComparableGpu; fit: FitLevel; fps: number };
  /** Placas que passariam nos critérios mas ficaram de fora por ganho menor que +25%. */
  belowMinGain: number;
  alerts: Alert[];
}

function toComparable(slug: string, catalog: Catalog, refs: ReferenceGpu[]): ComparableGpu | undefined {
  return catalog.gpus.find((g) => g.slug === slug) ?? refs.find((g) => g.slug === slug);
}

const reaches = (e: Evaluation) => e.fit === 'ideal' || e.fit === 'surplus';

/** Alertas de processador e gabinete (só texto, sem números). Ver docs/assistente-regras.md. */
export function hardwareAlerts(gpu: CatalogGpu, a: Answers): Alert[] {
  const alerts: Alert[] = [];
  const tier = gpu.performanceTier;
  if ((a.cpu === 'old' && tier >= 3) || ((a.cpu === 'old' || a.cpu === 'mid') && a.refreshRate === 240)) {
    alerts.push({
      key: 'cpu',
      text: 'Seu processador pode limitar o FPS dessa placa, principalmente em 1080p e em jogos de tiro. Os números do site foram medidos com um processador topo de linha.',
    });
  }
  if ((a.caseSize === 'compact' && tier >= 3) || (a.caseSize === 'mid' && tier >= 5)) {
    alerts.push({
      key: 'case',
      text: 'Placas dessa faixa costumam ser longas e grossas. Confira o comprimento e a espessura do modelo antes de comprar.',
    });
  }
  return alerts;
}

export function runAssistant(a: Answers, catalog: Catalog, refs: ReferenceGpu[]): AssistantResult {
  const criteria = answersToCriteria(a);
  const alerts: Alert[] = [];
  if (!a.resolution) {
    alerts.push({ key: 'assumed-monitor', text: `Sem a resolução do monitor, consideramos ${ASSUMED_RESOLUTION}.` });
  }

  const current = a.currentGpu && a.currentGpu !== 'other' && a.currentGpu !== 'none' ? toComparable(a.currentGpu, catalog, refs) : undefined;
  if (a.currentGpu === 'other') {
    alerts.push({ key: 'current-unknown', text: 'Não temos dados da sua placa atual, então não dá para calcular o ganho da troca.' });
  }

  let results = applyCriteria(catalog, criteria);
  let belowMinGain = 0;
  const gains = new Map<string, Gain>();
  if (current) {
    for (const e of results) {
      const gain = gainOver(e.gpu, current, criteria, catalog);
      if (gain) gains.set(e.gpu.slug, gain);
    }
    const before = results.length;
    results = results.filter((e) => e.gpu.slug !== current.slug && (gains.get(e.gpu.slug)?.ratio ?? 0) >= MIN_UPGRADE_GAIN);
    belowMinGain = before - results.length;
  }

  // Situação da placa atual no monitor, pela mesma métrica (jogos escolhidos > tipo > todos).
  let currentStatus: AssistantResult['current'];
  if (current) {
    const fps = metricFor(current, criteria, catalog);
    if (fps !== null) {
      currentStatus = { gpu: current, fit: classify(fps, criteria.refreshRate ?? DEFAULT_REFRESH_RATE), fps };
    }
  }

  const pickOf = (e: Evaluation): Pick => ({ evaluation: e, ...(gains.get(e.gpu.slug) ? { gain: gains.get(e.gpu.slug) } : {}) });
  const rec = recommend(results);
  if (!rec) {
    return { criteria, query: criteriaToQuery(criteria), kind: 'none', alternatives: [], current: currentStatus, belowMinGain, alerts };
  }

  const chosen = rec.evaluation;
  const alternatives: AssistantResult['alternatives'] = [];
  // Mais forte: a próxima pelo menos 10% acima da escolhida, de preferência de outra marca.
  const stronger = results
    .filter((e) => e.metric.value >= chosen.metric.value * (1 + STRONGER_MIN_GAIN))
    .sort((x, y) => x.metric.value - y.metric.value);
  const strongerPick = stronger.find((e) => e.gpu.brand !== chosen.gpu.brand) ?? stronger[0];
  if (strongerPick) alternatives.push({ reason: 'stronger', pick: pickOf(strongerPick) });
  // Mais eficiente entre as que aproveitam o monitor.
  const efficient = results
    .filter((e) => reaches(e) && e.gpu.slug !== chosen.gpu.slug && e.gpu.slug !== strongerPick?.gpu.slug)
    .sort((x, y) => efficiency(y) - efficiency(x))[0];
  if (efficient && efficiency(efficient) > efficiency(chosen)) alternatives.push({ reason: 'efficient', pick: pickOf(efficient) });

  if (!a.psuWatts) {
    alerts.push({
      key: 'psu-unknown',
      text: `Essa placa pede uma fonte de pelo menos ${chosen.gpu.recommendedPsu} W. Confira a etiqueta da sua fonte.`,
    });
  }
  alerts.push(...hardwareAlerts(chosen.gpu, a));

  return {
    criteria,
    query: criteriaToQuery(criteria),
    kind: rec.kind,
    pick: pickOf(chosen),
    alternatives,
    current: currentStatus,
    belowMinGain,
    alerts,
  };
}

/** FPS de uma placa na métrica do visitante, calculado pelos FPS por jogo (vale para placas antigas). */
export function metricFor(g: ComparableGpu, c: Criteria, catalog: Catalog): number | null {
  const resolution = c.resolution ?? ASSUMED_RESOLUTION;
  const has = (slug: string) => Boolean(g.gameFps[slug]);
  let slugs = (c.games ?? []).filter(has);
  if (!slugs.length && c.category) slugs = catalog.games.filter((x) => x.category === c.category).map((x) => x.slug).filter(has);
  if (!slugs.length) slugs = catalog.games.map((x) => x.slug).filter(has);
  if (!slugs.length) return null;
  return Math.round((slugs.reduce((s, slug) => s + g.gameFps[slug][resolution], 0) / slugs.length) * 10) / 10;
}

/** Texto do ganho: "+44% em 1440p (média de 24 jogos)". */
export function describeGain(g: Gain): string {
  const pct = Math.round(g.ratio * 100);
  const sign = pct >= 0 ? '+' : '';
  const scope = g.scope === 'games' ? (g.games === 1 ? 'no jogo escolhido' : `média dos ${g.games} jogos escolhidos`) : g.scope === 'category' ? `média de ${g.games} jogos do tipo` : `média de ${g.games} jogos`;
  return `${sign}${pct}% em ${g.resolution} (${scope})`;
}
