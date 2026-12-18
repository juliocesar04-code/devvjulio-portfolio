/** Medidas do mundo (1 unidade ≈ 10 cm). O tampo da mesa fica em y = 0. */
export const DESK = {
  width: 20,
  depth: 10,
  thickness: 0.6,
  legHeight: 12,
} as const;

/** Paleta RGB do setup: ciano e magenta, sem exagero. */
export const PALETTE = {
  background: 0x07070c,
  cyan: 0x22e4ff,
  magenta: 0xff2bd6,
  violet: 0x7b5cff,
  lampWarm: 0xffc98f,
  screenCool: 0x6fb6ff,
} as const;

export const CAMERA = {
  fov: 32,
  /** Direção isométrica (de cima, frente-direita). */
  offset: { x: 8.5, y: 15, z: 14 },
  damping: 4.5,
  minZoom: 0.55,
  maxZoom: 1.45,
} as const;
