// Footer wordmark: one SVG, so the fill, the beam and the glowing letter edges share exact positions.
// A warm light sweeps across and back every 36 seconds; the letters fade towards the bottom.
export function bigWord() {
  const text = (attrs: string) =>
    `<text x="560" y="128" text-anchor="middle" textLength="1100" lengthAdjust="spacingAndGlyphs" style="font-family: 'Sora Variable', 'Sora', sans-serif; font-weight: 700; font-size: 158px" ${attrs}>InboxBeacon</text>`
  const sweep = (id: string, stops: string) =>
    `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="-160" cy="70" r="200">${stops}<animate attributeName="cx" values="-160;1280;-160" dur="36s" repeatCount="indefinite" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></radialGradient>`
  return `<svg class="bigword" viewBox="0 0 1120 150" width="100%" aria-hidden="true">
<defs>
<linearGradient id="bwFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2C48"/><stop offset=".6" stop-color="#17182E"/><stop offset="1" stop-color="#0B0B1A"/></linearGradient>
${sweep('bwBeam', '<stop offset="0" stop-color="#FFF4DC" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC53D" stop-opacity=".45"/><stop offset="1" stop-color="#FFC53D" stop-opacity="0"/>')}
${sweep('bwEdgeG', '<stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>')}
<linearGradient id="bwFadeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#FFFFFF" stop-opacity=".75"/><stop offset=".85" stop-color="#FFFFFF" stop-opacity=".12"/><stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
<mask id="bwFade" maskUnits="userSpaceOnUse" x="-40" y="-40" width="1200" height="230"><rect x="-40" y="0" width="1200" height="150" fill="url(#bwFadeG)"/></mask>
<mask id="bwEdge" maskUnits="userSpaceOnUse" x="-40" y="-40" width="1200" height="230"><rect x="-40" y="-40" width="1200" height="230" fill="url(#bwEdgeG)"/></mask>
<filter id="bwGlow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g mask="url(#bwFade)">
${text('fill="url(#bwFill)"')}
${text('fill="url(#bwBeam)" opacity=".8"')}
<g mask="url(#bwEdge)">${text('fill="none" stroke="#FFE6B0" stroke-width="1.6" filter="url(#bwGlow)"')}</g>
</g>
</svg>`
}
