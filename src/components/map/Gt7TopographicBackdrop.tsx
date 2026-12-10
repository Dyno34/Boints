import React from 'react';
import { CompassRose, PineGrove } from './MapBackdropShared';

export function Gt7TopographicBackdrop({ isDark }: { isDark: boolean }) {
  const seaDeep = isDark ? '#091E2D' : '#BCE0E4';
  const seaShallow = isDark ? '#103146' : '#D5ECEE';
  const sandShore = isDark ? '#2B353E' : '#EFE6CF';
  const canyonPlateau = isDark ? '#172836' : '#E7DEC9';
  const alpinePeak = isDark ? '#1E3546' : '#DFD3B9';
  const contourStroke = isDark ? '#38BDF8' : '#0F766E';
  const contourMuted = isDark ? '#94A3B8' : '#57534E';
  const roadFill = isDark ? '#1E3A4C' : '#FFFFFF';
  const roadEdge = isDark ? '#38BDF8' : '#94A3B8';
  const coastalRed = isDark ? '#F97316' : '#E11D48';
  const riverBlue = isDark ? '#0EA5E9' : '#38BDF8';
  const groveLeaf = isDark ? '#1D4446' : '#659B82';
  const groveTrunk = isDark ? '#334155' : '#6B5B45';

  return (
    <svg
      viewBox="0 0 1400 900"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {/* TDU-inspired ocean stipple pattern */}
        <pattern id="gt7OceanStipple" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="9" r="0.7" fill={contourStroke} opacity={isDark ? '0.24' : '0.2'} />
          <circle cx="21" cy="20" r="0.6" fill={contourStroke} opacity={isDark ? '0.18' : '0.16'} />
        </pattern>
        <pattern id="gt7ContourHatch" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="16" stroke={contourMuted} strokeWidth="0.7" opacity="0.16" />
        </pattern>
      </defs>

      {/* Plane 1: Northern Sea Bay & Horizon 5 / TDU Island Coastline */}
      <path
        d="M -1100 95 C -320 45, 250 115, 620 225 C 970 330, 1480 265, 2550 175 L 2550 -700 L -1100 -700 Z"
        fill={seaDeep}
        opacity={isDark ? '0.72' : '0.78'}
      />
      <path
        d="M -1100 110 C -320 60, 250 130, 620 240 C 970 345, 1480 280, 2550 190 L 2550 218 C 1480 308, 970 375, 620 268 C 250 160, -320 92, -1100 135 Z"
        fill={seaShallow}
        opacity="0.58"
      />
      <path
        d="M -1100 95 C -320 45, 250 115, 620 225 C 970 330, 1480 265, 2550 175 L 2550 -700 L -1100 -700 Z"
        fill="url(#gt7OceanStipple)"
      />

      {/* Southern Crescent Bay & Beach Cove (GT7 / Horizon 5) */}
      <path
        d="M -1650 1020 C -450 865, 290 795, 690 805 C 1080 815, 1620 715, 3100 910 L 3100 2500 L -1650 2500 Z"
        fill={seaDeep}
        opacity={isDark ? '0.75' : '0.8'}
      />
      <path
        d="M -1650 1020 C -450 865, 290 795, 690 805 C 1080 815, 1620 715, 3100 910 L 3100 2500 L -1650 2500 Z"
        fill="url(#gt7OceanStipple)"
      />
      {/* Sandy Cove Rim */}
      <path
        d="M 520 785 C 680 792, 920 808, 1140 755 C 1185 744, 1225 748, 1265 765 C 1040 828, 720 822, 515 802 Z"
        fill={sandShore}
        opacity={isDark ? '0.68' : '0.88'}
      />

      {/* GT7 Alpine Horizon Ridges & Southwest Gravel Canyon Terraces */}
      <path
        d="M -1100 72 L -740 22 L -410 64 L -80 18 L 240 58 L 560 18 L 880 62 L 1160 16 L 1460 54 L 1980 20 L 2550 75 L 2550 102 L 1980 56 L 1460 88 L 1160 50 L 880 96 L 560 52 L 240 94 L -80 54 L -410 98 L -740 58 L -1100 105 Z"
        fill={isDark ? '#153245' : '#A9C8CC'}
        opacity="0.45"
      />
      <ellipse cx="305" cy="705" rx="335" ry="182" fill={canyonPlateau} opacity="0.72" />
      <ellipse cx="295" cy="715" rx="225" ry="120" fill={alpinePeak} opacity="0.72" />
      <ellipse cx="295" cy="715" rx="145" ry="76" fill="url(#gt7ContourHatch)" />

      {/* Winding GT7 River & Estuary flowing into Southern Bay */}
      <path
        d="M -180 615 C 60 625, 310 615, 520 685 C 660 732, 745 775, 815 840"
        fill="none"
        stroke={riverBlue}
        strokeWidth="12"
        strokeLinecap="round"
        opacity={isDark ? '0.32' : '0.36'}
      />
      <path
        d="M -180 615 C 60 625, 310 615, 520 685 C 660 732, 745 775, 815 840"
        fill="none"
        stroke={seaDeep}
        strokeWidth="5"
        strokeLinecap="round"
        opacity={isDark ? '0.65' : '0.55'}
      />

      {/* Concentric Topographic Isoipse Contours */}
      <g fill="none" stroke={contourStroke} strokeWidth="1.25" opacity={isDark ? '0.3' : '0.28'}>
        <ellipse cx="295" cy="715" rx="145" ry="74" />
        <ellipse cx="295" cy="715" rx="245" ry="132" />
        <ellipse cx="295" cy="715" rx="360" ry="196" />
        <ellipse cx="640" cy="390" rx="380" ry="200" />
        <ellipse cx="640" cy="390" rx="540" ry="290" strokeDasharray="6 6" />
        <ellipse cx="1050" cy="520" rx="310" ry="190" />
        <path d="M -900 160 Q 120 40, 880 180 T 2400 120" />
        <path d="M -900 220 Q 150 95, 920 235 T 2400 175" strokeDasharray="4 6" />
      </g>

      {/* TDU-style Hairline GPS Reticle Crosshair */}
      <g stroke={contourStroke} strokeWidth="0.9" strokeDasharray="3 5" opacity={isDark ? '0.25' : '0.22'}>
        <line x1="-1000" y1="365" x2="2400" y2="365" />
        <line x1="625" y1="-700" x2="625" y2="1600" />
      </g>

      {/* Plane 2: Coastal Resort Parkway Routes & TDU Perimeter Arterial */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M -1100 500 Q -250 430 220 390 Q 650 355 1290 420 Q 1950 485 2600 440"
          stroke={roadEdge}
          strokeWidth="12.5"
          opacity="0.38"
        />
        <path
          d="M -1100 500 Q -250 430 220 390 Q 650 355 1290 420 Q 1950 485 2600 440"
          stroke={roadFill}
          strokeWidth="7.5"
          opacity="0.92"
        />
        {/* Red TDU-inspired coastal perimeter highway loop */}
        <path
          d="M -1400 310 C -300 160, 560 95, 1140 240 C 1380 300, 1210 560, 860 660 C 560 745, 160 855, -1100 1480"
          stroke={roadEdge}
          strokeWidth="10"
          opacity="0.34"
        />
        <path
          d="M -1400 310 C -300 160, 560 95, 1140 240 C 1380 300, 1210 560, 860 660 C 560 745, 160 855, -1100 1480"
          stroke={roadFill}
          strokeWidth="5.8"
          opacity="0.9"
        />
        <path
          d="M 120 155 C 480 112, 920 148, 1140 240"
          stroke={coastalRed}
          strokeWidth="2.2"
          opacity="0.6"
        />
      </g>

      {/* Marina Piers & Sailboat Silhouettes in Southern Bay (GT7 + Horizon 5) */}
      <g transform="translate(865, 818)" opacity={isDark ? '0.68' : '0.78'}>
        <line x1="-40" y1="-8" x2="-40" y2="22" stroke={contourMuted} strokeWidth="2.4" />
        <line x1="-18" y1="-6" x2="-18" y2="24" stroke={contourMuted} strokeWidth="2.4" />
        <line x1="-45" y1="2" x2="-13" y2="2" stroke={contourMuted} strokeWidth="1.6" />
        {/* Tiny docked sailboat icons */}
        <polygon points="18,-2 26,12 18,12" fill={roadFill} opacity="0.85" />
        <path d="M 12 13 L 30 13 L 26 17 L 15 17 Z" fill={contourStroke} opacity="0.7" />
        <polygon points="56,6 62,17 56,17" fill={roadFill} opacity="0.8" />
        <path d="M 51 18 L 66 18 L 63 21 L 54 21 Z" fill={contourStroke} opacity="0.65" />
      </g>

      {/* River Arch Bridge crossing estuary south of Principianti */}
      <g transform="translate(745, 765) rotate(22)" opacity={isDark ? 0.72 : 0.8}>
        <rect x="-28" y="-5" width="56" height="10" rx="1.5" fill={roadFill} stroke={roadEdge} strokeWidth="1.2" />
        <line x1="-22" y1="-7" x2="-22" y2="7" stroke={contourMuted} strokeWidth="1.6" />
        <line x1="22" y1="-7" x2="22" y2="7" stroke={contourMuted} strokeWidth="1.6" />
      </g>

      {/* Coastal Headland Breakwater Lighthouse */}
      <g transform="translate(1155, 756)" opacity={isDark ? 0.72 : 0.8}>
        <polygon points="-5,14 5,14 3,-8 -3,-8" fill={roadFill} stroke={contourMuted} strokeWidth="1" />
        <rect x="-4" y="-12" width="8" height="4" fill={coastalRed} opacity="0.85" />
        <path d="M 4 -10 L 32 -18 L 32 -2 Z" fill={coastalRed} opacity="0.16" />
      </g>

      {/* Alpine / Forest Pine Clusters */}
      <PineGrove
        trees={[
          [75, 775, 0.95],
          [98, 792, 1.1],
          [122, 780, 0.85],
          [385, 782, 1.0],
          [410, 796, 0.85],
          [590, 212, 0.85],
          [614, 222, 0.75],
          [1160, 218, 0.9],
          [1184, 232, 0.78],
        ]}
        color={groveLeaf}
        trunkColor={groveTrunk}
        opacity={isDark ? 0.56 : 0.72}
      />

      {/* Topographic Map Labels */}
      <text x="145" y="810" fill={contourMuted} fontSize="11" letterSpacing="3" fontWeight="600">
        ALPINE PASS · ELEV 1,420M
      </text>
      <text x="875" y="128" fill={contourMuted} fontSize="11" letterSpacing="3" fontWeight="600">
        COASTAL BAY · 0M
      </text>
      <text x="545" y="425" fill={contourMuted} fontSize="11" letterSpacing="3.5" fontWeight="600">
        GT RESORT CENTRAL
      </text>

      <CompassRose x={56} y={56} isDark={isDark} accent={contourStroke} />
    </svg>
  );
}
