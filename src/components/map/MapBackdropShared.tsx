import React from 'react';

export function CompassRose({
  x,
  y,
  isDark,
  accent,
}: {
  x: number;
  y: number;
  isDark: boolean;
  accent: string;
}) {
  const ring = isDark ? '#94A3B8' : '#475569';
  return (
    <g transform={`translate(${x}, ${y})`} opacity="0.88">
      <circle cx="0" cy="0" r="24" fill="none" stroke={ring} strokeWidth="1.35" />
      <circle cx="0" cy="0" r="19" fill="none" stroke={ring} strokeWidth="0.6" strokeDasharray="2 3" />
      <polygon points="0,-22 5,-4 0,-8 -5,-4" fill={accent} />
      <polygon points="0,22 5,4 0,8 -5,4" fill="#64748B" />
      <polygon points="-22,0 -4,-5 -8,0 -4,5" fill="#64748B" />
      <polygon points="22,0 4,-5 8,0 4,5" fill="#64748B" />
      <text x="0" y="-27" textAnchor="middle" fill={ring} fontSize="8" fontWeight="700" letterSpacing="1">
        N
      </text>
    </g>
  );
}

export function PineTree({
  x,
  y,
  scale = 1,
  color,
  trunkColor,
}: {
  x: number;
  y: number;
  scale?: number;
  color: string;
  trunkColor: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <rect x="-1.5" y="4" width="3" height="6" fill={trunkColor} rx="0.5" />
      <polygon points="0,-13 -8,0 8,0" fill={color} />
      <polygon points="0,-7 -10,5 10,5" fill={color} opacity="0.92" />
    </g>
  );
}

export function PineGrove({
  trees,
  color,
  trunkColor,
  opacity = 0.72,
}: {
  trees: Array<[number, number, number?]>;
  color: string;
  trunkColor: string;
  opacity?: number;
}) {
  return (
    <g opacity={opacity}>
      {trees.map(([x, y, s = 1], idx) => (
        <PineTree key={idx} x={x} y={y} scale={s} color={color} trunkColor={trunkColor} />
      ))}
    </g>
  );
}

export function TyreBarrierCluster({
  x,
  y,
  angle = 0,
  count = 5,
  ringColor,
  accentColor,
}: {
  x: number;
  y: number;
  angle?: number;
  count?: number;
  ringColor: string;
  accentColor: string;
}) {
  const items = Array.from({ length: count }, (_, i) => i);
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      {items.map((i) => {
        const cx = i * 9;
        const fill = i % 2 === 0 ? accentColor : ringColor;
        return (
          <g key={i} transform={`translate(${cx}, 0)`}>
            <circle cx="0" cy="0" r="4.5" fill={fill} opacity="0.72" />
            <circle cx="0" cy="0" r="1.8" fill="none" stroke="#0F172A" strokeWidth="0.9" opacity="0.45" />
          </g>
        );
      })}
    </g>
  );
}

export function GrandstandComplex({
  x,
  y,
  angle = 0,
  roofColor,
  deckColor,
  stripeColor,
  opacity = 0.52,
}: {
  x: number;
  y: number;
  angle?: number;
  roofColor: string;
  deckColor: string;
  stripeColor: string;
  opacity?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`} opacity={opacity}>
      {/* Spectator tiered deck */}
      <rect x="-56" y="-12" width="112" height="24" rx="3" fill={deckColor} />
      <line x1="-52" y1="-6" x2="52" y2="-6" stroke={stripeColor} strokeWidth="1" opacity="0.45" />
      <line x1="-52" y1="0" x2="52" y2="0" stroke={stripeColor} strokeWidth="1" opacity="0.45" />
      <line x1="-52" y1="6" x2="52" y2="6" stroke={stripeColor} strokeWidth="1" opacity="0.45" />
      {/* Canopy overhang & structural ribs */}
      <path d="M -60 -15 L 60 -15 L 54 -3 L -54 -3 Z" fill={roofColor} />
      <line x1="-36" y1="-15" x2="-33" y2="-3" stroke={stripeColor} strokeWidth="1.2" opacity="0.6" />
      <line x1="0" y1="-15" x2="0" y2="-3" stroke={stripeColor} strokeWidth="1.2" opacity="0.6" />
      <line x1="36" y1="-15" x2="33" y2="-3" stroke={stripeColor} strokeWidth="1.2" opacity="0.6" />
    </g>
  );
}

export function RaceControlTower({
  x,
  y,
  bodyColor,
  glassColor,
  accentColor,
  opacity = 0.58,
}: {
  x: number;
  y: number;
  bodyColor: string;
  glassColor: string;
  accentColor: string;
  opacity?: number;
}) {
  return (
    <g transform={`translate(${x}, ${y})`} opacity={opacity}>
      <rect x="-12" y="14" width="24" height="6" rx="1.5" fill={bodyColor} />
      <rect x="-6" y="-12" width="12" height="26" fill={bodyColor} />
      <rect x="-14" y="-24" width="28" height="12" rx="2" fill={bodyColor} />
      <rect x="-11" y="-21" width="22" height="5" rx="1" fill={glassColor} />
      <line x1="0" y1="-24" x2="0" y2="-36" stroke={bodyColor} strokeWidth="1.4" />
      <circle cx="0" cy="-37" r="2.2" fill={accentColor} />
    </g>
  );
}
