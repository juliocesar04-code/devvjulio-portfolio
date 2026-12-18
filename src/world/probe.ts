import * as THREE from 'three';
import { DESK, PALETTE } from '../config';
import type { ControlState } from '../input/keyboardInput';
import { glowMaterial } from './materials';

const SPEED = 5;
const HOVER_Y = 0.45;

/**
 * TEMPORÁRIO (etapa 1): uma esfera de luz que você pilota para testar a câmera
 * e ver a iluminação passando pelos objetos. Sai na etapa 2, quando entra o carrinho.
 */
export class Probe {
  readonly mesh: THREE.Mesh;
  private readonly start = new THREE.Vector3(0.5, HOVER_Y, 0.2);

  constructor() {
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), glowMaterial(PALETTE.cyan, 3));
    this.mesh.add(new THREE.PointLight(PALETTE.cyan, 6, 5, 1.5));
    this.reset();
  }

  reset(): void {
    this.mesh.position.copy(this.start);
  }

  update(dt: number, controls: ControlState, forward: THREE.Vector3, elapsed: number): void {
    const right = new THREE.Vector3(-forward.z, 0, forward.x);
    const move = forward.clone().multiplyScalar(controls.forward).addScaledVector(right, controls.steer);
    if (move.lengthSq() > 0) this.mesh.position.addScaledVector(move.normalize(), SPEED * dt);
    const p = this.mesh.position;
    p.x = THREE.MathUtils.clamp(p.x, -DESK.width / 2 + 0.3, DESK.width / 2 - 0.3);
    p.z = THREE.MathUtils.clamp(p.z, -DESK.depth / 2 + 0.3, DESK.depth / 2 - 0.3);
    p.y = HOVER_Y + Math.sin(elapsed * 3) * 0.05;
  }
}
