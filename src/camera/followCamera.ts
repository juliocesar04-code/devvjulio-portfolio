import * as THREE from 'three';
import { CAMERA } from '../config';

/**
 * Câmera isométrica (perspectiva com FOV baixo) que segue um alvo com
 * amortecimento exponencial — independente do frame rate.
 */
export class FollowCamera {
  readonly camera = new THREE.PerspectiveCamera(CAMERA.fov, 1, 0.5, 200);
  private readonly offset = new THREE.Vector3(CAMERA.offset.x, CAMERA.offset.y, CAMERA.offset.z);
  private readonly focus = new THREE.Vector3();
  private zoom = 1;
  private targetZoom = 1;

  constructor(start: THREE.Vector3) {
    this.focus.copy(start);
    window.addEventListener(
      'wheel',
      (e) => {
        this.targetZoom = THREE.MathUtils.clamp(this.targetZoom * (1 + Math.sign(e.deltaY) * 0.08), CAMERA.minZoom, CAMERA.maxZoom);
      },
      { passive: true },
    );
    this.apply();
  }

  /** Direção "para frente" no chão, do ponto de vista da câmera (para controles relativos à tela). */
  groundForward(out = new THREE.Vector3()): THREE.Vector3 {
    return out.set(-this.offset.x, 0, -this.offset.z).normalize();
  }

  update(dt: number, target: THREE.Vector3): void {
    const k = 1 - Math.exp(-dt * CAMERA.damping);
    this.focus.lerp(target, k);
    this.zoom += (this.targetZoom - this.zoom) * k;
    this.apply();
  }

  private apply(): void {
    // Tela em pé (celular): afasta proporcionalmente à estreiteza da tela e sobe a câmera
    // (visão mais de cima), assim a mesa ocupa a altura que sobra em vez de cortar nas laterais.
    const aspect = this.camera.aspect;
    const distance = aspect < 1 ? THREE.MathUtils.clamp(0.82 / aspect, 1, 1.9) : 1;
    const lift = aspect < 1 ? 1.4 : 1;
    this.camera.position.set(
      this.focus.x + this.offset.x * distance * this.zoom,
      this.focus.y + this.offset.y * distance * lift * this.zoom,
      this.focus.z + this.offset.z * distance * this.zoom,
    );
    this.camera.lookAt(this.focus);
  }
}
