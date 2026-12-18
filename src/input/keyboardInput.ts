/** Estado dos controles. O carrinho (etapa 2) e o joystick mobile (etapa 5) usam a mesma interface. */
export interface ControlState {
  forward: number; // -1..1
  steer: number; // -1..1 (positivo = direita)
  brake: boolean;
}

const FORWARD = new Set(['KeyW', 'ArrowUp']);
const BACK = new Set(['KeyS', 'ArrowDown']);
const LEFT = new Set(['KeyA', 'ArrowLeft']);
const RIGHT = new Set(['KeyD', 'ArrowRight']);
const CAPTURED = new Set([...FORWARD, ...BACK, ...LEFT, ...RIGHT, 'Space']);

export class KeyboardInput {
  private readonly down = new Set<string>();
  private readonly resetHandlers = new Set<() => void>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (CAPTURED.has(e.code)) e.preventDefault();
      this.down.add(e.code);
      if (e.code === 'KeyR' && !e.repeat) this.resetHandlers.forEach((fn) => fn());
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
  }

  onReset(fn: () => void): void {
    this.resetHandlers.add(fn);
  }

  state(): ControlState {
    const any = (set: Set<string>) => [...set].some((k) => this.down.has(k));
    return {
      forward: (any(FORWARD) ? 1 : 0) - (any(BACK) ? 1 : 0),
      steer: (any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0),
      brake: this.down.has('Space'),
    };
  }
}
