import * as THREE from 'three';
import { PALETTE } from '../config';

// ---------- ruído procedural (usado para gerar a madeira em canvas) ----------
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0; i < 4; i++) {
    sum += amp * valueNoise(x, y);
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/**
 * Madeira escura gerada pixel a pixel: anéis deformados por fBm + veios finos
 * esticados no comprimento da mesa. Gera cor e rugosidade no mesmo passe.
 */
function createWoodTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const W = 1024;
  const H = 512;
  const color = document.createElement('canvas');
  const rough = document.createElement('canvas');
  color.width = rough.width = W;
  color.height = rough.height = H;
  const cctx = color.getContext('2d')!;
  const rctx = rough.getContext('2d')!;
  const cimg = cctx.createImageData(W, H);
  const rimg = rctx.createImageData(W, H);

  const dark = [22, 13, 9];
  const light = [62, 38, 24];

  for (let y = 0; y < H; y++) {
    const v = y / H;
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const warp = fbm(u * 3, v * 7) * 5;
      const rings = 0.5 + 0.5 * Math.sin((v * 34 + warp) * Math.PI);
      const streak = valueNoise(u * 9, v * 420);
      const t = Math.min(1, rings * 0.55 + streak * 0.45);
      const i = (y * W + x) * 4;
      for (let k = 0; k < 3; k++) cimg.data[i + k] = dark[k] + (light[k] - dark[k]) * t;
      cimg.data[i + 3] = 255;
      const r = 150 + t * 60; // veios mais claros = um pouco mais ásperos
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = r;
      rimg.data[i + 3] = 255;
    }
  }
  cctx.putImageData(cimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(rough);
  for (const tex of [map, roughnessMap]) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
  }
  return { map, roughnessMap };
}

let wood: THREE.MeshStandardMaterial | null = null;
export function woodMaterial(): THREE.MeshStandardMaterial {
  if (!wood) {
    const { map, roughnessMap } = createWoodTextures();
    wood = new THREE.MeshStandardMaterial({ map, roughnessMap, roughness: 1, metalness: 0 });
  }
  return wood;
}

// ---------- LED RGB (ciano ↔ magenta correndo pela posição no mundo) ----------
const ledUniforms = {
  uTime: { value: 0 },
  uIntensity: { value: 1.7 },
  uCyan: { value: new THREE.Color(PALETTE.cyan) },
  uMagenta: { value: new THREE.Color(PALETTE.magenta) },
};

/** Um único material compartilhado: fita da mesa, borda do mousepad etc. ficam sincronizados. */
export const ledMaterial = new THREE.ShaderMaterial({
  uniforms: ledUniforms,
  toneMapped: false,
  vertexShader: /* glsl */ `
    varying vec3 vWorld;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime;
    uniform float uIntensity;
    uniform vec3 uCyan;
    uniform vec3 uMagenta;
    varying vec3 vWorld;
    void main() {
      float wave = 0.5 + 0.5 * sin((vWorld.x + vWorld.z) * 0.22 - uTime * 0.7);
      vec3 col = mix(uCyan, uMagenta, smoothstep(0.15, 0.85, wave));
      float breathe = 0.85 + 0.15 * sin(uTime * 1.3);
      gl_FragColor = vec4(col * uIntensity * breathe, 1.0);
    }
  `,
});

export function updateLed(elapsed: number, reducedMotion: boolean): void {
  // Com movimento reduzido as cores param de correr (fica um degradê estático).
  ledUniforms.uTime.value = reducedMotion ? 0 : elapsed;
}

/** Material emissivo "puro" para lâmpadas e detalhes que devem passar do limiar do bloom. */
export function glowMaterial(color: THREE.ColorRepresentation, intensity: number): THREE.MeshBasicMaterial {
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  mat.color.multiplyScalar(intensity);
  return mat;
}

export const darkPlastic = new THREE.MeshStandardMaterial({ color: 0x15161c, roughness: 0.55, metalness: 0.1 });
export const matteBlack = new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.8, metalness: 0.05 });
export const brushedMetal = new THREE.MeshStandardMaterial({ color: 0x2a2d35, roughness: 0.35, metalness: 0.85 });

/** Versão discreta do LED (borda do mousepad): mesma onda de cor, brilho bem menor. */
export const ledSoftMaterial = ledMaterial.clone();
ledSoftMaterial.uniforms = { ...ledUniforms, uIntensity: { value: 0.75 } };
