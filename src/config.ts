export const DEFAULTS = {
  camera: {
    distance: 120,
    height: 1020, // Doubled from 510 (was tripled from 170)
    lookHeight: 60,
    smooth: 0.2,
  },
  model: {
    scale: 0.5,
    rotationY: Math.PI, // face opposite by default
  },
  rendering: {
    environmentPreset: 'city' as const,
    shadows: true,
    wireframe: false,
    showPerformance: true,
    showModelInfo: true,
    autoRotate: false,
  },
}

export type EnvironmentPreset = 'city'|'dawn'|'night'|'park'|'studio'|'sunset'|'warehouse'

