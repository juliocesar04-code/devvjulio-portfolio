import * as THREE from 'three';
import { DESK, PALETTE } from '../config';
import type { QualitySettings } from '../core/quality';
import { Keyboard } from './keyboard';
import { createLamp } from './lamp';
import { updateLed } from './materials';
import { Monitor } from './monitor';
import { createBooks, createHeadset, createMouse, createMousepad, createPhone, createPostits, Mug, Plant } from './props';
import { createDesk } from './desk';
import type { FrameInfo, Updatable } from './types';

/**
 * Monta a mesa inteira. Layout (vista de cima, frente = +z):
 *  fundo:  livros + luminária (esq) · monitor (centro) · planta (dir)
 *  frente: caneca + headset (esq) · teclado + mouse no mousepad · celular (dir)
 *  Os espaços livres nas laterais ficam reservados para as zonas (etapa 3).
 */
export class World implements Updatable {
  readonly root = new THREE.Group();
  readonly monitor = new Monitor();
  readonly keyboard = new Keyboard();
  private readonly updatables: Updatable[] = [];

  constructor(scene: THREE.Scene, quality: QualitySettings) {
    scene.background = new THREE.Color(PALETTE.background);
    scene.fog = new THREE.FogExp2(PALETTE.background, 0.013);

    this.root.add(createDesk());
    this.addLights(quality);

    const place = (obj: THREE.Object3D, x: number, z: number, rotY = 0) => {
      obj.position.set(x, 0, z);
      obj.rotation.y = rotY;
      this.root.add(obj);
      return obj;
    };

    place(this.monitor.group, 0, -3.4, 0.32);
    place(createMousepad(11, 4.4), 0.6, 1.9);
    place(this.keyboard.group, -0.4, 1.9, -0.03);
    place(createMouse(), 4.1, 2.1, 0.15);

    const mug = new Mug();
    place(mug.group, -6.6, 2.6);
    place(createHeadset(), -7.6, -0.4, 0.5);

    const plant = new Plant();
    place(plant.group, 8.2, -3.6);
    place(createPhone(), 7.6, 2.9, -0.35);
    place(createBooks(), -5.4, -3.6, 0.1);
    place(createPostits(), 4.6, -2.9);

    place(createLamp(quality, new THREE.Vector3(3.5, 0, 3)), -8.4, -3.7);

    this.updatables.push(this.monitor, this.keyboard, mug, plant);
  }

  private addLights(quality: QualitySettings): void {
    // Ambiente bem baixo: noite, céu azulado e "chão" quente.
    this.root.add(new THREE.HemisphereLight(0x3a4a7a, 0x1a0e08, 1.1));

    // Luz principal fria (luar/quarto) que projeta as sombras da mesa toda.
    const key = new THREE.DirectionalLight(0xa9bcff, 1.9);
    key.position.set(-8, 16, 6);
    key.castShadow = quality.shadows;
    key.shadow.mapSize.setScalar(quality.shadowMapSize);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.03;
    const cam = key.shadow.camera;
    cam.left = -DESK.width / 2 - 2;
    cam.right = DESK.width / 2 + 2;
    cam.top = DESK.depth / 2 + 4;
    cam.bottom = -DESK.depth / 2 - 4;
    cam.near = 1;
    cam.far = 50;
    this.root.add(key, key.target);
  }

  update(frame: FrameInfo): void {
    updateLed(frame.elapsed, frame.reducedMotion);
    for (const u of this.updatables) u.update(frame);
  }
}
