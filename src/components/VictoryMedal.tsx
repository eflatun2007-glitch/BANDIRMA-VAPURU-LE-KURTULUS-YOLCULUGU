import { Download, RotateCcw, Star } from 'lucide-react';

interface VictoryMedalProps {
  totalScore: number;
  stars: number;
  onPlayAgain: () => void;
  onReplayLevel1: () => void;
}

export function VictoryMedal({
  totalScore,
  stars,
  onPlayAgain,
  onReplayLevel1,
}: VictoryMedalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#1e293b]/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="relative w-full max-w-lg bg-[#fffdf8] rounded-3xl border-2 border-[#e5d8bd] shadow-2xl p-6 sm:p-8 text-center animate-pop-settle overflow-hidden">
        {/* Subtle decorative warm sunburst behind medal */}
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full opacity-35"
          style={{
            background: 'radial-gradient(circle, rgba(245,158,11,0.45) 0%, rgba(255,253,248,0) 70%)',
          }}
        />

        {/* Red-ribboned Başarı Madalyası SVG */}
        <div className="relative mx-auto w-40 h-44 mb-2 flex items-center justify-center">
          <svg viewBox="0 0 160 180" className="w-full h-full drop-shadow-md" aria-hidden="true">
            <defs>
              <linearGradient id="ribbonRed" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9e0b22" />
                <stop offset="50%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#9e0b22" />
              </linearGradient>
              <linearGradient id="goldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="45%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
              <linearGradient id="goldInner" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#fef3c7" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
              <clipPath id="medalClip">
                <circle cx="80" cy="112" r="46" />
              </clipPath>
            </defs>

            {/* Crimson Ribbon Tails */}
            <polygon points="44,6 76,6 68,80 42,68 34,76" fill="url(#ribbonRed)" />
            <polygon points="116,6 84,6 92,80 118,68 126,76" fill="url(#ribbonRed)" />
            {/* Thin white center ribbon stripe for Turkish flag detail */}
            <polygon points="56,6 62,6 56,74 50,72" fill="#ffffff" opacity="0.88" />
            <polygon points="104,6 98,6 104,74 110,72" fill="#ffffff" opacity="0.88" />

            {/* Medal Clasp */}
            <rect x="64" y="60" width="32" height="10" rx="4" fill="url(#goldOuter)" stroke="#92400e" strokeWidth="1.5" />

            {/* Scalloped golden rim */}
            <circle cx="80" cy="112" r="54" fill="url(#goldOuter)" stroke="#92400e" strokeWidth="2.5" />
            <circle cx="80" cy="112" r="46" fill="#c8102e" stroke="#fef3c7" strokeWidth="3" />

            {/* Turkish Crescent & Star emblem inside medal */}
            <circle cx="74" cy="112" r="22" fill="#ffffff" />
            <circle cx="80" cy="112" r="17.5" fill="#c8102e" />
            <polygon
              fill="#ffffff"
              transform="translate(103,112) rotate(-18) scale(3.7)"
              points="0,-3 0.85,-0.95 3,-0.95 1.28,0.45 1.9,2.6 0,1.25 -1.9,2.6 -1.28,0.45 -3,-0.95 -0.85,-0.95"
            />

            {/* Subtle gleam sweep */}
            <g clipPath="url(#medalClip)">
              <rect
                x="-30"
                y="60"
                width="26"
                height="110"
                fill="#ffffff"
                opacity="0.28"
                className="animate-medal-shine"
              />
            </g>

            {/* Decorative bottom mini banner text */}
            <rect x="34" y="150" width="92" height="22" rx="11" fill="#c8102e" stroke="#fef3c7" strokeWidth="2" />
            <text
              x="80"
              y="165"
              fontSize="10"
              fontWeight="800"
              fontFamily="Nunito, sans-serif"
              fill="#ffffff"
              textAnchor="middle"
              letterSpacing="0.8"
            >
              BAŞARI MADALYASI
            </text>
          </svg>
        </div>

        <h2
          id="victory-title"
          className="font-display text-2xl sm:text-3xl font-extrabold text-[#1e293b] leading-tight text-balance"
        >
          Tebrikler! Millî Mücadele Yolculuğunu Tamamladın
        </h2>
        <p className="mt-2 text-sm sm:text-base text-[#526071] font-semibold">
          İstanbul’dan Ankara’ya uzanan tarihi rotayı ve tüm olayları başarıyla eşleştirdin.
        </p>

        {/* Stars + Score summary (unboxed clean editorial figures) */}
        <div className="mt-5 flex items-center justify-center gap-6 py-3 border-y border-[#ebe1ce]">
          <div className="flex items-center gap-1" aria-label={`${stars} yıldız kazanıldı`}>
            {[1, 2, 3].map((i) => (
              <Star
                key={i}
                className={`w-7 h-7 ${
                  i <= stars
                    ? 'fill-[#f59e0b] text-[#d97706]'
                    : 'fill-[#e5dccb] text-[#cbd5e1]'
                }`}
              />
            ))}
          </div>
          <span className="text-[#cbb692]" aria-hidden="true">|</span>
          <div className="text-left">
            <div className="text-xs font-bold text-[#64748b]">Toplam Puan</div>
            <div className="font-display text-2xl font-extrabold text-[#c8102e] tabular-nums leading-none">
              {totalScore}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#c8102e] hover:bg-[#a60c25] active:scale-[0.98] text-white font-display font-bold text-lg shadow-md transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Tekrar Oyna
          </button>
          <button
            type="button"
            onClick={onReplayLevel1}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#f3e8d2] hover:bg-[#e9d9b9] text-[#1e293b] font-bold text-sm transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            1. Seviyeye Dön
          </button>
        </div>

        <div className="mt-4">
          <a
            href="/bandirma-vapuru-oyunu.html"
            download="bandirma-vapuru-kurtulus-yolculugu.html"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#526071] hover:text-[#c8102e] underline underline-offset-4 transition whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Çevrimdışı tek HTML dosyasını indir
          </a>
        </div>
      </div>
    </div>
  );
}
