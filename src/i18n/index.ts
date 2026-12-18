import { pt, type Messages } from './locales/pt';
import { en } from './locales/en';

export type Locale = 'pt' | 'en';

const LOCALES: Record<Locale, Messages> = { pt, en };
const STORAGE_KEY = 'devvjulio.locale';

function initialLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'pt' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

let current: Locale = initialLocale();
const listeners = new Set<(m: Messages) => void>();

export function messages(): Messages {
  return LOCALES[current];
}

export function locale(): Locale {
  return current;
}

export function setLocale(next: Locale): void {
  if (next === current) return;
  current = next;
  localStorage.setItem(STORAGE_KEY, next);
  document.documentElement.lang = LOCALES[next].meta.lang;
  listeners.forEach((fn) => fn(LOCALES[next]));
}

/** Chama `fn` agora e sempre que o idioma mudar. Devolve a função de cancelar. */
export function onLocaleChange(fn: (m: Messages) => void): () => void {
  listeners.add(fn);
  fn(messages());
  return () => listeners.delete(fn);
}

document.documentElement.lang = messages().meta.lang;
