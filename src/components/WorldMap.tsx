import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import { EVENT_HALLS } from '../data/events';
import { Dictionary } from '../i18n/dictionary';
import { isInviteActive } from '../logic/market';
import { BrandInvite, CountryCode, HallId, Language, MapStyle } from '../logic/types';
import {
  CountryFlagBadge,
  EventStadiumIcon,
  GtAutoIcon,
  HomeIcon,
  LicenceConeIcon,
  UsedCarIcon,
} from './MapIcons';
import {
  getMapOuterBgClass,
  getMapWrapperStyle,
  WorldMapBackdropSvg,
} from './WorldMapBackdrop';

interface WorldMapProps {
  t: Dictionary;
  language: Language;
  isDark?: boolean;
  mapStyle?: MapStyle;
  unlockAllInvites?: boolean;
  day: number;
  phase: number;
  garageCount: number;
  invites: BrandInvite[];
  completedCount: number;
  onOpenGarage: () => void;
  onOpenUsedMarket: () => void;
  onOpenDealership: (country: CountryCode) => void;
  onOpenTuning: () => void;
  onOpenLicences: () => void;
  onOpenEventHall: (hallId: HallId) => void;
}

// Coordinate fisse dei 6 concessionari nazionali sul canvas 1400x900 della mappa
const COUNTRY_DEALERSHIP_NODES: { country: CountryCode; labelIt: string; labelEn: string; x: number; y: number }[] = [
  { country: 'UK', labelIt: 'Regno Unito', labelEn: 'UK', x: 345, y: 120 },
  { country: 'US', labelIt: 'USA', labelEn: 'America', x: 145, y: 245 },
  { country: 'FR', labelIt: 'Francia', labelEn: 'France', x: 540, y: 310 },
  { country: 'DE', labelIt: 'Germania', labelEn: 'Germany', x: 805, y: 240 },
  { country: 'IT', labelIt: 'Italia', labelEn: 'Italy', x: 765, y: 345 },
  { country: 'JP', labelIt: 'Giappone', labelEn: 'Japan', x: 1085, y: 585 },
];

export function WorldMap({
  t,
  language,
  isDark = false,
  mapStyle = 'gt4_classic',
  unlockAllInvites = false,
  day,
  phase,
  garageCount,
  invites,
  completedCount,
  onOpenGarage,
  onOpenUsedMarket,
  onOpenDealership,
  onOpenTuning,
  onOpenLicences,
  onOpenEventHall,
}: WorldMapProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  // Stato mutabile del trascinamento (drag) con il puntatore sulla mappa
  const dragState = useRef<{ active: boolean; startX: number; startY: number; scrollLeft: number; scrollTop: number; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    moved: false,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  // Scroll compensato da applicare subito dopo il render dello zoom per tenere fermo il punto sotto il cursore
  const pendingScrollRef = useRef<{ left: number; top: number } | null>(null);

  const MIN_ZOOM = 0.24;
  const MAX_ZOOM = 1.5;

  // Calcola il nuovo fattore di zoom preservando la posizione esatta del punto ancora (cursore o centro schermo)
  const applyZoom = useCallback((nextRaw: number, anchor?: { clientX: number; clientY: number }) => {
    const nextZoom = Number(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextRaw)).toFixed(3));
    const el = scrollRef.current;
    const prevZoom = zoomRef.current;
    if (!el || Math.abs(prevZoom - nextZoom) < 0.0005) {
      zoomRef.current = nextZoom;
      setZoom(nextZoom);
      return;
    }

    const rect = el.getBoundingClientRect();
    const anchorX = anchor ? Math.max(0, Math.min(el.clientWidth, anchor.clientX - rect.left)) : el.clientWidth / 2;
    const anchorY = anchor ? Math.max(0, Math.min(el.clientHeight, anchor.clientY - rect.top)) : el.clientHeight / 2;

    // Eventuale margine di centraggio quando la mappa scalata è più piccola del viewport
    const prevOffsetLeft = Math.max(0, (el.clientWidth - 1400 * prevZoom) / 2);
    const prevOffsetTop = Math.max(0, (el.clientHeight - 900 * prevZoom) / 2);

    // Converte le coordinate sullo schermo nelle coordinate logiche della mappa (0..1400, 0..900)
    const mapX = (el.scrollLeft + anchorX - prevOffsetLeft) / prevZoom;
    const mapY = (el.scrollTop + anchorY - prevOffsetTop) / prevZoom;

    const nextOffsetLeft = Math.max(0, (el.clientWidth - 1400 * nextZoom) / 2);
    const nextOffsetTop = Math.max(0, (el.clientHeight - 900 * nextZoom) / 2);

    // Calcola il nuovo scroll così che (mapX, mapY) resti esattamente sotto (anchorX, anchorY)
    pendingScrollRef.current = {
      left: Math.max(0, mapX * nextZoom + nextOffsetLeft - anchorX),
      top: Math.max(0, mapY * nextZoom + nextOffsetTop - anchorY),
    };

    zoomRef.current = nextZoom;
    setZoom(nextZoom);
  }, []);

  // Applica lo scroll compensato in fase di layout (prima del paint) evitando sfarfallii
  useLayoutEffect(() => {
    const el = scrollRef.current;
    const pending = pendingScrollRef.current;
    if (!el || !pending) return;
    el.scrollLeft = pending.left;
    el.scrollTop = pending.top;
    pendingScrollRef.current = null;
  }, [zoom]);

  // Adatta automaticamente lo zoom per mostrare l'intera mappa 1400x900 nel viewport corrente
  const handleFitOverview = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const fitX = (el.clientWidth - 24) / 1400;
    const fitY = (el.clientHeight - 24) / 900;
    const fitZoom = Number(Math.max(MIN_ZOOM, Math.min(1, Math.min(fitX, fitY))).toFixed(2));
    pendingScrollRef.current = { left: 0, top: 0 };
    zoomRef.current = fitZoom;
    setZoom(fitZoom);
  }, []);

  // Centra la visuale iniziale vicino al nodo Home/Garage sui viewport stretti
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const raf = window.requestAnimationFrame(() => {
      el.scrollLeft = Math.max(0, 625 - el.clientWidth / 2);
      el.scrollTop = Math.max(0, 410 - el.clientHeight / 2);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Gestisce zoom proporzionale con rotella del mouse o trackpad (pinch-to-zoom con ctrlKey)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 0.5) return;
      e.preventDefault();
      const modeMultiplier = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
      const normalizedDeltaY = e.deltaY * modeMultiplier;
      const sensitivity = e.ctrlKey ? 0.004 : 0.0007;
      const rawStep = -normalizedDeltaY * sensitivity;
      const clampedStep = Math.max(-0.08, Math.min(0.08, rawStep));
      applyZoom(zoomRef.current + clampedStep, { clientX: e.clientX, clientY: e.clientY });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyZoom]);

  // Inizia il trascinamento solo se l'utente non ha cliccato direttamente su un bottone della mappa
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const el = scrollRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
    setIsDragging(true);
  };

  // Sposta le barre di scorrimento in base allo spostamento del puntatore
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollRef.current;
    if (!el || !dragState.current.active) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragState.current.moved = true;
    }
    el.scrollLeft = dragState.current.scrollLeft - dx;
    el.scrollTop = dragState.current.scrollTop - dy;
  };

  // Termina il trascinamento al rilascio o uscita dal contenitore
  const handlePointerUp = () => {
    dragState.current.active = false;
    setIsDragging(false);
  };

  // Filtra solo gli inviti costruttore ancora non scaduti rispetto al giorno corrente
  const activeInvites = invites.filter((inv) => inv.expiresDay >= day);

  return (
    <div className={`relative flex-1 flex flex-col overflow-hidden ${getMapOuterBgClass(mapStyle)}`}>
      {/* Barra guida iniziale quando il garage è vuoto */}
      {garageCount === 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-300 dark:border-amber-800/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
          <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-100">
            <span className="font-bold">{t.starterBannerTitle}:</span>{' '}
            <span>{t.starterBannerDesc}</span>
          </div>
          <button
            type="button"
            onClick={onOpenUsedMarket}
            className="px-3.5 py-1.5 rounded-md bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            {t.goToUsedMarket}
          </button>
        </div>
      )}

      {/* Pannable GT4 World Map Canvas */}
      <div
        ref={scrollRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onPointerCancel={handlePointerUp}
        data-testid="world-map-viewport"
        data-zoom={Number(zoom.toFixed(2))}
        data-map-style={mapStyle}
        className={`relative flex-1 overflow-auto gt-scroll select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="min-w-full min-h-full w-max h-max relative overflow-hidden flex items-center justify-center"
          style={getMapWrapperStyle(mapStyle, isDark, zoom)}
        >
          <div
            className="relative shrink-0"
            style={{
              width: `${Math.round(1400 * zoom)}px`,
              height: `${Math.round(900 * zoom)}px`,
            }}
          >
            <div
              className="relative w-[1400px] h-[900px]"
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: '0 0',
              }}
            >
          <WorldMapBackdropSvg mapStyle={mapStyle} isDark={isDark} />

          {/* Map Header Watermark-free Title */}
          <div className="absolute top-5 left-24 pointer-events-none px-3 py-1.5 rounded-lg bg-white/88 dark:bg-slate-900/90 border border-slate-200/75 dark:border-slate-700/75 shadow-xs">
            <p className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              {t.worldMapSubtitle}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {t.phaseLabel} {phase} · {completedCount} {t.racesWonStat}
              {activeInvites.length > 0 && ` · ${t.activeInvitesLabel}: ${activeInvites.map((i) => i.brand).join(', ')}`}
            </p>
          </div>

          {/* HOME / GARAGE (Center Hub) */}
          <button
            type="button"
            onClick={onOpenGarage}
            style={{ left: '625px', top: '365px' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
          >
            <HomeIcon className="w-14 h-14 group-hover:scale-105 transition-transform" />
            <span className="px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
              {t.homeGarage}
            </span>
          </button>

          {/* GT AUTO / TUNING WORKSHOP */}
          <button
            type="button"
            onClick={onOpenTuning}
            style={{ left: '345px', top: '465px' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
          >
            <GtAutoIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
            <span className="px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
              {t.gtAutoWorkshop}
            </span>
          </button>

          {/* LICENCE CENTRE */}
          <button
            type="button"
            onClick={onOpenLicences}
            style={{ left: '515px', top: '515px' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
          >
            <LicenceConeIcon className="w-13 h-13 group-hover:scale-105 transition-transform" />
            <span className="px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
              {t.licenceCentre}
            </span>
          </button>

          {/* USED CAR LOTS */}
          <button
            type="button"
            onClick={onOpenUsedMarket}
            style={{ left: '250px', top: '575px' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
          >
            <UsedCarIcon className="w-12 h-12 group-hover:scale-105 transition-transform" />
            <span className="px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
              {t.usedMarket} (80s–90s)
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenUsedMarket}
            style={{ left: '970px', top: '345px' }}
            className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
          >
            <UsedCarIcon className="w-12 h-12 group-hover:scale-105 transition-transform" />
            <span className="px-2 py-0.5 text-xs font-bold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
              {t.usedMarket}
            </span>
          </button>

          {/* COUNTRY NEW DEALERSHIPS */}
          {COUNTRY_DEALERSHIP_NODES.map((node) => {
            const countryHasInvite =
              unlockAllInvites ||
              activeInvites.some(
                (inv) =>
                  inv.country === node.country ||
                  (isInviteActive(activeInvites, inv.brand, day) && inv.country === node.country),
              );
            return (
              <button
                key={node.country}
                type="button"
                onClick={() => onOpenDealership(node.country)}
                style={{ left: `${node.x}px`, top: `${node.y}px` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-1 p-1.5 rounded-lg hover:bg-white/65 dark:hover:bg-slate-800/75 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-all ${
                  countryHasInvite ? 'opacity-100' : 'opacity-60 hover:opacity-95'
                }`}
              >
                <CountryFlagBadge
                  country={node.country}
                  hasInvite={countryHasInvite}
                  className="w-9 h-6 group-hover:scale-105 transition-transform"
                />
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 bg-white/88 dark:bg-slate-900/92 border border-slate-200/70 dark:border-slate-700/75 px-1.5 py-0.5 rounded shadow-xs whitespace-nowrap">
                  {language === 'it' ? node.labelIt : node.labelEn}
                </span>
              </button>
            );
          })}

          {/* ALL 10 GT4 EVENT HALLS */}
          {EVENT_HALLS.map((hall) => (
            <button
              key={hall.id}
              type="button"
              onClick={() => onOpenEventHall(hall.id)}
              style={{ left: `${hall.mapX}px`, top: `${hall.mapY}px` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center gap-0.5 p-2 rounded-xl hover:bg-white/60 dark:hover:bg-slate-800/70 focus-visible:outline-2 focus-visible:outline-slate-900 dark:focus-visible:outline-amber-400 transition-colors"
            >
              <EventStadiumIcon
                hall={hall.id}
                className="w-13 h-13 group-hover:scale-105 transition-transform"
              />
              <span className="px-2 py-0.5 text-xs font-semibold text-slate-900 dark:text-slate-100 bg-white/92 dark:bg-slate-900/94 border border-slate-200/75 dark:border-slate-700/80 rounded shadow-sm whitespace-nowrap">
                {language === 'it' ? hall.nameIt : hall.nameEn}
              </span>
            </button>
          ))}
            </div>
          </div>
        </div>
      </div>

      {/* Map Zoom & Overview Controls */}
      <div
        className="absolute bottom-4 right-4 z-20 flex items-center gap-1 p-1 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-300 dark:border-slate-700 shadow-lg"
        role="group"
        aria-label={t.dragToExplore}
      >
        <button
          type="button"
          onClick={() => applyZoom(zoomRef.current - 0.1)}
          disabled={zoom <= MIN_ZOOM}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-800 dark:text-slate-100 transition-colors"
          aria-label={t.zoomOut}
          title={t.zoomOut}
        >
          <Minus className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => applyZoom(1)}
          className="px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-mono-num font-bold text-slate-900 dark:text-slate-100 transition-colors whitespace-nowrap"
          aria-label={t.zoomReset}
          title={t.zoomReset}
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          type="button"
          onClick={() => applyZoom(zoomRef.current + 0.1)}
          disabled={zoom >= MAX_ZOOM}
          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-800 dark:text-slate-100 transition-colors"
          aria-label={t.zoomIn}
          title={t.zoomIn}
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>

        <span className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onClick={handleFitOverview}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
          aria-label={t.zoomOverview}
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t.zoomOverview}</span>
        </button>
      </div>
    </div>
  );
}
