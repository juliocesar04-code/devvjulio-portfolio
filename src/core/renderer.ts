import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { QualitySettings } from './quality';

/**
 * Renderer + pós-processamento.
 * O bloom roda em HDR (HalfFloat) ANTES do tone mapping: só o que passa de 1.0
 * (LEDs, lâmpada, RGB do teclado) brilha. A tela do monitor fica abaixo disso de propósito.
 */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly scene: THREE.Scene,
    private readonly camera: THREE.PerspectiveCamera,
    private readonly quality: QualitySettings,
  ) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      antialias: !quality.bloom && quality.tier !== 'low',
      powerPreference: 'high-performance',
    });
    this.gl.setPixelRatio(quality.pixelRatio);
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.25;
    this.gl.shadowMap.enabled = quality.shadows;
    this.gl.shadowMap.type = THREE.PCFShadowMap;

    if (quality.bloom) this.setupComposer();
    this.resize();
  }

  private setupComposer(): void {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: this.quality.msaaSamples,
    });
    this.composer = new EffectComposer(this.gl, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 1.0);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
  }

  resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.gl.setSize(w, h, false);
    this.composer?.setPixelRatio(this.quality.pixelRatio);
    this.composer?.setSize(w, h);
    // Bloom em meia resolução: quase igual visualmente, bem mais barato.
    this.bloom?.resolution.set(w / 2, h / 2);
  }

  render(): void {
    if (this.composer) this.composer.render();
    else this.gl.render(this.scene, this.camera);
  }
}
