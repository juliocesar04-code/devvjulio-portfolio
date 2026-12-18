import type { Messages } from './pt';

export const en: Messages = {
  meta: { lang: 'en' },
  monitor: {
    name: 'Júlio César',
    role: 'Web Developer · Design · Video',
    location: 'Porto Velho, Brazil',
    focusLabel: 'in focus',
    focusProject: 'Meu Tesoureiro',
    terminal: [
      '$ whoami',
      'julio — freelance web dev',
      '$ stack --main',
      'python · react · typescript',
      '$ npm run build',
      '✓ ready in 1.2s',
      '$ echo "shall we build something?"',
    ],
  },
  props: {
    postits: ['deploy\nfriday?', 'more\ncoffee', 'commit\nearly'],
    phoneTime: '11:47',
  },
  hud: {
    controls: 'WASD / arrows to move · R to reset',
    controlsTouch: 'Touch controls (joystick) arrive in stage 5',
    stageNote: 'Stage 1 · desk and camera (the car arrives in stage 2)',
  },
  fallback: {
    noWebgl: 'Your browser does not support WebGL. The lite version arrives in stage 6.',
  },
};
