import React from 'react';
import { CompassRose } from './MapBackdropShared';

export function Gt2BlueprintBackdrop({ isDark }: { isDark: boolean }) {
  const linePrimary = isDark ? '#38BDF8' : '#1D4ED8';
  const lineSecondary = isDark ? '#94A3B8' : '#475569';
  const kerbA = isDark ? '#38BDF8' : '#DC2626';
  const kerbB = isDark ? '#F59E0B' : '#FFFFFF';
  const alloyLight = isDark ? '#1E293B' : '#E2E8F0';
  const alloyDark = isDark ? '#0F172A' : '#CBD5E1';

  const compassTicks = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  const rulerTicks = Array.from({ length: 39 }, (_, i) => -400 + i * 60);

  return (
    <svg
      viewBox="0 0 1400 900"
      className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      aria-hidden="true"
    >
      <defs>
        {/* R: Racing Evolution inspired brushed metallic header/footer band */}
        <linearGradient id="gt2AlloyBand" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={alloyDark} stopOpacity="0" />
          <stop offset="22%" stopColor={alloyLight} stopOpacity={isDark ? '0.6' : '0.8'} />
          <stop offset="50%" stopColor={alloyDark} stopOpacity={isDark ? '0.45' : '0.6'} />
          <stop offset="78%" stopColor={alloyLight} stopOpacity={isDark ? '0.6' : '0.8'} />
          <stop offset="100%" stopColor={alloyDark} stopOpacity="0" />
        </linearGradient>
        <pattern id="gt2CrosshairMicro" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M 38 40 L 42 40 M 40 38 L 40 42" stroke={linePrimary} strokeWidth="0.7" opacity="0.22" />
        </pattern>
      </defs>

      {/* Plane 1: Subtle Micro Crosshair Field & Brushed Metallic Studio Margin Bars */}
      <rect x="-1200" y="-700" width="3800" height="2300" fill="url(#gt2CrosshairMicro)" opacity="0.55" />
      <rect x="-600" y="34" width="2600" height="2" fill="url(#gt2AlloyBand)" />
      <rect x="-600" y="876" width="2600" height="2.5" fill="url(#gt2AlloyBand)" />

      {/* Precision Scale Ruler Ticks along top & bottom drafting borders */}
      <g stroke={linePrimary} strokeWidth="0.9" opacity={isDark ? '0.32' : '0.26'}>
        {rulerTicks.map((rx) => (
          <g key={rx}>
            <line x1={rx} y1="30" x2={rx} y2={rx % 180 === 0 ? '42' : '37'} />
            <line x1={rx} y1="870" x2={rx} y2={rx % 180 === 0 ? '883' : '877'} />
          </g>
        ))}
      </g>

      {/* Datum & Protractor Rings + Degree Ticks centered on Home Hub (625, 365) */}
      <g fill="none" stroke={linePrimary} opacity={isDark ? '0.28' : '0.22'}>
        <circle cx="625" cy="365" r="190" strokeWidth="1.2" strokeDasharray="4 4" />
        <circle cx="625" cy="365" r="360" strokeWidth="1.2" />
        <circle cx="625" cy="365" r="580" strokeWidth="1" strokeDasharray="8 6" />
        <line x1="-1000" y1="365" x2="2400" y2="365" strokeWidth="0.9" strokeDasharray="3 5" />
        <line x1="625" y1="-700" x2="625" y2="1600" strokeWidth="0.9" strokeDasharray="3 5" />
        {compassTicks.map((deg) => {
          const rad = (deg * Math.PI) / 180;
          const x1 = 625 + Math.cos(rad) * 352;
          const y1 = 365 + Math.sin(rad) * 352;
          const x2 = 625 + Math.cos(rad) * (deg % 90 === 0 ? 372 : 364);
          const y2 = 365 + Math.sin(rad) * (deg % 90 === 0 ? 372 : 364);
          return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1.1" />;
        })}
      </g>

      {/* Quiet Corner 1 (Top-Right): R: Racing Evolution Technical Telemetry Bar Spec Block */}
      <g transform="translate(1155, 72)" opacity={isDark ? '0.46' : '0.42'}>
        <rect x="0" y="0" width="198" height="62" rx="3" fill={alloyDark} fillOpacity="0.25" stroke={linePrimary} strokeWidth="1" />
        <text x="10" y="16" fill={lineSecondary} fontSize="8.5" fontWeight="700" letterSpacing="2">
          AERO SPEC · B-SPEC DATA
        </text>
        {[
          { label: 'SPD', w: 9, y: 28 },
          { label: 'ACC', w: 8, y: 40 },
          { label: 'HDL', w: 10, y: 52 },
        ].map((row) => (
          <g key={row.label} transform={`translate(10, ${row.y})`}>
            <text x="0" y="0" fill={lineSecondary} fontSize="7.5" fontWeight="700" letterSpacing="1">
              {row.label}
            </text>
            {Array.from({ length: 11 }, (_, idx) => (
              <rect
                key={idx}
                x={36 + idx * 12}
                y="-6.5"
                width="9"
                height="6.5"
                rx="0.8"
                fill={idx < row.w ? linePrimary : lineSecondary}
                opacity={idx < row.w ? '0.85' : '0.22'}
              />
            ))}
          </g>
        ))}
      </g>

      {/* Quiet Corner 2 (Bottom-Center-Right): Top-Down GT Prototype Wireframe & Aero Streamlines */}
      <g transform="translate(760, 775)" fill="none" opacity={isDark ? '0.32' : '0.26'}>
        {/* Wind tunnel streamlines */}
        <path d="M -85 -22 C -25 -24, 35 -34, 115 -34 C 185 -34, 245 -22, 310 -22" stroke={linePrimary} strokeWidth="1" strokeDasharray="5 4" />
        <path d="M -85 22 C -25 24, 35 34, 115 34 C 185 34, 245 22, 310 22" stroke={linePrimary} strokeWidth="1" strokeDasharray="5 4" />
        <line x1="-100" y1="0" x2="320" y2="0" stroke={lineSecondary} strokeWidth="0.8" strokeDasharray="3 4" />
        {/* Stylized top-down racecar chassis contour */}
        <path
          d="M 15 -20 C 45 -26, 95 -27, 130 -22 C 165 -18, 200 -24, 224 -22 L 236 -16 L 236 16 L 224 22 C 200 24, 165 18, 130 22 C 95 27, 45 26, 15 20 C 2 16, 0 8, 0 0 C 0 -8, 2 -16, 15 -20 Z"
          stroke={linePrimary}
          strokeWidth="1.5"
        />
        {/* Cockpit canopy & rear wing */}
        <ellipse cx="105" cy="0" rx="44" ry="12" stroke={linePrimary} strokeWidth="1.1" />
        <rect x="224" y="-25" width="9" height="50" rx="1" stroke={kerbA} strokeWidth="1.2" />
        {/* Wheel arches / track width dimension callout */}
        <rect x="34" y="-26" width="24" height="5" rx="1" stroke={lineSecondary} strokeWidth="1" />
        <rect x="34" y="21" width="24" height="5" rx="1" stroke={lineSecondary} strokeWidth="1" />
        <rect x="176" y="-26" width="26" height="5" rx="1" stroke={lineSecondary} strokeWidth="1" />
        <rect x="176" y="21" width="26" height="5" rx="1" stroke={lineSecondary} strokeWidth="1" />
        <text x="115" y="47" textAnchor="middle" fill={lineSecondary} fontSize="8.5" fontWeight="700" letterSpacing="2">
          CAD CHASSIS REF · WB 2740MM
        </text>
      </g>

      {/* Plane 2: Racing Telemetry Circuit Loops with Kerb Accents & Timing Gantries */}
      <g fill="none">
        <path
          d="M -1150 490 Q -400 410 140 390 Q 670 370 1310 385 Q 1980 400 2650 430"
          stroke={linePrimary}
          strokeWidth="3.6"
          opacity="0.65"
        />
        <path
          d="M -1150 490 Q -400 410 140 390 Q 670 370 1310 385 Q 1980 400 2650 430"
          stroke={kerbB}
          strokeWidth="1.4"
          strokeDasharray="10 10"
          opacity="0.7"
        />

        {/* Grand Telemetry Loop */}
        <path
          d="M -1500 790 C -580 490, -120 240, 190 175 C 480 115, 950 95, 1205 168 C 1330 206, 1320 264, 1170 338 C 960 442, 740 565, 515 790 C 310 1015, 70 1480, -140 2450"
          stroke={linePrimary}
          strokeWidth="2.8"
          opacity="0.62"
        />

        {/* Dual-tone Apex Kerbs */}
        <path
          d="M 190 175 C 480 115, 750 105, 980 135"
          stroke={kerbA}
          strokeWidth="6"
          strokeDasharray="12 12"
          opacity="0.85"
        />
        <path
          d="M 202 175 C 486 117, 750 107, 980 137"
          stroke={kerbB}
          strokeWidth="6"
          strokeDasharray="12 12"
          strokeDashoffset="12"
          opacity="0.78"
        />
        <path
          d="M 960 442 C 815 525, 655 645, 515 790"
          stroke={kerbA}
          strokeWidth="5.5"
          strokeDasharray="10 10"
          opacity="0.82"
        />

        {/* Timing Gantry Markers (S1 / S2 / S3) perpendicular to track */}
        <line x1="262" y1="362" x2="262" y2="412" stroke={kerbA} strokeWidth="2.2" opacity="0.72" />
        <line x1="895" y1="358" x2="895" y2="404" stroke={kerbA} strokeWidth="2.2" opacity="0.72" />
        <line x1="598" y1="670" x2="638" y2="705" stroke={kerbA} strokeWidth="2.2" opacity="0.72" />
      </g>

      {/* CAD Sector Coordinates & Telemetry Labels */}
      <g fill={lineSecondary} fontSize="10.5" fontWeight="700" letterSpacing="2.5">
        <text x="305" y="24">SEC-A1</text>
        <text x="585" y="24">SEC-B1</text>
        <text x="865" y="24">SEC-C1</text>
        <text x="1145" y="24">SEC-D1</text>
        <text x="275" y="378">S1 · SPEED TRAP 280KM/H</text>
        <text x="865" y="405">S2 · APEX CALIBRATION</text>
        <text x="355" y="632" transform="rotate(-12 355 632)">S3 · GRAVEL TELEMETRY</text>
      </g>

      <CompassRose x={56} y={56} isDark={isDark} accent={linePrimary} />
    </svg>
  );
}
