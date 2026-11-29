import gpuData from '../data/gpus.json';
import affiliateData from '../data/affiliate-links.json';
import type { Brand, Generation } from './brands';
import type { Resolution } from './games';

/** Fonte de um dado que o fabricante não publica (ex.: fonte recomendada tirada de um review). */
export interface DataSource {
  name: string;
  url: string;
}

export interface Gpu {
  slug: string;
  name: string;
  shortName: string;
  brand: Brand;
  /** Ex.: "RTX 50", "RX 7000", "Arc B". */
  series: string;
  generation: Generation;
  releaseYear: number;
  /** 1 (entrada) a 5 (topo). */
  performanceTier: number;
  /** Resoluções indicadas para a placa; a primeira é a "ideal". */
  targetResolution: string[];
  vram: number;
  vramType: string;
  /** Consumo oficial da placa (W): TGP na NVIDIA, TBP na AMD e na Intel. */
  tdp: number;
  /** Unidades de processamento (CUDA cores, stream processors ou Xe-cores, conforme a marca). */
  shaderUnits: number;
  /** Clock base (MHz). A NVIDIA informa; AMD e Intel não. */
  baseClock?: number;
  /** "Game Frequency" da AMD (MHz). */
  gameClock?: number;
  /** Clock máximo (MHz). Na Intel, o "Graphics Clock" oficial. */
  boostClock: number;
  memoryBus: number;
  memoryBandwidth: number;
  pciExpress: string;
  /** Fonte mínima recomendada (W). */
  recommendedPsu: number;
  /** Só quando o fabricante não publica a fonte recomendada: de onde veio o valor. */
  psuSource?: DataSource;
  displayOutputs: {
    hdmi: string;
    displayPort: string;
    /** Ausente quando o fabricante não informa (varia por modelo). */
    totalOutputs?: number;
  };
  aiSummary: string;
  fps: Record<Resolution, { avg: number }>;
  benchmarkNote?: string;
  inStock: boolean;
  metaDescription: string;
  /** Página oficial com as especificações desta placa. */
  specsUrl: string;
}

export interface SpecsSource {
  name: string;
  url: string;
  retrieved: string;
  notes?: string;
}

/** Ordem do catálogo: da mais fraca para a mais forte (FPS médio em 1440p). */
const gpus = gpuData.gpus as Gpu[];

/** Fontes das especificações oficiais, por marca. */
export const specsSources = gpuData.sources.specs as Partial<Record<Brand, SpecsSource>>;

/**
 * Link de compra em uma loja.
 * Não guardamos preço: só exibimos preço quando ele vier garantido da própria loja.
 */
export interface StoreLink {
  url: string;
  /** Modelo exato do produto para onde o link leva (conferido manualmente). */
  sellerNote?: string;
  inStock: boolean;
}

export interface AffiliateLink {
  lastUpdated: string;
  amazon?: StoreLink;
  mercadoLivre?: StoreLink;
}

const links = affiliateData.links as Record<string, AffiliateLink>;

export function getAllGpus(): Gpu[] {
  return gpus;
}

export function getGpuBySlug(slug: string): Gpu | undefined {
  return gpus.find((gpu) => gpu.slug === slug);
}

/**
 * "Um degrau abaixo/acima": as vizinhas na ordem do catálogo, que segue o FPS
 * médio em 1440p. Calculado (não cadastrado à mão), vale entre marcas.
 */
export function getAdjacentGpus(slug: string): { stepDown?: Gpu; stepUp?: Gpu } {
  const i = gpus.findIndex((g) => g.slug === slug);
  if (i < 0) return {};
  return { stepDown: gpus[i - 1], stepUp: gpus[i + 1] };
}

export function getAffiliateLinks(slug: string): AffiliateLink | undefined {
  return links[slug];
}
