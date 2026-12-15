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
  brand: '#1e3a5f',
  brandDeep: '#132840',
  accent: '#b07d2b',

  // Surfaces & lines
  surface: '#ffffff',
  surfaceMuted: '#f6f4ef',
  surfaceSunken: '#edeae3',
  line: '#e4e0d8',
  lineSoft: '#f0ede7',
  lineStrong: '#cfc9be',
  lineStronger: '#a8a093',

  // Text
  ink: '#1a2230',
  inkSoft: '#263040',
  body: '#394454',
  muted: '#505c6b',
  faint: '#68727f',
  subtle: '#98a0aa',

  // Semantic status
  success: '#0e7a5f',
  successStrong: '#0a634d',
  successDeep: '#084d3c',
  successInk: '#052e24',
  successSoft: '#edf6f2',
  successLine: '#bfe0d3',
  successLineStrong: '#8fcab5',
  warning: '#b7791f',
  warningStrong: '#96621a',
  warningDeep: '#7a4e12',
  warningInk: '#5c3a0c',
  warningSoft: '#fbf5ea',
  warningLine: '#ebd6ae',
  warningLineStrong: '#ddbb7a',
  warningFill: '#d9a441',
  danger: '#b83a32',
  dangerStrong: '#9a2e27',
  dangerDeep: '#7f2620',
  dangerInk: '#5e1b17',
  dangerSoft: '#fbf1ef',
  dangerLine: '#eccfcb',
  dangerLineStrong: '#dda8a2',
} as const;

export type DesignColorName = keyof typeof COLORS;

/** RGB tuples for canvas/PDF consumers (jsPDF setFillColor/setTextColor). */
export const RGB = {
  brand: [30, 58, 95],
  brandDeep: [19, 40, 64],
  surface: [255, 255, 255],
  surfaceSunken: [237, 234, 227],
  ink: [26, 34, 48],
  faint: [104, 114, 127],
} as const satisfies Record<string, readonly [number, number, number]>;
