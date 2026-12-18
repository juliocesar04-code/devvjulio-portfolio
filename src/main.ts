import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import './style.css';

import * as THREE from 'three';
import { FollowCamera } from './camera/followCamera';
import { prefersReducedMotion } from './core/motion';
import { detectQuality, isWebGLAvailable } from './core/quality';
import { Renderer } from './core/renderer';
import { messages } from './i18n';
import { KeyboardInput } from './input/keyboardInput';
import { createHud } from './ui/hud';
import { Probe } from './world/probe';
import { World } from './world/world';

const MAX_DT = 1 / 20; // evita "saltos" quando a aba volta do segundo plano

async function boot(): Promise<void> {
  const ui = document.querySelector<HTMLElement>('#ui')!;

  if (!isWebGLAvailable()) {
    ui.innerHTML = `<p class="fallback">${messages().fallback.noWebgl}</p>`;
    return;
  }

  // As texturas de canvas (tela, post-its) precisam das fontes já carregadas.
  await Promise.all([
    document.fonts.load('700 92px "Space Grotesk"'),
    document.fonts.load('500 34px "Space Grotesk"'),
    document.fonts.load('400 26px "JetBrains Mono"'),
  ]).catch(() => undefined);

  const quality = detectQuality();
  const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
  const scene = new THREE.Scene();

  const probe = new Probe();
  const follow = new FollowCamera(probe.mesh.position);
  const renderer = new Renderer(canvas, scene, follow.camera, quality);
  const world = new World(scene, quality);
  scene.add(world.root, probe.mesh);

  const input = new KeyboardInput();
  input.onReset(() => probe.reset());
  createHud(ui, quality);

  window.addEventListener('resize', () => renderer.resize());

  const timer = new THREE.Timer();
  timer.connect(document);
  const forward = new THREE.Vector3();
  renderer.gl.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), MAX_DT);
    const elapsed = timer.getElapsed();
    const reducedMotion = prefersReducedMotion();

    probe.update(dt, input.state(), follow.groundForward(forward), elapsed);
    world.keyboard.pressAt(probe.mesh.position, 0.35);
    world.update({ dt, elapsed, camera: follow.camera, reducedMotion });
    follow.update(dt, probe.mesh.position);
    renderer.render();
  });
}

boot();
