/** Respeita prefers-reduced-motion e reage se a preferência mudar com a página aberta. */
const query = window.matchMedia('(prefers-reduced-motion: reduce)');
let reduced = query.matches;
query.addEventListener('change', (e) => {
  reduced = e.matches;
});

export function prefersReducedMotion(): boolean {
  return reduced;
}
