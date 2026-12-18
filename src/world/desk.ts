import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { DESK, PALETTE } from '../config';
import { brushedMetal, ledMaterial, woodMaterial } from './materials';

/** Tampo de madeira, pernas, chão, parede e a fita de LED nas bordas. */
export function createDesk(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'desk';

  const top = new THREE.Mesh(
    new RoundedBoxGeometry(DESK.width, DESK.thickness, DESK.depth, 4, 0.08),
    woodMaterial(),
  );
  top.position.y = -DESK.thickness / 2;
  top.receiveShadow = true;
  top.castShadow = true;
  group.add(top);

  // Pernas metálicas (aparecem quando a câmera se afasta ou o carrinho cai).
  const legGeo = new THREE.BoxGeometry(0.5, DESK.legHeight, 0.5);
  const lx = DESK.width / 2 - 0.9;
  const lz = DESK.depth / 2 - 0.9;
  for (const [x, z] of [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]]) {
    const leg = new THREE.Mesh(legGeo, brushedMetal);
    leg.position.set(x, -DESK.thickness - DESK.legHeight / 2, z);
    leg.castShadow = true;
    group.add(leg);
  }

  group.add(createLedStrip());
  group.add(createRoom());
  return group;
}

/** Fita de LED colada na lateral do tampo (frente, esquerda e direita). */
function createLedStrip(): THREE.Group {
  const strip = new THREE.Group();
  const h = 0.09;
  const y = -DESK.thickness * 0.5;
  const out = 0.01;
  const front = new THREE.Mesh(new THREE.BoxGeometry(DESK.width - 0.3, h, 0.04), ledMaterial);
  front.position.set(0, y, DESK.depth / 2 + out);
  strip.add(front);
  for (const side of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, h, DESK.depth - 0.3), ledMaterial);
    s.position.set(side * (DESK.width / 2 + out), y, 0);
    strip.add(s);
  }

  // O LED "vaza" luz no chão e nas pernas: duas luzes pontuais baratas, sem sombra.
  const cyan = new THREE.PointLight(PALETTE.cyan, 18, 16, 1.6);
  cyan.position.set(-DESK.width * 0.3, -1.4, DESK.depth / 2 + 0.6);
  const magenta = new THREE.PointLight(PALETTE.magenta, 18, 16, 1.6);
  magenta.position.set(DESK.width * 0.3, -1.4, DESK.depth / 2 + 0.6);
  strip.add(cyan, magenta);
  return strip;
}

/** Chão e parede escuros, só para dar profundidade (a névoa dissolve as bordas). */
function createRoom(): THREE.Group {
  const room = new THREE.Group();
  const floorY = -DESK.thickness - DESK.legHeight;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x0d0d13, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = floorY;
  floor.receiveShadow = true;
  room.add(floor);

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 60),
    new THREE.MeshStandardMaterial({ color: 0x0b0b12, roughness: 0.95 }),
  );
  wall.position.set(0, floorY + 30, -DESK.depth / 2 - 3);
  wall.receiveShadow = true;
  room.add(wall);
  return room;
}
