import gamesData from '../data/games.json';

export const RESOLUTIONS = ['1080p', '1440p', '4K'] as const;
export type Resolution = (typeof RESOLUTIONS)[number];

export type FpsByResolution = Record<Resolution, number>;

export interface GameCategory {
  slug: string;
  name: string;
}

export interface Game {
  slug: string;
  name: string;
  category: string;
  /**
   * FPS por GPU (slug da GPU → FPS por resolução). `null` = a placa travou nesse
   * jogo no teste: o jogo fica "sem dados" para ela e fora das médias dela.
   */
  fps: Record<string, FpsByResolution | null>;
}

export interface GameFps {
  slug: string;
  name: string;
  /** `null` = a placa travou nesse jogo no teste ("sem dados"). */
  fps: FpsByResolution | null;
}

export interface GameReview {
  title: string;
  url: string;
  published: string;
  /** GPUs cujos FPS por jogo saíram deste review. */
  covers: string[];
}

export interface CategoryWithGames {
  category: GameCategory;
  games: GameFps[];
}

const categories = gamesData.categories as GameCategory[];
const games = gamesData.games as Game[];

export const gameSource = gamesData.source;

export function getCategories(): GameCategory[] {
  return categories;
}

export function getGames(): Game[] {
  return games;
}

/** Reviews de onde saíram os FPS por jogo de uma GPU. */
export function reviewsFor(gpuSlug: string): GameReview[] {
  return (gameSource.reviews as GameReview[]).filter((r) => r.covers.includes(gpuSlug));
}

/**
 * FPS de uma GPU em cada jogo, agrupado por categoria (na ordem de `categories`).
 * Jogo em que ela travou entra com `fps: null`. GPU desconhecida: lista vazia.
 */
export function getGameFpsByCategory(gpuSlug: string): CategoryWithGames[] {
  return categories
    .map((category) => ({
      category,
      games: games
        .filter((g) => g.category === category.slug && gpuSlug in g.fps)
        .map((g) => ({ slug: g.slug, name: g.name, fps: g.fps[gpuSlug] })),
    }))
    .filter((group) => group.games.length > 0);
}
