import type * as THREE from 'three';

export interface FrameInfo {
  dt: number;
  elapsed: number;
  camera: THREE.Camera;
  reducedMotion: boolean;
}

/** Tudo que anima na cena implementa isto. */
export interface Updatable {
  update(frame: FrameInfo): void;
}
