/**
 * Catálogo unificado das GPUs.
 *
 * Junta, num formato só e serializável, tudo o que os filtros da home, o
 * comparativo e o futuro assistente precisam de cada placa: especificações,
 * FPS médio, FPS por jogo e se há link de compra. É gerado no build e pode ser
 * embutido na página como JSON para uso no navegador.
 */
import { getAllGpus, getAffiliateLinks, type DataSource, type StoreLink } from './gpu';
import type { Brand, Generation } from './brands';
import { getCategories, getGames, RESOLUTIONS, type FpsByResolution, type GameCategory, type Resolution } from './games';

export interface CatalogGpu {
  slug: string;
  name: string;
  shortName: string;
  brand: Brand;
  /** Ex.: "RTX 50", "RX 7000", "Arc B". */
  series: string;
  generation: Generation;
  /** 1 (entrada) a 5 (topo). A ordem do catálogo segue esta escala. */
  performanceTier: number;
  /** Resoluções indicadas para a placa; a primeira é a "ideal". */
  targetResolution: Resolution[];
  vram: number;
  vramType: string;
  /** Consumo oficial da placa (W): TGP na NVIDIA, TBP na AMD e na Intel. */
  tdp: number;
  /** Fonte mínima recomendada (W). */
  recommendedPsu: number;
  /** De onde veio a fonte recomendada, quando o fabricante não a publica. */
  psuSource?: DataSource;
  /** CUDA cores, stream processors ou Xe-cores, conforme a marca. */
  shaderUnits: number;
  baseClock?: number;
  gameClock?: number;
  boostClock: number;
  memoryBus: number;
  memoryBandwidth: number;
  pciExpress: string;
  displayOutputs: { hdmi: string; displayPort: string; totalOutputs?: number };
  /** Página oficial com as especificações. */
  specsUrl: string;
  /** FPS médio dos jogos com dados (normalmente os 24), por resolução. */
  fps: FpsByResolution;
  /** FPS por jogo (slug do jogo → FPS por resolução). */
  gameFps: Record<string, FpsByResolution>;
  /** Há pelo menos um link de compra (Amazon ou Mercado Livre). */
  hasBuyLink: boolean;
  /** Links de compra (sem preço: só exibimos preço garantido pela loja). */
  buyLinks: { amazon?: StoreLink; mercadoLivre?: StoreLink };
  inStock: boolean;
}

export interface CatalogGame {
  slug: string;
  name: string;
  category: string;
}

export interface Catalog {
  gpus: CatalogGpu[];
  games: CatalogGame[];
  categories: GameCategory[];
}

function pickFps(fps: Record<string, { avg: number }>): FpsByResolution {
  return Object.fromEntries(RESOLUTIONS.map((res) => [res, fps[res].avg])) as FpsByResolution;
}

export function buildCatalog(): Catalog {
  const games = getGames();

  const gpus: CatalogGpu[] = getAllGpus().map((gpu) => {
    const links = getAffiliateLinks(gpu.slug);
    return {
      slug: gpu.slug,
      name: gpu.name,
      shortName: gpu.shortName,
      brand: gpu.brand,
      series: gpu.series,
      generation: gpu.generation,
      performanceTier: gpu.performanceTier,
      targetResolution: gpu.targetResolution as Resolution[],
      vram: gpu.vram,
      vramType: gpu.vramType,
      tdp: gpu.tdp,
      recommendedPsu: gpu.recommendedPsu,
      ...(gpu.psuSource ? { psuSource: gpu.psuSource } : {}),
      shaderUnits: gpu.shaderUnits,
      ...(gpu.baseClock ? { baseClock: gpu.baseClock } : {}),
      ...(gpu.gameClock ? { gameClock: gpu.gameClock } : {}),
      boostClock: gpu.boostClock,
      memoryBus: gpu.memoryBus,
      memoryBandwidth: gpu.memoryBandwidth,
      pciExpress: gpu.pciExpress,
      displayOutputs: gpu.displayOutputs,
      specsUrl: gpu.specsUrl,
      fps: pickFps(gpu.fps),
      gameFps: Object.fromEntries(
        games.filter((g) => g.fps[gpu.slug]).map((g) => [g.slug, g.fps[gpu.slug] as FpsByResolution]),
      ),
      hasBuyLink: Boolean(links?.amazon || links?.mercadoLivre),
      buyLinks: {
        ...(links?.amazon ? { amazon: links.amazon } : {}),
        ...(links?.mercadoLivre ? { mercadoLivre: links.mercadoLivre } : {}),
      },
      inStock: gpu.inStock,
    };
  });

  return {
    gpus,
    games: games.map(({ slug, name, category }) => ({ slug, name, category })),
    categories: getCategories(),
  };
}
