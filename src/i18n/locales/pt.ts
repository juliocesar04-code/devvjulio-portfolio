/** Todos os textos em português. Para editar textos do site, mexa só aqui e em en.ts. */
export const pt = {
  meta: { lang: 'pt-BR' },
  monitor: {
    name: 'Júlio César',
    role: 'Desenvolvedor Web · Design · Vídeo',
    location: 'Porto Velho, RO',
    focusLabel: 'em foco',
    focusProject: 'Meu Tesoureiro',
    terminal: [
      '$ whoami',
      'julio — dev web freelancer',
      '$ stack --principal',
      'python · react · typescript',
      '$ npm run build',
      '✓ pronto em 1.2s',
      '$ echo "bora construir algo?"',
    ],
  },
  props: {
    postits: ['deploy\nsexta?', 'mais\ncafé', 'commit\ncedo'],
    phoneTime: '23:47',
  },
  hud: {
    controls: 'WASD / setas para mover · R para resetar',
    controlsTouch: 'Controle por toque (joystick) chega na etapa 5',
    stageNote: 'Etapa 1 · mesa e câmera (o carrinho chega na etapa 2)',
  },
  fallback: {
    noWebgl: 'Seu navegador não suporta WebGL. A versão leve do portfólio chega na etapa 6.',
  },
} as const;

/** Mesmo formato do pt, mas com strings livres (o en precisa seguir a estrutura). */
type Widen<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? readonly Widen<U>[]
    : { readonly [K in keyof T]: Widen<T[K]> };

export type Messages = Widen<typeof pt>;
