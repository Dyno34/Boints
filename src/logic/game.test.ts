import test from 'node:test';
import assert from 'node:assert/strict';
import { getCarById, getCarCatalog, loadExtendedCarDescription } from '../data/carsCatalog';
import { getCountryRegion, getDealershipCountries } from '../data/countries';
import { getEventById, RACE_EVENTS } from '../data/events';
import { LICENCE_EXAMS } from '../data/licences';
import { getPartById } from '../data/parts';
import { getTrackById, TRACKS } from '../data/tracks';
import { parseCarsSpreadsheet } from './csvParser';
import { evaluateRaceDebrief } from './debrief';
import { createOwnedCarInstance, generateUsedListings, isInviteActive } from './market';
import {
  computeLapSpeedProfile,
  createDefaultCarSetup,
  evaluateVehicleDynamics,
  resolveSetupUnlockFlags,
  sampleLapProfileAtTime,
} from './physics';
import {
  abandonChampionship,
  checkRegulations,
  computeAntiCheatXpFactor,
  isCareerBankrupt,
  simulateEventStage,
  simulateLicenceExam,
  simulateRace,
} from './simulation';
import { createNewCareer, exportSaveJson, parseSaveJson } from './storage';
import { buildTrackGeometry, sampleTrackAt } from './trackGeometry';
import { computeEffectiveStats, computeStatDeltas } from './tuning';
import { CareerState } from './types';

test('spreadsheet catalog loads 14 thermal cars and supports extensible countries + road/race CSV parsing', async () => {
  const catalog = getCarCatalog();
  assert.equal(catalog.length, 14);
  const capp = getCarById('suzuki_cappuccino_91');
  assert.ok(capp);
  assert.equal(capp.powerHp, 64);
  assert.equal(capp.drivetrain, 'FR');
  assert.equal(capp.category, 'road');

  const proto = getCarById('mazda_787b_91');
  assert.ok(proto);
  assert.equal(proto.category, 'race');

  const descEn = await loadExtendedCarDescription('suzuki_cappuccino_91', 'en');
  assert.ok(descEn.includes('roadster'));

  const customParsed = parseCarsSpreadsheet(
    `id|brand|model|year|country|drivetrain|power_hp|weight_kg|top_speed_kmh|shift_time_ms|grip_tarmac|grip_dirt|price_cr|is_used_only|category|desc_it|desc_en\n` +
      `test_car|Fiat|Uno Turbo|1989|IT|FF|118|845|200|360|94|58|7500|true|road|Compatta turbo|Turbo compact\n` +
      `test_race_ch|Sauber|C9 Race Car|1989|CH|MR|720|893|365|160|111|40|1400000|true|race|Prototipo svizzero|Swiss prototype\n` +
      `test_road_zz|Custom|Horizon GT|2005|ZZ|FR|310|1320|268|260|101|55|45000|false|road|Paese futuro|Future country`,
  );
  assert.equal(customParsed.length, 3);
  assert.equal(customParsed[0].brand, 'Fiat');
  assert.equal(customParsed[0].powerHp, 118);
  assert.equal(customParsed[0].category, 'road');
  assert.equal(customParsed[1].country, 'CH');
  assert.equal(customParsed[1].category, 'race');
  assert.equal(customParsed[2].country, 'ZZ');
  assert.equal(getCountryRegion('CH'), 'europe');

  const discoveredCountries = getDealershipCountries(customParsed).map((c) => c.code);
  assert.ok(discoveredCountries.includes('CH'));
  assert.ok(discoveredCountries.includes('ZZ'));
});

test('tuning parts compute mechanical stat deltas, PP increase, wear penalties, and dual tyre sets', () => {
  const mx5 = getCarById('mazda_mx5_na_89')!;
  const owned = createOwnedCarInstance(mx5.id, 1, true, 100, 100);
  const baseStats = computeEffectiveStats(mx5, owned);

  const turbo1 = getPartById('eng_turbo_stage1')!;
  const previewTurbo = computeEffectiveStats(mx5, owned, turbo1);
  const deltas = computeStatDeltas(baseStats, previewTurbo);
  assert.ok(deltas.powerHp > 15);
  assert.ok(deltas.pp > 10);

  // Weight reduction gives negative weight delta (lighter)
  const weight1 = getPartById('wgt_stage1')!;
  const previewWeight = computeEffectiveStats(mx5, owned, weight1);
  assert.ok(previewWeight.weightKg < baseStats.weightKg);

  // Dirty oil (< 40%) applies -5% HP penalty
  const dirtyCar = { ...owned, wear: { ...owned.wear, oilHealth: 25 } };
  const dirtyStats = computeEffectiveStats(mx5, dirtyCar);
  assert.equal(dirtyStats.powerHp, Math.round(mx5.powerHp * 0.95));

  // Fitting Dirt tyres keeps existing Sports Soft tarmac tyres intact
  const withStreet = { ...owned, installedPartIds: ['tyr_sports_soft'] };
  const dirtTyre = getPartById('tyr_dirt')!;
  const combinedStats = computeEffectiveStats(mx5, withStreet, dirtTyre);
  assert.equal(combinedStats.hasDirtTyres, true);
  assert.ok(combinedStats.gripTarmac > baseStats.gripTarmac);
  assert.ok(combinedStats.gripDirt > baseStats.gripDirt);
});

test('used market guarantees starter budget cars on Day 1 and rotates every 7 days', () => {
  const week1 = generateUsedListings(1);
  const week1Day5 = generateUsedListings(5);
  const week2 = generateUsedListings(8);

  assert.equal(week1.length, 6);
  assert.deepEqual(
    week1.map((l) => l.listingId),
    week1Day5.map((l) => l.listingId),
  );
  assert.notEqual(
    week1.map((l) => l.listingId).join(','),
    week2.map((l) => l.listingId).join(','),
  );
  assert.ok(week1.some((l) => l.priceCr <= 10000), 'Day 1 must offer a starter car under 10,000 Cr.');
});

test('licence exam auto-fails and forfeits fee if pilot is under-leveled, passes when ready', () => {
  const career = createNewCareer();
  const examA = LICENCE_EXAMS.find((e) => e.code === 'A')!;
  assert.ok(examA);

  // Pilot starts at Level 1 (Exam A requires Level 3) -> auto-fail
  const failOutcome = simulateLicenceExam(career, examA);
  assert.equal(failOutcome.passed, false);
  assert.equal(failOutcome.xpEarned, 0);
  assert.equal(failOutcome.nextCareer.credits, career.credits - examA.entryFeeCr);
  assert.equal(failOutcome.nextCareer.licences.includes('A'), false);

  // Ready pilot passes B licence and keeps fee + earns XP
  const examB = LICENCE_EXAMS.find((e) => e.code === 'B')!;
  const passOutcome = simulateLicenceExam(career, examB);
  assert.equal(passOutcome.passed, true);
  assert.equal(passOutcome.nextCareer.credits, career.credits);
  assert.equal(passOutcome.xpEarned, examB.rewardXp);
  assert.equal(passOutcome.nextCareer.licences.includes('B'), true);
});

test('every event has multiple stages, series_top3 requires Top 3 in all races, and Snodo championships track points & KO', () => {
  assert.ok(RACE_EVENTS.length >= 15);
  for (const ev of RACE_EVENTS) {
    assert.ok(ev.stages.length >= 3, `${ev.id} must have at least 3 stages`);
    assert.equal(ev.rivals.length, 5, `${ev.id} must define 5 rivals with hidden PP`);
    assert.ok(ev.rivals.every((r) => r.pp > 200), `${ev.id} rivals must carry valid PP`);
  }

  const career = createNewCareer();
  const viper = createOwnedCarInstance('dodge_viper_srt10_03', 1, false, 100, 100);
  const sundayCup = getEventById('beg_sunday_cup')!;
  const gravelEvent = getEventById('ds_grand_canyon')!;

  // Gravel event requires Dirt tyres & A Licence
  const viperSpec = getCarById('dodge_viper_srt10_03')!;
  const viperStats = computeEffectiveStats(viperSpec, viper);
  const gravelCheck = checkRegulations(viperSpec, viperStats, gravelEvent, career);
  assert.equal(gravelCheck.eligible, false);
  assert.ok(gravelCheck.reasonsEn.some((r) => r.includes('Dirt')));

  // Road vs Race category restrictions
  const raceCar = createOwnedCarInstance('mazda_787b_91', 1, true, 100, 100);
  const raceCarSpec = getCarById('mazda_787b_91')!;
  const raceCarStats = computeEffectiveStats(raceCarSpec, raceCar);
  const sundayRaceCarCheck = checkRegulations(raceCarSpec, raceCarStats, sundayCup, career);
  assert.equal(sundayRaceCarCheck.eligible, false);
  assert.ok(sundayRaceCarCheck.reasonsEn.some((r) => r.includes('Road Cars')));

  const prototypeEvent = getEventById('ext_prototype_trophy')!;
  const phase3Career: CareerState = { ...career, phase: 3, licences: ['B', 'A', 'IB', 'IA'] };
  assert.equal(checkRegulations(viperSpec, viperStats, prototypeEvent, phase3Career).eligible, false);
  assert.equal(checkRegulations(raceCarSpec, raceCarStats, prototypeEvent, phase3Career).eligible, true);

  // Extensible European region check allows future European country codes (e.g. CH road car)
  const eurCup = getEventById('eur_classic_cup')!;
  const eurCareer: CareerState = { ...career, licences: ['B'] };
  const swissRoadSpec = { ...viperSpec, id: 'ch_road', country: 'CH', category: 'road' as const };
  assert.equal(checkRegulations(swissRoadSpec, viperStats, eurCup, eurCareer).eligible, true);

  // Anti-cheat XP penalty derived strictly from rival PPs: Viper (~501 PP) vs Sunday Cup rivals (max 322 PP)
  const sundayRivalPps = sundayCup.rivals.map((r) => r.pp);
  assert.equal(computeAntiCheatXpFactor(335, sundayRivalPps), 1.0);
  assert.ok(computeAntiCheatXpFactor(viperStats.pp, sundayRivalPps) < 0.35);

  // Series Top-3: clear all 3 races of Sunday Cup; event only completes after the 3rd stage
  let curCareer: CareerState = {
    ...career,
    garage: [viper],
    activeCarInstanceId: viper.instanceId,
  };
  const rollsClean = { weather: 0.9, mistake: 0.99, variance: 0.5, prizeCar: 0.2 };

  const r1 = simulateEventStage(curCareer, sundayCup, 0, 'standard', rollsClean);
  assert.equal(r1.result.won, true);
  assert.equal(r1.result.eventCompletedNow, false);
  assert.equal(r1.nextCareer.completedEventIds.includes('beg_sunday_cup'), false);
  curCareer = r1.nextCareer;

  const r2 = simulateEventStage(curCareer, sundayCup, 1, 'standard', rollsClean);
  assert.equal(r2.result.eventCompletedNow, false);
  curCareer = r2.nextCareer;

  const r3 = simulateEventStage(curCareer, sundayCup, 2, 'standard', rollsClean);
  assert.equal(r3.result.eventCompletedNow, true);
  assert.equal(r3.result.championshipBonusCr, sundayCup.championshipBonusCr);
  assert.equal(r3.nextCareer.completedEventIds.includes('beg_sunday_cup'), true);
  assert.ok(r3.result.inviteGranted);
  assert.equal(isInviteActive(r3.nextCareer.invites, 'Volkswagen', r3.nextCareer.day), true);

  // Championship win flow on Clubman Snodo (3 rounds with Viper -> P1 all rounds -> 30 pts -> Phase 2 unlocked)
  const snodoEvent = getEventById('beg_clubman_snodo')!;
  const champCareer: CareerState = { ...r3.nextCareer, licences: ['B'] };
  const c1 = simulateEventStage(champCareer, snodoEvent, 0, 'standard', rollsClean);
  assert.ok(c1.nextCareer.activeChampionship);
  assert.equal(c1.nextCareer.activeChampionship?.currentStageIndex, 1);
  assert.equal(c1.nextCareer.activeChampionship?.playerPoints, 10);

  const c2 = simulateEventStage(c1.nextCareer, snodoEvent, 1, 'standard', rollsClean);
  assert.equal(c2.nextCareer.activeChampionship?.currentStageIndex, 2);
  assert.equal(c2.nextCareer.activeChampionship?.playerPoints, 20);

  const c3 = simulateEventStage(c2.nextCareer, snodoEvent, 2, 'standard', rollsClean);
  assert.equal(c3.nextCareer.activeChampionship, null);
  assert.equal(c3.result.championshipFinalPosition, 1);
  assert.equal(c3.result.eventCompletedNow, true);
  assert.equal(c3.nextCareer.phase, 2);

  // Snodo Championship KO: running weak Cappuccino across all 3 rounds loses overall -> KO on final round
  const capp = createOwnedCarInstance('suzuki_cappuccino_91', 1, true, 100, 100);
  const weakCareer: CareerState = {
    ...career,
    licences: ['B'],
    garage: [capp],
    activeCarInstanceId: capp.instanceId,
  };
  const failRolls = { weather: 0.05, mistake: 0.01, variance: 0.1 };
  const k1 = simulateEventStage(weakCareer, snodoEvent, 0, 'overtake', failRolls);
  assert.equal(k1.nextCareer.status, 'active'); // KO only evaluated after final round or retirement
  const k2 = simulateEventStage(k1.nextCareer, snodoEvent, 1, 'overtake', failRolls);
  const k3 = simulateEventStage(k2.nextCareer, snodoEvent, 2, 'overtake', failRolls);
  assert.equal(k3.result.isSnodoKo, true);
  assert.equal(k3.nextCareer.status, 'gameover_ko');

  // Abandoning a Snodo mid-championship also triggers KO unless noSnodoGameOver is true
  const abandonedKo = abandonChampionship(k1.nextCareer, snodoEvent);
  assert.equal(abandonedKo.status, 'gameover_ko');
  const abandonedSafe = abandonChampionship(k1.nextCareer, snodoEvent, { noSnodoGameOver: true });
  assert.equal(abandonedSafe.status, 'active');
  assert.equal(abandonedSafe.activeChampionship, null);

  // Bankruptcy check
  const brokeCareer = { ...career, credits: 500, garage: [], activeCarInstanceId: null };
  assert.equal(isCareerBankrupt(brokeCareer), true);

  // Export/Import save round-trip
  const json = exportSaveJson({
    version: 1,
    language: 'it',
    theme: 'dark',
    mapStyle: 'gt7_topographic',
    debug: {
      infiniteCredits: true,
      unlockAllEvents: true,
      unlockAllInvites: false,
      noSnodoGameOver: true,
    },
    career: r3.nextCareer,
    meta: { totalRuns: 1, bestPhaseReached: 2, unlockedMilestones: ['phase_2_clubman'], runHistory: [] },
  });
  const restored = parseSaveJson(json);
  assert.equal(restored.career.credits, r3.nextCareer.credits);
  assert.equal(restored.meta.bestPhaseReached, 2);
  assert.equal(restored.theme, 'dark');
  assert.equal(restored.mapStyle, 'gt7_topographic');
  assert.equal(restored.debug?.infiniteCredits, true);
  assert.equal(restored.debug?.unlockAllEvents, true);
  assert.equal(restored.debug?.noSnodoGameOver, true);
});

test('debug flags bypass event regulations and Snodo KO without breaking normal mode', () => {
  const career = createNewCareer();
  const viper = createOwnedCarInstance('dodge_viper_srt10_03', 1, false, 100, 100);
  const viperSpec = getCarById('dodge_viper_srt10_03')!;
  const viperStats = computeEffectiveStats(viperSpec, viper);
  const gravelEvent = getEventById('ds_grand_canyon')!;

  // With unlockAllEvents=true and an active car, phase/licence/tyre locks are bypassed
  const unlockedCheck = checkRegulations(viperSpec, viperStats, gravelEvent, career, {
    unlockAllEvents: true,
  });
  assert.equal(unlockedCheck.eligible, true);

  // Without an active car, still ineligible
  const noCarCheck = checkRegulations(undefined, undefined, gravelEvent, career, {
    unlockAllEvents: true,
  });
  assert.equal(noCarCheck.eligible, false);

  // With noSnodoGameOver=true, losing a Snodo championship does not end the run
  const capp = createOwnedCarInstance('suzuki_cappuccino_91', 1, true, 100, 100);
  const snodoEvent = getEventById('beg_clubman_snodo')!;
  let safeCareer: CareerState = {
    ...career,
    licences: ['B'],
    garage: [capp],
    activeCarInstanceId: capp.instanceId,
  };
  const failRolls = { weather: 0.05, mistake: 0.01, variance: 0.1 };
  safeCareer = simulateEventStage(safeCareer, snodoEvent, 0, 'overtake', failRolls, {
    noSnodoGameOver: true,
  }).nextCareer;
  safeCareer = simulateEventStage(safeCareer, snodoEvent, 1, 'overtake', failRolls, {
    noSnodoGameOver: true,
  }).nextCareer;
  const finalSafe = simulateEventStage(safeCareer, snodoEvent, 2, 'overtake', failRolls, {
    noSnodoGameOver: true,
  });
  assert.equal(finalSafe.result.isSnodoKo, false);
  assert.equal(finalSafe.nextCareer.status, 'active');
  void simulateRace;
});

test('trackGeometry samples all SVG circuits into closed loops with straight vs corner classification', () => {
  for (const trk of TRACKS) {
    const geo = buildTrackGeometry(trk);
    assert.equal(geo.samples.length, 120);
    assert.ok(geo.totalLength > 100);
    const s0 = sampleTrackAt(geo, 0);
    const s1 = sampleTrackAt(geo, 1);
    assert.ok(Math.abs(s0.x - s1.x) < 0.01);
    assert.ok(Math.abs(s0.y - s1.y) < 0.01);
    assert.ok(Math.abs(Math.hypot(s0.tx, s0.ty) - 1) < 0.01);
  }

  const leMansGeo = buildTrackGeometry(getTrackById('le_mans'));
  const tahitiGeo = buildTrackGeometry(getTrackById('tahiti_maze'));
  assert.ok(
    leMansGeo.straightRatio > tahitiGeo.straightRatio,
    'Le Mans should have a higher straight ratio than Tahiti Maze',
  );
});

test('DriverDebrief reports deterministic first-person symptoms without prescriptive shop advice', () => {
  const career = createNewCareer();
  const sundayCup = getEventById('beg_sunday_cup')!;
  const rollsClean = { weather: 0.9, mistake: 0.99, variance: 0.5, prizeCar: 0.2 };

  // 1. Dominant clean Viper win -> balanced debrief & 6 unique competitor positions
  const viper = createOwnedCarInstance('dodge_viper_srt10_03', 1, false, 100, 100);
  const viperCareer: CareerState = {
    ...career,
    garage: [viper],
    activeCarInstanceId: viper.instanceId,
  };
  const balancedOut = simulateEventStage(viperCareer, sundayCup, 0, 'standard', rollsClean);
  assert.equal(balancedOut.result.debrief.primarySymptom, 'balanced');
  assert.equal(balancedOut.result.debrief.tendency, 'balanced');
  assert.equal(balancedOut.result.debrief.departments.length, 5);
  assert.equal(balancedOut.result.competitors.length, 6);
  const positions = balancedOut.result.competitors.map((c) => c.finalPosition).sort((a, b) => a - b);
  assert.deepEqual(positions, [1, 2, 3, 4, 5, 6]);

  // 2. Dirty oil (<40%) + under-powered kei car -> oil_sluggish / engine_flat symptom
  const capp = createOwnedCarInstance('suzuki_cappuccino_91', 1, true, 15, 100);
  const oilCareer: CareerState = {
    ...career,
    garage: [capp],
    activeCarInstanceId: capp.instanceId,
  };
  const oilOut = simulateEventStage(oilCareer, sundayCup, 2, 'standard', rollsClean);
  const oilCodes = oilOut.result.debrief.symptoms.map((s) => s.code);
  assert.ok(oilCodes.includes('oil_sluggish'), 'Expected oil_sluggish symptom for 15% oil health');
  assert.equal(
    oilOut.result.debrief.departments.find((d) => d.key === 'engine')?.status,
    'critical',
  );

  // 3. Worn tyres (<20%) on wet surface -> no_tyre_grip symptom
  const wornCar = createOwnedCarInstance('mazda_mx5_na_89', 1, true, 100, 100);
  wornCar.wear.tyreHealth = 15;
  const wornCareer: CareerState = {
    ...career,
    garage: [wornCar],
    activeCarInstanceId: wornCar.instanceId,
  };
  const wetRolls = { weather: 0.01, mistake: 0.99, variance: 0.5 };
  const tyreOut = simulateEventStage(wornCareer, sundayCup, 1, 'push', wetRolls);
  const tyreCodes = tyreOut.result.debrief.symptoms.map((s) => s.code);
  assert.ok(tyreCodes.includes('no_tyre_grip'), 'Expected no_tyre_grip symptom for 15% tyres on wet');

  // 4. Verify non-prescriptive first-person quotes (never tell player to buy or visit GT Auto)
  for (const out of [balancedOut, oilOut, tyreOut]) {
    const itLower = out.result.debrief.quoteIt.toLowerCase();
    const enLower = out.result.debrief.quoteEn.toLowerCase();
    assert.equal(itLower.includes('gt auto'), false);
    assert.equal(itLower.includes('acquista'), false);
    assert.equal(enLower.includes('gt auto'), false);
    assert.equal(enLower.includes('buy '), false);
  }
});

test('Phase 1 unified physics engine coherently evaluates aero, gearing, brake bias, debrief persistence, and save migration', () => {
  const fordGtSpec = getCarById('ford_gt_05')!;
  const fordGt = createOwnedCarInstance(fordGtSpec.id, 1, false, 100, 100);
  const fordStats = computeEffectiveStats(fordGtSpec, fordGt);
  const suzuka = getTrackById('suzuka');
  const suzukaGeo = buildTrackGeometry(suzuka);
  const leMans = getTrackById('le_mans');
  const leMansGeo = buildTrackGeometry(leMans);
  const tsukuba = getTrackById('tsukuba');
  const tsukubaGeo = buildTrackGeometry(tsukuba);

  // 1. Aero trade-off: high downforce trims realTopSpeedKmh while boosting midCornerGrip on Suzuka
  const baseSetup = createDefaultCarSetup(fordGtSpec);
  const baseSuzuka = evaluateVehicleDynamics({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: suzuka,
    geometry: suzukaGeo,
    setupOverride: baseSetup,
  });
  const highDfSuzuka = evaluateVehicleDynamics({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: suzuka,
    geometry: suzukaGeo,
    setupOverride: { ...baseSetup, downforceFront: 65, downforceRear: 85 },
  });
  assert.ok(highDfSuzuka.realTopSpeedKmh < baseSuzuka.realTopSpeedKmh);
  assert.ok(highDfSuzuka.midCornerGrip > baseSuzuka.midCornerGrip);

  // 2. Gearing match: short final drive tops out on Le Mans -> gearing_too_short; long ratio bogs on Tsukuba -> gearing_too_long
  const shortLeMans = evaluateVehicleDynamics({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: leMans,
    geometry: leMansGeo,
    setupOverride: { ...baseSetup, finalDriveRatio: 4.55, gearSpacing: 'short' },
  });
  assert.equal(shortLeMans.gearingIssue, 'too_short');
  assert.ok(shortLeMans.accelerationScore > baseSuzuka.accelerationScore);
  const shortDebrief = evaluateRaceDebrief({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: leMans,
    geometry: leMansGeo,
    surface: 'tarmac',
    isWetRace: false,
    rivalPps: [580, 560, 540, 520, 500],
    driver: createNewCareer().driver,
    recommendedDriverLevel: 1,
    paceRisk: 'standard',
    position: 4,
    hadMistakeOrDnf: false,
    dynamics: shortLeMans,
  });
  assert.ok(shortDebrief.symptoms.some((s) => s.code === 'gearing_too_short'));

  const longTsukuba = evaluateVehicleDynamics({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: tsukuba,
    geometry: tsukubaGeo,
    setupOverride: { ...baseSetup, finalDriveRatio: 2.85, gearSpacing: 'long' },
  });
  assert.equal(longTsukuba.gearingIssue, 'too_long');

  // 3. Rearward brake bias destabilizes braking and triggers brake_rear_lock symptom
  const rearBrakeDynamics = evaluateVehicleDynamics({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: tsukuba,
    geometry: tsukubaGeo,
    setupOverride: { ...baseSetup, brakeBalance: 4 },
  });
  assert.ok(rearBrakeDynamics.brakingStability < 46);
  const brakeDebrief = evaluateRaceDebrief({
    carSpec: fordGtSpec,
    ownedCar: fordGt,
    stats: fordStats,
    track: tsukuba,
    geometry: tsukubaGeo,
    surface: 'tarmac',
    isWetRace: false,
    rivalPps: [580, 560, 540, 520, 500],
    driver: createNewCareer().driver,
    recommendedDriverLevel: 1,
    paceRisk: 'standard',
    position: 3,
    hadMistakeOrDnf: false,
    dynamics: rearBrakeDynamics,
  });
  assert.ok(brakeDebrief.symptoms.some((s) => s.code === 'brake_rear_lock'));

  // 4. Setup unlock flags reflect installed parts
  assert.equal(resolveSetupUnlockFlags([]).transmission, false);
  assert.equal(resolveSetupUnlockFlags(['trn_full_custom', 'brk_racing', 'sus_racing', 'aer_rear_wing']).transmission, true);
  assert.equal(resolveSetupUnlockFlags(['trn_full_custom', 'brk_racing', 'sus_racing', 'aer_rear_wing']).brakeBalance, true);
  assert.equal(resolveSetupUnlockFlags(['trn_full_custom', 'brk_racing', 'sus_racing', 'aer_rear_wing']).suspension, true);
  assert.equal(resolveSetupUnlockFlags(['trn_full_custom', 'brk_racing', 'sus_racing', 'aer_rear_wing']).aeroRear, true);

  // 5. Race simulation attaches dynamicsSnapshot, timeline skeleton, and persists lastDebrief on the car
  const baseCareer = createNewCareer();
  const raceCareer: CareerState = {
    ...baseCareer,
    garage: [fordGt],
    activeCarInstanceId: fordGt.instanceId,
  };
  const sundayCup = getEventById('beg_sunday_cup')!;
  const raceOut = simulateEventStage(raceCareer, sundayCup, 0, 'standard', {
    weather: 0.9,
    mistake: 0.99,
    variance: 0.5,
  });
  assert.ok(raceOut.result.dynamicsSnapshot);
  assert.ok(raceOut.result.timeline);
  assert.equal(raceOut.result.timeline?.totalLaps, sundayCup.stages[0].laps);
  const updatedCar = raceOut.nextCareer.garage.find((c) => c.instanceId === fordGt.instanceId);
  assert.ok(updatedCar?.lastDebrief);
  assert.ok(updatedCar?.setup);

  // 6. Legacy save migration fills default CarSetup and savedSetups safely
  const legacyCareer: CareerState = {
    ...baseCareer,
    garage: [
      {
        instanceId: 'legacy_mx5',
        carId: 'mazda_mx5_na_89',
        acquiredDay: 1,
        isUsedPurchase: true,
        installedPartIds: [],
        wear: { oilHealth: 80, tyreHealth: 90, rigidityHealth: 95, mileageKm: 42000 },
      },
    ],
    activeCarInstanceId: 'legacy_mx5',
  };
  const legacyJson = exportSaveJson({
    version: 1,
    language: 'it',
    career: legacyCareer,
    meta: { totalRuns: 0, bestPhaseReached: 1, unlockedMilestones: [], runHistory: [] },
  });
  const migrated = parseSaveJson(legacyJson);
  assert.ok(migrated.career.garage[0].setup);
  assert.equal(migrated.career.garage[0].setup?.finalDriveRatio, 3.7);
  assert.deepEqual(migrated.career.garage[0].savedSetups, []);
});

test('simulation distinguishes slightly stronger vs vastly stronger cars in finish gaps, lap pace, and mistake recovery', () => {
  const baseCareer = createNewCareer();
  const sundayCup = getEventById('beg_sunday_cup')!;
  const cleanRolls = { weather: 0.9, mistake: 0.99, variance: 0.5, prizeCar: 0.9 };
  const mistakeRolls = { weather: 0.9, mistake: 0.0, variance: 0.5, prizeCar: 0.9 };

  // Slightly stronger roadster (~336 PP vs max rival 322 PP)
  const mx5 = createOwnedCarInstance('mazda_mx5_na_89', 1, true, 100, 100);
  const mx5Career: CareerState = {
    ...baseCareer,
    garage: [mx5],
    activeCarInstanceId: mx5.instanceId,
  };
  const mx5Out = simulateEventStage(mx5Career, sundayCup, 1, 'standard', cleanRolls);
  const mx5P2Gap = mx5Out.result.competitors[1].gapSeconds;
  assert.equal(mx5Out.result.position, 1);
  assert.ok(mx5P2Gap > 0.3 && mx5P2Gap < 6, `Expected tight P2 gap for MX-5, got ${mx5P2Gap}s`);

  // Vastly stronger supercar (~560+ PP vs max rival 322 PP)
  const fordGt = createOwnedCarInstance('ford_gt_05', 1, false, 100, 100);
  const fordCareer: CareerState = {
    ...baseCareer,
    garage: [fordGt],
    activeCarInstanceId: fordGt.instanceId,
  };
  const fordOut = simulateEventStage(fordCareer, sundayCup, 1, 'standard', cleanRolls);
  const fordP2Gap = fordOut.result.competitors[1].gapSeconds;
  assert.equal(fordOut.result.position, 1);
  assert.ok(fordP2Gap > mx5P2Gap * 3, `Expected vastly larger P2 gap for Ford GT (${fordP2Gap}s vs ${mx5P2Gap}s)`);

  const mx5PlayerPace = mx5Out.result.competitors[0].lapStrengths[1];
  const fordPlayerPace = fordOut.result.competitors[0].lapStrengths[1];
  assert.ok(fordPlayerPace > mx5PlayerPace, 'Vastly stronger car should have higher relative lap strength');

  // Mistake recovery: slightly stronger car drops out of P1, vastly stronger supercar loses time yet still wins
  const mx5Mistake = simulateEventStage(mx5Career, sundayCup, 1, 'overtake', mistakeRolls);
  assert.equal(mx5Mistake.result.hadMistakeOrDnf, true);
  assert.ok(mx5Mistake.result.position > 1, 'Close car should lose P1 after an on-track spin');

  const fordMistake = simulateEventStage(fordCareer, sundayCup, 1, 'overtake', mistakeRolls);
  assert.equal(fordMistake.result.hadMistakeOrDnf, true);
  assert.equal(fordMistake.result.position, 1, 'Vastly superior car should recover from a single spin vs 322 PP rivals');
  assert.ok(
    fordMistake.result.competitors[1].gapSeconds < fordP2Gap,
    'Spin should still trim the winning margin compared to a clean run',
  );
});

test('corner physics slows cars before corners, differentiates grip/braking, and maps time non-linearly', () => {
  const tsukuba = getTrackById('tsukuba');
  const tsukubaGeo = buildTrackGeometry(tsukuba);

  const streetProfile = computeLapSpeedProfile({
    track: tsukuba,
    geometry: tsukubaGeo,
    topSpeedKmh: 230,
    accelScore: 68,
    midCornerGrip: 92,
    brakingStability: 68,
    cornerExitTraction: 92,
  });

  const highGripProfile = computeLapSpeedProfile({
    track: tsukuba,
    geometry: tsukubaGeo,
    topSpeedKmh: 230,
    accelScore: 68,
    midCornerGrip: 118,
    brakingStability: 90,
    cornerExitTraction: 112,
  });

  // 1. Cars genuinely slow down for corners and trigger braking zones before bends
  assert.ok(streetProfile.maxStraightSpeedKmh > streetProfile.minCornerSpeedKmh * 1.6);
  assert.ok(streetProfile.samples.some((s) => s.isBraking), 'Must compute braking zones approaching turns');

  // 2. Higher grip and stronger brakes yield higher apex speed and faster lap time
  assert.ok(highGripProfile.minCornerSpeedKmh > streetProfile.minCornerSpeedKmh);
  assert.ok(highGripProfile.lapTimeSec < streetProfile.lapTimeSec);

  // 3. Non-linear time-to-distance: ds/dt is substantially smaller in corners than on straights
  const step = 0.01;
  let minSpeedSample = Infinity;
  let maxSpeedSample = 0;
  let minDistStep = Infinity;
  let maxDistStep = 0;
  for (let t = 0; t < 0.99; t += step) {
    const a = sampleLapProfileAtTime(streetProfile, t);
    const b = sampleLapProfileAtTime(streetProfile, t + step);
    const ds = b.distanceLaps - a.distanceLaps;
    if (a.speedKmh < minSpeedSample) {
      minSpeedSample = a.speedKmh;
      minDistStep = ds;
    }
    if (a.speedKmh > maxSpeedSample) {
      maxSpeedSample = a.speedKmh;
      maxDistStep = ds;
    }
  }
  assert.ok(maxDistStep > minDistStep * 1.5, 'Car must cover far less track distance per unit time in tight corners');

  // 4. Smooth wrap-around across start/finish line (including negative grid offset)
  const neg = sampleLapProfileAtTime(streetProfile, -0.02);
  const start = sampleLapProfileAtTime(streetProfile, 0);
  const lapEnd = sampleLapProfileAtTime(streetProfile, 1);
  assert.ok(neg.distanceLaps < 0 && neg.distanceLaps > -0.05);
  assert.equal(start.distanceLaps, 0);
  assert.equal(lapEnd.distanceLaps, 1);
});




