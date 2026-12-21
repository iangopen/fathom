import React, { useId } from 'react';
import worldGrey from '../assets/world-grey.webp';
import { THEMES, ThemeName } from '../lib/theme';

// The chart every screen sits on (design/README.md, "The chart background"):
//   1. the page colour (on .ct-root, so it is there at first paint);
//   2. the world map, turned grey and duotoned from map-shadow to map-light,
//      at map-strength;
//   3. a flat map-filter layer at map-filter-strength;
//   4. a 5-degree latitude / longitude grid in chart-line, hairline, no
//      labels, and the compass rose bottom right at about 146px, both at
//      chart-lines opacity.
// Fixed behind the content, aria-hidden and pointer-events: none.
//
// No CSS background-image and no data: URIs: the CSP's img-src is 'self', so
// the map is an imported file (Vite emits it hashed) drawn by an SVG <image>,
// and the grid and rose are inline SVG. The image decodes asynchronously and
// never holds up first paint; until it arrives the page colour shows.
//
// The map is equirectangular (2400x1200), so map and grid share one 360x180
// coordinate system - one unit per degree - and every grid line sits on a real
// meridian or parallel however the window crops the map.
//
// The rose gets clear water, as a printed chart leaves space for one: the grid
// is masked by a radial fade centred on the rose, fully clear out to
// ROSE_CLEAR_PX and back to full strength at ROSE_FADE_PX (40% further out).
// The grid therefore sits in its own SVG whose user space is CSS pixels, so the
// mask can be placed from the bottom-right corner (a nested <svg> at x/y 100%
// puts its origin there) whatever the window size; inside it, a nested <svg>
// with the same 360x180 viewBox and slice as the map keeps the lines on their
// meridians. The map under the rose is not masked.

function channels(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => +(c / 255).toFixed(4)) as [
    number,
    number,
    number,
  ];
}

const MERIDIANS = Array.from({ length: 71 }, (_, i) => (i + 1) * 5);
const PARALLELS = Array.from({ length: 35 }, (_, i) => (i + 1) * 5);

// The rose (.ct-chart-rose): 146px square, 24px from the right and bottom, so
// its centre is 97px in from each. Its drawing is 260 units across, so one
// unit is 146 / 260 px: the outer ring (r 80) is 45px and the N / E / S / W
// letters reach about 73px. The clear zone runs to just outside the letters,
// so no line crosses any part of the rose.
const ROSE_CENTRE_PX = 24 + 146 / 2;
const ROSE_CLEAR_PX = 76;
const ROSE_FADE_PX = Math.round(ROSE_CLEAR_PX * 1.4);

export const ChartBackground: React.FC<{ theme: ThemeName }> = ({ theme }) => {
  const uid = useId().replace(/[^A-Za-z0-9_-]/g, '');
  const filterId = `fathom-duotone-${uid}`;
  const maskId = `fathom-rose-water-${uid}`;
  const fadeId = `fathom-rose-fade-${uid}`;
  const vars = THEMES[theme];
  const lo = channels(vars['--ct-map-shadow']);
  const hi = channels(vars['--ct-map-light']);
  const table = (i: number) => `${lo[i]} ${hi[i]}`;

  return (
    <div className="ct-chart" aria-hidden="true">
      <svg
        className="ct-chart-map"
        viewBox="0 0 360 180"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <filter id={filterId} colorInterpolationFilters="sRGB">
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncR type="table" tableValues={table(0)} />
              <feFuncG type="table" tableValues={table(1)} />
              <feFuncB type="table" tableValues={table(2)} />
            </feComponentTransfer>
          </filter>
        </defs>
        <image
          href={worldGrey}
          x="0"
          y="0"
          width="360"
          height="180"
          preserveAspectRatio="none"
          filter={`url(#${filterId})`}
          decoding="async"
          style={{ opacity: 'var(--ct-map-strength)' }}
        />
        <rect
          x="0"
          y="0"
          width="360"
          height="180"
          style={{ fill: 'var(--ct-map-filter)', opacity: 'var(--ct-map-filter-strength)' }}
        />
      </svg>
      <svg className="ct-chart-grid" focusable="false">
        <defs>
          <radialGradient id={fadeId}>
            <stop offset="0" stopColor="#000" />
            <stop offset={(ROSE_CLEAR_PX / ROSE_FADE_PX).toFixed(4)} stopColor="#000" />
            <stop offset="1" stopColor="#fff" />
          </radialGradient>
          <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
            <rect x="0" y="0" width="100%" height="100%" fill="#fff" />
            <svg x="100%" y="100%" overflow="visible">
              <circle
                cx={-ROSE_CENTRE_PX}
                cy={-ROSE_CENTRE_PX}
                r={ROSE_FADE_PX}
                fill={`url(#${fadeId})`}
              />
            </svg>
          </mask>
        </defs>
        <g mask={`url(#${maskId})`}>
          <svg
            viewBox="0 0 360 180"
            preserveAspectRatio="xMidYMid slice"
            width="100%"
            height="100%"
          >
            <g
              style={{ stroke: 'var(--ct-brass)', opacity: 'var(--ct-chart-lines)' }}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            >
              {MERIDIANS.map((x) => (
                <line key={`m${x}`} x1={x} y1="0" x2={x} y2="180" vectorEffect="non-scaling-stroke" />
              ))}
              {PARALLELS.map((y) => (
                <line key={`p${y}`} x1="0" y1={y} x2="360" y2={y} vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          </svg>
        </g>
      </svg>
      <svg className="ct-chart-rose" viewBox="-130 -130 260 260" focusable="false">
        <circle r="80.00" fill="none" stroke="currentColor" strokeWidth="2.19"/>
        <circle r="62.00" fill="none" stroke="currentColor" strokeWidth="4.50"/>
        <line x1="27.82" y1="-55.41" x2="50.91" y2="-50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="55.41" y1="-27.82" x2="50.91" y2="-50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="55.41" y1="27.82" x2="50.91" y2="50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="27.82" y1="55.41" x2="50.91" y2="50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="-27.82" y1="55.41" x2="-50.91" y2="50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="-55.41" y1="27.82" x2="-50.91" y2="50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="-55.41" y1="-27.82" x2="-50.91" y2="-50.91" stroke="currentColor" strokeWidth="1.1"/>
        <line x1="-27.82" y1="-55.41" x2="-50.91" y2="-50.91" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L50.91,-50.91L0.00,-15.00Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L50.91,-50.91L15.00,-0.00Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L50.91,50.91L15.00,-0.00Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L50.91,50.91L0.00,15.00Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L-50.91,50.91L0.00,15.00Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L-50.91,50.91L-15.00,0.00Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L-50.91,-50.91L-15.00,0.00Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L-50.91,-50.91L-0.00,-15.00Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L0.00,-100.00L-7.78,-7.78Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L0.00,-100.00L7.78,-7.78Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L100.00,-0.00L7.78,-7.78Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L100.00,-0.00L7.78,7.78Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L0.00,100.00L7.78,7.78Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L0.00,100.00L-7.78,7.78Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <path d="M0,0L-100.00,0.00L-7.78,7.78Z" fill="currentColor" stroke="currentColor" strokeWidth=".8"/>
        <path d="M0,0L-100.00,0.00L-7.78,-7.78Z" fill="none" stroke="currentColor" strokeWidth="1.1"/>
        <text x="0.00" y="-110.50" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="600" fontFamily="Georgia, serif">N</text>
        <text x="117.00" y="6.50" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="600" fontFamily="Georgia, serif">E</text>
        <text x="0.00" y="123.50" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="600" fontFamily="Georgia, serif">S</text>
        <text x="-117.00" y="6.50" textAnchor="middle" fill="currentColor" fontSize="18" fontWeight="600" fontFamily="Georgia, serif">W</text>
      </svg>
    </div>
  );
};
