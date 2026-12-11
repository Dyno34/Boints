import { Language } from '../logic/types';

export interface Dictionary {
  appTitle: string;
  appSubtitle: string;
  careerMode: string;
  careerDesc: string;
  careerCardSummary: string;
  continueCareer: string;
  newCareer: string;
  shortMode: string;
  comingSoon: string;
  shortModeDesc: string;
  languageLabel: string;
  themeLabel: string;
  themeLight: string;
  themeDark: string;
  exportSave: string;
  importSave: string;
  saveImported: string;
  saveImportError: string;
  dayLabel: string;
  creditsLabel: string;
  noActiveCar: string;
  phaseLabel: string;
  homeGarage: string;
  usedMarket: string;
  newDealerships: string;
  gtAutoWorkshop: string;
  licenceCentre: string;
  settingsTitle: string;
  close: string;
  backToMap: string;
  // Garage & Driver
  garageTab: string;
  driverTab: string;
  metaTab: string;
  selectCar: string;
  activeLabel: string;
  sellCar: string;
  resaleValue: string;
  emptyGarageTitle: string;
  emptyGarageDesc: string;
  goToUsedMarket: string;
  pilotLevel: string;
  xpLabel: string;
  skillStat: string;
  consistencyStat: string;
  overtakeStat: string;
  dirtSnowStat: string;
  racesWonStat: string;
  licencesHeld: string;
  noneLabel: string;
  totalRuns: string;
  bestPhase: string;
  runHistory: string;
  noRunsYet: string;
  // Market & Dealerships
  usedRotationNotice: string;
  rareGemLabel: string;
  mileageLabel: string;
  buyCar: string;
  insufficientCredits: string;
  carPurchased: string;
  inviteRequired: string;
  inviteActiveUntil: string;
  usedOnlyLabel: string;
  buyNewWithInvite: string;
  noNewCarsCountry: string;
  countryDealershipsTitle: string;
  carCategoryRoad: string;
  carCategoryRace: string;
  roadOnlyBadge: string;
  raceOnlyBadge: string;
  // GT Auto / Tuning
  allCategories: string;
  tuningPartsTab: string;
  maintenanceTab: string;
  installedLabel: string;
  installPart: string;
  selectCarFirst: string;
  statPower: string;
  statWeight: string;
  statTopSpeed: string;
  statShiftTime: string;
  statGripTarmac: string;
  statGripDirt: string;
  statPp: string;
  oilHealth: string;
  tyreHealth: string;
  rigidityHealth: string;
  oilChange: string;
  tyreService: string;
  rigidityRefresh: string;
  oilDirtyWarning: string;
  maintenanceDone: string;
  // Licences
  licenceFeeLabel: string;
  minPilotReq: string;
  readyToPass: string;
  underLeveledWarning: string;
  attemptExam: string;
  licenceOwned: string;
  licencePassMsg: string;
  licenceFailMsg: string;
  // Events & Simulation
  snodoBadge: string;
  snodoWarning: string;
  placeholderNote: string;
  surfaceLabel: string;
  surfaceTarmac: string;
  surfaceWet: string;
  surfaceDirt: string;
  surfaceSnow: string;
  lapsLabel: string;
  prizeLabel: string;
  paceLabel: string;
  paceCautious: string;
  paceStandard: string;
  pacePush: string;
  paceOvertake: string;
  startBSpecRace: string;
  quickLaunchHint: string;
  notEligible: string;
  positionLabel: string;
  wetConditions: string;
  antiCheatNote: string;
  prizeCarWon: string;
  inviteWon: string;
  mistakeOccurred: string;
  seriesTop3Badge: string;
  championshipBadge: string;
  completionBonusLabel: string;
  raceCreditsLabel: string;
  stagePodiumLabel: string;
  stageGoldLabel: string;
  stagePendingLabel: string;
  activeChampBanner: string;
  roundProgressLabel: string;
  standingsTitle: string;
  pointsShort: string;
  abandonChampBtn: string;
  otherChampActiveMsg: string;
  stagesClearedLabel: string;
  goToActiveChampBtn: string;
  waitingPrevRound: string;
  // Game Over & Map Guide
  gameOverKoTitle: string;
  gameOverBankruptTitle: string;
  gameOverKoDesc: string;
  gameOverBankruptDesc: string;
  startNewRun: string;
  starterBannerTitle: string;
  starterBannerDesc: string;
  worldMapSubtitle: string;
  dragToExplore: string;
  activeInvitesLabel: string;
  zoomIn: string;
  zoomOut: string;
  zoomOverview: string;
  zoomReset: string;
  // Map Styles
  mapStyleLabel: string;
  mapStyleGt4: string;
  mapStyleGt4Desc: string;
  mapStyleTopographic: string;
  mapStyleTopographicDesc: string;
  mapStyleBlueprint: string;
  mapStyleBlueprintDesc: string;
  mapStyleHighway: string;
  mapStyleHighwayDesc: string;
  // Debug / Sandbox
  debugSectionTitle: string;
  debugSectionDesc: string;
  debugInfiniteCredits: string;
  debugUnlockAllEvents: string;
  debugUnlockAllInvites: string;
  debugNoSnodoKo: string;
  debugAddCredits: string;
  debugUnlockLicences: string;
  debugMaxDriver: string;
  debugFillGarage: string;
  debugAdvanceWeek: string;
  debugServiceCar: string;
  debugAppliedMsg: string;
  debugUnlockedLabel: string;
  // Live B-Spec Race Popup & Driver Report
  simSpeedLabel: string;
  skipRaceBtn: string;
  checkeredFlagLabel: string;
  weatherDry: string;
  weatherWet: string;
  turnsShortLabel: string;
  sectorStraight: string;
  sectorMediumCorner: string;
  sectorTightCorner: string;
  brakingPhaseLabel: string;
  playerMarkerLabel: string;
  rivalsMarkerLabel: string;
  lapCounterLabel: string;
  gapLabel: string;
  handlingTendencyLabel: string;
  tendencyUndersteer: string;
  tendencyOversteer: string;
  tendencyPowerDeficit: string;
  tendencyDriverLimit: string;
  tendencyBalanced: string;
  liveStandingsLabel: string;
  driverLevelUpLabel: string;
  driverReportTitle: string;
  departmentFeelingsTitle: string;
  deptEngine: string;
  deptTransmission: string;
  deptTyres: string;
  deptHandlingBrakes: string;
  deptPaceControl: string;
  deptStatusSolid: string;
  deptStatusLimit: string;
  deptStatusCritical: string;
  continueBtn: string;
  // Two-Page Garage
  backToGarageList: string;
  garageCarCol: string;
  garageWearCol: string;
  garageActionsCol: string;
  garageRowHint: string;
  tuneThisCarBtn: string;
  carSpecsTitle: string;
  carConditionTitle: string;
  installedPartsTitle: string;
  stockSetupLabel: string;
  acquiredDayLabel: string;
  purchaseOriginUsed: string;
  purchaseOriginNew: string;
  statGripSnow: string;
  fittedLabel: string;
  notFittedLabel: string;
  dirtTyresLabel: string;
  snowTyresLabel: string;
  // Dealership 2-Page List & Sheet
  backToListLabel: string;
  priceCol: string;
  dealershipRowHint: string;
  initialConditionTitle: string;
}

const IT: Dictionary = {
  appTitle: 'GT4 B-Spec Career',
  appSubtitle: 'Direttore di Gara · Carriera Roguelike',
  careerMode: 'Carriera Principale',
  careerDesc: 'Gestisci il pilota B-Spec, acquista auto usate, elabora in GT Auto e supera gli Snodi senza finire KO.',
  careerCardSummary: '10.000 Cr. iniziali · Mercato Usato a rotazione · 10 Hall Eventi GT4.',
  continueCareer: 'Continua Carriera',
  newCareer: 'Nuova Carriera',
  shortMode: 'Modalità Breve (7a0 / Copero)',
  comingSoon: 'Prossimamente',
  shortModeDesc: 'Partite rapide da 3–5 minuti disponibili nella Fase 2.',
  languageLabel: 'Lingua',
  themeLabel: 'Tema',
  themeLight: 'Chiaro',
  themeDark: 'Scuro',
  exportSave: 'Esporta JSON',
  importSave: 'Importa JSON',
  saveImported: 'Salvataggio importato con successo.',
  saveImportError: 'File JSON non valido o corrotto.',
  dayLabel: 'Giorno',
  creditsLabel: 'Cr.',
  noActiveCar: 'Nessuna auto in uso',
  phaseLabel: 'Fase',
  homeGarage: 'Home / Garage',
  usedMarket: 'Mercato Usato',
  newDealerships: 'Concessionari Nuovi',
  gtAutoWorkshop: 'GT Auto / Tuning',
  licenceCentre: 'Centro Patenti',
  settingsTitle: 'Menu & Salvataggi',
  close: 'Chiudi',
  backToMap: 'Torna alla Mappa',
  garageTab: 'Garage Auto',
  driverTab: 'Pilota B-Spec',
  metaTab: 'Storico Run',
  selectCar: 'Metti in uso',
  activeLabel: 'In uso',
  sellCar: 'Vendi',
  resaleValue: 'Valore stima',
  emptyGarageTitle: 'Garage vuoto',
  emptyGarageDesc: 'Hai 10.000 Cr. di partenza. Visita il Mercato Usato per acquistare la tua prima vettura.',
  goToUsedMarket: 'Vai al Mercato Usato',
  pilotLevel: 'Livello Pilota',
  xpLabel: 'XP',
  skillStat: 'Abilità Curva',
  consistencyStat: 'Consistenza',
  overtakeStat: 'Sorpasso',
  dirtSnowStat: 'Ghiaia & Neve',
  racesWonStat: 'Gare Vinte',
  licencesHeld: 'Patenti',
  noneLabel: 'Nessuna',
  totalRuns: 'Run Completate',
  bestPhase: 'Fase Massima',
  runHistory: 'Cronologia Run',
  noRunsYet: 'Nessuna run terminata finora.',
  usedRotationNotice: 'Stock in rotazione ogni 7 giorni — offerte limitate nel tempo.',
  rareGemLabel: 'Perla Rara',
  mileageLabel: 'Chilometraggio',
  buyCar: 'Acquista',
  insufficientCredits: 'Crediti insufficienti',
  carPurchased: 'Vettura aggiunta al Garage e impostata in uso.',
  inviteRequired: 'Invito richiesto per acquistare auto nuove',
  inviteActiveUntil: 'Invito attivo fino al Giorno',
  usedOnlyLabel: 'Solo Usato',
  buyNewWithInvite: 'Acquista Nuova (Invito)',
  noNewCarsCountry: 'Nessun modello nuovo disponibile per questo Paese nella V1.',
  countryDealershipsTitle: 'Concessionario Nazionale',
  carCategoryRoad: 'Auto Stradale',
  carCategoryRace: 'Auto da Corsa',
  roadOnlyBadge: 'Solo Stradali',
  raceOnlyBadge: 'Solo da Corsa',
  allCategories: 'Tutte',
  tuningPartsTab: 'Pezzi Tuning',
  maintenanceTab: 'Manutenzione',
  installedLabel: 'Montato',
  installPart: 'Installa',
  selectCarFirst: 'Seleziona o acquista prima una vettura per accedere a GT Auto.',
  statPower: 'Potenza',
  statWeight: 'Peso',
  statTopSpeed: 'Vel. Max',
  statShiftTime: 'Cambiata',
  statGripTarmac: 'Tenuta Asfalto',
  statGripDirt: 'Tenuta Ghiaia',
  statPp: 'Indice PP',
  oilHealth: 'Stato Olio',
  tyreHealth: 'Usura Gomme',
  rigidityHealth: 'Rigidità Telaio',
  oilChange: 'Cambio Olio',
  tyreService: 'Cambio Gomme',
  rigidityRefresh: 'Ripristino Telaio',
  oilDirtyWarning: 'Olio degradato (<40%): potenza ridotta del 5%.',
  maintenanceDone: 'Intervento completato.',
  licenceFeeLabel: 'Tassa Iscrizione',
  minPilotReq: 'Requisito Minimo Pilota',
  readyToPass: 'Pilota pronto per sostenere l\'esame',
  underLeveledWarning: 'Attenzione: Pilota sotto il livello richiesto — tentare ora causerà bocciatura automatica e perdita della tassa!',
  attemptExam: 'Tenta Esame',
  licenceOwned: 'Conseguita',
  licencePassMsg: 'Esame superato! Tassa rimborsata e patente sbloccata.',
  licenceFailMsg: 'Esame fallito: livello pilota insufficiente. Tassa di iscrizione persa e 0 XP.',
  snodoBadge: 'SNODO CRITICO',
  snodoWarning: 'La sconfitta in questo evento Snodo provoca KO immediato e Game Over della run.',
  placeholderNote: 'Evento segnaposto V1 per mostrare la struttura completa delle Hall GT4.',
  surfaceLabel: 'Superficie',
  surfaceTarmac: 'Asfalto',
  surfaceWet: 'Bagnato',
  surfaceDirt: 'Ghiaia / Sterrato',
  surfaceSnow: 'Neve / Ghiaccio',
  lapsLabel: 'Giri',
  prizeLabel: 'Premio 1°',
  paceLabel: 'Strategia Passo B-Spec',
  paceCautious: 'Prudente (-Rischio)',
  paceStandard: 'Standard',
  pacePush: 'Spingi (+Passo)',
  paceOvertake: 'Sorpasso (+Alto Rischio)',
  startBSpecRace: 'Avvia Gara B-Spec',
  quickLaunchHint: 'Avvio rapido 1-click:',
  notEligible: 'Auto o Patente non idonea',
  positionLabel: 'Posizione',
  wetConditions: 'Pista Bagnata',
  antiCheatNote: 'Penalità Anti-Cheat XP applicata per vettura molto superiore ai rivali',
  prizeCarWon: 'Auto Premio Vinta',
  inviteWon: 'Invito Concessionario Ottenuto',
  mistakeOccurred: 'Errore di guida / testacoda in gara',
  seriesTop3Badge: 'Serie · Podio (Top 3) in tutte',
  championshipBadge: 'Campionato a Punti (1° finale)',
  completionBonusLabel: 'Bonus Finale',
  raceCreditsLabel: 'Premio 1° / gara',
  stagePodiumLabel: 'Podio',
  stageGoldLabel: 'Oro',
  stagePendingLabel: 'Da fare',
  activeChampBanner: 'Campionato in corso',
  roundProgressLabel: 'Round',
  standingsTitle: 'Classifica Punti',
  pointsShort: 'pt',
  abandonChampBtn: 'Abbandona Campionato',
  otherChampActiveMsg: 'Completa o abbandona il campionato in corso per partecipare ad altri eventi.',
  stagesClearedLabel: 'Gare completate',
  goToActiveChampBtn: 'Vai al Campionato attivo',
  waitingPrevRound: 'Round successivo',
  gameOverKoTitle: 'GAME OVER — KO SNODO',
  gameOverBankruptTitle: 'GAME OVER — BANCAROTTA',
  gameOverKoDesc: 'Hai perso una gara Snodo decisiva. La tua run attuale termina qui, ma i progressi storici restano salvati.',
  gameOverBankruptDesc: 'Crediti esauriti senza alcuna vettura utilizzabile in Garage.',
  startNewRun: 'Inizia Nuova Run',
  starterBannerTitle: 'Inizia la Carriera',
  starterBannerDesc: 'Il Garage è vuoto: visita il Mercato Usato (es. Suzuki Cappuccino o Mazda MX-5) per scegliere la tua prima auto.',
  worldMapSubtitle: 'Mappa Mondo Gran Turismo',
  dragToExplore: 'Trascina per esplorare la mappa',
  activeInvitesLabel: 'Inviti attivi',
  zoomIn: 'Aumenta zoom',
  zoomOut: 'Riduci zoom',
  zoomOverview: 'Panoramica',
  zoomReset: 'Reimposta zoom 100%',
  mapStyleLabel: 'Sfondo Mappa Mondo',
  mapStyleGt4: 'GT4 Classico',
  mapStyleGt4Desc: 'Atmosfera grigio perla con fasci stradali',
  mapStyleTopographic: 'Atlante Topografico (GT7 / TDU)',
  mapStyleTopographicDesc: 'Curve di livello costiere e rilievi alpini',
  mapStyleBlueprint: 'Blueprint & Telemetria (GT2 / Enthusia)',
  mapStyleBlueprintDesc: 'Tavola CAD con coordinate e cordoli',
  mapStyleHighway: 'Tangenziali & Svìncoli (TXR)',
  mapStyleHighwayDesc: 'Rete autostradale urbana a doppia corsia',
  debugSectionTitle: 'Strumenti Debug & Sandbox',
  debugSectionDesc: 'Opzioni rapide per testare auto, eventi, tuning e bilanciamento.',
  debugInfiniteCredits: 'Crediti infiniti (99.9M Cr.)',
  debugUnlockAllEvents: 'Sblocca tutti gli eventi',
  debugUnlockAllInvites: 'Tutti gli inviti concessionari',
  debugNoSnodoKo: 'Immunità KO Snodo / Game Over',
  debugAddCredits: '+100.000 Cr.',
  debugUnlockLicences: 'Patenti B–S & Fase 4',
  debugMaxDriver: 'Pilota Lv. 25 (Max)',
  debugFillGarage: 'Tutte le 14 Auto in Garage',
  debugAdvanceWeek: '+7 Giorni (Ruota Usato)',
  debugServiceCar: 'Ripara Auto Attiva (100%)',
  debugAppliedMsg: 'Azione debug applicata.',
  debugUnlockedLabel: 'Sbloccato (Debug)',
  simSpeedLabel: 'Velocità simulazione',
  skipRaceBtn: 'Salta',
  checkeredFlagLabel: 'Bandiera a scacchi',
  weatherDry: 'Asciutto',
  weatherWet: 'Pioggia',
  turnsShortLabel: 'curve',
  sectorStraight: 'Rettilineo',
  sectorMediumCorner: 'Curva media',
  sectorTightCorner: 'Curva stretta',
  brakingPhaseLabel: 'Frenata',
  playerMarkerLabel: 'La tua auto',
  rivalsMarkerLabel: 'Rivali',
  lapCounterLabel: 'Giro',
  gapLabel: 'Distacco',
  handlingTendencyLabel: 'Comportamento',
  tendencyUndersteer: 'Sottosterzo in curva',
  tendencyOversteer: 'Sovrasterzo in uscita',
  tendencyPowerDeficit: 'Poco allungo',
  tendencyDriverLimit: 'Pilota al limite',
  tendencyBalanced: 'Auto bilanciata',
  liveStandingsLabel: 'Classifica in diretta',
  driverLevelUpLabel: 'Pilota salito di livello!',
  driverReportTitle: 'Report del Pilota',
  departmentFeelingsTitle: 'Sensazione per Reparto',
  deptEngine: 'Spinta Motore',
  deptTransmission: 'Cambiata',
  deptTyres: 'Grip Gomme',
  deptHandlingBrakes: 'Assetto & Frenata',
  deptPaceControl: 'Ritmo / Controllo',
  deptStatusSolid: 'Solido',
  deptStatusLimit: 'Al limite',
  deptStatusCritical: 'Critico',
  continueBtn: 'Continua',
  backToGarageList: 'Torna all\'elenco',
  garageCarCol: 'Vettura',
  garageWearCol: 'Stato / Usura',
  garageActionsCol: 'Azioni',
  garageRowHint: 'Clicca su una vettura per aprire la scheda completa e accedere rapidamente al suo tuning.',
  tuneThisCarBtn: 'Vai al Tuning (GT Auto)',
  carSpecsTitle: 'Dati Tecnici Effettivi',
  carConditionTitle: 'Stato Meccanico & Usura',
  installedPartsTitle: 'Componenti Installati',
  stockSetupLabel: 'Assetto originale di serie (nessun componente montato).',
  acquiredDayLabel: 'Acquistata Giorno',
  purchaseOriginUsed: 'Usato',
  purchaseOriginNew: 'Nuovo',
  statGripSnow: 'Tenuta Neve',
  fittedLabel: 'Montate',
  notFittedLabel: 'Non montate',
  dirtTyresLabel: 'Gomme Ghiaia / Rally',
  snowTyresLabel: 'Gomme Neve Chiodate',
  backToListLabel: 'Torna all\'elenco',
  priceCol: 'Prezzo',
  dealershipRowHint: 'Clicca su una vettura per leggere la scheda completa e i dati tecnici.',
  initialConditionTitle: 'Condizioni Iniziali Esemplare',
};

const EN: Dictionary = {
  appTitle: 'GT4 B-Spec Career',
  appSubtitle: 'Race Director · Roguelike Career',
  careerMode: 'Main Career',
  careerDesc: 'Manage your B-Spec driver, hunt rotating used cars, tune in GT Auto, and survive Snodo milestones.',
  careerCardSummary: '10,000 Cr. starting budget · Rotating Used Market · 10 GT4 Event Halls.',
  continueCareer: 'Continue Career',
  newCareer: 'New Career',
  shortMode: 'Short Mode (7a0 / Copero)',
  comingSoon: 'Coming Soon',
  shortModeDesc: 'Fast 3–5 minute viral runs arriving in Phase 2.',
  languageLabel: 'Language',
  themeLabel: 'Theme',
  themeLight: 'Light',
  themeDark: 'Dark',
  exportSave: 'Export JSON',
  importSave: 'Import JSON',
  saveImported: 'Save file imported successfully.',
  saveImportError: 'Invalid or corrupted JSON save file.',
  dayLabel: 'Day',
  creditsLabel: 'Cr.',
  noActiveCar: 'No car selected',
  phaseLabel: 'Phase',
  homeGarage: 'Home / Garage',
  usedMarket: 'Used Car Lot',
  newDealerships: 'New Dealerships',
  gtAutoWorkshop: 'GT Auto / Tuning',
  licenceCentre: 'Licence Centre',
  settingsTitle: 'Menu & Saves',
  close: 'Close',
  backToMap: 'Back to Map',
  garageTab: 'Car Garage',
  driverTab: 'B-Spec Driver',
  metaTab: 'Run History',
  selectCar: 'Drive This Car',
  activeLabel: 'Active',
  sellCar: 'Sell',
  resaleValue: 'Est. Resale',
  emptyGarageTitle: 'Garage is empty',
  emptyGarageDesc: 'You start with 10,000 Cr. Visit the Used Car Lot to pick your first starter vehicle.',
  goToUsedMarket: 'Go to Used Car Lot',
  pilotLevel: 'Pilot Level',
  xpLabel: 'XP',
  skillStat: 'Cornering Skill',
  consistencyStat: 'Consistency',
  overtakeStat: 'Overtake',
  dirtSnowStat: 'Dirt & Snow',
  racesWonStat: 'Races Won',
  licencesHeld: 'Licences',
  noneLabel: 'None',
  totalRuns: 'Runs Completed',
  bestPhase: 'Best Phase',
  runHistory: 'Run History',
  noRunsYet: 'No finished runs recorded yet.',
  usedRotationNotice: 'Inventory rotates every 7 days — act before listings expire.',
  rareGemLabel: 'Rare Gem',
  mileageLabel: 'Mileage',
  buyCar: 'Buy Car',
  insufficientCredits: 'Insufficient credits',
  carPurchased: 'Car added to Garage and set as active.',
  inviteRequired: 'Brand invite required for new car purchases',
  inviteActiveUntil: 'Invite active until Day',
  usedOnlyLabel: 'Used Only',
  buyNewWithInvite: 'Buy New (Invite)',
  noNewCarsCountry: 'No new dealership cars stocked for this country in V1.',
  countryDealershipsTitle: 'National Dealership',
  carCategoryRoad: 'Road Car',
  carCategoryRace: 'Race Car',
  roadOnlyBadge: 'Road Only',
  raceOnlyBadge: 'Race Only',
  allCategories: 'All',
  tuningPartsTab: 'Tuning Parts',
  maintenanceTab: 'Maintenance',
  installedLabel: 'Installed',
  installPart: 'Install',
  selectCarFirst: 'Purchase or select an active car first to use GT Auto.',
  statPower: 'Power',
  statWeight: 'Weight',
  statTopSpeed: 'Top Speed',
  statShiftTime: 'Shift Time',
  statGripTarmac: 'Tarmac Grip',
  statGripDirt: 'Gravel Grip',
  statPp: 'PP Index',
  oilHealth: 'Oil Condition',
  tyreHealth: 'Tyre Wear',
  rigidityHealth: 'Chassis Rigidity',
  oilChange: 'Oil Change',
  tyreService: 'Tyre Service',
  rigidityRefresh: 'Chassis Refresh',
  oilDirtyWarning: 'Degraded oil (<40%): engine power reduced by 5%.',
  maintenanceDone: 'Service completed.',
  licenceFeeLabel: 'Entry Fee',
  minPilotReq: 'Minimum Pilot Requirement',
  readyToPass: 'Driver meets readiness requirement',
  underLeveledWarning: 'Warning: Driver is below required level — attempting now will auto-fail and forfeit the entry fee!',
  attemptExam: 'Attempt Exam',
  licenceOwned: 'Passed',
  licencePassMsg: 'Exam passed! Entry fee refunded and licence unlocked.',
  licenceFailMsg: 'Exam failed: pilot under-leveled. Entry fee forfeited and 0 XP awarded.',
  snodoBadge: 'KEY SNODO',
  snodoWarning: 'Losing this Key Snodo event triggers immediate KO and ends the current run.',
  placeholderNote: 'V1 placeholder event showcasing the full GT4 Event Hall structure.',
  surfaceLabel: 'Surface',
  surfaceTarmac: 'Tarmac',
  surfaceWet: 'Wet Tarmac',
  surfaceDirt: 'Gravel / Dirt',
  surfaceSnow: 'Snow / Ice',
  lapsLabel: 'Laps',
  prizeLabel: '1st Prize',
  paceLabel: 'B-Spec Pace Strategy',
  paceCautious: 'Cautious (-Risk)',
  paceStandard: 'Standard',
  pacePush: 'Push (+Pace)',
  paceOvertake: 'Overtake (+High Risk)',
  startBSpecRace: 'Start B-Spec Race',
  quickLaunchHint: '1-click race start:',
  notEligible: 'Car or Licence not eligible',
  positionLabel: 'Position',
  wetConditions: 'Wet Track',
  antiCheatNote: 'Anti-Cheat XP scaling applied for outclassing the rival field',
  prizeCarWon: 'Prize Car Won',
  inviteWon: 'Dealership Invite Earned',
  mistakeOccurred: 'Driver error / spin occurred during race',
  seriesTop3Badge: 'Series · Top 3 in all races',
  championshipBadge: 'Points Championship (1st overall)',
  completionBonusLabel: 'Completion Bonus',
  raceCreditsLabel: '1st / race',
  stagePodiumLabel: 'Podium',
  stageGoldLabel: 'Gold',
  stagePendingLabel: 'Pending',
  activeChampBanner: 'Championship in Progress',
  roundProgressLabel: 'Round',
  standingsTitle: 'Points Standings',
  pointsShort: 'pts',
  abandonChampBtn: 'Retire Championship',
  otherChampActiveMsg: 'Finish or retire your active championship before entering another event.',
  stagesClearedLabel: 'Races cleared',
  goToActiveChampBtn: 'Jump to Active Championship',
  waitingPrevRound: 'Upcoming round',
  gameOverKoTitle: 'GAME OVER — SNODO KO',
  gameOverBankruptTitle: 'GAME OVER — BANKRUPTCY',
  gameOverKoDesc: 'Defeat in a Key Snodo event ended this run. Permanent milestones remain recorded.',
  gameOverBankruptDesc: 'Out of credits with no usable cars left in your Garage.',
  startNewRun: 'Start New Run',
  starterBannerTitle: 'Begin Your Career',
  starterBannerDesc: 'Your Garage is empty: visit the Used Car Lot (e.g. Suzuki Cappuccino or Mazda MX-5) to buy a starter car.',
  worldMapSubtitle: 'Gran Turismo World Map',
  dragToExplore: 'Drag to pan the world map',
  activeInvitesLabel: 'Active invites',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomOverview: 'Overview',
  zoomReset: 'Reset zoom 100%',
  mapStyleLabel: 'World Map Background',
  mapStyleGt4: 'GT4 Classic',
  mapStyleGt4Desc: 'Pearl highway ribbons & sector grid',
  mapStyleTopographic: 'Topographic Atlas (GT7 / TDU)',
  mapStyleTopographicDesc: 'Coastal contours & alpine elevation rings',
  mapStyleBlueprint: 'Blueprint & Telemetry (GT2 / Enthusia)',
  mapStyleBlueprintDesc: 'CAD drafting grid with kerbs & sector coords',
  mapStyleHighway: 'Expressways & Loops (TXR)',
  mapStyleHighwayDesc: 'Dual-carriageway urban loop network',
  debugSectionTitle: 'Debug & Sandbox Tools',
  debugSectionDesc: 'Quick toggles and utilities to test cars, events, tuning, and progression.',
  debugInfiniteCredits: 'Infinite credits (99.9M Cr.)',
  debugUnlockAllEvents: 'Unlock all events (ignore locks)',
  debugUnlockAllInvites: 'All brand dealership invites',
  debugNoSnodoKo: 'No Snodo KO Game Over',
  debugAddCredits: '+100,000 Cr.',
  debugUnlockLicences: 'All Licences (B–S) & Phase 4',
  debugMaxDriver: 'Driver Lv. 25 (Max Skill)',
  debugFillGarage: 'Add All 14 Cars to Garage',
  debugAdvanceWeek: '+7 Days (Rotate Used Lot)',
  debugServiceCar: '100% Repair Active Car',
  debugAppliedMsg: 'Debug action applied.',
  debugUnlockedLabel: 'Unlocked (Debug)',
  simSpeedLabel: 'Simulation speed',
  skipRaceBtn: 'Skip',
  checkeredFlagLabel: 'Checkered Flag',
  weatherDry: 'Dry',
  weatherWet: 'Wet',
  turnsShortLabel: 'turns',
  sectorStraight: 'Straight',
  sectorMediumCorner: 'Medium corner',
  sectorTightCorner: 'Tight corner',
  brakingPhaseLabel: 'Braking',
  playerMarkerLabel: 'Your car',
  rivalsMarkerLabel: 'Rivals',
  lapCounterLabel: 'Lap',
  gapLabel: 'Gap',
  handlingTendencyLabel: 'Handling',
  tendencyUndersteer: 'Corner understeer',
  tendencyOversteer: 'Exit oversteer',
  tendencyPowerDeficit: 'Straight-line deficit',
  tendencyDriverLimit: 'Driver at the limit',
  tendencyBalanced: 'Balanced car',
  liveStandingsLabel: 'Live Standings',
  driverLevelUpLabel: 'Driver leveled up!',
  driverReportTitle: 'Driver Report',
  departmentFeelingsTitle: 'Department Feel',
  deptEngine: 'Engine Pull',
  deptTransmission: 'Gear Shifts',
  deptTyres: 'Tyre Grip',
  deptHandlingBrakes: 'Setup & Braking',
  deptPaceControl: 'Pace / Control',
  deptStatusSolid: 'Solid',
  deptStatusLimit: 'On the limit',
  deptStatusCritical: 'Critical',
  continueBtn: 'Continue',
  backToGarageList: 'Back to Garage',
  garageCarCol: 'Vehicle',
  garageWearCol: 'Condition',
  garageActionsCol: 'Actions',
  garageRowHint: 'Click any vehicle row to open its full spec sheet and jump directly to its tuning.',
  tuneThisCarBtn: 'Tune This Car (GT Auto)',
  carSpecsTitle: 'Effective Specifications',
  carConditionTitle: 'Mechanical Condition & Wear',
  installedPartsTitle: 'Installed Parts',
  stockSetupLabel: 'Factory stock setup (no aftermarket parts installed).',
  acquiredDayLabel: 'Acquired Day',
  purchaseOriginUsed: 'Used',
  purchaseOriginNew: 'New',
  statGripSnow: 'Snow Grip',
  fittedLabel: 'Fitted',
  notFittedLabel: 'Not fitted',
  dirtTyresLabel: 'Dirt / Gravel Tyres',
  snowTyresLabel: 'Studded Snow Tyres',
  backToListLabel: 'Back to List',
  priceCol: 'Price',
  dealershipRowHint: 'Click any vehicle row to view its full description and technical spec sheet.',
  initialConditionTitle: 'Listing Condition',
};

export function getDictionary(lang: Language): Dictionary {
  return lang === 'en' ? EN : IT;
}
