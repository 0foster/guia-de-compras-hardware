// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Domínio próprio fica para depois (ver docs/pendencias.md); por enquanto, o endereço da Vercel.
  site: 'https://guia-de-compras-hardware.vercel.app',
  // O Astro 7 passou a remover espaços pelas regras do JSX ('jsx'), o que gruda
  // palavras quebradas em linhas diferentes dentro de um texto. Mantém o
  // comportamento do Astro 6.
  compressHTML: true,
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [sitemap()]
});