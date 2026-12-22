import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Download,
  Home,
  Info,
  Lightbulb,
  MapPin,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  JOURNEY_STOPS,
  shuffleArray,
  type JourneyStop,
} from './data/journeyData';
import { TurkeyMap, TurkishFlagIcon, type GameLevel } from './components/TurkeyMap';
import { ConfettiCanvas } from './components/ConfettiCanvas';
import { VictoryMedal } from './components/VictoryMedal';
import { soundEngine } from './utils/audio';

type ScreenState = 'START' | 'PLAYING' | 'LEVEL1_COMPLETE' | 'VICTORY';

interface FeedbackState {
  type: 'info' | 'success' | 'hint';
  title: string;
  message: string;
}

interface DragState {
  cardId: number;
  x: number;
  y: number;
  startX: number;
  startY: number;
  pointerId: number;
  isDragging: boolean;
}

const STORAGE_KEY = 'bandirma_kurtulus_best_v1';

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('START');
  const [level, setLevel] = useState<GameLevel>(1);
  const [selectedStartLevel, setSelectedStartLevel] = useState<GameLevel>(1);
  const [muted, setMuted] = useState(false);

  const [cards, setCards] = useState<JourneyStop[]>(() => shuffleArray(JOURNEY_STOPS));
  const [matchedIds, setMatchedIds] = useState<number[]>([]);
  const [score, setScore] = useState(0);
  const [level1Score, setLevel1Score] = useState(0);
  const [mistakesMap, setMistakesMap] = useState<Record<number, number>>({});
  const [totalMistakes, setTotalMistakes] = useState(0);
  const [level1Completed, setLevel1Completed] = useState(false);

  const [hoveredStopId, setHoveredStopId] = useState<number | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [shakingCardId, setShakingCardId] = useState<number | null>(null);
  const [justMatchedId, setJustMatchedId] = useState<number | null>(null);
  const [wrongFlashStopId, setWrongFlashStopId] = useState<number | null>(null);
  const [shipSailTrigger, setShipSailTrigger] = useState(0);
  const [shipDockedAtSamsun, setShipDockedAtSamsun] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const mapRef = useRef<SVGSVGElement | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  dragStateRef.current = dragState;

  const remainingCards = useMemo(
    () => cards.filter((c) => !matchedIds.includes(c.id)),
    [cards, matchedIds]
  );

  const draggedCard = useMemo(
    () => (dragState?.isDragging ? JOURNEY_STOPS.find((s) => s.id === dragState.cardId) ?? null : null),
    [dragState]
  );

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const triggerConfetti = useCallback((durationMs = 4500) => {
    setConfettiActive(false);
    window.requestAnimationFrame(() => {
      setConfettiActive(true);
    });
    window.setTimeout(() => {
      setConfettiActive(false);
    }, durationMs);
  }, []);

  const startLevel = useCallback((targetLevel: GameLevel, keepLevel1Score = false) => {
    soundEngine.playTap();
    setLevel(targetLevel);
    setCards(shuffleArray(JOURNEY_STOPS));
    setMatchedIds([]);
    setMistakesMap({});
    setSelectedCardId(null);
    setHoveredStopId(null);
    setShakingCardId(null);
    setJustMatchedId(null);
    setWrongFlashStopId(null);
    setDragState(null);
    setShipSailTrigger(0);
    setShipDockedAtSamsun(targetLevel === 2);
    if (!keepLevel1Score) {
      setScore(0);
      setTotalMistakes(0);
      if (targetLevel === 1) setLevel1Score(0);
    }
    setFeedback({
      type: 'info',
      title:
        targetLevel === 1
          ? '1. Seviye: Şehirleri Rotaya Yerleştir'
          : '2. Seviye: Tarihi Olayları Eşleştir',
      message:
        targetLevel === 1
          ? 'Aşağıdaki şehir kartlarını haritadaki doğru numaralı daireye sürükle ya da dokunarak yerleştir.'
          : 'Tarihi olay kartlarını haritada yazılı olan doğru şehrin üzerine sürükle ya da dokunarak eşleştir.',
    });
    setScreen('PLAYING');
  }, []);

  const handleRestartAll = useCallback(() => {
    setLevel1Completed(false);
    setConfettiActive(false);
    startLevel(1, false);
  }, [startLevel]);

  const handleGoHome = useCallback(() => {
    soundEngine.playTap();
    setDragState(null);
    setSelectedCardId(null);
    setConfettiActive(false);
    setScreen('START');
  }, []);

  // Convert screen pointer coordinates precisely into SVG viewBox coordinates
  const findNearestStopId = useCallback(
    (clientX: number, clientY: number): number | null => {
      const svg = mapRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;

      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());

      // Check within generous 52 SVG-unit radius for easy tablet/smartboard drops
      let closestId: number | null = null;
      let closestDist = 52;

      for (const stop of JOURNEY_STOPS) {
        if (matchedIds.includes(stop.id)) continue;
        const dist = Math.hypot(svgPt.x - stop.x, svgPt.y - stop.y);
        if (dist < closestDist) {
          closestDist = dist;
          closestId = stop.id;
        }
      }
      return closestId;
    },
    [matchedIds]
  );

  const attemptMatch = useCallback(
    (cardId: number, targetStopId: number) => {
      if (matchedIds.includes(targetStopId) || matchedIds.includes(cardId)) return;

      const cardStop = JOURNEY_STOPS.find((s) => s.id === cardId);
      if (!cardStop) return;

      if (cardId === targetStopId) {
        // Correct match!
        soundEngine.playCorrect();
        const priorMistakes = mistakesMap[cardId] ?? 0;
        const earned = priorMistakes === 0 ? 120 : 100;
        const nextMatched = [...matchedIds, cardId];
        const nextScore = score + earned;

        setMatchedIds(nextMatched);
        setScore(nextScore);
        setSelectedCardId(null);
        setHoveredStopId(null);
        setJustMatchedId(cardId);
        window.setTimeout(() => setJustMatchedId(null), 500);

        // Animate Bandırma Vapuru sailing across the Black Sea when both İstanbul (1) and Samsun (2) are placed in Level 1!
        const hasBothSeaEnds =
          nextMatched.includes(1) && nextMatched.includes(2);
        const justCompletedSeaPair =
          level === 1 && hasBothSeaEnds && !shipDockedAtSamsun;

        if (justCompletedSeaPair) {
          setShipDockedAtSamsun(true);
          setShipSailTrigger((prev) => prev + 1);
          window.setTimeout(() => soundEngine.playShipSail(), 180);
        }

        setFeedback({
          type: 'success',
          title: justCompletedSeaPair
            ? `Harika! Bandırma Vapuru Samsun’a doğru yola çıktı! (+${earned} puan)`
            : `${cardStop.id}. Durak: ${cardStop.city} · ${cardStop.date} (+${earned} puan)`,
          message: cardStop.infoBubble,
        });

        // Check level completion
        if (nextMatched.length === JOURNEY_STOPS.length) {
          if (level === 1) {
            setLevel1Completed(true);
            setLevel1Score(nextScore);
            window.setTimeout(() => {
              soundEngine.playLevelComplete();
              triggerConfetti(3200);
              setScreen('LEVEL1_COMPLETE');
            }, justCompletedSeaPair ? 2000 : 650);
          } else {
            // Grand Victory!
            const finalScore = nextScore;
            if (finalScore > bestScore) {
              setBestScore(finalScore);
              try {
                localStorage.setItem(STORAGE_KEY, String(finalScore));
              } catch {
                // ignore storage errors
              }
            }
            window.setTimeout(() => {
              soundEngine.playGrandVictory();
              triggerConfetti(5500);
              setScreen('VICTORY');
            }, 650);
          }
        }
      } else {
        // Gentle wrong match feedback + encouraging hint
        soundEngine.playWrong();
        setTotalMistakes((m) => m + 1);
        setMistakesMap((prev) => ({ ...prev, [cardId]: (prev[cardId] ?? 0) + 1 }));
        setShakingCardId(cardId);
        setWrongFlashStopId(targetStopId);
        window.setTimeout(() => setShakingCardId(null), 480);
        window.setTimeout(() => setWrongFlashStopId(null), 480);

        setFeedback({
          type: 'hint',
          title: 'Tekrar deneyelim! Küçük bir ipucu:',
          message: level === 1 ? cardStop.cityHint : cardStop.eventHint,
        });
      }
    },
    [
      bestScore,
      level,
      matchedIds,
      mistakesMap,
      score,
      shipDockedAtSamsun,
      triggerConfetti,
    ]
  );

  // Global pointer move / up listeners while dragging a card
  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== dragStateRef.current?.pointerId) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      const movedEnough = Math.hypot(dx, dy) > 8;
      const isNowDragging = dragStateRef.current.isDragging || movedEnough;

      setDragState((prev) =>
        prev
          ? {
              ...prev,
              x: e.clientX,
              y: e.clientY,
              isDragging: isNowDragging,
            }
          : null
      );

      if (isNowDragging) {
        const nearest = findNearestStopId(e.clientX, e.clientY);
        setHoveredStopId(nearest);
      }
    };

    const handleUp = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      if (current.isDragging) {
        const targetId = findNearestStopId(e.clientX, e.clientY);
        if (targetId !== null) {
          attemptMatch(current.cardId, targetId);
        }
      } else {
        // Short tap -> toggle selection for tap-to-place mode
        soundEngine.playTap();
        setSelectedCardId((prev) => (prev === current.cardId ? null : current.cardId));
      }

      setHoveredStopId(null);
      setDragState(null);
    };

    const handleCancel = (e: PointerEvent) => {
      if (e.pointerId !== dragStateRef.current?.pointerId) return;
      setHoveredStopId(null);
      setDragState(null);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleCancel);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleCancel);
    };
  }, [dragState !== null, findNearestStopId, attemptMatch]);

  const handleCardPointerDown = (e: React.PointerEvent, cardId: number) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (matchedIds.includes(cardId)) return;
    setDragState({
      cardId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      pointerId: e.pointerId,
      isDragging: false,
    });
  };

  const handleStopClick = useCallback(
    (stop: JourneyStop) => {
      if (matchedIds.includes(stop.id)) {
        soundEngine.playTap();
        setFeedback({
          type: 'info',
          title: `${stop.id}. Durak: ${stop.city} · ${stop.date}`,
          message: stop.infoBubble,
        });
        return;
      }
      if (selectedCardId !== null) {
        attemptMatch(selectedCardId, stop.id);
      }
    },
    [matchedIds, selectedCardId, attemptMatch]
  );

  // Star rating based on accuracy
  const currentStars = useMemo(() => {
    if (totalMistakes <= 2) return 3;
    if (totalMistakes <= 6) return 2;
    return 1;
  }, [totalMistakes]);

  const progressPct = Math.round((matchedIds.length / JOURNEY_STOPS.length) * 100);

  return (
    <div className="notebook-bg min-h-screen flex flex-col text-[#1e293b]">
      <ConfettiCanvas active={confettiActive} />

      {/* ==================== START SCREEN ==================== */}
      {screen === 'START' && (
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
          <div className="w-full max-w-4xl bg-[#fffdf8] rounded-3xl border-2 border-[#e5d8bd] shadow-[0_14px_40px_rgba(82,64,40,0.1)] overflow-hidden">
            {/* Subtle top crimson notebook header stripe */}
            <div className="h-2.5 bg-[#c8102e]" />

            <div className="p-6 sm:p-10">
              {/* Quiet top eyebrow + Mute toggle */}
              <div className="flex items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[#526071]">
                  <TurkishFlagIcon className="w-6 h-4 rounded-[2px] shadow-xs" />
                  <span>4. Sınıf Sosyal Bilgiler</span>
                  <span aria-hidden="true">·</span>
                  <span>Millî Mücadele</span>
                </div>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#526071] hover:text-[#1e293b] hover:bg-[#f3e8d2] transition whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  <span>{muted ? 'Ses Kapalı' : 'Ses Açık'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Left hero copy */}
                <div className="lg:col-span-7 text-left">
                  <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#1e293b] leading-[1.08] text-balance">
                    Bandırma Vapuru ile Kurtuluş Yolculuğu
                  </h1>
                  <p className="mt-4 text-base sm:text-lg text-[#526071] font-semibold leading-relaxed">
                    İstanbul’dan Samsun’a ve Ankara’ya uzanan 7 duraklı tarihi rotayı Türkiye haritası üzerinde sürükle-bırak ile keşfet!
                  </p>

                  {/* Level choice segmented selector */}
                  <div className="mt-6">
                    <div className="text-xs font-bold text-[#64748b] mb-2">
                      Başlamak istediğin seviyeyi seç:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setSelectedStartLevel(1);
                        }}
                        className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer ${
                          selectedStartLevel === 1
                            ? 'border-[#c8102e] bg-[#fff5f6]'
                            : 'border-[#e5dccb] bg-white hover:border-[#cbb692]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-bold text-[#1e293b]">
                            1. Seviye
                          </span>
                          {selectedStartLevel === 1 && (
                            <CheckCircle2 className="w-5 h-5 text-[#c8102e] shrink-0" />
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#526071] mt-0.5">
                          Şehirleri Rotaya Yerleştir
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playTap();
                          setSelectedStartLevel(2);
                        }}
                        className={`text-left p-4 rounded-2xl border-2 transition cursor-pointer ${
                          selectedStartLevel === 2
                            ? 'border-[#c8102e] bg-[#fff5f6]'
                            : 'border-[#e5dccb] bg-white hover:border-[#cbb692]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-bold text-[#1e293b]">
                            2. Seviye
                          </span>
                          {selectedStartLevel === 2 && (
                            <CheckCircle2 className="w-5 h-5 text-[#c8102e] shrink-0" />
                          )}
                        </div>
                        <div className="text-sm font-semibold text-[#526071] mt-0.5">
                          Tarihi Olayları Eşleştir
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Primary CTA + Offline HTML download */}
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => startLevel(selectedStartLevel, false)}
                      className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-[#c8102e] hover:bg-[#a60c25] active:scale-[0.98] text-white font-display font-bold text-xl shadow-[0_6px_0_#8a091e] hover:shadow-[0_4px_0_#8a091e] hover:translate-y-[2px] active:translate-y-[5px] active:shadow-none transition cursor-pointer whitespace-nowrap"
                    >
                      <span>Oyuna Başla</span>
                      <ArrowRight className="w-5 h-5" />
                    </button>

                    <a
                      href="/bandirma-vapuru-oyunu.html"
                      download="bandirma-vapuru-kurtulus-yolculugu.html"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-[#526071] hover:text-[#c8102e] hover:bg-[#f3e8d2]/70 transition whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      Tek HTML Dosyası İndir
                    </a>
                  </div>

                  {bestScore > 0 && (
                    <div className="mt-5 text-xs font-bold text-[#64748b] tabular-nums">
                      En yüksek kayıtlı puan: {bestScore}
                    </div>
                  )}
                </div>

                {/* Right illustrated emblem preview */}
                <div className="lg:col-span-5 flex flex-col items-center">
                  <div className="relative w-full aspect-[4/3] rounded-2xl bg-[#cde7f5] border-2 border-[#a8cee3] overflow-hidden p-4 flex flex-col items-center justify-center shadow-inner">
                    <svg viewBox="0 0 320 220" className="w-full h-full" aria-hidden="true">
                      <defs>
                        <linearGradient id="coverSea" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#bce0f5" />
                          <stop offset="100%" stopColor="#d8effa" />
                        </linearGradient>
                      </defs>
                      <rect width="320" height="220" fill="url(#coverSea)" />
                      {/* Warm sun */}
                      <circle cx="255" cy="48" r="24" fill="#fde68a" opacity="0.9" />
                      <circle cx="255" cy="48" r="16" fill="#f59e0b" opacity="0.85" />
                      {/* Soft clouds */}
                      <g fill="#ffffff" opacity="0.88">
                        <path d="M 42 54 a 12 12 0 0 1 22 -4 a 14 14 0 0 1 24 4 a 10 10 0 0 1 10 12 h -56 z" />
                        <path d="M 162 42 a 9 9 0 0 1 17 -3 a 11 11 0 0 1 18 3 a 8 8 0 0 1 8 10 h -43 z" />
                      </g>
                      {/* Gentle distant Anatolia hills */}
                      <path
                        d="M 0 176 Q 60 150 120 165 T 240 152 Q 285 142 320 160 L 320 220 L 0 220 Z"
                        fill="#e8d5b0"
                        stroke="#b9a480"
                        strokeWidth="2"
                      />
                      {/* Rolling waves */}
                      <path d="M 0 164 Q 40 154 80 164 T 160 164 T 240 164 T 320 164 L 320 220 L 0 220 Z" fill="#63aad0" opacity="0.48" />
                      <path d="M 0 178 Q 40 169 80 178 T 160 178 T 240 178 T 320 178 L 320 220 L 0 220 Z" fill="#3b8cb8" opacity="0.55" />

                      {/* Large hero Bandırma Vapuru */}
                      <g transform="translate(158, 132)" className="animate-ship-rock">
                        {/* Smoke puffs */}
                        <circle cx="-12" cy="-58" r="10" fill="#ffffff" opacity="0.88" className="animate-smoke-1" />
                        <circle cx="-26" cy="-72" r="12" fill="#f1f5f9" opacity="0.72" className="animate-smoke-2" />
                        {/* Front Mast + Turkish flag */}
                        <line x1="32" y1="-8" x2="32" y2="-56" stroke="#473322" strokeWidth="3.5" />
                        <polygon points="32,-56 64,-45 32,-34" fill="#c8102e" />
                        <circle cx="42" cy="-45" r="4" fill="#ffffff" />
                        <circle cx="44" cy="-45" r="3.2" fill="#c8102e" />
                        {/* Rear Mast */}
                        <line x1="-42" y1="-8" x2="-42" y2="-40" stroke="#473322" strokeWidth="3" />
                        {/* Funnel */}
                        <rect x="-12" y="-50" width="22" height="34" rx="2.5" fill="#334155" stroke="#1e293b" strokeWidth="2" />
                        <rect x="-12" y="-36" width="22" height="9" fill="#d97706" />
                        {/* White Cabin Deck */}
                        <rect x="-46" y="-20" width="68" height="22" rx="4" fill="#fffdf8" stroke="#64748b" strokeWidth="2" />
                        <circle cx="-30" cy="-9" r="4" fill="#38bdf8" stroke="#0284c7" strokeWidth="1" />
                        <circle cx="-12" cy="-9" r="4" fill="#38bdf8" stroke="#0284c7" strokeWidth="1" />
                        <circle cx="6" cy="-9" r="4" fill="#38bdf8" stroke="#0284c7" strokeWidth="1" />
                        {/* Hull */}
                        <path
                          d="M -68 2 L 64 2 C 74 2 80 7 84 12 L 62 32 L -56 32 L -68 2 Z"
                          fill="#243447"
                          stroke="#0f172a"
                          strokeWidth="2.2"
                        />
                        <line x1="-63" y1="14" x2="74" y2="14" stroke="#c8102e" strokeWidth="4" />
                        {/* Hull name plate */}
                        <text
                          x="0"
                          y="26"
                          fontSize="8.5"
                          fontWeight="800"
                          fontFamily="Nunito, sans-serif"
                          fill="#fef3c7"
                          textAnchor="middle"
                          letterSpacing="1.6"
                        >
                          BANDIRMA
                        </text>
                      </g>
                      {/* Foreground waves */}
                      <path d="M 0 190 Q 40 182 80 190 T 160 190 T 240 190 T 320 190 L 320 220 L 0 220 Z" fill="#2b7ea1" opacity="0.65" />
                      <path d="M 0 202 Q 40 195 80 202 T 160 202 T 240 202 T 320 202 L 320 220 L 0 220 Z" fill="#1e6485" opacity="0.82" />
                    </svg>
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs font-bold text-[#64748b]">
                    <Compass className="w-4 h-4 text-[#c8102e]" />
                    <span>7 Durak · 2 Seviye · Sesli Geri Bildirim</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PLAYING SCREEN ==================== */}
      {screen !== 'START' && (
        <div className="flex-1 flex flex-col max-w-[1380px] w-full mx-auto px-3 sm:px-5 py-2.5 sm:py-3 gap-2.5 sm:gap-3">
          {/* Compact Top HUD Bar */}
          <header className="flex flex-wrap items-center justify-between gap-3 bg-[#fffdf8] border border-[#e5d8bd] rounded-2xl px-3.5 sm:px-5 py-2 shadow-xs">
            {/* Left: Title + Home */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={handleGoHome}
                className="p-2 rounded-xl text-[#526071] hover:text-[#c8102e] hover:bg-[#f3e8d2] transition cursor-pointer shrink-0"
                aria-label="Ana ekrana dön"
                title="Ana ekran"
              >
                <Home className="w-5 h-5" />
              </button>
              <TurkishFlagIcon className="w-6 h-4 rounded-[2px] shadow-xs shrink-0 hidden sm:block" />
              <div className="min-w-0">
                <div className="font-display text-base sm:text-lg font-extrabold text-[#1e293b] leading-none truncate">
                  {level === 1 ? '1. Seviye: Şehirler' : '2. Seviye: Tarihi Olaylar'}
                </div>
              </div>
            </div>

            {/* Center: Progress bar (0/7) + Stars + Score */}
            <div className="flex items-center gap-4 sm:gap-6 order-3 sm:order-2 w-full sm:w-auto justify-between sm:justify-center">
              <div className="flex items-center gap-2.5 flex-1 sm:flex-none">
                <span className="text-sm font-extrabold text-[#1e293b] tabular-nums whitespace-nowrap">
                  {matchedIds.length}/7
                </span>
                <div
                  className="w-full sm:w-40 md:w-48 h-3 bg-[#ede4d3] rounded-full overflow-hidden border border-[#dfd1b8]"
                  role="progressbar"
                  aria-valuenow={matchedIds.length}
                  aria-valuemin={0}
                  aria-valuemax={7}
                  aria-label="İlerleme"
                >
                  <div
                    className="h-full bg-[#0d8a6a] rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <Star className="w-4.5 h-4.5 fill-[#f59e0b] text-[#d97706]" />
                <span className="font-display text-lg font-extrabold text-[#1e293b] tabular-nums">
                  {score}
                </span>
                <span className="text-xs font-bold text-[#64748b]">puan</span>
              </div>
            </div>

            {/* Right: Level switch + Restart + Sound toggle */}
            <div className="flex items-center gap-1.5 sm:gap-2 order-2 sm:order-3 shrink-0">
              <button
                type="button"
                onClick={() => startLevel(level === 1 ? 2 : 1, false)}
                className="px-3 py-1.5 rounded-xl bg-[#f3e8d2] hover:bg-[#e8d7b7] text-xs font-extrabold text-[#1e293b] transition cursor-pointer whitespace-nowrap"
              >
                {level === 1 ? '2. Seviye' : '1. Seviye'}
              </button>
              <button
                type="button"
                onClick={() => startLevel(level, false)}
                className="p-2 rounded-xl text-[#526071] hover:text-[#1e293b] hover:bg-[#f3e8d2] transition cursor-pointer shrink-0"
                aria-label="Seviyeyi baştan başlat"
                title="Yeniden başlat"
              >
                <RotateCcw className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                onClick={toggleMute}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#526071] hover:text-[#1e293b] hover:bg-[#f3e8d2] transition cursor-pointer whitespace-nowrap shrink-0"
                aria-label={muted ? 'Sesi aç' : 'Sesi kapat'}
              >
                {muted ? <VolumeX className="w-4 h-4 text-[#c8102e]" /> : <Volume2 className="w-4 h-4 text-[#0d8a6a]" />}
                <span className="hidden md:inline">{muted ? 'Sesi Aç' : 'Sesi Kapat'}</span>
              </button>
            </div>
          </header>

          {/* Main Interactive Map Stage */}
          <main className="relative flex-1 min-h-[270px] sm:min-h-[340px] lg:min-h-[410px] max-h-[62vh] w-full flex flex-col">
            <TurkeyMap
              level={level}
              matchedIds={matchedIds}
              hoveredStopId={hoveredStopId}
              selectedCardId={selectedCardId}
              justMatchedId={justMatchedId}
              wrongFlashStopId={wrongFlashStopId}
              shipSailTrigger={shipSailTrigger}
              shipDockedAtSamsun={shipDockedAtSamsun}
              onStopClick={handleStopClick}
              mapRef={mapRef}
            />
          </main>

          {/* Contextual Info / Hint Strip */}
          {feedback && (
            <div
              key={`${feedback.type}-${feedback.title}`}
              className={`animate-float-up flex items-start gap-3 px-4 py-2.5 rounded-2xl border transition-colors ${
                feedback.type === 'success'
                  ? 'bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]'
                  : feedback.type === 'hint'
                    ? 'bg-[#fffbeb] border-[#fde68a] text-[#92400e]'
                    : 'bg-[#fffdf8] border-[#e5d8bd] text-[#334155]'
              }`}
              role="status"
              aria-live="polite"
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-[#0d8a6a]" />
              ) : feedback.type === 'hint' ? (
                <Lightbulb className="w-5 h-5 mt-0.5 shrink-0 text-[#d97706]" />
              ) : (
                <Info className="w-5 h-5 mt-0.5 shrink-0 text-[#2b7ea1]" />
              )}
              <div className="min-w-0">
                <div className="font-display text-sm sm:text-base font-extrabold leading-tight">
                  {feedback.title}
                </div>
                <div className="text-xs sm:text-sm font-semibold opacity-90 leading-snug mt-0.5">
                  {feedback.message}
                </div>
              </div>
            </div>
          )}

          {/* Draggable Card Tray */}
          <section
            aria-label={level === 1 ? 'Şehir kartları' : 'Tarihi olay kartları'}
            className="bg-[#fffdf8] border border-[#e5d8bd] rounded-2xl p-3 sm:p-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 mb-2.5 px-1">
              <div className="text-xs sm:text-sm font-bold text-[#526071]">
                {remainingCards.length > 0
                  ? level === 1
                    ? 'Şehir kartını sürükle veya seçip haritadaki doğru numaraya dokun:'
                    : 'Olay kartını sürükle veya seçip haritadaki doğru şehre dokun:'
                  : 'Tüm kartlar başarıyla yerleştirildi!'}
              </div>
              {selectedCardId !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedCardId(null)}
                  className="text-xs font-extrabold text-[#c8102e] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Seçimi bırak
                </button>
              )}
            </div>

            {level === 1 ? (
              <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
                {remainingCards.map((stop) => {
                  const isSelected = selectedCardId === stop.id;
                  const isShaking = shakingCardId === stop.id;
                  const isBeingDragged = dragState?.isDragging && dragState.cardId === stop.id;

                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onPointerDown={(e) => handleCardPointerDown(e, stop.id)}
                      className={`drag-card-touch inline-flex items-center gap-2 px-5 py-3 rounded-2xl border-2 font-display text-lg font-bold transition shadow-[0_4px_0_#d7c8ae] cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'bg-[#fff5f6] border-[#c8102e] text-[#c8102e] -translate-y-0.5 shadow-[0_5px_0_#c8102e]'
                          : 'bg-white border-[#dfd2ba] text-[#1e293b] hover:border-[#c8102e] hover:-translate-y-0.5'
                      } ${isShaking ? 'animate-gentle-shake border-[#f59e0b] bg-[#fffbeb]' : ''} ${
                        isBeingDragged ? 'opacity-30' : ''
                      }`}
                    >
                      <MapPin className="w-4.5 h-4.5 text-[#c8102e] shrink-0" />
                      <span className="whitespace-nowrap">{stop.city}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
                {remainingCards.map((stop) => {
                  const isSelected = selectedCardId === stop.id;
                  const isShaking = shakingCardId === stop.id;
                  const isBeingDragged = dragState?.isDragging && dragState.cardId === stop.id;

                  return (
                    <button
                      key={stop.id}
                      type="button"
                      onPointerDown={(e) => handleCardPointerDown(e, stop.id)}
                      className={`drag-card-touch text-left p-3 sm:p-3.5 rounded-2xl border-2 text-sm font-bold leading-snug transition shadow-[0_3px_0_#d7c8ae] cursor-grab active:cursor-grabbing min-h-[68px] flex items-center ${
                        isSelected
                          ? 'bg-[#fff5f6] border-[#c8102e] text-[#7f1d1d] -translate-y-0.5 shadow-[0_4px_0_#c8102e]'
                          : 'bg-white border-[#dfd2ba] text-[#1e293b] hover:border-[#c8102e] hover:-translate-y-0.5'
                      } ${isShaking ? 'animate-gentle-shake border-[#f59e0b] bg-[#fffbeb]' : ''} ${
                        isBeingDragged ? 'opacity-30' : ''
                      }`}
                    >
                      <span>{stop.eventText}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== FLOATING DRAG GHOST ==================== */}
      {dragState?.isDragging && draggedCard && (
        <div
          className="fixed top-0 left-0 z-50 pointer-events-none"
          style={{
            transform: `translate3d(${dragState.x}px, ${dragState.y}px, 0) translate(-50%, -50%)`,
          }}
        >
          {level === 1 ? (
            <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-[#fffdf8] border-2 border-[#c8102e] text-[#c8102e] font-display text-lg font-extrabold shadow-xl scale-105">
              <MapPin className="w-5 h-5" />
              <span className="whitespace-nowrap">{draggedCard.city}</span>
            </div>
          ) : (
            <div className="w-60 p-3 rounded-2xl bg-[#fffdf8] border-2 border-[#c8102e] text-[#1e293b] text-xs font-extrabold leading-snug shadow-xl scale-105">
              {draggedCard.eventText}
            </div>
          )}
        </div>
      )}

      {/* ==================== LEVEL 1 COMPLETE MODAL ==================== */}
      {screen === 'LEVEL1_COMPLETE' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#1e293b]/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="level1-done-title"
        >
          <div className="w-full max-w-md bg-[#fffdf8] rounded-3xl border-2 border-[#e5d8bd] shadow-2xl p-7 text-center animate-pop-settle">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#ecfdf5] border-2 border-[#a7f3d0] flex items-center justify-center mb-4">
              <CheckCircle2 className="w-9 h-9 text-[#0d8a6a]" />
            </div>
            <h2
              id="level1-done-title"
              className="font-display text-2xl sm:text-3xl font-extrabold text-[#1e293b]"
            >
              Harikasın! 1. Seviye Tamamlandı
            </h2>
            <p className="mt-2 text-sm sm:text-base font-semibold text-[#526071]">
              İstanbul’dan Ankara’ya 7 durağın hepsini doğru yerleştirdin. Şimdi sıra tarihi olayları eşleştirmekte!
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-[#1e293b]">
              <Star className="w-5 h-5 fill-[#f59e0b] text-[#d97706]" />
              <span className="font-display text-xl font-extrabold tabular-nums">
                {score} puan
              </span>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => startLevel(2, true)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#c8102e] hover:bg-[#a60c25] text-white font-display font-bold text-lg shadow-md transition cursor-pointer"
              >
                <span>2. Seviyeye Geç</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => startLevel(1, false)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-[#526071] hover:bg-[#f3e8d2] transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                1. Seviyeyi Tekrar Oyna
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== GRAND VICTORY MEDAL MODAL ==================== */}
      {screen === 'VICTORY' && (
        <VictoryMedal
          totalScore={level1Completed ? level1Score + (score - level1Score) : score}
          stars={currentStars}
          onPlayAgain={handleRestartAll}
          onReplayLevel1={() => startLevel(1, false)}
        />
      )}
    </div>
  );
}
