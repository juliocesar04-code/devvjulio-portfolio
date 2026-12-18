import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../config';
import { darkPlastic, matteBlack } from './materials';
import type { FrameInfo, Updatable } from './types';

/** Layout 75% simplificado: cada linha soma 15 unidades de largura. */
const ROWS: number[][] = [
  Array(15).fill(1),
  [...Array(13).fill(1), 2],
  [1.5, ...Array(12).fill(1), 1.5],
  [1.75, ...Array(11).fill(1), 2.25],
  [2.25, ...Array(10).fill(1), 2.75],
  [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25],
];
const U = 0.32; // tamanho de 1 tecla
const GAP = 0.06;
const KEY_H = 0.16;
const PRESS_DEPTH = 0.09;
const PRESS_SPRING = 22;

interface Key {
  x: number;
  z: number;
  width: number;
  depth: number; // afundamento atual
  target: number;
}

/**
 * Teclado mecânico: teclas em InstancedMesh (1 draw call para ~85 teclas)
 * e uma "saia" de luz RGB embaixo de cada tecla, que aparece nos vãos.
 */
export class Keyboard implements Updatable {
  readonly group = new THREE.Group();
  private readonly keys: Key[] = [];
  private readonly caps: THREE.InstancedMesh;
  private readonly glow: THREE.InstancedMesh;
  private readonly tmp = new THREE.Object3D();
  private readonly color = new THREE.Color();
  private readonly cyan = new THREE.Color(PALETTE.cyan);
  private readonly magenta = new THREE.Color(PALETTE.magenta);
  private readonly violet = new THREE.Color(PALETTE.violet);
  private readonly caseTop: number;

  constructor() {
    this.group.name = 'keyboard';
    const width = 15 * U;
    const depth = ROWS.length * U;

    const shell = new THREE.Mesh(new RoundedBoxGeometry(width + 0.36, 0.34, depth + 0.36, 3, 0.08), matteBlack);
    shell.position.y = 0.17;
    shell.castShadow = true;
    shell.receiveShadow = true;
    this.group.add(shell);
    this.caseTop = 0.34;

    ROWS.forEach((row, r) => {
      let cursor = -width / 2;
      for (const w of row) {
        this.keys.push({ x: cursor + (w * U) / 2, z: -depth / 2 + U * (r + 0.5), width: w, depth: 0, target: 0 });
        cursor += w * U;
      }
    });

    const capGeo = new RoundedBoxGeometry(1, KEY_H, 1, 2, 0.035);
    this.caps = new THREE.InstancedMesh(capGeo, darkPlastic, this.keys.length);
    this.caps.castShadow = true;
    this.caps.receiveShadow = true;

    const glowMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.glow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 1), glowMat, this.keys.length);
    this.keys.forEach((_, i) => this.glow.setColorAt(i, this.cyan));

    this.group.add(this.glow, this.caps);
    this.writeMatrices();
  }

  /** Afunda as teclas dentro do raio (coordenadas de mundo). Chamado pelo carrinho na etapa 2/3. */
  pressAt(world: THREE.Vector3, radius: number): void {
    const local = this.group.worldToLocal(world.clone());
    for (const k of this.keys) {
      const dx = k.x - local.x;
      const dz = k.z - local.z;
      if (dx * dx + dz * dz < radius * radius) k.target = PRESS_DEPTH;
    }
  }

  update({ dt, elapsed, reducedMotion }: FrameInfo): void {
    const time = reducedMotion ? 0 : elapsed;
    const pulse = reducedMotion ? 1 : 0.8 + 0.35 * (0.5 + 0.5 * Math.sin(elapsed * 1.6));

    this.keys.forEach((k, i) => {
      // Mola simples: desce rápido, volta quando nada está em cima.
      k.depth += (k.target - k.depth) * Math.min(1, dt * PRESS_SPRING);
      k.target = 0;

      // Onda de cor correndo da esquerda para a direita.
      const t = 0.5 + 0.5 * Math.sin(k.x * 1.1 - time * 1.4 + k.z * 0.6);
      if (t < 0.5) this.color.copy(this.cyan).lerp(this.violet, t * 2);
      else this.color.copy(this.violet).lerp(this.magenta, (t - 0.5) * 2);
      // Tecla pressionada acende mais forte.
      this.color.multiplyScalar(pulse * (2.4 + (k.depth / PRESS_DEPTH) * 2));
      this.glow.setColorAt(i, this.color);
    });
    this.glow.instanceColor!.needsUpdate = true;
    this.writeMatrices();
  }

  private writeMatrices(): void {
    this.keys.forEach((k, i) => {
      const w = k.width * U - GAP;
      const d = U - GAP;
      this.tmp.position.set(k.x, this.caseTop + KEY_H / 2 + 0.02 - k.depth, k.z);
      this.tmp.scale.set(w, 1, d);
      this.tmp.updateMatrix();
      this.caps.setMatrixAt(i, this.tmp.matrix);

      this.tmp.position.set(k.x, this.caseTop + 0.012, k.z);
      this.tmp.scale.set(w + GAP * 0.8, 1, d + GAP * 0.8);
      this.tmp.updateMatrix();
      this.glow.setMatrixAt(i, this.tmp.matrix);
    });
    this.caps.instanceMatrix.needsUpdate = true;
    this.glow.instanceMatrix.needsUpdate = true;
  }
}
