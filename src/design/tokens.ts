/**
 * Design identity — TypeScript mirror of the design tokens.
 *
 * Single source of truth for values that must be consumed outside CSS
 * (inline SVG fills/strokes, jsPDF RGB tuples, PWA manifest colors in
 * vite.config.ts). The CSS counterpart lives in `01-tokens.css` and MUST
 * be kept in sync with the hex values below.
 *
 * Static assets that cannot import this module are documented mirrors and
 * must be updated by hand when the brand color changes:
 * - `index.html` → <meta name="theme-color">
 * - `public/icon.svg` → the logo fills/strokes
 */
export const COLORS = {
  // Brand identity
  brand: '#1e3a8a',
  brandDeep: '#172554',
  accent: '#f59e0b',

  // Surfaces & lines
  surface: '#ffffff',
  surfaceMuted: '#f8fafc',
  surfaceSunken: '#f1f5f9',
  line: '#e2e8f0',
  lineSoft: '#f1f5f9',
  lineStrong: '#cbd5e1',
  lineStronger: '#94a3b8',

  // Text
  ink: '#0f172a',
  inkSoft: '#1e293b',
  body: '#334155',
  muted: '#475569',
  faint: '#64748b',
  subtle: '#94a3b8',

  // Semantic status
  success: '#059669',
  successStrong: '#047857',
  successDeep: '#065f46',
  successInk: '#022c22',
  successSoft: '#ecfdf5',
  successLine: '#a7f3d0',
  successLineStrong: '#6ee7b7',
  warning: '#d97706',
  warningStrong: '#b45309',
  warningDeep: '#92400e',
  warningInk: '#78350f',
  warningSoft: '#fffbeb',
  warningLine: '#fde68a',
  warningLineStrong: '#fcd34d',
  warningFill: '#f59e0b',
  danger: '#dc2626',
  dangerStrong: '#b91c1c',
  dangerDeep: '#991b1b',
  dangerInk: '#7f1d1d',
  dangerSoft: '#fef2f2',
  dangerLine: '#fecaca',
  dangerLineStrong: '#fca5a5',
} as const;

export type DesignColorName = keyof typeof COLORS;

/** RGB tuples for canvas/PDF consumers (jsPDF setFillColor/setTextColor). */
export const RGB = {
  brand: [30, 58, 138],
  brandDeep: [23, 37, 84],
  surface: [255, 255, 255],
  surfaceSunken: [241, 245, 249],
  ink: [15, 23, 42],
  faint: [100, 116, 139],
} as const satisfies Record<string, readonly [number, number, number]>;
