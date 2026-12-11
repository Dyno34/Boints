# GT4 B-Spec Career — Documento di Contesto per IA

Questo documento riassume l'architettura, i contenuti inclusi e i punti tecnici chiave del progetto **GT4 B-Spec Career** (`gt4-bspec-career`), pensato come riferimento rapido per qualsiasi assistente IA o sviluppatore che debba leggere, estendere o manutenere il codice.

---

## 1. Panoramica e Stack Tecnologico

- **Tipologia**: Gioco manageriale automobilistico *B-Spec* con struttura **roguelike a carriera** ispirato a *Gran Turismo 4* (~13.575 righe di codice TypeScript/TSX in `src/`).
- **Stack attuale in esecuzione**:
  - **Frontend SPA**: React 19 + TypeScript + Vite 8 + Tailwind CSS v4 (`@import "tailwindcss";` in `src/index.css`).
  - **Icone & Animazioni**: `lucide-react` (`motion` presente nelle dipendenze).
  - **Persistenza**: esclusivamente client-side tramite `localStorage` (chiave `gt4_bspec_career_save_v1`) ed export/import manuale di file `.json`.
  - **Test suite**: test unitari nativi Node (`node:test` + `node:assert/strict`) in `src/logic/game.test.ts`.
- **Nota importante sulle dipendenze / backend**:
  - `package.json` elenca `@google/genai` ed `express`, `metadata.json` dichiara `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` e `.env.example` include `GEMINI_API_KEY` e `APP_URL`.
  - Tuttavia **allo stato attuale non esiste alcun `server.ts` né alcuna chiamata API a Gemini o endpoint `/api/*`**: l'applicazione è 100% client-side e deterministica/autonoma.
- **Script principali** (`package.json`):
  - `npm run dev` — Vite dev server sulla porta `3000` (HMR controllato da `DISABLE_HMR`).
  - `npm run build` — Build Vite (`dist/`) con copia post-build di `src/assets` se presente.
  - `npm run lint` — Type-check con `tsc --noEmit`.

---

## 2. Struttura delle Cartelle e File Chiave

```text
/
├── index.html                    # Entry HTML (font: Barlow Condensed, Plus Jakarta Sans, JetBrains Mono)
├── metadata.json                 # Metadati AI Studio (nome, descrizione, capabilities)
├── vite.config.ts                # Configurazione Vite + plugin Tailwind v4 + alias '@'
├── public/assets/aistudio/       # Materiale di riferimento GT4 (SpecDB summary, cheat sheet, immagini)
└── src/
    ├── App.tsx                   # Orchestratore principale (stato SaveFilePayload, routing viste, debug, toast)
    ├── index.css                 # Tailwind v4 + @custom-variant dark + font utility (.font-display, .font-mono-num)
    ├── i18n/
    │   └── dictionary.ts         # Dizionario completo bilingue IT / EN (715 righe)
    ├── data/
    │   ├── carsCatalog.ts        # Catalogo iniziale (14 auto termiche in CSV) + loader esteso asincrono
    │   ├── countries.ts          # Registro nazioni estensibile (6 padiglioni core + fallback dinamico ISO)
    │   ├── events.ts             # 10 Event Hall e 16 RaceEvent (tra cui 3 Snodi)
    │   ├── licences.ts           # 5 patenti (B, A, IB, IA, S) con requisiti, tasse ed XP
    │   ├── parts.ts              # Catalogo parti tuning (8 categorie) + costi manutenzione
    │   └── tracks.ts             # 13 circuiti (tarmac, dirt, snow) con path SVG, lunghezza, curve e corneringDemand
    ├── logic/
    │   ├── types.ts              # Tutte le interfacce TypeScript del dominio (624 righe)
    │   ├── csvParser.ts          # Parser CSV/pipe RFC-4180 senza dipendenze esterne
    │   ├── trackGeometry.ts      # Conversione SVG path -> 120 campioni equidistanti (tangente, normale, curvatura)
    │   ├── physics.ts            # Motore Fisico Unificato (Single Source of Truth) + profilo velocità sul giro
    │   ├── tuning.ts             # Calcolo PP, statistiche effettive, delta anteprima, valore di rivendita
    │   ├── market.ts             # Mercato Usato (Mulberry32 ogni 7 giorni), istanze auto, auto premio, inviti
    │   ├── debrief.ts            # Motore diagnostico pilota (5 reparti, 14 sintomi, tendenza fisica, note IT/EN)
    │   ├── simulation.ts         # Simulazione gare/campionati/patenti, anti-cheat XP, usura, Game Over KO/bancarotta
    │   ├── storage.ts            # Load/save localStorage, migrazione salvataggi, meta-progressione, export/import JSON
    │   └── game.test.ts          # Suite di test unitari su tutta la logica core
    └── components/
        ├── TitleScreen.tsx       # Schermata iniziale (Continua/Nuova Run, export/import JSON, statistiche meta)
        ├── TopHudBar.tsx         # Barra fissa (auto attiva + PP, crediti, giorno, lingua IT/EN, tema, impostazioni)
        ├── WorldMap.tsx          # Mappa interattiva 1400×900 con pan drag e zoom centrato sul cursore
        ├── WorldMapBackdrop.tsx  # Wrapper selettore per i 4 stili grafici della mappa
        ├── map/                  # 4 sfondi SVG della mappa (Gt4Classic, Gt7Topographic, Gt2Blueprint, TxrHighway)
        ├── MapIcons.tsx          # Icone/nodi mappa e badge bandiere nazionali
        ├── GarageModal.tsx       # Home/Garage a 2 viste (tabella auto + scheda dettagliata, profilo pilota, storico run)
        ├── DealershipModal.tsx   # Vista condivisa Mercato Usato & Concessionari Nazionali (elenco + scheda singola)
        ├── TuningModal.tsx       # Officina GT Auto & Tuning (manutenzione rapida + anteprima delta su hover)
        ├── LicenceModal.tsx      # Centro Patenti B-Spec con avviso rischio perdita tassa d'iscrizione
        ├── EventHallModal.tsx    # Hub eventi per Hall, verifica regolamenti, scelta passo B-Spec, classifiche
        ├── LiveRaceModal.tsx     # Simulazione visiva gara live a 60fps su SVG + Report Pilota post-gara
        ├── TrackSvg.tsx          # Rendering vettoriale compatto del circuito
        ├── SettingsModal.tsx     # Impostazioni (lingua, tema, stile mappa, salvataggi) + pannello Debug/Sandbox
        └── GameOverModal.tsx     # Riepilogo fine run (Snodo KO o Bancarotta) e avvio nuova carriera
```

---

## 3. Punti Chiave di Design e Meccaniche di Gioco

### A. Carriera Roguelike, Fasi e Condizioni di Game Over
- **Stato iniziale** (`createNewCareer` in `src/logic/storage.ts`): Giorno `1`, Fase `1`, `10.000 Cr.`, garage vuoto, pilota livello `1`.
- **Progredire nella carriera**: 4 Fasi principali sbloccate vincendo gli **Eventi Snodo** (`isSnodo: true`, 3 in totale nel gioco).
- **Due condizioni di fine run (`CareerState.status`)**:
  1. **`gameover_ko`**: fallimento nel vincere (1° posto finale) un campionato Snodo o abbandono del campionato Snodo in corso (`abandonChampionship`).
  2. **`gameover_bankrupt`**: crediti negativi (`< 0`), oppure garage vuoto senza crediti sufficienti per comprare l'auto usata più economica in listino (`isCareerBankrupt`).
- **Meta-progressione (`MetaProgression`)**: sopravvive al reset/game over della singola run; registra `totalRuns`, `bestPhaseReached`, `unlockedMilestones` e le ultime 15 run (`runHistory`).

### B. Motore Fisico Unificato (`physics.ts` + `trackGeometry.ts` + `tuning.ts`)
- **Geometria analitica del tracciato (`trackGeometry.ts`)**: il path SVG (`M/L/H/V/C/Q/Z`) di ogni circuito viene convertito in puro TypeScript in **120 campioni equidistanti** con tangente, normale ortogonale, curvatura con segno e classificazione del settore (`straight`, `medium_corner`, `tight_corner`). È usato **identicamente** sia dalla fisica sia dall'animazione grafica a 60fps.
- **Single Source of Truth (`evaluateVehicleDynamics`)**: combina `CarSpec`, `OwnedCar` (pezzi + usura), `CarSetup`, profilo pista (`deriveTrackPhysicsProfile`), superficie (`tarmac`, `wet`, `dirt`, `snow`) e passo gara (`cautious`, `standard`, `push`, `overtake`) producendo un `VehicleDynamicsSnapshot`:
  - `realTopSpeedKmh` (drag aerodinamico + rapporto finale + spaziatura marce),
  - `brakingStability` (influenzato da freni, ABS su bagnato/sterrato, brake balance, rigidità telaio),
  - bilanciamento nelle 3 fasi della curva (`cornerEntryBalance`, `midCornerBalance`, `cornerExitBalance` su scala `-95` sovrasterzo .. `+95` sottosterzo),
  - `midCornerGrip`, `cornerExitTraction`, `tyreStressFactor`, `gearingIssue` (`ok` / `too_short` / `too_long`), `turboLagPenalty`.
- **Profilo velocità sul giro (`computeLapSpeedProfile`)**: calcola il limite laterale in curva dalla curvatura reale, esegue 2 passaggi in avanti (accelerazione) e 2 all'indietro (staccata) per mappare esattamente `tempo <-> posizione` sul circuito.
- **Calcolo PP (`computePP` in `tuning.ts`)**: formula continua basata su rapporto potenza/peso, velocità massima, grip su asfalto e tempo di cambiata (`105 + pwScore + speedScore + gripScore + shiftScore`).

### C. Sistema di Tuning, Manutenzione e Usura
- **8 categorie di parti (`src/data/parts.ts`)**: `engine`, `exhaust`, `weight`, `transmission`, `tyres`, `suspension`, `brakes`, `aero`.
- **Regola di sostituzione (`resolveInstalledPartsWithPreview`)**: un pezzo sostituisce il precedente nella stessa categoria, **tranne gli pneumatici speciali** (`tyr_dirt` e `tyr_snow`) che coesistono con la mescola stradale/racing e sbloccano i relativi eventi.
- **Usura (`CarWear`)**:
  - `oilHealth < 40` → `-5%` potenza motore;
  - `tyreHealth < 45` → perdita progressiva di aderenza;
  - `rigidityHealth < 45` → perdita di grip e aumento probabilità errori/testacoda (`+0.09`).
  - Ripristino in Officina (`OIL_CHANGE_CR = 50`, `TYRE_SERVICE_CR = 450`, `RIGIDITY_REFRESH_CR = 5000`).

### D. Simulazione Gara a 2 Step & Debrief Diagnostico
- **Commit differito della gara (`App.tsx` + `EventHallModal.tsx` + `LiveRaceModal.tsx`)**:
  1. `onRunRace` esegue `simulateEventStage(...)` e restituisce `RaceSimulationOutput` *senza* ancora modificare lo stato salvato.
  2. `LiveRaceModal` riproduce la gara live sul tracciato SVG (1x / 2x / 3x o Salta/Esc) usando `computeLapSpeedProfile` e `sampleLapProfileAtTime` per tutte le 6 vetture, mostrando errori, meteo bagnato, tendenza di guida e radiocronaca live.
  3. Solo alla fine animazione (o click su Salta) viene chiamato `onCommitRaceOutcome`, garantendo che anche in caso di Snodo KO il giocatore legga prima il report di gara.
- **Debrief pilota (`debrief.ts`)**: analizza i 5 reparti (`engine`, `transmission`, `tyres`, `handling_brakes`, `pace_control`) generando severità (`solid` / `limit` / `critical`), 14 possibili sintomi (`front_push`, `rear_snap`, `brake_rear_lock`, `gearing_too_short`, `gearing_too_long`, `tyre_overstress`, `turbo_lag`, `no_tyre_grip`, `engine_flat`, `oil_sluggish`, `slow_shifts`, `chassis_fatigue`, `driver_overwhelmed`, `balanced`) e una citazione bilingue in prima persona **senza consigli prescrittivi sui pezzi da comprare** (il giocatore interpreta i sintomi).
- **Anti-cheat XP (`computeAntiCheatXpFactor`)**: se il giocatore supera di oltre `+25 PP` il rivale più veloce in griglia, gli XP guadagnati scendono progressivamente fino al `20%`.

### E. Economia, Mercato, Eventi e Patenti
- **Mercato Usato (`market.ts`)**: rotazione deterministica ogni `7` giorni (`mulberry32`). La settimana 0 (giorni 1–7) garantisce sempre 2 auto stradali sotto `10.000 Cr.` (`suzuki_cappuccino_91` e `mazda_mx5_na_89`) per evitare soft-lock iniziali.
- **Catalogo & Paesi estensibili (`carsCatalog.ts`, `csvParser.ts`, `countries.ts`)**:
  - Attualmente include 14 vetture in CSV (`road` / `race`, senza fasce arbitrarie a monte).
  - Il parser CSV supporta delimitatori `,` o `|`, migliaia di righe e qualsiasi codice paese ISO (i 6 padiglioni core sulla mappa sono `UK, US, FR, DE, IT, JP`, mentre eventuali nazioni extra vengono scoperte dinamicamente nel concessionario).
- **Inviti VIP Costruttori**: completare determinati eventi assegna un `BrandInvite` valido per 10 giorni (es. per modelli esclusivi o concessionari bloccati).
- **Eventi (`src/data/events.ts`)**: 16 eventi divisi in 10 Hall (`beginner`, `professional`, `extreme`, `endurance`, `european`, `american`, `japanese`, `special`, `dirt_snow`, `missions`), in due formati:
  - `series_top3`: tappe libere, completato con almeno P3 in tutte le gare;
  - `championship`: round sequenziali con punteggi GT4 (`10, 6, 4, 3, 2, 1`), un solo abbandono consentito (KO se Snodo).
- **Patenti (`src/data/licences.ts`)**: 5 gradi (`B`, `A`, `IB`, `IA`, `S`). Tentare un esame senza i requisiti minimi di livello/skill causa fallimento automatico, perdita della tassa d'iscrizione e avanzamento di 1 giorno.

### F. UI, Mappa Mondo e Modalità Sandbox
- **Mappa Mondo persistente**: `WorldMap` resta sempre montata in `App.tsx` (nascosta via classe `hidden` quando è aperto un hub) per preservare pan e zoom tra un menu e l'altro.
- **4 stili mappa**: `gt4_classic`, `gt7_topographic`, `gt2_blueprint`, `txr_highway`, tutti compatibili con tema Light e Dark.
- **Impostazioni & Debug (`SettingsModal.tsx`)**: include flag sandbox (`infiniteCredits`, `unlockAllEvents`, `unlockAllInvites`, `noSnodoGameOver`) e azioni rapide (`+100.000 Cr`, sblocca patenti, boost pilota, riempi garage, +7 giorni, ripara auto), oltre a `?autostart=1` nell'URL per saltare la Title Screen durante i test.

---

## 4. Elementi Predisposti / Hook per Sviluppi Futuri

Nel codice esistono già interfacce e strutture dati predisposte per fasi successive ma **non ancora collegate a una UI dedicata**:
1. **Pagina "Messa a Punto" (`CarSetup`, `SetupPresetSlot`, `SetupUnlockFlags`)**:
   - `types.ts` e `physics.ts` già definiscono e usano 18 parametri di assetto (carico aero ant/post, rapporto finale, spaziatura marce, ripartizione frenata, altezze, molle, camber, barre antirollio, LSD iniziale/accel/decel, TC, ABS) e `resolveSetupUnlockFlags(installedPartIds)`.
   - `OwnedCar` salva già `setup` e `savedSetups`, ma attualmente i parametri restano ai valori di default del modello perché non esiste ancora una UI dedicata agli slider di setup (oggi `TuningModal` gestisce solo acquisto parti e manutenzione).
2. **Simulatore Multi-Agente a Micro-Settori (`RaceTimeline`, `AiDriverProfile`, `RaceSectorEvent`)**:
   - Tipizzati in `types.ts` e commentati in `simulation.ts` (`timeline: { totalLaps, events: [], keyframes: [] }`); al momento `LiveRaceModal` calcola le traiettorie live direttamente dai `lapStrengths` e da `computeLapSpeedProfile`.
3. **Database Auto Esteso (`loadExtendedCarDescription` / CSV da 2.000+ auto)**:
   - `carsCatalog.ts` e `csvParser.ts` sono già strutturati per sostituire `SAMPLE_CARS_CSV` con un dataset esteso mantenendo caricamento asincrono delle descrizioni IT/EN.
4. **Integrazione Backend / AI opzionale**:
   - Le dipendenze `@google/genai` ed `express` sono già presenti in `package.json`, pronte qualora si volesse aggiungere un backend Express (`server.ts`) o funzionalità basate su Gemini API.

---

## 5. Checklist Operativa per un'IA che Modifica il Progetto

- **Mantenere bilinguismo IT/EN**: ogni nuovo testo UI va aggiunto in `src/i18n/dictionary.ts` (o nei campi `*It` / `*En` dei dati).
- **Rispettare la Single Source of Truth fisica**: eventuali nuovi parametri di assetto o parti devono passare da `evaluateVehicleDynamics` (`physics.ts`) e `computeEffectiveStats` (`tuning.ts`) così da riflettersi coerentemente su punteggio gara, animazione live e `debrief.ts`.
- **Compatibilità salvataggi**: qualsiasi nuovo campo su `CareerState`, `OwnedCar` o `SaveFilePayload` va gestito con fallback/migrazione in `parseSaveJson` (`src/logic/storage.ts`).
- **Verifica modifiche**:
  - `npm run lint` (`tsc --noEmit`)
  - `npm run build` (`vite build`)
  - Esecuzione dei test logici in `src/logic/game.test.ts` (es. via `npx tsx --test src/logic/game.test.ts`).
