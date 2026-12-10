import React from 'react';
import { CompassRose } from './MapBackdropShared';

export function TxrHighwayBackdrop({ isDark }: { isDark: boolean }) {
  const canyonTerrain = isDark ? '#121822' : '#CDD4DE';
  const harborWater = isDark ? '#08121E' : '#BDC8D6';
  const roadAsphalt = isDark ? '#273042' : '#475569';
  const roadShadow = isDark ? '#04070C' : '#334155';
  const roadShoulder = isDark ? '#38BDF8' : '#F59E0B';
  const amberGlow = isDark ? '#F59E0B' : '#D97706';
  const laneDash = isDark ? '#CBD5E1' : '#F8FAFC';
  const districtStroke = isDark ? '#475569' : '#64748B';
  const cityBlockFill = isDark ? '#1B2331' : '#B9C2CF';
  const cityBlockStroke = isDark ? '#334155' : '#94A3B8';
  const labelColor = isDark ? '#94A3B8' : '#334155';

  // Burnout Paradise + TXR clean urban block footprints strictly placed in open negative-space zones
  const cityBlocks: Array<[number, number, number, number]> = [
    // North-Center Urban Sector (between UK/Germany/France)
    [575, 132, 34, 24],
    [618, 132, 42, 24],
    [668, 132, 38, 24],
    [575, 166, 46, 26],
    [630, 166, 36, 26],
    [676, 166, 30, 26],
    // Northeast Waterfront District (right of Endurance, above Used East)
    [1040, 138, 40, 26],
    [1088, 138, 48, 26],
    [1146, 138, 36, 26],
    [1040, 174, 34, 30],
    [1082, 174, 52, 30],
    [1144, 174, 42, 30],
    [1055, 214, 48, 24],
    [1112, 214, 56, 24],
    // Southeast Port District (between Beginner, Japan, Pro)
    [925, 650, 44, 28],
    [978, 650, 52, 28],
    [1040, 650, 38, 28],
    [925, 688, 50, 24],
    [985, 688, 46, 24],
  ];

  // Subtle NFS Carbon warm city-light clusters
  const streetLightClusters: Array<[number, number, string]> = [
    [584, 144, amberGlow],
    [635, 178, roadShoulder],
    [688, 148, amberGlow],
    [1058, 152, amberGlow],
    [1106, 190, amberGlow],
    [1160, 154, roadShoulder],
    [1082, 224, amberGlow],
    [945, 664, amberGlow],
    [1002, 698, roadShoulder],
    [1054, 662, amberGlow],
    [122, 485, amberGlow],
    [168, 525, amberGlow],
  ];

  return (
    <svg
      viewBox="0 0 1400 900"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="txrCanyonGlow" cx="50%" cy="46%" r="58%">
          <stop offset="0%" stopColor={amberGlow} stopOpacity={isDark ? '0.09' : '0.06'} />
          <stop offset="65%" stopColor={roadShoulder} stopOpacity={isDark ? '0.04' : '0.02'} />
          <stop offset="100%" stopColor={harborWater} stopOpacity="0" />
        </radialGradient>
        <pattern id="txrAsphaltGrain" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="0.6" fill={laneDash} opacity="0.08" />
          <circle cx="18" cy="17" r="0.6" fill={laneDash} opacity="0.06" />
        </pattern>
      </defs>

      {/* Plane 1: Metropolitan Bay Water, Canyon Terrain & Volumetric Glow */}
      <rect x="-1200" y="-700" width="3800" height="2300" fill="url(#txrCanyonGlow)" />
      <rect x="-1200" y="-700" width="3800" height="2300" fill="url(#txrAsphaltGrain)" />

      {/* Eastern Bay & Southern Harbor Channel extending seamlessly beyond 9:16 mobile Panoramica */}
      <path
        d="M 1340 -1600 C 1300 -700, 1295 160, 1275 370 C 1265 510, 1320 680, 1245 785 C 1100 835, 760 805, 510 835 C 180 875, -620 945, -1800 1080 L -1800 2600 L 3200 2600 L 3200 -1600 Z"
        fill={harborWater}
        opacity={isDark ? '0.84' : '0.72'}
      />

      {/* Burnout-inspired Western Mountain / Canyon Ridge along far-left */}
      <path
        d="M -1800 540 C -820 530, -140 605, 75 720 C 210 795, 360 860, 520 990 L -1800 1200 Z"
        fill={canyonTerrain}
        opacity={isDark ? '0.52' : '0.58'}
      />

      {/* NFS Carbon District Boundary Hairlines */}
      <g fill="none" stroke={districtStroke} strokeWidth="1" strokeDasharray="5 5" opacity={isDark ? '0.45' : '0.38'}>
        <rect x="535" y="108" width="220" height="107" rx="6" />
        <rect x="1015" y="112" width="203" height="153" rx="6" />
        <rect x="900" y="628" width="208" height="107" rx="6" />
      </g>

      {/* Urban Island City Blocks & Waterfront Piers */}
      <g>
        {cityBlocks.map(([bx, by, bw, bh], idx) => (
          <rect
            key={idx}
            x={bx}
            y={by}
            width={bw}
            height={bh}
            rx="2"
            fill={cityBlockFill}
            stroke={cityBlockStroke}
            strokeWidth="1"
            opacity={isDark ? '0.72' : '0.68'}
          />
        ))}
        {/* Harbor cargo berths along Eastern Bay */}
        <g transform="translate(1268, 250)" opacity={isDark ? '0.65' : '0.68'}>
          <rect x="0" y="0" width="26" height="8" rx="1" fill={cityBlockFill} />
          <rect x="0" y="18" width="32" height="8" rx="1" fill={cityBlockFill} />
          <rect x="0" y="36" width="24" height="8" rx="1" fill={cityBlockFill} />
        </g>
        {streetLightClusters.map(([lx, ly, col], idx) => (
          <g key={idx}>
            <circle cx={lx} cy={ly} r="4.5" fill={col} opacity={isDark ? '0.2' : '0.16'} />
            <circle cx={lx} cy={ly} r="1.4" fill={col} opacity={isDark ? '0.8' : '0.65'} />
          </g>
        ))}
      </g>

      {/* Plane 2: Elevated Multi-Deck Expressways with Bridge Depth Shadows */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Wangan Cross-Bay Expressway (Shadow + Golden/Cyan Deck Shoulder + Asphalt + Lane Dash) */}
        <path
          d="M -1250 518 Q -500 458 90 423 Q 660 388 1320 408 Q 2020 428 2700 478"
          stroke={roadShadow}
          strokeWidth="22"
          opacity={isDark ? '0.72' : '0.25'}
        />
        <path
          d="M -1250 510 Q -500 450 90 415 Q 660 380 1320 400 Q 2020 420 2700 470"
          stroke={amberGlow}
          strokeWidth="21"
          opacity={isDark ? '0.24' : '0.26'}
        />
        <path
          d="M -1250 510 Q -500 450 90 415 Q 660 380 1320 400 Q 2020 420 2700 470"
          stroke={roadAsphalt}
          strokeWidth="16"
          opacity={isDark ? '0.94' : '0.82'}
        />
        <path
          d="M -1250 510 Q -500 450 90 415 Q 660 380 1320 400 Q 2020 420 2700 470"
          stroke={laneDash}
          strokeWidth="1.8"
          strokeDasharray="14 14"
          opacity="0.86"
        />

        {/* C1 Inner Metropolitan Loop (smooth eastern turn + deep off-canvas extensions) */}
        <path
          d="M -1500 846 C -580 510, -100 266, 180 191 C 460 116, 960 96, 1205 168 C 1325 204, 1315 262, 1170 335 C 960 440, 740 560, 515 796 C 310 1020, 70 1480, -140 2450"
          stroke={roadShadow}
          strokeWidth="18"
          opacity={isDark ? '0.65' : '0.22'}
        />
        <path
          d="M -1500 840 C -580 504, -100 260, 180 185 C 460 110, 960 90, 1205 162 C 1325 198, 1315 256, 1170 329 C 960 434, 740 554, 515 790 C 310 1014, 70 1474, -140 2444"
          stroke={roadAsphalt}
          strokeWidth="14"
          opacity={isDark ? '0.9' : '0.78'}
        />
        <path
          d="M -1500 840 C -580 504, -100 260, 180 185 C 460 110, 960 90, 1205 162 C 1325 198, 1315 256, 1170 329 C 960 434, 740 554, 515 790 C 310 1014, 70 1474, -140 2444"
          stroke={laneDash}
          strokeWidth="1.6"
          strokeDasharray="12 12"
          opacity="0.82"
        />

        {/* Touge / Bayshore Southern Link */}
        <path
          d="M -1600 375 Q -560 485 110 560 Q 680 650 1240 810 Q 1980 1020 2900 1450"
          stroke={roadAsphalt}
          strokeWidth="12"
          opacity={isDark ? '0.86' : '0.72'}
        />
        <path
          d="M -1600 375 Q -560 485 110 560 Q 680 650 1240 810 Q 1980 1020 2900 1450"
          stroke={laneDash}
          strokeWidth="1.4"
          strokeDasharray="10 12"
          opacity="0.74"
        />

        {/* Cloverleaf / Spiral Interchanges */}
        <circle cx="625" cy="385" r="56" stroke={roadAsphalt} strokeWidth="9" opacity="0.88" />
        <circle cx="625" cy="385" r="56" stroke={roadShoulder} strokeWidth="1.5" strokeDasharray="6 6" opacity="0.78" />
        <circle cx="1015" cy="395" r="44" stroke={roadAsphalt} strokeWidth="8" opacity="0.88" />
        <circle cx="1015" cy="395" r="44" stroke={amberGlow} strokeWidth="1.5" strokeDasharray="6 6" opacity="0.78" />
      </g>

      {/* Eastern Bay Suspension Bridge Pylons & Cable Stays spanning water east of Giapponesi */}
      <g transform="translate(1345, 403)" opacity={isDark ? 0.85 : 0.82}>
        {/* Pylon Towers */}
        <rect x="-4" y="-34" width="8" height="50" rx="1" fill={roadAsphalt} stroke={roadShoulder} strokeWidth="1" />
        <rect x="82" y="-32" width="8" height="48" rx="1" fill={roadAsphalt} stroke={roadShoulder} strokeWidth="1" />
        {/* Cable Stays */}
        <g stroke={roadShoulder} strokeWidth="0.9" opacity="0.75">
          <line x1="0" y1="-32" x2="-36" y2="2" />
          <line x1="0" y1="-32" x2="-18" y2="2" />
          <line x1="0" y1="-32" x2="22" y2="2" />
          <line x1="0" y1="-32" x2="38" y2="2" />
          <line x1="86" y1="-30" x2="46" y2="2" />
          <line x1="86" y1="-30" x2="64" y2="2" />
          <line x1="86" y1="-30" x2="108" y2="2" />
          <line x1="86" y1="-30" x2="124" y2="2" />
        </g>
      </g>

      {/* Expressway Toll-Gate Canopies */}
      {[
        [235, 407, -4],
        [1112, 393, 2],
      ].map(([tx, ty, rot], idx) => (
        <g key={idx} transform={`translate(${tx}, ${ty}) rotate(${rot})`} opacity="0.85">
          <rect x="-8" y="-14" width="16" height="28" rx="2" fill={roadAsphalt} stroke={roadShoulder} strokeWidth="1.2" />
          <line x1="-5" y1="-6" x2="5" y2="-6" stroke={amberGlow} strokeWidth="1.5" />
          <line x1="-5" y1="6" x2="5" y2="6" stroke={amberGlow} strokeWidth="1.5" />
        </g>
      ))}

      {/* Expressway Route Callouts */}
      <g fill={labelColor} fontSize="11" fontWeight="700" letterSpacing="3">
        <text x="245" y="382">C1 INNER LOOP</text>
        <text x="865" y="428">WANGAN EXPRESS</text>
        <text x="355" y="636" transform="rotate(-14 355 636)">BAYSHORE TOUGE</text>
      </g>

      <CompassRose x={56} y={56} isDark={isDark} accent={roadShoulder} />
    </svg>
  );
}
