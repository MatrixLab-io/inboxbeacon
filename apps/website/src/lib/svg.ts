// Inline SVG used across the site: icons, the InboxBeacon mark, the GitHub tile and the MatrixLab mark.
// Strings, so components can place them with set:html and pages ship no icon font or image requests.

export const COLORS = {
  bg: '#06071A',
  panel: '#0D0F2B',
  panel2: '#13153A',
  fg: '#EEF0FF',
  muted: '#A3A7C9',
  subtle: '#71759C',
  accent: '#A5B4FC',
  beam: '#FFC53D',
  green: '#00D645',
}

// Status colours: text, background, icon or dot. Same as the extension's dark theme.
export const STATUS = {
  detected: { fg: '#00D645', bg: '#12363C', dot: '#00D645', label: 'Detected open' },
  automated: { fg: '#FFB866', bg: '#3A2A14', dot: '#FFB866', label: 'Possible automated open' },
  none: { fg: '#A9ADCB', bg: '#22254A', dot: '#A9ADCB', label: 'No detected open' },
  unavailable: { fg: '#FF9A92', bg: '#3A1D26', dot: '#FF9A92', label: 'Tracking unavailable' },
} as const
export type Status = keyof typeof STATUS

// Lucide-style stroke icons, 24 by 24.
export const ICONS = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  text: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  subject: '<path d="M4 7h16M4 12h10M4 17h7"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bot: '<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  bug: '<rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 20v-9M3 13h5M16 13h5M4 7l4 3M20 7l-4 3M4 19l4-3M20 19l-4-3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  toggle: '<rect x="2" y="7" width="20" height="10" rx="5"/><circle cx="16" cy="12" r="2.5"/>',
  eyeOff:
    '<path d="M10.7 5.1A10.7 10.7 0 0 1 12 5c7 0 10 7 10 7a13.2 13.2 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M2 2l20 20"/>',
  server:
    '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  open: '<path d="M21.2 8.4a2 2 0 0 1 .8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0z"/><path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  send: '<path d="M14.5 21.7a.5.5 0 0 0 .9 0l6.5-19a.5.5 0 0 0-.6-.6l-19 6.5a.5.5 0 0 0 0 .9l7.9 3.2a2 2 0 0 1 1.1 1.1z"/><path d="m21.9 2.1-11 11"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V5l8-3 8 3z"/><path d="m9 12 2 2 4-4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  coffee: '<path d="M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
} as const
export type IconName = keyof typeof ICONS

export const icon = (name: IconName, size = 18) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink: 0">${ICONS[name]}</svg>`

// The mark: a lowercase "b" for Beacon. The stem is the tower, the bowl a signal ring, the dot the light.
export const glyph = (stroke: string, dot: string, width = 3.2, animate = true) =>
  `<g fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round">${animate ? '<circle class="lg-ripple" cx="17" cy="19" r="6.2" stroke-width="1.5"/>' : ''}<path d="M10 6.5V25.2"/><circle cx="17" cy="19" r="6.2"/></g><circle${animate ? ' class="lg-dot"' : ''} cx="17" cy="19" r="2.3" fill="${dot}"/>`

let markId = 0
/** The mark on its charcoal tile, as on the website. */
export function logoMark(size = 30) {
  const id = `lm${markId++}`
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 32 32" style="flex-shrink: 0; overflow: visible"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3C52"/><stop offset="1" stop-color="#15161F"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#${id})"/><rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="rgba(255,255,255,.16)"/>${glyph('#FFFFFF', '#FFC53D')}</svg>`
}

// Chrome logo, built from its geometry: three segments bounded by tangents to the white ring, blue centre.
export const CHROME_PATHS = `<circle cx="24" cy="24" r="22" fill="#FFFFFF"/><path fill="#EA4335" d="M24 14H43.6A22 22 0 0 0 5.54 12.03L15.34 29A10 10 0 0 1 24 14Z"/><path fill="#FBBC04" d="M32.66 29L22.86 45.97A22 22 0 0 0 43.6 14H24A10 10 0 0 1 32.66 29Z"/><path fill="#34A853" d="M15.34 29L5.54 12.03A22 22 0 0 0 22.86 45.97L32.66 29A10 10 0 0 1 15.34 29Z"/><circle cx="24" cy="24" r="8" fill="#4285F4"/>`
export const chrome = (size = 20) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 48 48" style="flex-shrink: 0">${CHROME_PATHS}</svg>`

const GITHUB_PATH =
  'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12'
/** GitHub mark on a white tile with a soft glow. */
export const githubTile = (size = 22) =>
  `<span class="gtile" style="width: ${size}px; height: ${size}px; border-radius: ${Math.round(size * 0.28)}px"><svg aria-hidden="true" width="${Math.round(size * 0.68)}" height="${Math.round(size * 0.68)}" viewBox="0 0 24 24"><path fill="#0D0F1A" d="${GITHUB_PATH}"/></svg></span>`

/** An icon on a tile that glows in its colour. */
export const glowIcon = (name: IconName, color: string = COLORS.accent, size = 40) =>
  `<span class="gico" style="--c: ${color}; width: ${size}px; height: ${size}px; border-radius: ${Math.round(size * 0.3)}px">${icon(name, Math.round(size * 0.45))}</span>`

/** MatrixLab mark, as on matrixlab.it: three cells and the rotated lab cell. */
export const matrixLabMark = (size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true" class="ml-anim" style="flex-shrink: 0"><rect class="ml-cell" x="5" y="5" width="10" height="10" rx="3" fill="#FFFFFF"/><rect class="ml-cell" x="17" y="5" width="10" height="10" rx="3" fill="#FFFFFF"/><rect class="ml-cell" x="5" y="17" width="10" height="10" rx="3" fill="#FFFFFF"/><rect class="ml-lab" x="17.5" y="17.5" width="9" height="9" rx="2.6" fill="#2DD4BF"/></svg>`
