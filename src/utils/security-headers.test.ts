import { describe, it, expect } from 'vitest';
import vercelConfig from '../../vercel.json';

/** Cabeçalhos de segurança servidos pela Vercel em todas as páginas (vercel.json). */
const rule = vercelConfig.headers.find((h) => h.source === '/(.*)');
const header = (key: string) => rule?.headers.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

describe('cabeçalhos de segurança (vercel.json)', () => {
  it('valem para todas as páginas', () => {
    expect(rule).toBeDefined();
  });

  it('o site não pode ser embutido em página de outro site (clickjacking)', () => {
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Content-Security-Policy')).toContain("frame-ancestors 'none'");
  });

  it('só carrega scripts, estilos, imagens e conexões do próprio site', () => {
    const csp = header('Content-Security-Policy')!;
    expect(csp).toContain("default-src 'self'");
    for (const directive of ['script-src', 'style-src', 'img-src', 'connect-src', 'font-src']) {
      const value = csp.split(';').map((d) => d.trim()).find((d) => d.startsWith(directive))!;
      expect(value, directive).toBeDefined();
      // nenhum domínio de fora liberado
      expect(value, directive).not.toMatch(/https?:|\*/);
    }
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
  });

  it('impede o navegador de "adivinhar" o tipo dos arquivos e limita o referer', () => {
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
  });
});
