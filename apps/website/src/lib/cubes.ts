// Provider cubes: rounded isometric blocks with a provider icon on top.
// Chrome and Zoho Mail are lit. Gmail and Outlook are greyed: they are coming soon, not supported.
// A light wanders along each lit rim on its own random path; under the pointer, the light follows it
// (src/scripts/cubes.ts moves #gPtr and sets data-ptr).
import { CHROME_PATHS } from './svg'

// Zoho Mail icon, from Zoho's own mail.svg.
const ZOHO_MAIL_PATHS = `<g transform="translate(0 0.5) scale(0.16)"><path fill="#F9B21D" d="M235.4,198.6c-4.7,0-8.5-3.8-8.5-8.5v-46.2c0-4.8-3.9-8.7-8.7-8.7H82.6c-4.8,0-8.7,3.9-8.7,8.7v9.7 c0,4.7-3.8,8.5-8.5,8.5c-4.7,0-8.5-3.8-8.5-8.5v-9.7c0-14.1,11.5-25.7,25.7-25.7h135.6c14.1,0,25.7,11.5,25.7,25.7v46.2 C243.9,194.8,240.1,198.6,235.4,198.6z"/><path fill="#226DB4" d="M269.7,292.9H31.1c-14.1,0-25.7-11.5-25.7-25.7v-67.8c0-4.7,3.8-8.5,8.5-8.5s8.5,3.8,8.5,8.5v67.8 c0,4.8,3.9,8.7,8.7,8.7h238.6c4.8,0,8.7-3.9,8.7-8.7V123.4c0-2.7-1.2-5.1-3.3-6.8L155.8,21.9c-3.2-2.5-7.6-2.5-10.8,0L25.7,116.6 c-2.1,1.6-3.3,4.1-3.3,6.8v29.1c0,3.2,1.8,6.1,4.6,7.7l119.3,63.5c2.6,1.4,5.6,1.4,8.2,0l76.9-41c4.1-2.2,9.3-0.6,11.5,3.5 c2.2,4.1,0.6,9.3-3.5,11.5l-76.9,41c-7.6,4-16.6,4-24.1,0L19,175.1c-8.4-4.5-13.6-13.2-13.6-22.7v-29.1c0-7.9,3.6-15.2,9.7-20.1 L134.4,8.6c4.5-3.6,10.2-5.6,16-5.6l0,0c5.8,0,11.4,2,16,5.6l119.3,94.7c6.2,4.9,9.7,12.2,9.7,20.1v143.9 C295.4,281.4,283.9,292.9,269.7,292.9z"/></g>`
// Gmail and Outlook: simplified stand-ins, shown greyed as coming soon.
const GMAIL_PATHS = `<path fill="#C5221F" d="M0 11v3l12 8V10L8 7C4.5 4.4 0 6.5 0 11Z"/><path fill="#4285F4" d="M0 14v24a4 4 0 0 0 4 4h8V22Z"/><path fill="#EA4335" d="M12 10v12l12 9 12-9V10l-12 9Z"/><path fill="#34A853" d="M36 22v20h8a4 4 0 0 0 4-4V14Z"/><path fill="#FBBC04" d="M36 10v12l12-8v-3c0-4.5-4.5-6.6-8-4Z"/>`
const OUTLOOK_PATHS = `<rect x="16" y="7" width="30" height="34" rx="3" fill="#28A8EA"/><path d="M16 22h30v16a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3Z" fill="#0A2767" opacity=".35"/><path d="M16 22l15 9 15-9" fill="none" stroke="#50D9FF" stroke-width="1.6"/><rect x="2" y="12" width="26" height="26" rx="3" fill="#0364B8"/><ellipse cx="15" cy="25" rx="6.2" ry="7.4" fill="none" stroke="#FFFFFF" stroke-width="3.2"/>`

const logo = (paths: string, size = 50) => `<g transform="translate(${-size / 2} ${-size / 2}) scale(${size / 48})">${paths}</g>`
const spline = (n: number) => Array(n).fill('.45 0 .55 1').join(';')

interface Cube {
  cx: number
  cy: number
  lit: boolean
  top: string
  id: string
}

// Rounded iso cube: the top face is a rounded square seen in isometric, the body is that shape swept down.
function roundCube({ cx, cy, lit, top, id }: Cube, s = 104, h = 104, r = 16) {
  const a = s / 0.866 // local square side
  const M = `matrix(0.8660 0.5 -0.8660 0.5 ${cx} ${cy})`
  const half = 0.866 * (a - 0.586 * r) // x reach of the rounded side corners
  const sq = (dy: number, extra: string) =>
    `<rect x="${-a / 2}" y="${-a / 2}" width="${a}" height="${a}" rx="${r}" transform="translate(0 ${dy}) ${M}" ${extra}/>`
  const sideTop = lit ? '#4A4C62' : '#2A2B3C'
  const sideMid = lit ? '#1A1B28' : '#141520'
  const body = `<g clip-path="url(#bc${id})">
<rect x="${cx - half - 2}" y="${cy}" width="${half + 2}" height="${h + a}" fill="url(#bl${id})"/>
<rect x="${cx}" y="${cy}" width="${half + 2}" height="${h + a}" fill="url(#br${id})"/>
<rect x="${cx - 26}" y="${cy}" width="52" height="${h + a}" fill="url(#bf${id})"/>
</g>`
  const rimGlow = `${sq(0.5, 'fill="none" stroke="#FFE9C4" stroke-width="10" opacity=".22" vector-effect="non-scaling-stroke"')}${sq(0.5, 'fill="none" stroke="#FFF3DC" stroke-width="4.5" opacity=".5" vector-effect="non-scaling-stroke"')}${sq(0.5, 'fill="none" stroke="#FFFFFF" stroke-width="2" vector-effect="non-scaling-stroke"')}`
  // Points along this cube's front rim, visited in a seeded random order, so no two cubes glow together.
  let seed = [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7)
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const v = s * 0.5774
  const pts = Array.from({ length: 6 }, () => {
    const t = rnd() * 2 - 1
    return [cx + t * s, cy + v * (1 - Math.abs(t))]
  })
  pts.push(pts[0])
  const dur = (4.5 + rnd() * 4).toFixed(1)
  const delay = (-rnd() * 8).toFixed(1)
  const values = (k: 0 | 1) => pts.map((q) => q[k].toFixed(1)).join(';')
  const spot = `<radialGradient id="gA${id}" gradientUnits="userSpaceOnUse" cx="${pts[0][0].toFixed(1)}" cy="${pts[0][1].toFixed(1)}" r="95"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/><animate attributeName="cx" values="${values(0)}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite" calcMode="spline" keySplines="${spline(6)}"/><animate attributeName="cy" values="${values(1)}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite" calcMode="spline" keySplines="${spline(6)}"/></radialGradient><mask id="mA${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="500"><rect width="600" height="500" fill="url(#gA${id})"/></mask>`
  return `<g>
<defs>
<clipPath id="bc${id}"><rect x="${cx - half}" y="${cy}" width="${2 * half}" height="${h}"/>${sq(h, '')}</clipPath>
<clipPath id="rc${id}"><rect x="${cx - s - 10}" y="${cy - 1}" width="${2 * s + 20}" height="${a}"/></clipPath>
${spot}
<linearGradient id="bl${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sideTop}"/><stop offset=".35" stop-color="${sideMid}"/><stop offset="1" stop-color="#07070C"/></linearGradient>
<linearGradient id="br${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lit ? '#3A3B4F' : '#222332'}"/><stop offset=".35" stop-color="#121320"/><stop offset="1" stop-color="#050509"/></linearGradient>
<linearGradient id="bf${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity="${lit ? 0.09 : 0.04}"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<linearGradient id="tp${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#242536"/><stop offset="1" stop-color="#14151F"/></linearGradient>
</defs>
${body}
${sq(0, `fill="url(#tp${id})" stroke="rgba(255,255,255,0.07)" stroke-width="0.8" vector-effect="non-scaling-stroke"`)}
<g clip-path="url(#rc${id})">${sq(0.5, `fill="none" stroke="rgba(255,255,255,${lit ? 0.4 : 0.2})" stroke-width="1.2" vector-effect="non-scaling-stroke"`)}<g opacity="${lit ? 1 : 0.45}"><g class="glow-auto" mask="url(#mA${id})">${rimGlow}</g><g class="glow-ptr" mask="url(#mPtr)">${rimGlow}</g></g></g>
<g transform="${M}"><g transform="rotate(-45)">${top}</g></g>
</g>`
}

export function providerCubes() {
  const off = (paths: string) => `<g filter="url(#mono)" opacity=".42">${logo(paths)}</g>`
  const cubes: Cube[] = [
    { cx: 300, cy: 108, lit: true, top: logo(CHROME_PATHS), id: 'c' },
    { cx: 184, cy: 175, lit: true, top: logo(ZOHO_MAIL_PATHS), id: 'z' },
    { cx: 416, cy: 175, lit: false, top: off(GMAIL_PATHS), id: 'g' },
    { cx: 300, cy: 242, lit: false, top: off(OUTLOOK_PATHS), id: 'o' },
  ]
  const stops = `<stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>`
  const defs = `<defs><filter id="mono"><feColorMatrix type="saturate" values="0"/></filter>
<radialGradient id="gPtr" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="170">${stops}</radialGradient>
<mask id="mPtr" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="500"><rect width="600" height="500" fill="url(#gPtr)"/></mask></defs>`
  return `<div class="cubes" data-cubes><svg viewBox="64 34 472 380" width="480" role="img" aria-label="Runs in Chrome. Zoho Mail is supported. Gmail and Outlook are coming soon.">${defs}${cubes.map((c) => roundCube(c)).join('')}</svg></div>`
}
