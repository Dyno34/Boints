import React from 'react';
import {
  CompassRose,
  GrandstandComplex,
  PineGrove,
  RaceControlTower,
  TyreBarrierCluster,
} from './MapBackdropShared';

export function Gt4ClassicBackdrop({ isDark }: { isDark: boolean }) {
  const skyBand = isDark ? '#0F172A' : '#DCE4F0';
  const mountainBack = isDark ? '#162235' : '#D5DFEC';
  const mountainMid = isDark ? '#1B2A41' : '#E3EAF3';
  const paddockPlate = isDark ? '#1E293B' : '#FFFFFF';
  const paddockStroke = isDark ? '#334155' : '#CBD5E1';
  const tarmac = isDark ? '#334155' : '#FFFFFF';
  const tarmacEdge = isDark ? '#475569' : '#94A3B8';
  const kerbPrimary = isDark ? '#EF4444' : '#DC2626';
  const kerbAlt = isDark ? '#E2E8F0' : '#FFFFFF';
  const skidColor = isDark ? '#94A3B8' : '#64748B';
  const labelColor = isDark ? '#94A3B8' : '#475569';
  const groveLeaf = isDark ? '#1E3A3A' : '#8FA89B';
  const groveTrunk = isDark ? '#334155' : '#64748B';

  return (
    <svg
      viewBox="0 0 1400 900"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gt4HorizonGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyBand} stopOpacity={isDark ? '0.65' : '0.72'} />
          <stop offset="100%" stopColor={skyBand} stopOpacity="0" />
        </linearGradient>
        <pattern id="gt4MicroGrid" width="36" height="36" patternUnits="userSpaceOnUse">
          <circle cx="18" cy="18" r="0.8" fill={tarmacEdge} opacity={isDark ? '0.22' : '0.28'} />
        </pattern>
        <linearGradient id="gt4AlloyBar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={paddockStroke} stopOpacity="0" />
          <stop offset="30%" stopColor={paddockPlate} stopOpacity={isDark ? '0.45' : '0.7'} />
          <stop offset="70%" stopColor={paddockPlate} stopOpacity={isDark ? '0.45' : '0.7'} />
          <stop offset="100%" stopColor={paddockStroke} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Plane 1: Atmospheric Horizon, Alpine Ridge Silhouette & Editorial PGR4 Graphic Sky Band */}
      <rect x="-1200" y="-700" width="3800" height="840" fill="url(#gt4HorizonGrad)" />
      <rect x="-1200" y="-700" width="3800" height="2300" fill="url(#gt4MicroGrid)" opacity="0.6" />

      {/* Distant alpine crest inspired by GT7 horizon, pushed cleanly above hubs */}
      <path
        d="M -1200 105 L -880 42 L -620 88 L -340 28 L -90 74 L 140 34 L 250 64 L 460 18 L 690 62 L 850 24 L 1060 72 L 1280 18 L 1540 68 L 1880 26 L 2450 86 L 2450 -700 L -1200 -700 Z"
        fill={mountainBack}
        opacity={isDark ? '0.58' : '0.68'}
      />
      <path
        d="M -1200 124 L -780 68 L -490 96 L -180 56 L 70 92 L 420 48 L 650 88 L 1010 52 L 1190 88 L 1460 44 L 1820 92 L 2450 112 L 2450 140 L -1200 140 Z"
        fill={mountainMid}
        opacity={isDark ? '0.42' : '0.52'}
      />

      {/* PGR4-inspired diagonal crimson/slate editorial slash fading cleanly off-canvas */}
      <linearGradient id="gt4SlashFade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={kerbPrimary} stopOpacity="0.85" />
        <stop offset="100%" stopColor={kerbPrimary} stopOpacity="0" />
      </linearGradient>
      <g opacity={isDark ? '0.2' : '0.16'}>
        <polygon points="1030,-700 1320,-700 1580,175 1190,175" fill="url(#gt4SlashFade)" />
        <polygon points="1065,-700 1090,-700 1245,175 1220,175" fill={paddockPlate} opacity="0.55" />
      </g>

      {/* Distant city skyline silhouette in upper-right quiet corridor */}
      <g fill={tarmacEdge} opacity={isDark ? '0.28' : '0.26'}>
        <rect x="1080" y="92" width="16" height="58" rx="1" />
        <rect x="1100" y="76" width="22" height="74" rx="1" />
        <rect x="1126" y="102" width="18" height="48" rx="1" />
        <rect x="1148" y="64" width="26" height="86" rx="1" />
        <rect x="1178" y="88" width="18" height="62" rx="1" />
        <rect x="1200" y="54" width="24" height="96" rx="1" />
        <rect x="1228" y="84" width="20" height="66" rx="1" />
        <rect x="1254" y="98" width="28" height="52" rx="1" />
      </g>

      {/* Soft GT4 Regional Biome Plateaus */}
      <g opacity={isDark ? '0.26' : '0.38'}>
        <ellipse cx="420" cy="300" rx="510" ry="245" fill={paddockPlate} />
        <ellipse cx="1060" cy="590" rx="450" ry="270" fill={isDark ? '#0F172A' : '#D9E1EC'} />
        <ellipse cx="265" cy="735" rx="290" ry="155" fill={isDark ? '#1D2939' : '#E7E2D6'} />
      </g>

      {/* Southern coastal resort channel curving naturally under the bridge */}
      <path
        d="M -1600 980 C -450 890, 320 825, 680 805 C 1020 785, 1520 770, 2900 880 L 2900 2400 L -1600 2400 Z"
        fill={isDark ? '#0C1A2B' : '#C9DCE8'}
        opacity={isDark ? '0.72' : '0.64'}
      />

      {/* PGR4-style subtle sweeping tire-skid arcs in quiet inner curves */}
      <g fill="none" stroke={skidColor} opacity={isDark ? '0.16' : '0.14'}>
        <path d="M 480 210 C 610 155, 790 150, 915 190" strokeWidth="5" />
        <path d="M 484 218 C 614 163, 792 158, 912 198" strokeWidth="3.5" />
        <path d="M 80 420 C 45 480, 62 555, 130 595" strokeWidth="4.5" />
      </g>

      {/* Plane 2: Curved GT4 Resort Highways, Dual Edges & Chicane Kerbs */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* Main East-West Parkway */}
        <path
          d="M -1200 540 Q -520 470 80 420 Q 650 370 1320 390 Q 2000 410 2700 460"
          stroke={tarmacEdge}
          strokeWidth="18"
          opacity={isDark ? '0.35' : '0.28'}
        />
        <path
          d="M -1200 540 Q -520 470 80 420 Q 650 370 1320 390 Q 2000 410 2700 460"
          stroke={tarmac}
          strokeWidth="12"
          opacity={isDark ? '0.78' : '0.88'}
        />
        <path
          d="M -1200 540 Q -520 470 80 420 Q 650 370 1320 390 Q 2000 410 2700 460"
          stroke={tarmacEdge}
          strokeWidth="1.4"
          strokeDasharray="10 12"
          opacity="0.55"
        />

        {/* Grand Campus Circuit Loop (smooth eastern hairpin, extending far off-canvas for mobile Panoramica) */}
        <path
          d="M -1500 810 C -580 480, -140 270, 150 180 C 440 90, 960 72, 1210 158 C 1335 202, 1320 262, 1175 335 C 965 440, 740 560, 520 790 C 310 1015, 70 1480, -140 2450"
          stroke={tarmacEdge}
          strokeWidth="16"
          opacity={isDark ? '0.32' : '0.26'}
        />
        <path
          d="M -1500 810 C -580 480, -140 270, 150 180 C 440 90, 960 72, 1210 158 C 1335 202, 1320 262, 1175 335 C 965 440, 740 560, 520 790 C 310 1015, 70 1480, -140 2450"
          stroke={tarmac}
          strokeWidth="10.5"
          opacity={isDark ? '0.74' : '0.85'}
        />

        {/* Gravel & Touge Southern Spur */}
        <path
          d="M -1600 375 Q -560 485 110 560 Q 680 650 1240 810 Q 1980 1020 2900 1450"
          stroke={tarmacEdge}
          strokeWidth="14"
          opacity={isDark ? '0.3' : '0.24'}
        />
        <path
          d="M -1600 375 Q -560 485 110 560 Q 680 650 1240 810 Q 1980 1020 2900 1450"
          stroke={tarmac}
          strokeWidth="9"
          opacity={isDark ? '0.7' : '0.82'}
        />

        {/* Secondary Connecting Arcs */}
        <path
          d="M -420 -80 C -120 40, 80 100, 240 160 C 480 240, 510 380, 210 470 C -120 570, -680 680, -1600 890"
          stroke={tarmacEdge}
          strokeWidth="3.2"
          opacity="0.48"
        />
        <path
          d="M 1920 -820 C 1540 -310, 1320 -20, 1180 120 C 980 280, 940 530, 1170 760 C 1420 1010, 1780 1450, 2240 2450"
          stroke={tarmacEdge}
          strokeWidth="3.2"
          opacity="0.48"
        />

        {/* Red / White Chicane Kerbs along quiet outer turns */}
        <path d="M 465 118 C 565 102, 675 96, 775 104" stroke={tarmacEdge} strokeWidth="7.5" opacity="0.28" />
        <path d="M 465 118 C 565 102, 675 96, 775 104" stroke={kerbPrimary} strokeWidth="6" strokeDasharray="11 11" opacity="0.86" />
        <path d="M 476 116 C 572 101, 675 96, 775 104" stroke={kerbAlt} strokeWidth="6" strokeDasharray="11 11" strokeDashoffset="11" opacity="0.88" />

        <path d="M 48 424 C 54 468, 72 512, 102 544" stroke={tarmacEdge} strokeWidth="7.5" opacity="0.28" />
        <path d="M 48 424 C 54 468, 72 512, 102 544" stroke={kerbPrimary} strokeWidth="6" strokeDasharray="10 10" opacity="0.86" />
        <path d="M 48 434 C 55 475, 72 515, 102 544" stroke={kerbAlt} strokeWidth="6" strokeDasharray="10 10" strokeDashoffset="10" opacity="0.88" />

        <path d="M 1255 180 C 1295 215, 1288 255, 1235 292" stroke={tarmacEdge} strokeWidth="7" opacity="0.28" />
        <path d="M 1255 180 C 1295 215, 1288 255, 1235 292" stroke={kerbPrimary} strokeWidth="5.5" strokeDasharray="9 9" opacity="0.85" />
        <path d="M 1255 180 C 1295 215, 1288 255, 1235 292" stroke={kerbAlt} strokeWidth="5.5" strokeDasharray="9 9" strokeDashoffset="9" opacity="0.86" />
      </g>

      {/* Trackside Architectural Landmarks strictly in Open Negative-Space Corridors */}
      <GrandstandComplex
        x={645}
        y={178}
        angle={-2}
        roofColor={tarmacEdge}
        deckColor={paddockPlate}
        stripeColor={kerbPrimary}
        opacity={isDark ? 0.52 : 0.65}
      />
      <RaceControlTower
        x={1115}
        y={235}
        bodyColor={tarmacEdge}
        glassColor={isDark ? '#38BDF8' : '#0284C7'}
        accentColor={kerbPrimary}
        opacity={isDark ? 0.62 : 0.68}
      />
      {/* Paddock Hangar Cluster north-east of Home */}
      <g transform="translate(1070, 225)" opacity={isDark ? 0.42 : 0.55}>
        <rect x="-24" y="-8" width="22" height="14" rx="1.5" fill={paddockPlate} stroke={paddockStroke} strokeWidth="1.2" />
        <rect x="4" y="-8" width="22" height="14" rx="1.5" fill={paddockPlate} stroke={paddockStroke} strokeWidth="1.2" />
      </g>

      <TyreBarrierCluster x={55} y={405} angle={-75} count={5} ringColor={tarmacEdge} accentColor={kerbPrimary} />
      <TyreBarrierCluster x={1276} y={248} angle={78} count={5} ringColor={tarmacEdge} accentColor={kerbPrimary} />

      {/* Southern Bridge Crossing Coastal Inlet */}
      <g transform="translate(765, 795)" opacity={isDark ? 0.65 : 0.72}>
        <rect x="-78" y="-7" width="156" height="14" rx="2" fill={tarmac} stroke={tarmacEdge} strokeWidth="1.4" />
        <line x1="-60" y1="-11" x2="-60" y2="11" stroke={tarmacEdge} strokeWidth="2.5" />
        <line x1="60" y1="-11" x2="60" y2="11" stroke={tarmacEdge} strokeWidth="2.5" />
      </g>

      {/* Stylized GT7/Horizon 5 Pine Clusters along mountain edges */}
      <PineGrove
        trees={[
          [95, 790, 0.9],
          [116, 804, 1.05],
          [138, 792, 0.85],
          [385, 785, 0.95],
          [408, 798, 0.82],
          [660, 212, 0.85],
          [682, 220, 0.72],
        ]}
        color={groveLeaf}
        trunkColor={groveTrunk}
        opacity={isDark ? 0.48 : 0.58}
      />

      {/* Subtle R: Racing Evolution metallic framing strip along lower edge */}
      <rect x="120" y="866" width="1160" height="2" fill="url(#gt4AlloyBar)" opacity="0.65" />

      {/* Directional Road Labels matching GT4 atmosphere */}
      <text x="275" y="388" fill={labelColor} fontSize="11.5" letterSpacing="4" fontWeight="600">
        TO REAL CIRCUITS
      </text>
      <text x="860" y="408" fill={labelColor} fontSize="11.5" letterSpacing="4" fontWeight="600">
        TO DRIVING PARK
      </text>
      <text x="355" y="632" fill={labelColor} fontSize="10.5" letterSpacing="3" fontWeight="600" transform="rotate(-14 355 632)">
        TO DIRT &amp; SNOW
      </text>

      <CompassRose x={56} y={56} isDark={isDark} accent={isDark ? '#F1F5F9' : '#1E293B'} />
    </svg>
  );
}
