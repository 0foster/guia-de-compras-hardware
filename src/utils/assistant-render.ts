/**
 * HTML do resultado do assistente, a partir de `runAssistant`.
 *
 * Pura (gera texto), para ser testada sem navegador. O painel da home
 * (assistant-panel.ts) só insere este HTML e trata os botões.
 */
import { describeGain, type AssistantResult, type Pick } from './assistant';
import { FIT_LABELS, type FitLevel } from './criteria';
import { compareUrl } from './compare';
import { formatFps } from './format';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const FIT_PILL: Record<FitLevel, string> = {
  ideal: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
  surplus: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  playable: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  insufficient: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

const pill = (fit: FitLevel) =>
  `<span class="inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${FIT_PILL[fit]}">${FIT_LABELS[fit]}</span>`;

function metricLine(p: Pick): string {
  const m = p.evaluation.metric;
  const label = `${m.label.charAt(0).toUpperCase()}${m.label.slice(1)}`;
  return `${esc(label)} em ${m.resolution}: <strong>${formatFps(m.value)} FPS</strong>`;
}

function gainLine(p: Pick, currentName?: string): string {
  if (!p.gain || !currentName) return '';
  return `<p class="text-sm text-gray-700 dark:text-gray-300" data-assistant-gain>Da sua ${esc(currentName)}: <strong>${esc(describeGain(p.gain))}</strong></p>`;
}

function currentLine(r: AssistantResult): string {
  if (!r.current) return '';
  const { gpu, fit, fps } = r.current;
  const res = r.criteria.resolution;
  const name = esc(gpu.shortName);
  const reaches = fit === 'ideal' || fit === 'surplus';
  const text = reaches
    ? `Sua ${name} já aproveita o seu monitor (${formatFps(fps)} FPS em ${res}). Trocar só vale a pena se você quiser mais folga.`
    : `Hoje, sua ${name} faz ${formatFps(fps)} FPS em ${res} (${FIT_LABELS[fit].toLowerCase()}).`;
  return `<p class="rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300" data-assistant-current>${text}</p>`;
}

function alternative(r: AssistantResult, a: AssistantResult['alternatives'][number]): string {
  const e = a.pick.evaluation;
  const title = a.reason === 'stronger' ? 'Mais forte' : 'Mais eficiente (FPS por watt)';
  return `<li class="rounded-lg border border-gray-200 p-3 dark:border-gray-800" data-assistant-alt="${a.reason}">
    <p class="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">${title}</p>
    <p class="mt-1 font-semibold text-gray-900 dark:text-gray-100"><a class="hover:underline" href="/gpus/${esc(e.gpu.slug)}">${esc(e.gpu.brand)} ${esc(e.gpu.shortName)}</a> ${e.fit ? pill(e.fit) : ''}</p>
    <p class="text-sm text-gray-600 dark:text-gray-400">${metricLine(a.pick)} · ${e.gpu.tdp} W</p>
    ${gainLine(a.pick, r.current?.gpu.shortName)}
  </li>`;
}

const BUTTON = 'inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors';
const PRIMARY = `${BUTTON} bg-[var(--color-brand-red)] text-white hover:opacity-90`;
const SECONDARY = `${BUTTON} border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800`;

export function renderAssistantResult(r: AssistantResult): string {
  const actions = (slugs: string[]) => `<div class="mt-5 flex flex-wrap gap-2">
    <a class="${PRIMARY}" href="/?${esc(r.query)}" data-assistant-all>Ver todas as opções</a>
    ${slugs.length >= 2 ? `<a class="${SECONDARY}" href="${esc(compareUrl(slugs))}" data-assistant-compare>Comparar lado a lado</a>` : ''}
    <button type="button" class="${SECONDARY}" data-assistant-action="edit">Mudar respostas</button>
    <button type="button" class="${SECONDARY}" data-assistant-action="restart">Recomeçar</button>
  </div>`;

  const alerts = r.alerts.length
    ? `<ul class="mt-4 space-y-2" data-assistant-alerts>${r.alerts
        .map(
          (a) =>
            `<li class="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200" data-alert="${a.key}"><span aria-hidden="true">⚠</span><span>${esc(a.text)}</span></li>`,
        )
        .join('')}</ul>`
    : '';

  if (r.kind === 'none' || !r.pick) {
    const why = r.current && r.belowMinGain > 0
      ? `Nenhuma placa do site entrega pelo menos +25% sobre a sua ${esc(r.current.gpu.shortName)} com esses critérios.`
      : 'Nenhuma placa atende a esses critérios. Tente uma fonte maior ou outro tipo de jogo.';
    return `<div data-assistant-result="none">
      <h3 class="text-lg font-bold text-gray-900 dark:text-gray-100">Nenhuma troca recomendada</h3>
      <p class="mt-2 text-sm text-gray-700 dark:text-gray-300">${why}</p>
      <div class="mt-3">${currentLine(r)}</div>
      ${alerts}
      ${actions([])}
    </div>`;
  }

  const e = r.pick.evaluation;
  const heading = r.kind === 'recommended' ? 'Recomendada para você' : 'A que chega mais perto do seu monitor';
  const closestNote =
    r.kind === 'closest'
      ? '<p class="mt-1 text-sm text-amber-700 dark:text-amber-300">Nenhuma placa do site aproveita todo o seu monitor nesses jogos; esta é a que chega mais perto.</p>'
      : '';
  const reasons = e.reasons
    .map((x) => `<li class="flex gap-2"><span aria-hidden="true" class="${x.ok ? 'text-green-600' : 'text-red-600'}">${x.ok ? '✓' : '✗'}</span><span>${esc(x.text)}</span></li>`)
    .join('');
  const below = r.belowMinGain > 0
    ? `<p class="text-xs text-gray-500 dark:text-gray-400">${r.belowMinGain} ${r.belowMinGain === 1 ? 'placa ficou' : 'placas ficaram'} de fora por render menos de +25% sobre a sua.</p>`
    : '';
  const compareSlugs = [e.gpu.slug, ...r.alternatives.map((a) => a.pick.evaluation.gpu.slug)];

  return `<div data-assistant-result="${r.kind}">
    <p class="text-xs font-semibold uppercase tracking-wider text-green-700 dark:text-green-400">${heading}</p>
    <h3 class="mt-1 text-2xl font-bold text-gray-900 dark:text-gray-100" data-assistant-pick="${esc(e.gpu.slug)}">
      <a class="hover:underline" href="/gpus/${esc(e.gpu.slug)}">${esc(e.gpu.brand)} ${esc(e.gpu.shortName)}</a>
    </h3>
    ${closestNote}
    <div class="mt-2 space-y-1">
      <p>${e.fit ? pill(e.fit) : ''} <span class="text-sm text-gray-700 dark:text-gray-300">${metricLine(r.pick)}</span></p>
      ${gainLine(r.pick, r.current?.gpu.shortName)}
    </div>
    <ul class="mt-3 space-y-1 text-sm text-gray-700 dark:text-gray-300" data-assistant-reasons>${reasons}</ul>
    <div class="mt-3 space-y-2">${currentLine(r)}${below}</div>
    ${alerts}
    ${r.alternatives.length ? `<h4 class="mt-5 text-sm font-semibold text-gray-900 dark:text-gray-100">Outras opções</h4><ul class="mt-2 grid gap-2 sm:grid-cols-2">${r.alternatives.map((a) => alternative(r, a)).join('')}</ul>` : ''}
    ${actions(compareSlugs)}
    <p class="mt-4 text-xs text-gray-500 dark:text-gray-400">FPS medidos pelo TechPowerUp com qualidade máxima, sem ray tracing e sem DLSS/FSR, num processador topo de linha. O site não mostra preços; os links de compra ficam na página de cada placa.</p>
  </div>`;
}
