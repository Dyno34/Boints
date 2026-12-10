import { CarSpec, CountryCode, CountryRegion, Language } from '../logic/types';

export interface CountryMeta {
  code: CountryCode;
  nameIt: string;
  nameEn: string;
  region: CountryRegion;
  isCoreShowroom: boolean;
}

// Registro estensibile delle nazioni automobilistiche: pre-carica i paesi principali più molti mercati internazionali
// e gestisce automaticamente qualunque altro codice ISO futuro tramite fallback dinamico.
const COUNTRY_REGISTRY: Record<string, CountryMeta> = {
  UK: { code: 'UK', nameIt: 'Regno Unito', nameEn: 'UK', region: 'europe', isCoreShowroom: true },
  US: { code: 'US', nameIt: 'USA', nameEn: 'USA', region: 'americas', isCoreShowroom: true },
  FR: { code: 'FR', nameIt: 'Francia', nameEn: 'France', region: 'europe', isCoreShowroom: true },
  DE: { code: 'DE', nameIt: 'Germania', nameEn: 'Germany', region: 'europe', isCoreShowroom: true },
  IT: { code: 'IT', nameIt: 'Italia', nameEn: 'Italy', region: 'europe', isCoreShowroom: true },
  JP: { code: 'JP', nameIt: 'Giappone', nameEn: 'Japan', region: 'asia_pacific', isCoreShowroom: true },
  KR: { code: 'KR', nameIt: 'Corea del Sud', nameEn: 'South Korea', region: 'asia_pacific', isCoreShowroom: false },
  AU: { code: 'AU', nameIt: 'Australia', nameEn: 'Australia', region: 'asia_pacific', isCoreShowroom: false },
  SE: { code: 'SE', nameIt: 'Svezia', nameEn: 'Sweden', region: 'europe', isCoreShowroom: false },
  ES: { code: 'ES', nameIt: 'Spagna', nameEn: 'Spain', region: 'europe', isCoreShowroom: false },
  NL: { code: 'NL', nameIt: 'Paesi Bassi', nameEn: 'Netherlands', region: 'europe', isCoreShowroom: false },
  BE: { code: 'BE', nameIt: 'Belgio', nameEn: 'Belgium', region: 'europe', isCoreShowroom: false },
  CH: { code: 'CH', nameIt: 'Svizzera', nameEn: 'Switzerland', region: 'europe', isCoreShowroom: false },
  AT: { code: 'AT', nameIt: 'Austria', nameEn: 'Austria', region: 'europe', isCoreShowroom: false },
  FI: { code: 'FI', nameIt: 'Finlandia', nameEn: 'Finland', region: 'europe', isCoreShowroom: false },
  DK: { code: 'DK', nameIt: 'Danimarca', nameEn: 'Denmark', region: 'europe', isCoreShowroom: false },
  NO: { code: 'NO', nameIt: 'Norvegia', nameEn: 'Norway', region: 'europe', isCoreShowroom: false },
  PL: { code: 'PL', nameIt: 'Polonia', nameEn: 'Poland', region: 'europe', isCoreShowroom: false },
  CZ: { code: 'CZ', nameIt: 'Rep. Ceca', nameEn: 'Czechia', region: 'europe', isCoreShowroom: false },
  PT: { code: 'PT', nameIt: 'Portogallo', nameEn: 'Portugal', region: 'europe', isCoreShowroom: false },
  BR: { code: 'BR', nameIt: 'Brasile', nameEn: 'Brazil', region: 'americas', isCoreShowroom: false },
  CA: { code: 'CA', nameIt: 'Canada', nameEn: 'Canada', region: 'americas', isCoreShowroom: false },
  CN: { code: 'CN', nameIt: 'Cina', nameEn: 'China', region: 'asia_pacific', isCoreShowroom: false },
  IN: { code: 'IN', nameIt: 'India', nameEn: 'India', region: 'asia_pacific', isCoreShowroom: false },
};

// Ordine fisso dei 6 padiglioni nazionali storici sulla mappa mondo
export const CORE_SHOWROOM_COUNTRIES: CountryCode[] = ['UK', 'US', 'FR', 'DE', 'IT', 'JP'];

/**
 * Normalizza qualsiasi codice paese alfanumerico/alfabetico proveniente dal CSV (es. "CH", "BR", "ZA")
 * senza scartare nazioni non presenti nei preset iniziali.
 */
export function normalizeCountryCode(raw: string): CountryCode {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z]/g, '');
  if (cleaned === 'GB') return 'UK';
  if (cleaned.length >= 2 && cleaned.length <= 3) {
    return cleaned as CountryCode;
  }
  return 'INT';
}

/**
 * Restituisce i metadati noti della nazione o genera un descrittore di fallback per qualsiasi codice futuro.
 */
export function getCountryMeta(code: CountryCode): CountryMeta {
  const normalized = code.trim().toUpperCase();
  return (
    COUNTRY_REGISTRY[normalized] ?? {
      code: normalized,
      nameIt: normalized,
      nameEn: normalized,
      region: 'other',
      isCoreShowroom: false,
    }
  );
}

export function getCountryName(code: CountryCode, language: Language): string {
  const meta = getCountryMeta(code);
  return language === 'it' ? meta.nameIt : meta.nameEn;
}

export function getCountryRegion(code: CountryCode): CountryRegion {
  return getCountryMeta(code).region;
}

/**
 * Unisce le nazioni storiche sulla mappa con tutte le eventuali nazioni aggiuntive caricate nel DB auto.
 */
export function getDealershipCountries(catalog: CarSpec[]): CountryMeta[] {
  const seen = new Set<string>(CORE_SHOWROOM_COUNTRIES);
  const extras: string[] = [];

  for (const car of catalog) {
    const code = car.country.trim().toUpperCase();
    if (!seen.has(code)) {
      seen.add(code);
      extras.push(code);
    }
  }

  extras.sort();
  return [...CORE_SHOWROOM_COUNTRIES, ...extras].map((code) => getCountryMeta(code));
}
