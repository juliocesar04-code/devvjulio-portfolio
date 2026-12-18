export type QualityTier = 'high' | 'medium' | 'low';

export interface QualitySettings {
  tier: QualityTier;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  /** Sombra da luminária (segunda luz com sombra) só no tier alto. */
  lampShadow: boolean;
  bloom: boolean;
  msaaSamples: number;
}

const WEAK_GPU = /(intel.*(hd|uhd) graphics [0-9]{3}\b|mali|adreno \(?tm\)? ?[1-5]\d\d|powervr|swiftshader|llvmpipe|software)/i;

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function readGpuName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return '';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name ?? '');
  } catch {
    return '';
  }
}

function detectTier(): QualityTier {
  const forced = new URLSearchParams(location.search).get('quality');
  if (forced === 'high' || forced === 'medium' || forced === 'low') return forced;

  const isMobile =
    window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const cores = navigator.hardwareConcurrency ?? 4;
  const weakGpu = WEAK_GPU.test(readGpuName());

  if (isMobile && (weakGpu || cores <= 4)) return 'low';
  if (isMobile || weakGpu || cores <= 4) return 'medium';
  return 'high';
}

const PRESETS: Record<QualityTier, Omit<QualitySettings, 'tier' | 'pixelRatio'> & { maxPixelRatio: number }> = {
  high: { maxPixelRatio: 2, shadows: true, shadowMapSize: 2048, lampShadow: true, bloom: true, msaaSamples: 4 },
  medium: { maxPixelRatio: 1.5, shadows: true, shadowMapSize: 1024, lampShadow: false, bloom: true, msaaSamples: 2 },
  low: { maxPixelRatio: 1, shadows: false, shadowMapSize: 512, lampShadow: false, bloom: false, msaaSamples: 0 },
};

export function detectQuality(): QualitySettings {
  const tier = detectTier();
  const { maxPixelRatio, ...rest } = PRESETS[tier];
  return { tier, pixelRatio: Math.min(window.devicePixelRatio || 1, maxPixelRatio), ...rest };
}
