import React from 'react';
import { SurfaceType, TrackDef } from '../logic/types';

export function TrackSvg({
  track,
  surfaceOverride,
  isDark = false,
  className = 'w-full h-28',
}: {
  track: TrackDef;
  surfaceOverride?: SurfaceType;
  isDark?: boolean;
  className?: string;
}) {
  const effectiveSurface = surfaceOverride ?? track.surface;

  const lightStyles: Record<SurfaceType, { bg: string; road: string; line: string }> = {
    tarmac: { bg: '#F1F5F9', road: '#334155', line: '#94A3B8' },
    wet: { bg: '#EFF6FF', road: '#1E3A8A', line: '#60A5FA' },
    dirt: { bg: '#FEF3C7', road: '#92400E', line: '#D97706' },
    snow: { bg: '#F0F9FF', road: '#0369A1', line: '#BAE6FD' },
  };

  const darkStyles: Record<SurfaceType, { bg: string; road: string; line: string }> = {
    tarmac: { bg: '#0F172A', road: '#64748B', line: '#E2E8F0' },
    wet: { bg: '#0C192C', road: '#3B82F6', line: '#BFDBFE' },
    dirt: { bg: '#1F160A', road: '#B45309', line: '#FCD34D' },
    snow: { bg: '#0B1D2C', road: '#0284C7', line: '#E0F2FE' },
  };

  const style = isDark ? darkStyles[effectiveSurface] : lightStyles[effectiveSurface];

  return (
    <svg
      viewBox={track.viewBox}
      className={`${className} rounded-md border border-slate-200 dark:border-slate-700`}
      style={{ backgroundColor: style.bg }}
      role="img"
      aria-label={track.name}
    >
      <path
        d={track.svgPath}
        fill="none"
        stroke={style.road}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={track.svgPath}
        fill="none"
        stroke={style.line}
        strokeWidth="2"
        strokeDasharray="5 4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
