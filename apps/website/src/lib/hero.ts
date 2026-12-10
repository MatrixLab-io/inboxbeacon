// The hero beacon: a 3D envelope with rounded edges, built from stacked layers.
// Every 25 seconds the seal slides down, the flap opens, light rises from inside, the flap closes
// and the seal returns, then it rests closed for about 5 seconds. The stage turns towards the pointer
// (src/scripts/hero.ts sets --rx and --ry).
import { glyph } from './svg'

const W = 380
const H = 252
const R = 34
const LAYERS = 22
const STEP = 1.4

const mix = (a: string, b: string, t: number) =>
  '#' +
  [0, 2, 4]
    .map((i) =>
      Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

const spline = '.45 0 .55 1;.45 0 .55 1;.45 0 .55 1;.45 0 .55 1'

export function heroEnvelope() {
  const box = `position: absolute; left: ${-W / 2}px; top: ${-H / 2}px; width: ${W}px; height: ${H}px; border-radius: ${R}px`
  // Back to front, so each layer paints over the one behind it: a smooth, rounded rim.
  const layers = Array.from({ length: LAYERS }, (_, i) => {
    const k = LAYERS - 1 - i
    const t = k / (LAYERS - 1)
    return `<div style="${box}; transform: translateZ(${(-k * STEP).toFixed(1)}px); background: ${mix('#4A4C60', '#08080D', t)}; box-shadow: inset 0 0 0 1px rgba(255,255,255,${(0.1 * (1 - t)).toFixed(3)})"></div>`
  }).join('')

  const cx = W / 2
  const tipY = 142
  const flapH = tipY + 12
  const seam = `M22 30 L${cx - 30} ${tipY - 12} Q${cx} ${tipY + 10} ${cx + 30} ${tipY - 12} L${W - 22} 30`
  const flapPath = `M0 0 H${W} V8 L${cx + 30} ${tipY - 16} Q${cx} ${tipY + 6} ${cx - 30} ${tipY - 16} L0 8 Z`
  const svg = (h: number, body: string, extra = '') =>
    `<svg viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" style="position: absolute; left: 0; top: 0; overflow: visible${extra}" aria-hidden="true">${body}</svg>`

  // Body: the inside of the envelope (lit when open), the front pocket, and the light leaking under the flap.
  const body = svg(
    H,
    `<defs>
<linearGradient id="envBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C2D3B"/><stop offset="1" stop-color="#121219"/></linearGradient>
<linearGradient id="envFlap" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#383A4C"/><stop offset="1" stop-color="#1E1F2A"/></linearGradient>
<linearGradient id="flapIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A4A33"/><stop offset=".5" stop-color="#2A2630"/><stop offset="1" stop-color="#1A1B24"/></linearGradient>
<radialGradient id="inLight" cx=".5" cy=".05" r=".8"><stop offset="0" stop-color="#FFF4DC"/><stop offset=".35" stop-color="#FFD98A" stop-opacity=".55"/><stop offset="1" stop-color="#FFC53D" stop-opacity="0"/></radialGradient>
<linearGradient id="sealFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34364A"/><stop offset="1" stop-color="#14151D"/></linearGradient>
<filter id="seamGlow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="seamCore" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="sealShadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".55"/></filter>
<radialGradient id="seamG" gradientUnits="userSpaceOnUse" cx="40" cy="40" r="120"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/><animate attributeName="cx" values="40;${cx};${W - 40};${cx};40" dur="25s" repeatCount="indefinite" calcMode="spline" keySplines="${spline}"/><animate attributeName="cy" values="40;${tipY};40;${tipY};40" dur="25s" repeatCount="indefinite" calcMode="spline" keySplines="${spline}"/></radialGradient>
<mask id="seamSpot" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${W + 80}" height="${H + 80}"><rect x="-40" y="-40" width="${W + 80}" height="${H + 80}" fill="url(#seamG)"/></mask>
<clipPath id="envClip"><rect width="${W}" height="${H}" rx="${R}"/></clipPath>
</defs>
<g clip-path="url(#envClip)">
<rect width="${W}" height="${H}" fill="#0B0B12"/>
<rect class="inglow" width="${W}" height="${H * 0.8}" fill="url(#inLight)"/>
<path d="M0 4 L${cx - 30} ${tipY - 20} Q${cx} ${tipY} ${cx + 30} ${tipY - 20} L${W} 4 V${H} H0 Z" fill="url(#envBody)"/>
<path d="M0 4 L${cx - 30} ${tipY - 20} Q${cx} ${tipY} ${cx + 30} ${tipY - 20} L${W} 4" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1.2"/>
<path d="M14 ${H - 10} L${cx - 26} ${tipY + 40} M${W - 14} ${H - 10} L${cx + 26} ${tipY + 40}" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="2" stroke-linecap="round"/>
<g class="seamfade"><path d="${seam}" fill="none" stroke="#FFE2A8" stroke-width="14" stroke-linecap="round" stroke-linejoin="round" opacity="0.14" filter="url(#seamGlow)"/><path d="${seam}" fill="none" stroke="#FFE2A8" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity="0.6" filter="url(#seamGlow)" mask="url(#seamSpot)"/></g>
</g>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="${R - 0.5}" fill="none" stroke="rgba(255,255,255,0.14)"/>`,
  )

  const flapClip = `<defs><clipPath id="flapClip"><rect width="${W}" height="${H}" rx="${R}"/></clipPath></defs>`
  const flapFront = svg(
    flapH,
    `${flapClip}<g clip-path="url(#flapClip)"><path d="${flapPath}" fill="url(#envFlap)"/></g>
<g class="seamfade"><path d="${seam}" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/><g mask="url(#seamSpot)"><path d="${seam}" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" filter="url(#seamCore)"/><path d="${seam}" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></g></g>`,
    '; backface-visibility: hidden',
  )
  const flapBack = svg(
    flapH,
    `<g clip-path="url(#flapClip)"><path d="${flapPath}" fill="url(#flapIn)"/></g>`,
    '; backface-visibility: hidden; transform: rotateY(180deg)',
  )
  const flap = `<div class="flap" style="position: absolute; left: ${-W / 2}px; top: ${-H / 2}px; width: ${W}px; height: ${flapH}px; transform-origin: 50% 0; transform-style: preserve-3d">${flapFront}${flapBack}</div>`
  const seal = svg(
    H,
    `<g transform="translate(${cx - 31} ${tipY - 22})" filter="url(#sealShadow)"><rect width="62" height="62" rx="18" fill="url(#sealFill)"/><rect x="0.5" y="0.5" width="61" height="61" rx="17.5" fill="none" stroke="rgba(255,255,255,0.16)"/><g transform="translate(1 1) scale(1.875)">${glyph('#FFFFFF', '#FFC53D')}</g></g>`,
  )
  // The floor shadow is fixed to the stage, so it does not turn with the envelope. It breathes with the float.
  const floor = `<div class="shadowpulse hero-floor"></div><div class="hero-floor-light"></div>`

  return `<div class="stage" data-hero aria-hidden="true">
${floor}
<div class="float hero-float">
<div class="hero-turn">
${layers}
<div style="position: absolute; left: ${-W / 2}px; top: ${-H / 2}px; width: ${W}px; height: ${H}px; transform: translateZ(0.6px)">${body}</div>
<div style="position: absolute; left: 0; top: 0; transform-style: preserve-3d; transform: translateZ(1.4px)">${flap}</div>
<div style="position: absolute; left: ${-W / 2}px; top: ${-H / 2}px; width: ${W}px; height: ${H}px; transform: translateZ(2.6px)"><div class="sealmove" style="position: absolute; inset: 0">${seal}</div></div>
</div></div></div>`
}
