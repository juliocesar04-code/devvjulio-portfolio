import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../config';
import { onLocaleChange } from '../i18n';
import { makeCanvasTexture } from './canvasTexture';
import { darkPlastic, glowMaterial, ledSoftMaterial, matteBlack } from './materials';
import type { FrameInfo, Updatable } from './types';

function shadowed<T extends THREE.Object3D>(obj: T): T {
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return obj;
}

/** Mousepad grande com borda de LED (mesmo material da fita da mesa). */
export function createMousepad(width: number, depth: number): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new RoundedBoxGeometry(width, 0.05, depth, 2, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x0f1118, roughness: 0.97 }),
  );
  pad.position.y = 0.025;
  pad.receiveShadow = true;
  g.add(pad);
  const t = 0.035;
  const edges: [number, number, number, number][] = [
    [width, t, 0, depth / 2],
    [width, t, 0, -depth / 2],
    [t, depth, width / 2, 0],
    [t, depth, -width / 2, 0],
  ];
  for (const [w, d, x, z] of edges) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, d), ledSoftMaterial);
    e.position.set(x, 0.03, z);
    g.add(e);
  }
  return g;
}

export function createMouse(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), darkPlastic);
  body.scale.set(0.62, 0.38, 1);
  body.position.y = 0.17;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.28), glowMaterial(PALETTE.cyan, 2.2));
  strip.position.set(0, 0.36, -0.12);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 16), matteBlack);
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.36, -0.22);
  g.add(body, strip, wheel);
  return shadowed(g);
}

export function createHeadset(): THREE.Group {
  const g = new THREE.Group();
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.07, 12, 40, Math.PI), matteBlack);
  band.position.y = 0.3;
  g.add(band);
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 28), darkPlastic);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.75, 0.3, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 28), glowMaterial(PALETTE.magenta, 2));
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 0.87, 0.3, 0);
    g.add(cup, ring);
  }
  return shadowed(g);
}

export function createPhone(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.07, 1.6, 3, 0.03), matteBlack);
  body.position.y = 0.035;
  const { ctx, texture } = makeCanvasTexture(256, 512);
  onLocaleChange((m) => {
    const grad = ctx.createLinearGradient(0, 0, 256, 512);
    grad.addColorStop(0, '#16224a');
    grad.addColorStop(1, '#3a0f3a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '600 64px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.props.phoneTime, 128, 150);
    ctx.font = '400 20px "Space Grotesk", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillText('devvjulio', 128, 186);
    texture.needsUpdate = true;
  });
  const screenMat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
  screenMat.color.setScalar(0.7);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.5), screenMat);
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.072;
  g.add(body, screen);
  return shadowed(g);
}

const POSTIT_COLORS = ['#ffe066', '#ff8fd8', '#7ff0ff'];
export function createPostits(): THREE.Group {
  const g = new THREE.Group();
  const placements: [number, number, number][] = [
    [0, 0, 0.12],
    [0.95, 0.15, -0.18],
    [0.4, 0.95, 0.3],
  ];
  placements.forEach(([x, z, rot], i) => {
    const { ctx, texture } = makeCanvasTexture(256, 256);
    onLocaleChange((m) => {
      ctx.fillStyle = POSTIT_COLORS[i];
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, 0, 256, 34);
      ctx.fillStyle = '#1b1b2a';
      ctx.font = '600 42px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      m.props.postits[i].split('\n').forEach((line, l) => ctx.fillText(line, 128, 115 + l * 52));
      texture.needsUpdate = true;
    });
    const note = new THREE.Mesh(
      new THREE.BoxGeometry(0.8, 0.012, 0.8),
      new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9 }),
    );
    note.position.set(x, 0.006 + i * 0.002, z);
    note.rotation.y = rot;
    note.receiveShadow = true;
    g.add(note);
  });
  return g;
}

/** Pilha de livros: miolo creme em três lados, capa colorida nos outros. */
export function createBooks(): THREE.Group {
  const g = new THREE.Group();
  const pages = new THREE.MeshStandardMaterial({ color: 0xd9d0bb, roughness: 0.95 });
  const specs: [number, number, number, number, number][] = [
    [2.2, 0.32, 1.6, 0x1d2b55, 0.05],
    [2.0, 0.26, 1.5, 0x5a1d4a, -0.12],
    [1.8, 0.3, 1.35, 0x18484a, 0.2],
  ];
  let y = 0;
  for (const [w, h, d, color, rot] of specs) {
    const cover = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
    // ordem das faces do BoxGeometry: +x, -x, +y, -y, +z, -z
    const book = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, cover, cover, cover, pages, pages]);
    book.position.y = y + h / 2;
    book.rotation.y = rot;
    y += h;
    g.add(book);
  }
  return shadowed(g);
}

/** Caneca com vapor animado em shader (billboards que sempre encaram a câmera). */
export class Mug implements Updatable {
  readonly group = new THREE.Group();
  private readonly steam: THREE.Mesh[] = [];
  private readonly steamUniforms = { uTime: { value: 0 } };

  constructor() {
    const ceramic = new THREE.MeshStandardMaterial({ color: 0xe9e6ef, roughness: 0.35 });
    const profile = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.45, 0.05),
      new THREE.Vector2(0.45, 1.0),
      new THREE.Vector2(0.4, 1.0),
      new THREE.Vector2(0.4, 0.1),
      new THREE.Vector2(0, 0.1),
    ];
    const cup = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), ceramic);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 24, Math.PI), ceramic);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set(0.45, 0.52, 0);
    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 32),
      new THREE.MeshStandardMaterial({ color: 0x1a0d06, roughness: 0.15 }),
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.y = 0.86;
    this.group.add(shadowed(cup), shadowed(handle), coffee);

    const steamMat = new THREE.ShaderMaterial({
      uniforms: this.steamUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) {
          vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec2 uv = vUv;
          uv.x += (n(vec2(uv.y * 3.0 - uTime * 0.6, uTime * 0.2)) - 0.5) * 0.35 * uv.y;
          float wisp = n(vec2(uv.x * 4.0, uv.y * 3.0 - uTime * 0.9));
          float shape = smoothstep(0.5, 0.0, abs(uv.x - 0.5)) * smoothstep(0.0, 0.25, uv.y) * smoothstep(1.0, 0.45, uv.y);
          float a = smoothstep(0.45, 0.85, wisp) * shape * 0.16;
          gl_FragColor = vec4(vec3(0.9, 0.92, 1.0), a);
        }
      `,
    });
    for (let i = 0; i < 2; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.6), steamMat);
      s.position.set(i * 0.08 - 0.04, 1.75, 0);
      this.steam.push(s);
      this.group.add(s);
    }
  }

  update({ elapsed, camera, reducedMotion }: FrameInfo): void {
    // Movimento reduzido: o vapor desacelera bastante, em vez de sumir.
    this.steamUniforms.uTime.value = reducedMotion ? elapsed * 0.15 : elapsed;
    for (const s of this.steam) s.quaternion.copy(camera.quaternion);
  }
}

/** Planta com folhas curvas geradas por Shape + dobra nos vértices; balança de leve. */
export class Plant implements Updatable {
  readonly group = new THREE.Group();
  private readonly leaves: { mesh: THREE.Mesh; phase: number; baseX: number }[] = [];

  constructor() {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.42, 0.9, 32),
      new THREE.MeshStandardMaterial({ color: 0x23242c, roughness: 0.7 }),
    );
    pot.position.y = 0.45;
    const soil = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x1b120b, roughness: 1 }),
    );
    soil.rotation.x = -Math.PI / 2;
    soil.position.y = 0.86;
    this.group.add(shadowed(pot), soil);

    const leafGeo = this.leafGeometry();
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f7a45, roughness: 0.55, side: THREE.DoubleSide });
    const count = 13;
    for (let i = 0; i < count; i++) {
      const pivot = new THREE.Group();
      pivot.position.y = 0.85;
      pivot.rotation.y = (i / count) * Math.PI * 2 + (i % 3) * 0.3;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      const baseX = 0.25 + (i % 4) * 0.12;
      leaf.rotation.x = baseX;
      leaf.scale.setScalar(0.8 + (i % 5) * 0.12);
      leaf.castShadow = true;
      pivot.add(leaf);
      this.group.add(pivot);
      this.leaves.push({ mesh: leaf, phase: i * 1.7, baseX });
    }
  }

  private leafGeometry(): THREE.BufferGeometry {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.32, 0.6, 0, 1.4);
    s.quadraticCurveTo(-0.32, 0.6, 0, 0);
    const geo = new THREE.ShapeGeometry(s, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setZ(i, y * y * 0.28); // folha arqueando para fora
    }
    geo.computeVertexNormals();
    return geo;
  }

  update({ elapsed, reducedMotion }: FrameInfo): void {
    if (reducedMotion) return;
    for (const l of this.leaves) l.mesh.rotation.x = l.baseX + Math.sin(elapsed * 0.9 + l.phase) * 0.035;
  }
}
