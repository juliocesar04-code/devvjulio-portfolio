import * as THREE from 'three';
import { PALETTE } from '../config';
import type { QualitySettings } from '../core/quality';
import { brushedMetal, glowMaterial, matteBlack } from './materials';

/**
 * Luminária articulada com luz real (SpotLight com sombra no tier alto).
 * `aim` é o ponto da mesa para onde ela aponta, em coordenadas do grupo.
 */
export function createLamp(quality: QualitySettings, aim: THREE.Vector3): THREE.Group {
  const g = new THREE.Group();
  g.name = 'lamp';

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.18, 32), matteBlack);
  base.position.y = 0.09;
  g.add(base);

  const joint = (p: THREE.Vector3) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), brushedMetal);
    s.position.copy(p);
    g.add(s);
  };
  const arm = (a: THREE.Vector3, b: THREE.Vector3) => {
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 12), brushedMetal);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(m);
  };

  const p0 = new THREE.Vector3(0, 0.18, 0);
  const p1 = new THREE.Vector3(0.6, 3.4, 0.3);
  const p2 = new THREE.Vector3(2.4, 4.6, 1.0);
  arm(p0, p1);
  arm(p1, p2);
  [p0, p1, p2].forEach(joint);

  // Cúpula apontando para o alvo.
  const dir = aim.clone().sub(p2).normalize();
  const head = new THREE.Group();
  head.position.copy(p2);
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 0.8, 32, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide }),
  );
  shade.position.y = -0.2;
  shade.rotation.x = Math.PI; // boca do cone para baixo
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), glowMaterial(PALETTE.lampWarm, 4));
  bulb.position.y = -0.45;
  head.add(shade, bulb);
  g.add(head);

  g.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o !== bulb) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  const light = new THREE.SpotLight(PALETTE.lampWarm, 160, 22, 0.62, 0.7, 1.6);
  light.position.copy(p2).addScaledVector(dir, 0.5);
  light.target.position.copy(aim);
  light.castShadow = quality.lampShadow;
  light.shadow.mapSize.setScalar(1024);
  light.shadow.radius = 6;
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.03;
  g.add(light, light.target);
  return g;
}
