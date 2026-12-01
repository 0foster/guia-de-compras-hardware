import type { Catalog } from '../../utils/catalog';
import type { Resolution } from '../../utils/games';
import { runAssistant, type Answers, type CaseSize, type CpuTier, type ReferenceGpu } from '../../utils/assistant';
import { renderAssistantResult } from '../../utils/assistant-render';

const w = window as unknown as { __GPU_CATALOG__?: Catalog; __REFERENCE_GPUS__?: ReferenceGpu[] };

function initAssistant() {
  const root = document.querySelector<HTMLElement>('[data-assistant]');
  const catalog = w.__GPU_CATALOG__;
  const refs = w.__REFERENCE_GPUS__ ?? [];
  if (!root || !catalog) return;

  const intro = root.querySelector<HTMLElement>('[data-assistant-intro]')!;
  const form = root.querySelector<HTMLFormElement>('[data-assistant-form]')!;
  const output = root.querySelector<HTMLElement>('[data-assistant-output]')!;
  const steps = [...root.querySelectorAll<HTMLFieldSetElement>('[data-step]')];
  const progress = root.querySelector<HTMLElement>('[data-assistant-progress]')!;
  const bar = root.querySelector<HTMLElement>('[data-assistant-bar]')!;
  const back = root.querySelector<HTMLButtonElement>('[data-assistant-action="back"]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-assistant-action="next"]')!;
  const skip = root.querySelector<HTMLButtonElement>('[data-assistant-action="skip"]')!;
  const gamesCount = root.querySelector<HTMLElement>('[data-assistant-games-count]');
  let current = 0;

  const value = (name: string) => (form.elements.namedItem(name) as RadioNodeList | HTMLSelectElement | null)?.value ?? '';

  function readAnswers(): Answers {
    const a: Answers = {};
    const res = value('a-resolution');
    if (res) a.resolution = res as Resolution;
    const hz = Number(value('a-hz'));
    if (hz) a.refreshRate = hz;
    const games = [...form.querySelectorAll<HTMLInputElement>('input[name="a-games"]:checked')].map((el) => el.value);
    if (games.length) a.games = games;
    const category = value('a-category');
    if (category) a.category = category;
    const gpu = value('a-current');
    if (gpu) a.currentGpu = gpu;
    const psu = Number(value('a-psu'));
    if (psu) a.psuWatts = psu;
    const cpu = value('a-cpu');
    if (cpu) a.cpu = cpu as CpuTier;
    const size = value('a-case');
    if (size) a.caseSize = size as CaseSize;
    return a;
  }

  function show(i: number) {
    current = i;
    steps.forEach((s, j) => s.classList.toggle('hidden', j !== i));
    progress.textContent = `Pergunta ${i + 1} de ${steps.length}`;
    bar.style.width = `${(i / steps.length) * 100}%`;
    back.disabled = i === 0;
    const optional = steps[i].dataset.optional === 'true';
    skip.classList.toggle('hidden', !optional);
    next.textContent = i === steps.length - 1 ? 'Ver resultado' : 'Próxima';
    steps[i].querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
  }

  /** Limpa a resposta de uma pergunta opcional ao pular (volta para "Não sei"). */
  function clearStep(i: number) {
    steps[i].querySelectorAll<HTMLInputElement>('input[type="radio"][value=""]').forEach((el) => (el.checked = true));
    steps[i].querySelectorAll<HTMLSelectElement>('select').forEach((el) => (el.value = ''));
  }

  function showResult() {
    const result = runAssistant(readAnswers(), catalog!, refs);
    output.innerHTML = renderAssistantResult(result);
    form.classList.add('hidden');
    output.classList.remove('hidden');
    bar.style.width = '100%';
    root!.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function open() {
    intro.classList.add('hidden');
    output.classList.add('hidden');
    form.classList.remove('hidden');
    show(0);
  }

  function close() {
    form.classList.add('hidden');
    output.classList.add('hidden');
    intro.classList.remove('hidden');
  }

  root.addEventListener('click', (e) => {
    const action = (e.target as HTMLElement).closest<HTMLElement>('[data-assistant-action]')?.dataset.assistantAction;
    switch (action) {
      case 'start':
        open();
        break;
      case 'close':
        close();
        break;
      case 'back':
        if (current > 0) show(current - 1);
        break;
      case 'skip':
        clearStep(current);
      // falls through
      case 'next':
        if (current < steps.length - 1) show(current + 1);
        else showResult();
        break;
      case 'edit':
        output.classList.add('hidden');
        form.classList.remove('hidden');
        show(0);
        break;
      case 'restart':
        form.reset();
        if (gamesCount) gamesCount.textContent = '';
        open();
        break;
    }
  });

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', () => {
    const n = form.querySelectorAll('input[name="a-games"]:checked').length;
    if (gamesCount) gamesCount.textContent = n ? `(${n})` : '';
  });

  // Link direto: /#assistente abre o painel (ao carregar a página ou ao trocar só o "#").
  const openFromHash = () => {
    if (window.location.hash === '#assistente' && form.classList.contains('hidden') && output.classList.contains('hidden')) {
      open();
      root.scrollIntoView({ block: 'start' });
    }
  };
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
}

document.addEventListener('DOMContentLoaded', initAssistant);
