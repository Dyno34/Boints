import React from 'react';
import { MapStyle } from '../logic/types';

export function getMapWrapperStyle(
  mapStyle: MapStyle,
  isDark: boolean,
  zoom: number,
): React.CSSProperties {
  const colMajor = Math.max(24, Number((280 * zoom).toFixed(2)));
  const rowMajor = Math.max(20, Number((225 * zoom).toFixed(2)));

  if (mapStyle === 'gt7_topographic') {
    const lineColor = isDark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(15, 118, 110, 0.14)';
    const atmosphere = isDark
      ? 'radial-gradient(circle at 44% 44%, #132A38 0%, #0B1924 54%, #060E15 100%)'
      : 'radial-gradient(circle at 44% 44%, #F7F5EE 0%, #DFECE9 54%, #C5DCE0 100%)';

    return {
      backgroundImage: [
        `linear-gradient(to right, ${lineColor} 0, ${lineColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, transparent calc(50% - 0.5px), ${lineColor} calc(50% - 0.5px), ${lineColor} calc(50% + 0.5px), transparent calc(50% + 0.5px))`,
        atmosphere,
      ].join(', '),
      backgroundSize: `${colMajor}px 100%, 100% ${rowMajor}px, 100% 100%`,
      backgroundPosition: 'center center, center center, center center',
      backgroundRepeat: 'repeat-x, repeat-y, no-repeat',
    };
  }

  if (mapStyle === 'gt2_blueprint') {
    const majorColor = isDark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(30, 64, 175, 0.16)';
    const minorColor = isDark ? 'rgba(56, 189, 248, 0.09)' : 'rgba(30, 64, 175, 0.065)';
    const subCol = Math.max(10, Number((56 * zoom).toFixed(2)));
    const subRow = Math.max(10, Number((45 * zoom).toFixed(2)));
    const atmosphere = isDark
      ? 'radial-gradient(circle at 50% 48%, #0E223D 0%, #081529 58%, #040B16 100%)'
      : 'radial-gradient(circle at 50% 48%, #F4F7FC 0%, #E3ECF7 58%, #CEDCEB 100%)';

    return {
      backgroundImage: [
        `linear-gradient(to right, ${majorColor} 0, ${majorColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, transparent calc(50% - 0.5px), ${majorColor} calc(50% - 0.5px), ${majorColor} calc(50% + 0.5px), transparent calc(50% + 0.5px))`,
        `linear-gradient(to right, ${minorColor} 0, ${minorColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, ${minorColor} 0, ${minorColor} 1px, transparent 1px)`,
        atmosphere,
      ].join(', '),
      backgroundSize: `${colMajor}px 100%, 100% ${rowMajor}px, ${subCol}px 100%, 100% ${subRow}px, 100% 100%`,
      backgroundPosition: 'center center, center center, center center, center center, center center',
      backgroundRepeat: 'repeat-x, repeat-y, repeat-x, repeat-y, no-repeat',
    };
  }

  if (mapStyle === 'txr_highway') {
    const blockColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.15)';
    const blockSize = Math.max(18, Number((140 * zoom).toFixed(2)));
    const atmosphere = isDark
      ? 'radial-gradient(circle at 50% 46%, #181D27 0%, #10141C 56%, #07090D 100%)'
      : 'radial-gradient(circle at 50% 46%, #F1F2F4 0%, #DDE1E6 56%, #C6CCD4 100%)';

    return {
      backgroundImage: [
        `linear-gradient(to right, ${blockColor} 0, ${blockColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, ${blockColor} 0, ${blockColor} 1px, transparent 1px)`,
        atmosphere,
      ].join(', '),
      backgroundSize: `${blockSize}px 100%, 100% ${blockSize}px, 100% 100%`,
      backgroundPosition: 'center center, center center, center center',
      backgroundRepeat: 'repeat-x, repeat-y, no-repeat',
    };
  }

  // gt4_classic
  const gridColor = isDark ? 'rgba(71, 85, 105, 0.34)' : 'rgba(148, 163, 184, 0.34)';
  const atmosphere = isDark
    ? 'radial-gradient(circle at 50% 46%, #1E293B 0%, #111827 56%, #080C15 100%)'
    : 'radial-gradient(circle at 50% 46%, #F4F6F9 0%, #E2E6EE 56%, #CDD4DF 100%)';

  return {
    backgroundImage: [
      `linear-gradient(to right, ${gridColor} 0, ${gridColor} 1px, transparent 1px)`,
      `linear-gradient(to bottom, transparent calc(50% - 0.5px), ${gridColor} calc(50% - 0.5px), ${gridColor} calc(50% + 0.5px), transparent calc(50% + 0.5px))`,
      atmosphere,
    ].join(', '),
    backgroundSize: `${colMajor}px 100%, 100% ${rowMajor}px, 100% 100%`,
    backgroundPosition: 'center center, center center, center center',
    backgroundRepeat: 'repeat-x, repeat-y, no-repeat',
  };
}

export function getMapOuterBgClass(mapStyle: MapStyle): string {
  switch (mapStyle) {
    case 'gt7_topographic':
      return 'bg-[#C5DCE0] dark:bg-[#060E15]';
    case 'gt2_blueprint':
      return 'bg-[#CEDCEB] dark:bg-[#040B16]';
    case 'txr_highway':
      return 'bg-[#C6CCD4] dark:bg-[#07090D]';
    default:
      return 'bg-[#CDD4DF] dark:bg-[#080C15]';
  }
}

import { Gt2BlueprintBackdrop } from './map/Gt2BlueprintBackdrop';
import { Gt4ClassicBackdrop } from './map/Gt4ClassicBackdrop';
import { Gt7TopographicBackdrop } from './map/Gt7TopographicBackdrop';
import { TxrHighwayBackdrop } from './map/TxrHighwayBackdrop';

export function WorldMapBackdropSvg({
  mapStyle,
  isDark,
}: {
  mapStyle: MapStyle;
  isDark: boolean;
}) {
  if (mapStyle === 'gt7_topographic') {
    return <Gt7TopographicBackdrop isDark={isDark} />;
  }
  if (mapStyle === 'gt2_blueprint') {
    return <Gt2BlueprintBackdrop isDark={isDark} />;
  }
  if (mapStyle === 'txr_highway') {
    return <TxrHighwayBackdrop isDark={isDark} />;
  }
  return <Gt4ClassicBackdrop isDark={isDark} />;
}
