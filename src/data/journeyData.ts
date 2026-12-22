export interface JourneyStop {
  id: number;
  city: string;
  date: string;
  x: number;
  y: number;
  eventText: string;
  infoBubble: string;
  cityHint: string;
  eventHint: string;
  labelOffset?: { dx: number; dy: number; anchor?: 'start' | 'middle' | 'end' };
}

export interface RouteSegment {
  from: number;
  to: number;
  path: string;
  isSea?: boolean;
}

// Geographic projection: matches Turkey's real proportions (cos 39° ≈ 0.778)
export function projectLatLon(lat: number, lon: number): [number, number] {
  const x = 42 + (lon - 25.5) * 47.0;
  const y = 62 + (42.6 - lat) * 60.4;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

function buildPolygonPath(coords: Array<[number, number]>): string {
  return (
    coords
      .map(([lat, lon], idx) => {
        const [x, y] = projectLatLon(lat, lon);
        return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ') + ' Z'
  );
}

// Trakya (European Turkey)
export const THRACE_PATH = buildPolygonPath([
  [41.98, 28.02],
  [41.63, 28.10],
  [41.40, 28.48],
  [41.32, 28.74],
  [41.22, 29.10],
  [41.01, 28.99],
  [40.98, 28.70],
  [41.04, 28.20],
  [40.97, 27.51],
  [40.66, 27.08],
  [40.35, 26.64],
  [40.05, 26.20],
  [40.28, 26.22],
  [40.55, 26.78],
  [40.63, 26.40],
  [40.72, 26.08],
  [40.95, 26.32],
  [41.35, 26.62],
  [41.68, 26.55],
  [41.80, 26.80],
  [41.97, 27.22],
  [42.02, 27.62],
]);

// Anadolu (Asian Turkey)
export const ANATOLIA_PATH = buildPolygonPath([
  [41.22, 29.16],
  [41.18, 29.61],
  [41.20, 30.26],
  [41.11, 30.72],
  [41.09, 31.12],
  [41.28, 31.42],
  [41.45, 31.79],
  [41.62, 32.15],
  [41.76, 32.39],
  [41.90, 32.99],
  [41.99, 33.76],
  [41.98, 34.42],
  [42.10, 34.95],
  [42.00, 35.16],
  [41.76, 35.42],
  [41.74, 35.95],
  [41.32, 36.28],
  [41.29, 36.42],
  [41.38, 36.74],
  [41.15, 37.28],
  [41.00, 37.88],
  [40.92, 38.39],
  [41.02, 39.12],
  [41.00, 39.72],
  [40.96, 40.15],
  [41.04, 40.54],
  [41.24, 41.05],
  [41.52, 41.55],
  [41.45, 42.15],
  [41.52, 42.85],
  [41.26, 43.30],
  [41.02, 43.52],
  [40.58, 43.72],
  [40.18, 43.58],
  [39.96, 44.18],
  [39.67, 44.78],
  [39.38, 44.28],
  [38.88, 44.32],
  [38.45, 44.36],
  [37.90, 44.30],
  [37.45, 44.72],
  [37.16, 44.76],
  [37.25, 44.10],
  [37.26, 43.55],
  [37.18, 42.80],
  [37.14, 42.34],
  [37.07, 41.22],
  [36.96, 40.65],
  [36.85, 40.05],
  [36.71, 38.95],
  [36.82, 38.01],
  [36.68, 37.12],
  [36.55, 36.60],
  [36.12, 36.42],
  [35.84, 36.12],
  [36.08, 35.95],
  [36.52, 35.98],
  [36.83, 36.18],
  [36.76, 35.79],
  [36.56, 35.42],
  [36.78, 34.62],
  [36.52, 34.18],
  [36.22, 33.86],
  [36.02, 32.83],
  [36.24, 32.34],
  [36.54, 32.00],
  [36.79, 31.38],
  [36.88, 30.70],
  [36.56, 30.52],
  [36.29, 30.15],
  [36.20, 29.63],
  [36.45, 29.18],
  [36.68, 29.06],
  [36.74, 28.55],
  [36.68, 27.95],
  [36.72, 27.45],
  [36.92, 27.78],
  [37.02, 28.26],
  [37.04, 27.68],
  [37.04, 27.26],
  [37.42, 27.25],
  [37.86, 27.26],
  [38.18, 26.82],
  [38.30, 26.30],
  [38.58, 26.42],
  [38.45, 27.14],
  [38.68, 26.78],
  [39.04, 26.85],
  [39.32, 26.68],
  [39.55, 26.90],
  [39.48, 26.07],
  [39.88, 26.18],
  [40.15, 26.41],
  [40.36, 26.92],
  [40.36, 27.65],
  [40.48, 27.84],
  [40.37, 28.22],
  [40.38, 28.88],
  [40.44, 29.16],
  [40.66, 29.32],
  [40.76, 29.92],
  [40.82, 29.32],
  [41.00, 29.02],
]);

// Lake Van
export const LAKE_VAN_PATH = buildPolygonPath([
  [38.88, 42.75],
  [38.94, 43.36],
  [38.68, 43.28],
  [38.46, 43.22],
  [38.38, 42.68],
  [38.46, 42.26],
  [38.72, 42.42],
]);

// Lake Tuz
export const LAKE_TUZ_PATH = buildPolygonPath([
  [39.05, 33.24],
  [39.02, 33.50],
  [38.72, 33.62],
  [38.48, 33.48],
  [38.62, 33.22],
  [38.86, 33.16],
]);

// Subtle Cyprus silhouette for geographic completeness
export const CYPRUS_PATH = buildPolygonPath([
  [35.68, 34.56],
  [35.42, 33.92],
  [35.34, 33.12],
  [35.12, 32.30],
  [34.72, 32.42],
  [34.62, 33.04],
  [34.96, 33.68],
  [35.02, 34.06],
  [35.24, 33.98],
]);

export const JOURNEY_STOPS: JourneyStop[] = [
  {
    id: 1,
    city: 'İstanbul',
    date: '16 Mayıs 1919',
    x: 205,
    y: 158,
    eventText: '19 Mayıs yolculuğu için Bandırma Vapuru ile yola çıkıldı.',
    infoBubble: 'Atatürk ve silah arkadaşları 16 Mayıs 1919’da İstanbul’dan Bandırma Vapuru ile yola çıktı.',
    cityHint: 'Burası yolculuğun başlangıç noktası olan 1 numaralı durak. Boğaz’ın kıyısına bakalım!',
    eventHint: 'Bu olay ilk duraklardan biri miydi? Bandırma Vapuru’nun yola çıktığı numaraya tekrar göz atalım!',
    labelOffset: { dx: 0, dy: 42, anchor: 'middle' },
  },
  {
    id: 2,
    city: 'Samsun',
    date: '19 Mayıs 1919',
    x: 551,
    y: 135,
    eventText: "19 Mayıs 1919'da Millî Mücadele başlatıldı.",
    infoBubble: '19 Mayıs 1919’da Bandırma Vapuru Samsun’a ulaştı ve Millî Mücadele meşalesi yakıldı!',
    cityHint: 'Bandırma Vapuru Karadeniz’i aşarak 2 numaralı bu kıyı şehrine ulaştı.',
    eventHint: 'Millî Mücadele’nin 19 Mayıs 1919’da başladığı Karadeniz kıyısındaki 2 numaralı durak hangisiydi?',
    labelOffset: { dx: 0, dy: -36, anchor: 'middle' },
  },
  {
    id: 3,
    city: 'Havza',
    date: '28 Mayıs 1919',
    x: 486,
    y: 192,
    eventText: 'Yayımlanan genelge ile işgallere karşı mitingler yapılması istendi.',
    infoBubble: 'Havza Genelgesi ile yurdun her yerinde işgallere karşı barışçıl mitingler yapılması istendi.',
    cityHint: 'Samsun’dan hemen sonra ulaşılan 3 numaralı durak, Samsun’un hemen güneybatısındadır.',
    eventHint: 'İşgallere karşı mitingler yapılmasını isteyen genelge hangi 3 numaralı durakta yayımlanmıştı?',
    labelOffset: { dx: -34, dy: 5, anchor: 'end' },
  },
  {
    id: 4,
    city: 'Amasya',
    date: '22 Haziran 1919',
    x: 546,
    y: 232,
    eventText: 'Yayımlanan genelge ile halka kurtuluş yolu anlatıldı.',
    infoBubble: 'Amasya Genelgesi’nde “Milletin bağımsızlığını yine milletin azim ve kararı kurtaracaktır” denildi.',
    cityHint: 'Havza’nın hemen güneyindeki 4 numaralı durak, kurtuluş yolunun duyurulduğu şehirdir.',
    eventHint: 'Halka kurtuluş yolunu anlatan ünlü genelge 4 numaralı şehirde yayımlandı. Bir daha bakalım!',
    labelOffset: { dx: 0, dy: 42, anchor: 'middle' },
  },
  {
    id: 5,
    city: 'Erzurum',
    date: '23 Temmuz 1919',
    x: 783,
    y: 222,
    eventText: 'Kongrede vatanın bölünmez bir bütün olduğu vurgulandı.',
    infoBubble: 'Erzurum Kongresi’nde “Millî sınırlar içinde vatan bir bütündür, parçalanamaz” kararı alındı.',
    cityHint: 'Yolculuğun en doğusundaki 5 numaralı durak, Doğu Anadolu’da yer alır.',
    eventHint: 'Vatanın bölünmez bir bütün olduğu kongre Doğu Anadolu’daki 5 numaralı şehirde toplandı!',
    labelOffset: { dx: 0, dy: 42, anchor: 'middle' },
  },
  {
    id: 6,
    city: 'Sivas',
    date: '4 Eylül 1919',
    x: 616,
    y: 288,
    eventText: 'Kongrede millî cemiyetler tek çatı altında birleştirildi.',
    infoBubble: 'Sivas Kongresi ile yurdun dört bir yanındaki millî cemiyetler tek çatı altında toplandı.',
    cityHint: 'Erzurum’dan batıya dönerken uğranan 6 numaralı durak İç Anadolu’nun doğusundadır.',
    eventHint: 'Millî cemiyetlerin tek çatı altında birleştirildiği kongre 6 numaralı şehirde yapıldı!',
    labelOffset: { dx: 0, dy: 42, anchor: 'middle' },
  },
  {
    id: 7,
    city: 'Ankara',
    date: '23 Nisan 1920',
    x: 386,
    y: 230,
    eventText: "23 Nisan 1920'de Büyük Millet Meclisi açıldı, Millî Mücadele'nin merkezi oldu.",
    infoBubble: '23 Nisan 1920’de TBMM açıldı; Ankara Millî Mücadele’nin kalbi ve yönetim merkezi oldu!',
    cityHint: 'İç Anadolu’nun ortasındaki 7 numaralı son durak, ülkemizin başkentidir.',
    eventHint: 'Büyük Millet Meclisi’nin 23 Nisan 1920’de açıldığı son durak olan 7 numaralı şehre bakalım!',
    labelOffset: { dx: -34, dy: 6, anchor: 'end' },
  },
];

// Cubic Bezier control points for the Black Sea Bandırma Vapuru route (1 -> 2)
export const SEA_ROUTE_BEZIER = {
  p0: { x: 205, y: 146 },
  p1: { x: 235, y: 42 },
  p2: { x: 472, y: 18 },
  p3: { x: 551, y: 115 },
};

export function getSeaRoutePoint(t: number): { x: number; y: number; angle: number } {
  const { p0, p1, p2, p3 } = SEA_ROUTE_BEZIER;
  const u = 1 - t;
  const x = u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x;
  const y = u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y;

  const dx =
    3 * u * u * (p1.x - p0.x) +
    6 * u * t * (p2.x - p1.x) +
    3 * t * t * (p3.x - p2.x);
  const dy =
    3 * u * u * (p1.y - p0.y) +
    6 * u * t * (p2.y - p1.y) +
    3 * t * t * (p3.y - p2.y);

  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angle };
}

export const ROUTE_SEGMENTS: RouteSegment[] = [
  {
    from: 1,
    to: 2,
    path: `M ${SEA_ROUTE_BEZIER.p0.x} ${SEA_ROUTE_BEZIER.p0.y} C ${SEA_ROUTE_BEZIER.p1.x} ${SEA_ROUTE_BEZIER.p1.y}, ${SEA_ROUTE_BEZIER.p2.x} ${SEA_ROUTE_BEZIER.p2.y}, ${SEA_ROUTE_BEZIER.p3.x} ${SEA_ROUTE_BEZIER.p3.y}`,
    isSea: true,
  },
  {
    from: 2,
    to: 3,
    path: 'M 541 151 Q 515 162 496 178',
  },
  {
    from: 3,
    to: 4,
    path: 'M 502 204 Q 518 222 532 227',
  },
  {
    from: 4,
    to: 5,
    path: 'M 562 222 Q 666 170 765 212',
  },
  {
    from: 5,
    to: 6,
    path: 'M 768 236 Q 704 294 634 289',
  },
  {
    from: 6,
    to: 7,
    path: 'M 596 293 Q 486 318 400 245',
  },
];

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
