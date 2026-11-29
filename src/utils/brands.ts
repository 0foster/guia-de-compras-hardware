/**
 * O que muda de uma fabricante para outra: o nome das unidades de
 * processamento, o nome do consumo oficial e a fonte das especificações.
 *
 * Unidades de processamento e clocks de marcas diferentes não são comparáveis
 * entre si (um "CUDA core" não equivale a um "stream processor"), por isso o
 * comparativo só aponta vencedor nessas linhas quando todas as placas são da
 * mesma marca.
 */
export const BRANDS = ['NVIDIA', 'AMD', 'Intel'] as const;
export type Brand = (typeof BRANDS)[number];

export const GENERATIONS = ['current', 'previous'] as const;
export type Generation = (typeof GENERATIONS)[number];

export const GENERATION_LABELS: Record<Generation, string> = {
  current: 'Geração atual',
  previous: 'Geração anterior',
};

export interface BrandInfo {
  /** Nome das unidades de processamento (ex.: "CUDA cores"). */
  shaderLabel: string;
  /** Sigla do consumo oficial: NVIDIA usa TGP; AMD e Intel, TBP. */
  powerLabel: string;
  /** Nome da fonte das especificações oficiais. */
  specsSourceName: string;
}

export const BRAND_INFO: Record<Brand, BrandInfo> = {
  NVIDIA: { shaderLabel: 'CUDA cores', powerLabel: 'TGP', specsSourceName: 'NVIDIA' },
  AMD: { shaderLabel: 'Stream processors', powerLabel: 'TBP', specsSourceName: 'AMD' },
  Intel: { shaderLabel: 'Xe-cores', powerLabel: 'TBP', specsSourceName: 'Intel' },
};

/** Todas as placas são da mesma marca? (vazio conta como sim) */
export function sameBrand(gpus: { brand: Brand }[]): boolean {
  return gpus.every((g) => g.brand === gpus[0].brand);
}
