import React from 'react';
import { CountryCode, HallId } from '../logic/types';

export function HomeIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="54" rx="18" ry="5" fill="#000" opacity="0.16" />
      <path d="M14 29 L32 13 L50 29 V50 H14 Z" fill="#C26A4A" stroke="#6B311F" strokeWidth="2" />
      <path d="M10 30 L32 10 L54 30 L50 33 L32 16 L14 33 Z" fill="#8C3D25" stroke="#5A2313" strokeWidth="1.5" />
      <rect x="25" y="34" width="14" height="16" rx="1.5" fill="#475569" stroke="#1E293B" strokeWidth="1.5" />
      <rect x="18" y="33" width="4" height="6" fill="#FDE68A" opacity="0.85" />
      <rect x="42" y="33" width="4" height="6" fill="#FDE68A" opacity="0.85" />
    </svg>
  );
}

export function GtAutoIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="54" rx="20" ry="5" fill="#000" opacity="0.16" />
      <path d="M12 24 L36 16 L52 24 V49 H12 Z" fill="#D4A44A" stroke="#78561A" strokeWidth="2" />
      <rect x="17" y="32" width="18" height="17" fill="#334155" stroke="#1E293B" strokeWidth="1.5" />
      <line x1="17" y1="37" x2="35" y2="37" stroke="#94A3B8" strokeWidth="1.2" />
      <line x1="17" y1="42" x2="35" y2="42" stroke="#94A3B8" strokeWidth="1.2" />
      <path d="M40 31 L48 31 M44 27 L44 35" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function LicenceConeIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="53" rx="18" ry="5" fill="#000" opacity="0.16" />
      <path d="M14 48 L50 48 L46 53 L18 53 Z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
      <path d="M27 14 H37 L44 48 H20 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.8" />
      <path d="M24.5 27 H39.5 L41 34 H23 Z" fill="#F8FAFC" opacity="0.92" />
    </svg>
  );
}

export function UsedCarIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="50" rx="22" ry="5" fill="#000" opacity="0.16" />
      <path d="M12 37 L18 26 L42 25 L52 34 L54 42 H10 Z" fill="#64748B" stroke="#334155" strokeWidth="2" />
      <path d="M20 28 L39 27 L45 34 H17 Z" fill="#CBD5E1" />
      <circle cx="20" cy="43" r="5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
      <circle cx="44" cy="43" r="5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
    </svg>
  );
}

export function EventStadiumIcon({ hall, className = 'w-11 h-11' }: { hall: HallId; className?: string }) {
  const palette: Record<HallId, { ring: string; center: string }> = {
    beginner: { ring: '#F8FAFC', center: '#1E293B' },
    professional: { ring: '#E2E8F0', center: '#0F172A' },
    extreme: { ring: '#CBD5E1', center: '#020617' },
    endurance: { ring: '#FACC15', center: '#1E3A8A' },
    european: { ring: '#F8FAFC', center: '#1D4ED8' },
    american: { ring: '#F8FAFC', center: '#B91C1C' },
    japanese: { ring: '#F8FAFC', center: '#DC2626' },
    special: { ring: '#EAB308', center: '#475569' },
    dirt_snow: { ring: '#15803D', center: '#ECFDF5' },
    missions: { ring: '#94A3B8', center: '#1E293B' },
  };
  const colors = palette[hall];

  if (hall === 'dirt_snow') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse cx="32" cy="54" rx="20" ry="4.5" fill="#000" opacity="0.16" />
        <rect x="10" y="16" width="44" height="32" rx="4" fill="#15803D" stroke="#F8FAFC" strokeWidth="2.5" />
        <path d="M18 42 C24 30, 36 38, 34 26 C32 20, 44 20, 46 28" fill="none" stroke="#F8FAFC" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <ellipse cx="32" cy="52" rx="20" ry="5.5" fill="#000" opacity="0.18" />
      <ellipse cx="32" cy="34" rx="20" ry="12" fill={colors.ring} stroke="#334155" strokeWidth="2" />
      <ellipse cx="32" cy="32" rx="13" ry="7" fill={colors.center} />
      <path d="M12 34 V41 C12 48, 52 48, 52 41 V34" fill="none" stroke="#475569" strokeWidth="2" />
      {(hall === 'beginner' || hall === 'professional' || hall === 'extreme') && (
        <path d="M16 40 H22 M28 42 H36 M42 40 H48" stroke="#0F172A" strokeWidth="2.5" strokeDasharray="3 2" />
      )}
    </svg>
  );
}

export function CountryFlagBadge({
  country,
  hasInvite = false,
  className = 'w-9 h-7',
}: {
  country: CountryCode;
  hasInvite?: boolean;
  className?: string;
}) {
  const renderFlagContent = () => {
    switch (country) {
      case 'JP':
        return (
          <>
            <rect width="36" height="24" fill="#FFFFFF" />
            <circle cx="18" cy="12" r="5.8" fill="#DC2626" />
          </>
        );
      case 'DE':
        return (
          <>
            <rect width="36" height="8" y="0" fill="#111827" />
            <rect width="36" height="8" y="8" fill="#DC2626" />
            <rect width="36" height="8" y="16" fill="#FACC15" />
          </>
        );
      case 'IT':
        return (
          <>
            <rect width="12" height="24" x="0" fill="#16A34A" />
            <rect width="12" height="24" x="12" fill="#FFFFFF" />
            <rect width="12" height="24" x="24" fill="#DC2626" />
          </>
        );
      case 'US':
        return (
          <>
            <rect width="36" height="24" fill="#FFFFFF" />
            <rect width="36" height="4" y="0" fill="#DC2626" />
            <rect width="36" height="4" y="8" fill="#DC2626" />
            <rect width="36" height="4" y="16" fill="#DC2626" />
            <rect width="36" height="4" y="20" fill="#DC2626" />
            <rect width="16" height="12" fill="#1D4ED8" />
          </>
        );
      case 'UK':
        return (
          <>
            <rect width="36" height="24" fill="#1E3A8A" />
            <path d="M0 0 L36 24 M36 0 L0 24" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M0 0 L36 24 M36 0 L0 24" stroke="#DC2626" strokeWidth="1.8" />
            <path d="M18 0 V24 M0 12 H36" stroke="#FFFFFF" strokeWidth="6" />
            <path d="M18 0 V24 M0 12 H36" stroke="#DC2626" strokeWidth="3.5" />
          </>
        );
      case 'FR':
        return (
          <>
            <rect width="12" height="24" x="0" fill="#1D4ED8" />
            <rect width="12" height="24" x="12" fill="#FFFFFF" />
            <rect width="12" height="24" x="24" fill="#DC2626" />
          </>
        );
      case 'SE':
        return (
          <>
            <rect width="36" height="24" fill="#006AA7" />
            <rect width="5" height="24" x="10" fill="#FECC02" />
            <rect width="36" height="5" y="9.5" fill="#FECC02" />
          </>
        );
      case 'FI':
        return (
          <>
            <rect width="36" height="24" fill="#FFFFFF" />
            <rect width="5" height="24" x="10" fill="#003580" />
            <rect width="36" height="5" y="9.5" fill="#003580" />
          </>
        );
      case 'ES':
        return (
          <>
            <rect width="36" height="6" y="0" fill="#AA151B" />
            <rect width="36" height="12" y="6" fill="#F1BF00" />
            <rect width="36" height="6" y="18" fill="#AA151B" />
          </>
        );
      case 'NL':
        return (
          <>
            <rect width="36" height="8" y="0" fill="#AE1C28" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#21468B" />
          </>
        );
      case 'BE':
        return (
          <>
            <rect width="12" height="24" x="0" fill="#111827" />
            <rect width="12" height="24" x="12" fill="#FAE042" />
            <rect width="12" height="24" x="24" fill="#ED2939" />
          </>
        );
      case 'CH':
        return (
          <>
            <rect width="36" height="24" fill="#D52B1E" />
            <rect width="5" height="14" x="15.5" y="5" fill="#FFFFFF" />
            <rect width="14" height="5" x="11" y="9.5" fill="#FFFFFF" />
          </>
        );
      case 'AT':
        return (
          <>
            <rect width="36" height="8" y="0" fill="#ED2939" />
            <rect width="36" height="8" y="8" fill="#FFFFFF" />
            <rect width="36" height="8" y="16" fill="#ED2939" />
          </>
        );
      case 'KR':
        return (
          <>
            <rect width="36" height="24" fill="#FFFFFF" />
            <circle cx="18" cy="12" r="5.5" fill="#CD2E3A" />
            <path d="M12.5 12 A5.5 5.5 0 0 0 23.5 12 Z" fill="#0047A0" />
          </>
        );
      case 'AU':
        return (
          <>
            <rect width="36" height="24" fill="#012169" />
            <rect width="16" height="12" fill="#012169" />
            <path d="M0 0 L16 12 M16 0 L0 12" stroke="#FFFFFF" strokeWidth="2.2" />
            <path d="M8 0 V12 M0 6 H16" stroke="#FFFFFF" strokeWidth="3.2" />
            <path d="M8 0 V12 M0 6 H16" stroke="#E4002B" strokeWidth="1.8" />
            <circle cx="26" cy="8" r="1.4" fill="#FFFFFF" />
            <circle cx="29" cy="14" r="1.4" fill="#FFFFFF" />
            <circle cx="23" cy="16" r="1.4" fill="#FFFFFF" />
          </>
        );
      case 'BR':
        return (
          <>
            <rect width="36" height="24" fill="#009B3A" />
            <polygon points="18,3 32,12 18,21 4,12" fill="#FEDF00" />
            <circle cx="18" cy="12" r="4.5" fill="#002776" />
          </>
        );
      case 'CA':
        return (
          <>
            <rect width="9" height="24" x="0" fill="#D80621" />
            <rect width="18" height="24" x="9" fill="#FFFFFF" />
            <rect width="9" height="24" x="27" fill="#D80621" />
            <circle cx="18" cy="12" r="4.2" fill="#D80621" />
          </>
        );
      case 'CN':
        return (
          <>
            <rect width="36" height="24" fill="#DE2910" />
            <circle cx="8" cy="7" r="3" fill="#FFDE00" />
          </>
        );
      default:
        return (
          <>
            <rect width="36" height="24" fill="#475569" />
            <text x="18" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="bold">
              {country}
            </text>
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 36 24"
      className={`${className} rounded-sm shadow-sm ${
        hasInvite ? 'ring-2 ring-amber-500' : 'ring-1 ring-slate-400/70'
      }`}
      aria-hidden="true"
    >
      {renderFlagContent()}
    </svg>
  );
}
