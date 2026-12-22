import { useEffect, useState, type RefObject } from 'react';
import {
  ANATOLIA_PATH,
  CYPRUS_PATH,
  JOURNEY_STOPS,
  LAKE_TUZ_PATH,
  LAKE_VAN_PATH,
  ROUTE_SEGMENTS,
  THRACE_PATH,
  getSeaRoutePoint,
  type JourneyStop,
} from '../data/journeyData';

export type GameLevel = 1 | 2;

interface TurkeyMapProps {
  level: GameLevel;
  matchedIds: number[];
  hoveredStopId: number | null;
  selectedCardId: number | null;
  justMatchedId: number | null;
  wrongFlashStopId: number | null;
  shipSailTrigger: number;
  shipDockedAtSamsun: boolean;
  onStopClick: (stop: JourneyStop) => void;
  mapRef: RefObject<SVGSVGElement | null>;
}

/** Small Turkish Flag SVG emblem */
export function TurkishFlagIcon({ className = 'w-6 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
      <rect width="30" height="20" rx="2" fill="#C8102E" />
      <circle cx="11.2" cy="10" r="5.2" fill="#FFFFFF" />
      <circle cx="12.5" cy="10" r="4.15" fill="#C8102E" />
      <polygon
        fill="#FFFFFF"
        transform="translate(18.6,10) rotate(-18) scale(0.95)"
        points="0,-3 0.85,-0.95 3,-0.95 1.28,0.45 1.9,2.6 0,1.25 -1.9,2.6 -1.28,0.45 -3,-0.95 -0.85,-0.95"
      />
    </svg>
  );
}

/** Illustrated Bandırma Vapuru SVG icon */
function BandirmaShipIcon({ x, y, angle, sailing }: { x: number; y: number; angle: number; sailing: boolean }) {
  // Clamp tilt angle so the ship never turns upside down
  const gentleTilt = Math.max(-22, Math.min(22, angle * 0.45));
  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${gentleTilt})`}
      className="pointer-events-none select-none"
    >
      <g className={sailing ? '' : 'animate-ship-rock'}>
        {/* Subtle water wake underneath */}
        <path
          d="M -22 10 Q -12 14 -2 10 T 18 10"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity={sailing ? 0.95 : 0.72}
        />
        {/* Rising smoke puffs from funnel */}
        <circle cx="-6" cy="-16" r="3.4" fill="#FFFFFF" opacity="0.82" className="animate-smoke-1" />
        <circle cx="-11" cy="-21" r="4.2" fill="#E2E8F0" opacity="0.65" className="animate-smoke-2" />
        {/* Mast & Turkish pennant */}
        <line x1="7" y1="-2" x2="7" y2="-16" stroke="#473322" strokeWidth="1.6" />
        <polygon points="7,-16 17,-13 7,-10" fill="#C8102E" />
        {/* Main funnel (iconic dark cream/amber band) */}
        <rect x="-5" y="-14" width="6.5" height="10" rx="1" fill="#334155" stroke="#1E293B" strokeWidth="0.9" />
        <rect x="-5" y="-10" width="6.5" height="3" fill="#D97706" />
        {/* Rear cabin */}
        <rect x="-13" y="-5" width="18" height="7" rx="1.5" fill="#FFFDF8" stroke="#64748B" strokeWidth="1" />
        <circle cx="-8.5" cy="-1.5" r="1.2" fill="#38BDF8" />
        <circle cx="-3.5" cy="-1.5" r="1.2" fill="#38BDF8" />
        <circle cx="1.5" cy="-1.5" r="1.2" fill="#38BDF8" />
        {/* Classic steamer hull */}
        <path
          d="M -18 1 L 16 1 C 18.5 1 20 2 21 3 L 15 9 L -15 9 L -18 1 Z"
          fill="#263547"
          stroke="#131C26"
          strokeWidth="1"
        />
        <line x1="-16.5" y1="4.5" x2="18.2" y2="4.5" stroke="#C8102E" strokeWidth="1.4" />
      </g>
    </g>
  );
}

export function TurkeyMap({
  level,
  matchedIds,
  hoveredStopId,
  selectedCardId,
  justMatchedId,
  wrongFlashStopId,
  shipSailTrigger,
  shipDockedAtSamsun,
  onStopClick,
  mapRef,
}: TurkeyMapProps) {
  const [shipT, setShipT] = useState(shipDockedAtSamsun ? 0.94 : 0.08);
  const [isSailing, setIsSailing] = useState(false);

  // Sync resting ship position when switching levels or resetting
  useEffect(() => {
    if (shipSailTrigger === 0) {
      setShipT(shipDockedAtSamsun ? 0.94 : 0.08);
      setIsSailing(false);
    }
  }, [shipDockedAtSamsun, shipSailTrigger]);

  // Animate Bandırma Vapuru along the Black Sea curve when trigger increments
  useEffect(() => {
    if (shipSailTrigger === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setShipT(0.94);
      setIsSailing(false);
      return;
    }

    let frameId = 0;
    const duration = 2200;
    const startT = 0.06;
    const endT = 0.94;
    const startTime = performance.now();
    setIsSailing(true);

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth ease-in-out curve
      const eased =
        progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      setShipT(startT + (endT - startT) * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setIsSailing(false);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [shipSailTrigger]);

  const shipPos = getSeaRoutePoint(shipT);

  const isRouteActive = (from: number, to: number) => {
    if (level === 2) {
      return matchedIds.includes(from) && matchedIds.includes(to);
    }
    return matchedIds.includes(from) && matchedIds.includes(to);
  };

  const isRouteHalfActive = (from: number, to: number) => {
    return matchedIds.includes(from) || matchedIds.includes(to);
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center rounded-2xl bg-[#cde7f5] border border-[#a8cee3] overflow-hidden shadow-[inset_0_2px_10px_rgba(30,64,95,0.08)]">
      <svg
        ref={mapRef}
        viewBox="0 0 1000 525"
        className="w-full h-full block select-none"
        role="img"
        aria-label="Türkiye haritası üzerinde Millî Mücadele rotası"
      >
        <defs>
          <linearGradient id="seaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#cce7f6" />
            <stop offset="50%" stopColor="#d9effa" />
            <stop offset="100%" stopColor="#c5e2f2" />
          </linearGradient>

          <linearGradient id="landGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#faf2e1" />
            <stop offset="55%" stopColor="#f2e4c7" />
            <stop offset="100%" stopColor="#e8d5b0" />
          </linearGradient>

          <linearGradient id="seaActiveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#c8102e" />
            <stop offset="50%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          <filter id="landShadow" x="-5%" y="-5%" width="110%" height="114%">
            <feDropShadow dx="0" dy="3" stdDeviation="3.5" floodColor="#2f5e7a" floodOpacity="0.22" />
          </filter>

          <filter id="routeGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <marker
            id="arrowMuted"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#7a6850" opacity="0.72" />
          </marker>

          <marker
            id="arrowActive"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 9 5 L 0 9 z" fill="#c8102e" />
          </marker>
        </defs>

        {/* Sea Background */}
        <rect x="0" y="0" width="1000" height="525" fill="url(#seaGrad)" />

        {/* Subtle cartographic latitude/longitude lines */}
        <g stroke="#9fc8df" strokeWidth="0.8" opacity="0.45">
          <line x1="0" y1="115" x2="1000" y2="115" />
          <line x1="0" y1="230" x2="1000" y2="230" />
          <line x1="0" y1="345" x2="1000" y2="345" />
          <line x1="0" y1="460" x2="1000" y2="460" />
          <line x1="200" y1="0" x2="200" y2="525" />
          <line x1="400" y1="0" x2="400" y2="525" />
          <line x1="600" y1="0" x2="600" y2="525" />
          <line x1="800" y1="0" x2="800" y2="525" />
        </g>

        {/* Decorative soft wave accents */}
        <g fill="none" stroke="#85bad6" strokeWidth="1.6" strokeLinecap="round" opacity="0.5">
          <path d="M 92 64 q 8 -5 16 0 t 16 0" />
          <path d="M 335 34 q 8 -5 16 0 t 16 0" />
          <path d="M 652 54 q 8 -5 16 0 t 16 0" />
          <path d="M 738 82 q 7 -4 14 0 t 14 0" />
          <path d="M 38 265 q 7 -4 14 0 t 14 0" />
          <path d="M 48 395 q 8 -5 16 0 t 16 0" />
          <path d="M 225 466 q 8 -5 16 0 t 16 0" />
          <path d="M 642 486 q 8 -5 16 0 t 16 0" />
        </g>

        {/* Sea Labels */}
        <g
          fill="#2d6384"
          fontFamily="Baloo 2, Nunito, sans-serif"
          fontWeight="700"
          letterSpacing="2.4"
          opacity="0.72"
          className="pointer-events-none select-none"
        >
          <text x="645" y="96" fontSize="14" textAnchor="middle">KARADENİZ</text>
          <text x="148" y="198" fontSize="9.5" letterSpacing="1" textAnchor="middle">MARMARA</text>
          <text x="58" y="330" fontSize="12" textAnchor="middle" transform="rotate(-76 58 330)">EGE DENİZİ</text>
          <text x="392" y="482" fontSize="14" textAnchor="middle">AKDENİZ</text>
        </g>

        {/* Cyprus (subtle context silhouette) */}
        <path
          d={CYPRUS_PATH}
          fill="#e7e1d4"
          stroke="#b9a88e"
          strokeWidth="1.2"
          opacity="0.78"
        />
        <text
          x="412"
          y="514"
          fontSize="9"
          fill="#6e6352"
          fontFamily="Nunito, sans-serif"
          fontWeight="700"
          textAnchor="middle"
          opacity="0.75"
          className="pointer-events-none"
        >
          Kıbrıs
        </text>

        {/* Soft shallow-water coastline halo */}
        <g fill="none" stroke="#eef8fd" strokeWidth="9" strokeLinejoin="round" opacity="0.65">
          <path d={THRACE_PATH} />
          <path d={ANATOLIA_PATH} />
        </g>

        {/* Turkey Landmass (Thrace + Anatolia) */}
        <g filter="url(#landShadow)">
          <path
            d={THRACE_PATH}
            fill="url(#landGrad)"
            stroke="#9f8964"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d={ANATOLIA_PATH}
            fill="url(#landGrad)"
            stroke="#9f8964"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </g>

        {/* Subtle topographic mountain ridges for storybook atlas feel */}
        <g fill="none" stroke="#cbb692" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" className="pointer-events-none">
          {/* North Anatolian Mountains */}
          <path d="M 326 154 l 7 -8 l 7 8 M 342 150 l 6 -7 l 6 7" />
          <path d="M 656 156 l 7 -8 l 7 8 M 672 152 l 8 -9 l 8 9" />
          {/* Taurus Mountains */}
          <path d="M 278 366 l 8 -9 l 8 9 M 298 362 l 9 -10 l 9 10" />
          <path d="M 426 376 l 8 -9 l 8 9 M 446 370 l 7 -8 l 7 8" />
          {/* Eastern Highlands */}
          <path d="M 838 192 l 8 -10 l 8 10 M 856 196 l 9 -11 l 9 11" />
          <path d="M 738 308 l 8 -9 l 8 9" />
        </g>

        {/* Major Lakes */}
        <path d={LAKE_VAN_PATH} fill="#b8ddf0" stroke="#7da8c2" strokeWidth="1.2" />
        <path d={LAKE_TUZ_PATH} fill="#cbe5f4" stroke="#8bb2c9" strokeWidth="1.1" />
        <text x="855" y="324" fontSize="8.5" fill="#46728c" fontWeight="700" textAnchor="middle" className="pointer-events-none">
          Van Gölü
        </text>
        <text x="414" y="317" fontSize="8.5" fill="#46728c" fontWeight="700" textAnchor="middle" className="pointer-events-none">
          Tuz Gölü
        </text>

        {/* Compass Rose (Pusula) in lower-left Aegean */}
        <g transform="translate(118, 438)" className="pointer-events-none select-none" opacity="0.88">
          <circle cx="0" cy="0" r="24" fill="#faf6ee" fillOpacity="0.85" stroke="#b9a480" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="19" fill="none" stroke="#d5c6ac" strokeWidth="0.9" strokeDasharray="2 2" />
          {/* N-S needle */}
          <polygon points="0,-16 4,0 -4,0" fill="#c8102e" />
          <polygon points="0,16 4,0 -4,0" fill="#334155" />
          {/* E-W needle */}
          <polygon points="15,0 0,3.5 0,-3.5" fill="#7a6850" />
          <polygon points="-15,0 0,3.5 0,-3.5" fill="#b9a480" />
          <circle cx="0" cy="0" r="2.2" fill="#faf6ee" stroke="#334155" strokeWidth="1" />
          <text x="0" y="-28" fontSize="10" fontWeight="800" fill="#c8102e" textAnchor="middle">K</text>
          <text x="0" y="36" fontSize="8.5" fontWeight="700" fill="#526071" textAnchor="middle">G</text>
          <text x="31" y="3.5" fontSize="8.5" fontWeight="700" fill="#526071" textAnchor="middle">D</text>
          <text x="-31" y="3.5" fontSize="8.5" fontWeight="700" fill="#526071" textAnchor="middle">B</text>
        </g>

        {/* Map Route Sea Label for 1 -> 2 */}
        <text
          x="362"
          y="42"
          fontSize="11.5"
          fontWeight="800"
          fill="#0d6e8f"
          fontFamily="Nunito, sans-serif"
          textAnchor="middle"
          className="pointer-events-none select-none"
        >
          Bandırma Vapuru Deniz Yolu
        </text>

        {/* Route Segments (dashed base + glowing active overlay) */}
        <g fill="none" strokeLinecap="round">
          {ROUTE_SEGMENTS.map((seg) => {
            const active = isRouteActive(seg.from, seg.to);
            const partial = isRouteHalfActive(seg.from, seg.to);
            return (
              <g key={`${seg.from}-${seg.to}`}>
                {/* Base dashed path */}
                <path
                  d={seg.path}
                  stroke={seg.isSea ? '#2b7ea1' : '#7f6d53'}
                  strokeWidth={seg.isSea ? 3.5 : 3}
                  strokeDasharray={seg.isSea ? '8 7' : '6 6'}
                  opacity={active ? 0.2 : partial ? 0.65 : 0.55}
                  markerEnd={!active ? 'url(#arrowMuted)' : undefined}
                />
                {/* Highlighted active route when connected stops are matched */}
                {active && (
                  <>
                    <path
                      d={seg.path}
                      stroke={seg.isSea ? '#f59e0b' : '#f59e0b'}
                      strokeWidth="7"
                      opacity="0.32"
                      filter="url(#routeGlow)"
                    />
                    <path
                      d={seg.path}
                      stroke={seg.isSea ? 'url(#seaActiveGrad)' : '#c8102e'}
                      strokeWidth="3.8"
                      strokeDasharray="10 6"
                      className="animate-dash-flow"
                      markerEnd="url(#arrowActive)"
                    />
                  </>
                )}
              </g>
            );
          })}
        </g>

        {/* Bandırma Vapuru icon sailing from İstanbul to Samsun */}
        <BandirmaShipIcon
          x={shipPos.x}
          y={shipPos.y}
          angle={shipPos.angle}
          sailing={isSailing}
        />

        {/* Journey Stop Target Nodes (1 - 7) */}
        {JOURNEY_STOPS.map((stop) => {
          const isMatched = matchedIds.includes(stop.id);
          const isHovered = hoveredStopId === stop.id && !isMatched;
          const isWrongFlash = wrongFlashStopId === stop.id;
          const isJustMatched = justMatchedId === stop.id;
          const showCityLabel = level === 2 || isMatched;
          const awaitTap = selectedCardId !== null && !isMatched;

          const offset = stop.labelOffset ?? { dx: 0, dy: 42, anchor: 'middle' };

          return (
            <g
              key={stop.id}
              transform={`translate(${stop.x}, ${stop.y})`}
              className={isMatched ? 'cursor-pointer' : awaitTap ? 'cursor-pointer' : 'cursor-default'}
              onClick={() => onStopClick(stop)}
              data-stop-id={stop.id}
              role="button"
              tabIndex={0}
              aria-label={`${stop.id}. durak${showCityLabel ? ': ' + stop.city : ''}${isMatched ? ' (tamamlandı)' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onStopClick(stop);
                }
              }}
            >
              {/* Generous invisible hit circle for smartboards & tablets */}
              <circle r="40" fill="transparent" />

              {/* Outer ring for hover / tap-to-place cue */}
              {(isHovered || awaitTap) && (
                <circle
                  r={isHovered ? 31 : 27}
                  fill={isHovered ? '#fde68a' : '#fef3c7'}
                  fillOpacity={isHovered ? 0.55 : 0.35}
                  stroke={isHovered ? '#d97706' : '#c8102e'}
                  strokeWidth={isHovered ? 3 : 2}
                  strokeDasharray={isHovered ? undefined : '4 3'}
                  className={!isHovered ? 'animate-target-bob' : ''}
                />
              )}

              {/* Soft glow ring on wrong attempt */}
              {isWrongFlash && (
                <circle
                  r="30"
                  fill="#fee2e2"
                  fillOpacity="0.65"
                  stroke="#ef4444"
                  strokeWidth="2.5"
                />
              )}

              {/* Main node circle */}
              <g className={isJustMatched ? 'animate-pop-settle' : ''}>
                <circle
                  r={isHovered ? 24 : 21.5}
                  fill={
                    isMatched
                      ? '#0d8a6a'
                      : isHovered
                        ? '#fffbeb'
                        : '#ffffff'
                  }
                  stroke={
                    isMatched
                      ? '#ffffff'
                      : isHovered
                        ? '#d97706'
                        : '#c8102e'
                  }
                  strokeWidth={isMatched ? 3 : 3.2}
                />

                {/* Inner number */}
                <text
                  x="0"
                  y="6.5"
                  fontSize="19"
                  fontWeight="800"
                  fontFamily="Baloo 2, Nunito, sans-serif"
                  textAnchor="middle"
                  fill={isMatched ? '#ffffff' : isHovered ? '#b45309' : '#c8102e'}
                  className="pointer-events-none"
                >
                  {stop.id}
                </text>

                {/* Small checkmark badge when matched */}
                {isMatched && (
                  <g transform="translate(15, -15)">
                    <circle r="8.5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.8" />
                    <path
                      d="M -3.6 0.2 L -1.1 2.7 L 3.8 -2.5"
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                )}
              </g>

              {/* City Name Label (clean floating pill-like SVG plate when shown) */}
              {showCityLabel && (
                <g
                  transform={`translate(${offset.dx}, ${offset.dy})`}
                  className="pointer-events-none"
                >
                  <text
                    x="0"
                    y="0"
                    fontSize="14.5"
                    fontWeight="800"
                    fontFamily="Nunito, sans-serif"
                    textAnchor={offset.anchor ?? 'middle'}
                    stroke="#faf2e1"
                    strokeWidth="4.5"
                    strokeLinejoin="round"
                    fill="#faf2e1"
                  >
                    {stop.city}
                  </text>
                  <text
                    x="0"
                    y="0"
                    fontSize="14.5"
                    fontWeight="800"
                    fontFamily="Nunito, sans-serif"
                    textAnchor={offset.anchor ?? 'middle'}
                    fill={isMatched ? '#0b664f' : '#1e293b'}
                  >
                    {stop.city}
                  </text>
                  {level === 2 && isMatched && (
                    <text
                      x="0"
                      y="14"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="Nunito, sans-serif"
                      textAnchor={offset.anchor ?? 'middle'}
                      stroke="#faf2e1"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                      fill="#526071"
                    >
                      {stop.date}
                    </text>
                  )}
                  {level === 2 && isMatched && (
                    <text
                      x="0"
                      y="14"
                      fontSize="10.5"
                      fontWeight="700"
                      fontFamily="Nunito, sans-serif"
                      textAnchor={offset.anchor ?? 'middle'}
                      fill="#526071"
                    >
                      {stop.date}
                    </text>
                  )}
                </g>
              )}
            </g>
          );
        })}
      </svg>

      {/* Subtle corner map title mark (quiet unboxed text with Turkish flag) */}
      <div className="pointer-events-none absolute top-3 left-3.5 hidden sm:flex items-center gap-2 text-[#214f6c]/85">
        <TurkishFlagIcon className="w-5 h-3.5 rounded-[2px] shadow-xs" />
        <span className="font-display text-sm font-bold tracking-tight">
          Kurtuluş Rotası (1919–1920)
        </span>
      </div>
    </div>
  );
}
