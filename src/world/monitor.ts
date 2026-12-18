import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../config';
import type { Messages } from '../i18n/locales/pt';
import { onLocaleChange } from '../i18n';
import { makeCanvasTexture } from './canvasTexture';
import { brushedMetal, matteBlack } from './materials';
import type { FrameInfo, Updatable } from './types';

const SCREEN_W = 7.2;
const SCREEN_H = 4.05;
const TEX_W = 1280;
const TEX_H = 720;
const CHARS_PER_SECOND = 28;
const LINE_PAUSE = 0.55;
const LOOP_PAUSE = 3.5;
const REDRAW_INTERVAL = 1 / 24;

/**
 * Monitor com tela "viva": nome, terminal digitando sozinho e o projeto em foco.
 * O canvas só é redesenhado ~24x/s e só quando algo mudou.
 */
export class Monitor implements Updatable {
  readonly group = new THREE.Group();
  private readonly screen = makeCanvasTexture(TEX_W, TEX_H);
  private text!: Messages['monitor'];
  private typed = 0; // caracteres digitados no total
  private pause = 0;
  private redrawTimer = 0;
  private cursorOn = true;
  private focusOverride: string | null = null;

  constructor() {
    this.group.name = 'monitor';
    this.build();
    onLocaleChange((m) => {
      this.text = m.monitor;
      this.typed = 0;
      this.draw(0);
    });
  }

  /** Usado nas próximas etapas: quando o carrinho entra numa zona, a tela mostra o projeto. */
  setFocus(projectName: string | null): void {
    this.focusOverride = projectName;
    this.draw(0);
  }

  private build(): void {
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 1.5, 3, 0.05), brushedMetal);
    base.position.set(0, 0.06, 0);
    const neck = new THREE.Mesh(new RoundedBoxGeometry(0.35, 2.4, 0.22, 3, 0.06), brushedMetal);
    neck.position.set(0, 1.3, -0.35);
    const bezel = new THREE.Mesh(new RoundedBoxGeometry(SCREEN_W + 0.3, SCREEN_H + 0.3, 0.26, 4, 0.08), matteBlack);
    bezel.position.set(0, 2.95, -0.18);
    for (const m of [base, neck, bezel]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }

    // A tela é "unlit": a cor do canvas é a cor final (abaixo do limiar do bloom).
    const screenMat = new THREE.MeshBasicMaterial({ map: this.screen.texture, toneMapped: false, fog: false });
    screenMat.color.setScalar(0.92);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(SCREEN_W, SCREEN_H), screenMat);
    screen.position.set(0, 2.95, -0.04);

    // Luz da tela iluminando a mesa à frente (RectAreaLight = luz de painel retangular).
    RectAreaLightUniformsLib.init();
    const glow = new THREE.RectAreaLight(PALETTE.screenCool, 3.2, SCREEN_W, SCREEN_H);
    glow.position.set(0, 2.95, 0.0);
    glow.lookAt(0, 0.5, 4);

    this.group.add(base, neck, bezel, screen, glow);
  }

  private totalChars(): number {
    return this.text.terminal.reduce((n, l) => n + l.length, 0);
  }

  update({ dt, reducedMotion }: FrameInfo): void {
    const total = this.totalChars();
    if (reducedMotion) {
      this.typed = total; // sem animação: terminal completo e estático
    } else if (this.pause > 0) {
      this.pause -= dt;
      if (this.pause <= 0 && this.typed >= total) this.typed = 0;
    } else {
      const before = this.lineIndexAt(this.typed);
      this.typed = Math.min(total, this.typed + dt * CHARS_PER_SECOND);
      const after = this.lineIndexAt(this.typed);
      if (after !== before) this.pause = LINE_PAUSE;
      if (this.typed >= total) this.pause = LOOP_PAUSE;
    }

    this.redrawTimer -= dt;
    if (this.redrawTimer <= 0) {
      this.redrawTimer = REDRAW_INTERVAL;
      this.cursorOn = reducedMotion || Math.floor(performance.now() / 500) % 2 === 0;
      this.draw(this.typed);
    }
  }

  private lineIndexAt(chars: number): number {
    let acc = 0;
    for (let i = 0; i < this.text.terminal.length; i++) {
      acc += this.text.terminal[i].length;
      if (chars < acc) return i;
    }
    return this.text.terminal.length;
  }

  private draw(typed: number): void {
    const { ctx } = this.screen;
    const t = this.text;

    // Fundo: degradê azul-noite com vinheta.
    const bg = ctx.createLinearGradient(0, 0, TEX_W, TEX_H);
    bg.addColorStop(0, '#0a1020');
    bg.addColorStop(1, '#120a1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, TEX_W, TEX_H);

    // Barra de janela.
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, 0, TEX_W, 44);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(30 + i * 26, 22, 8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText('devvjulio — zsh', 120, 29);

    // Nome e papel.
    ctx.fillStyle = '#eef3ff';
    ctx.font = '700 92px "Space Grotesk", sans-serif';
    ctx.fillText(t.name, 64, 170);
    const grad = ctx.createLinearGradient(64, 0, 760, 0);
    grad.addColorStop(0, '#22e4ff');
    grad.addColorStop(1, '#ff2bd6');
    ctx.fillStyle = grad;
    ctx.font = '500 34px "Space Grotesk", sans-serif';
    ctx.fillText(t.role, 68, 226);
    ctx.fillStyle = 'rgba(238,243,255,0.45)';
    ctx.font = '400 24px "Space Grotesk", sans-serif';
    ctx.fillText(t.location, 68, 266);

    // Terminal.
    const tx = 64;
    let ty = 340;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    this.roundRect(tx - 20, ty - 44, 760, 330, 16);
    ctx.font = '400 26px "JetBrains Mono", monospace';
    let remaining = Math.floor(typed);
    let cursorX = tx;
    let cursorY = ty;
    for (const line of t.terminal) {
      if (remaining <= 0) break;
      const shown = line.slice(0, remaining);
      remaining -= line.length;
      ctx.fillStyle = line.startsWith('$') ? '#8fe9ff' : line.startsWith('✓') ? '#5dffa8' : '#c9cfe0';
      ctx.fillText(shown, tx, ty);
      cursorX = tx + ctx.measureText(shown).width + 4;
      cursorY = ty;
      ty += 40;
    }
    if (this.cursorOn) {
      ctx.fillStyle = '#22e4ff';
      ctx.fillRect(cursorX, cursorY - 22, 14, 28);
    }

    // Cartão "em foco".
    const fx = 880;
    const fy = 340;
    ctx.strokeStyle = 'rgba(255,43,214,0.6)';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'rgba(255,43,214,0.08)';
    this.roundRect(fx, fy - 44, 340, 150, 16, true);
    ctx.fillStyle = 'rgba(238,243,255,0.5)';
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText(t.focusLabel.toUpperCase(), fx + 24, fy - 6);
    ctx.fillStyle = '#eef3ff';
    ctx.font = '700 36px "Space Grotesk", sans-serif';
    ctx.fillText(this.focusOverride ?? t.focusProject, fx + 24, fy + 50);

    // Scanlines sutis.
    ctx.fillStyle = 'rgba(255,255,255,0.018)';
    for (let y = 0; y < TEX_H; y += 4) ctx.fillRect(0, y, TEX_W, 1);

    this.screen.texture.needsUpdate = true;
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number, stroke = false): void {
    const { ctx } = this.screen;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
    if (stroke) ctx.stroke();
  }
}
