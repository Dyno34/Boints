import { parseCarsSpreadsheet } from '../logic/csvParser';
import { CarSpec } from '../logic/types';

/**
 * V1 Sample Spreadsheet (14 auto termiche: stradali 'road' e da corsa 'race', senza fasce arbitrarie a monte).
 * Schema: id,brand,model,year,country,drivetrain,power_hp,weight_kg,top_speed_kmh,shift_time_ms,grip_tarmac,grip_dirt,price_cr,is_used_only,category,desc_it,desc_en
 * Ready to be swapped or extended with a ~2,000+ car international CSV/JSON export in Phase 2.
 */
export const SAMPLE_CARS_CSV = `id,brand,model,year,country,drivetrain,power_hp,weight_kg,top_speed_kmh,shift_time_ms,grip_tarmac,grip_dirt,price_cr,is_used_only,category,desc_it,desc_en
suzuki_cappuccino_91,Suzuki,Cappuccino (EA11R),1991,JP,FR,64,725,148,420,95,62,8200,true,road,"Roadster compatta leggera a trazione posteriore con turbo vivace. Ideale per iniziare spendendo poco.","Lightweight rear-wheel-drive micro roadster with a peppy turbo. Ideal budget starter."
honda_civic_ek9_97,Honda,Civic Type R (EK9),1997,JP,FF,185,1050,225,330,96,60,18500,true,road,"Trazione anteriore iconica ad alti giri con differenziale reattivo e telaio preciso.","High-revving FWD icon with sharp turn-in and responsive chassis."
mazda_mx5_na_89,Mazda,MX-5 Miata (NA),1989,JP,FR,120,940,192,380,96,64,12400,true,road,"Roadster bilanciata 50:50 dal comportamento sincero e costi di gestione ridotti.","Balanced 50:50 roadster with forgiving handling and low running costs."
vw_golf_gti_01,Volkswagen,Golf IV GTI,2001,DE,FF,150,1210,216,360,97,62,16800,false,road,"Hatchback turbo tedesca solida e versatile con coppia disponibile ai bassi regimi.","Solid German turbo hot-hatch with accessible low-end torque."
alfa_147_gta_02,Alfa Romeo,147 GTA,2002,IT,FF,250,1360,246,320,98,58,31500,false,road,"V6 Busso dal carattere esplosivo; richiede controllo in uscita dalle curve strette.","Explosive Busso V6 character; demands careful throttle control out of tight corners."
subaru_impreza_spec_c_04,Subaru,Impreza WRX STi Spec C,2004,JP,4WD,280,1370,250,290,104,96,35800,false,road,"Berlina omologata 4WD con trazione eccezionale sia su asfalto che su ghiaia e neve.","Homologated 4WD weapon with elite traction across tarmac, gravel, and snow."
mitsubishi_evo_viii_rs_03,Mitsubishi,Lancer Evolution VIII RS,2003,JP,4WD,280,1320,250,285,103,95,33900,false,road,"Versione stradale alleggerita con differenziali rapidi e inserimento fulmineo.","Lightened street-legal spec with rapid differentials and razor-sharp turn-in."
nissan_skyline_r34_00,Nissan,Skyline GT-R V-spec II (R34),2000,JP,4WD,280,1560,262,275,102,82,58000,true,road,"Sistema ATTESA E-TS 4WD ad altissima stabilita e grande margine di elaborazione.","ATTESA E-TS 4WD traction with immense stability and deep tuning headroom."
bmw_m3_e46_04,BMW,M3 (E46),2004,DE,FR,343,1570,255,270,104,55,54000,false,road,"Coupe aspirata 6 cilindri in linea con distribuzione pesi equilibrata e telaio da pista.","Naturally aspirated inline-6 coupe with balanced chassis and track poise."
chevrolet_corvette_z06_00,Chevrolet,Corvette Z06 (C5),2000,US,FR,385,1414,275,280,103,52,52000,false,road,"V8 americano leggero dal rapporto potenza/prezzo imbattibile nelle sfide ad alte prestazioni.","Lightweight American V8 offering unbeatable power-per-credit for high-PP events."
dodge_viper_srt10_03,Dodge,Viper SRT10,2003,US,FR,507,1535,305,295,101,48,84000,false,road,"V10 brutale ad altissima coppia: veloce sui rettilinei ma esigente con il pilota.","Brutal high-torque V10: blistering on straights, unforgiving on cold tyres."
ford_gt_05,Ford,GT,2005,US,MR,558,1585,330,245,106,50,149800,false,road,"Motore centrale V8 sovralimentato con carico aerodinamico naturale da gran turismo pura.","Mid-engine supercharged V8 with natural downforce and blistering road pace."
lotus_elise_111r_04,Lotus,Elise 111R,2004,UK,MR,192,860,241,295,103,56,42500,false,road,"Peso piuma a motore centrale: divora le curve tecniche senza affaticare le gomme.","Featherweight mid-engine chassis: carves technical corners with minimal tyre wear."
mazda_787b_91,Mazda,787B Race Car,1991,JP,MR,700,830,348,165,110,42,1225000,true,race,"Prototipo Gruppo C quadrirotore da competizione pura: velocita e tenuta assolute.","Group C four-rotor pure racing prototype built for endurance: supreme pace and aero grip."
`;

let cachedCatalog: CarSpec[] | null = null;

export function getCarCatalog(): CarSpec[] {
  if (!cachedCatalog) {
    cachedCatalog = parseCarsSpreadsheet(SAMPLE_CARS_CSV);
  }
  return cachedCatalog;
}

export function getCarById(carId: string): CarSpec | undefined {
  return getCarCatalog().find((c) => c.id === carId);
}

/**
 * Phase 2 hook: supports lazy-loading extended IT/EN lore descriptions
 * for a ~2,000+ car database without bloating initial bundle memory.
 */
export async function loadExtendedCarDescription(carId: string, lang: 'it' | 'en'): Promise<string> {
  const car = getCarById(carId);
  if (!car) return '';
  return lang === 'it' ? car.descIt : car.descEn;
}
