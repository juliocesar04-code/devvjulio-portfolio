import { locale, onLocaleChange, setLocale } from '../i18n';
import type { QualitySettings } from '../core/quality';

/** HUD mínimo da etapa 1: dica de controles, troca de idioma e (com ?debug) o tier de qualidade. */
export function createHud(root: HTMLElement, quality: QualitySettings): void {
  root.innerHTML = `
    <header class="hud-top">
      <span class="brand">devv<span>julio</span></span>
      <button class="chip" data-action="lang" type="button"></button>
    </header>
    <footer class="hud-bottom">
      <p class="hint" data-text="controls"></p>
      <p class="stage" data-text="stage"></p>
    </footer>
  `;
  if (new URLSearchParams(location.search).has('debug')) {
    const dbg = document.createElement('p');
    dbg.className = 'debug';
    dbg.textContent = `quality: ${quality.tier} · dpr ${quality.pixelRatio.toFixed(2)}`;
    root.append(dbg);
  }

  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  const langBtn = root.querySelector<HTMLButtonElement>('[data-action="lang"]')!;
  langBtn.addEventListener('click', () => setLocale(locale() === 'pt' ? 'en' : 'pt'));

  onLocaleChange((m) => {
    root.querySelector('[data-text="controls"]')!.textContent = isTouch ? m.hud.controlsTouch : m.hud.controls;
    root.querySelector('[data-text="stage"]')!.textContent = m.hud.stageNote;
    langBtn.textContent = locale() === 'pt' ? 'EN' : 'PT';
    langBtn.setAttribute('aria-label', locale() === 'pt' ? 'Switch to English' : 'Mudar para português');
  });
}
