// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  // Domínio próprio fica para depois (ver docs/pendencias.md); por enquanto, o endereço da Vercel.
  site: 'https://guia-de-compras-hardware.vercel.app',
  vite: {
    plugins: [tailwindcss()]
  },

  integrations: [sitemap()]
});