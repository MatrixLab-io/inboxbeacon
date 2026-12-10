// The takeaway cup in the "Keep the beacon lit" card: flat with soft shading, the beacon mark on the sleeve.
// Every few seconds it hops (squash, jump, lid pops, land); steam rises from the sip hole. CSS in site.css.
import { glyph } from './svg'

const CUP = 'M78 112 L222 112 L208 258 Q207 266 199 266 L101 266 Q93 266 92 258 Z'
const steam = (x: number, delay: number) =>
  `<path class="steam" style="animation-delay: ${delay}s" d="M${x} 74 C${x - 12} 60 ${x + 12} 48 ${x} 34 S${x - 10} 12 ${x} 0" fill="none" stroke="url(#stG)" stroke-width="7" stroke-linecap="round" filter="url(#stBlur)"/>`

export function coffeeCup() {
  return `<svg class="cup" viewBox="0 0 300 300" width="300" height="300" aria-hidden="true">
<defs>
<linearGradient id="cupBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C98A52"/><stop offset=".22" stop-color="#D99A60"/><stop offset=".23" stop-color="#C07B42"/><stop offset=".78" stop-color="#B06D38"/><stop offset=".79" stop-color="#9A5C2D"/><stop offset="1" stop-color="#8E5428"/></linearGradient>
<linearGradient id="sleeve" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".22" stop-color="#FFFFFF"/><stop offset=".23" stop-color="#F3F0EA"/><stop offset=".78" stop-color="#EAE6DE"/><stop offset=".79" stop-color="#D9D3C8"/><stop offset="1" stop-color="#D2CBBF"/></linearGradient>
<linearGradient id="lidTop" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E4E7EF"/><stop offset=".3" stop-color="#D3D7E2"/><stop offset=".31" stop-color="#C6CAD6"/><stop offset="1" stop-color="#AEB3C2"/></linearGradient>
<linearGradient id="lidRim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF0F6"/><stop offset=".6" stop-color="#D2D6E1"/><stop offset="1" stop-color="#A9AEBD"/></linearGradient>
<linearGradient id="stG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFE2A8" stop-opacity="0"/><stop offset=".15" stop-color="#FFEFD0" stop-opacity="1"/><stop offset="1" stop-color="#FFC53D" stop-opacity="0"/></linearGradient>
<radialGradient id="cupHalo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFC53D" stop-opacity=".18"/><stop offset="1" stop-color="#FFC53D" stop-opacity="0"/></radialGradient>
<radialGradient id="cupFloor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset=".6" stop-color="#000" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<filter id="stBlur" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="floorBlur" x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>
<clipPath id="cupClip"><path d="${CUP}"/></clipPath>
</defs>
<ellipse class="halo" cx="150" cy="140" rx="140" ry="120" fill="url(#cupHalo)"/>
<ellipse class="cupshadow" cx="150" cy="272" rx="70" ry="9" fill="url(#cupFloor)" filter="url(#floorBlur)"/>
<g class="cuphop">
<g>${steam(178, 0)}${steam(162, 1.6)}</g>
<path d="${CUP}" fill="url(#cupBody)"/>
<g clip-path="url(#cupClip)">
<path d="M60 150 L240 150 L240 226 L60 226 Z" fill="url(#sleeve)"/>
<path d="M60 150 L240 150" stroke="#000" stroke-opacity=".12" stroke-width="2"/>
<path d="M60 226 L240 226" stroke="#000" stroke-opacity=".12" stroke-width="2"/>
<rect x="60" y="112" width="240" height="7" fill="#000" opacity=".14"/>
</g>
<g transform="translate(119.6 157.6) scale(1.9)">${glyph('#1E1B3A', '#F2A900')}</g>
<path d="M101 266 L199 266" stroke="#6E3F1C" stroke-width="3" stroke-linecap="round" opacity=".5"/>
<g class="cuplid">
<path d="M84 98 Q86 76 104 74 L196 74 Q214 76 216 98 Z" fill="url(#lidTop)"/>
<rect x="164" y="80" width="26" height="6" rx="3" fill="#4B4F5E"/>
<rect x="66" y="96" width="168" height="20" rx="8" fill="url(#lidRim)"/>
<rect x="66" y="96" width="168" height="20" rx="8" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1"/>
<path d="M74 101 L120 101" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity=".7"/>
</g>
</g>
</svg>`
}
