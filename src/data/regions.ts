import type { RegionId, RouteOption } from '../types/game';
import type { SeededRNG } from '../utils/prng';

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  description: string;
  topColor: string;
  bottomColor: string;
  silhouetteColor: string;
  causticAlpha: number;
  kelpColor: string;
  rockColor: string;
  rockAccent: string;
  darknessAlpha: number;
  currentCount: number;
  kelpCount: number;
  obstacleCount: number;
  preyDensity: number;
  predatorDensity: number;
  hasSeaHawks?: boolean;
  reversingCurrents?: boolean;
}

export const REGIONS: Record<RegionId, RegionDef> = {
  kelp_garden: {
    id: 'kelp_garden',
    name: 'Güneşli Yosun Bahçesi',
    subtitle: 'Ilık sığlıklar ve salınan zümrüt yapraklar',
    description:
      'Altın güneş ışınları uzun yosun ormanlarından süzülür. Bol saklanma noktası ve nazik plankton sürüleri sunar.',
    topColor: '#1f7a8c',
    bottomColor: '#0e3d52',
    silhouetteColor: '#124e63',
    causticAlpha: 0.14,
    kelpColor: '#3fb984',
    rockColor: '#486b73',
    rockAccent: '#6fa89c',
    darknessAlpha: 0,
    currentCount: 2,
    kelpCount: 7,
    obstacleCount: 9,
    preyDensity: 1.05,
    predatorDensity: 0.85
  },
  tide_pool: {
    id: 'tide_pool',
    name: 'Ay Işıklı Gelgit Havuzu',
    subtitle: 'Gümüş-lavanta lagünler ve ritmik gelgitler',
    description:
      'Serin ay ışığı yön değiştiren akıntıların ve süzülen Ay Denizanalarının üzerinde parıldar.',
    topColor: '#2c4c7e',
    bottomColor: '#152242',
    silhouetteColor: '#1c2f57',
    causticAlpha: 0.1,
    kelpColor: '#56b4b0',
    rockColor: '#4e5678',
    rockAccent: '#8694c4',
    darknessAlpha: 0.08,
    currentCount: 3,
    kelpCount: 5,
    obstacleCount: 11,
    preyDensity: 1.0,
    predatorDensity: 1.0,
    reversingCurrents: true
  },
  shipwreck_maze: {
    id: 'shipwreck_maze',
    name: 'Batık Gemi Labirenti',
    subtitle: 'Kehribar batık gövdeler ve korunan hazineler',
    description:
      'Yosun tutmuş ahşap kaburgalar kıvrımlı koridorlar oluşturur; Midyeli Yengeçler parlayan kabuk zulalarını korur.',
    topColor: '#255f6b',
    bottomColor: '#122c38',
    silhouetteColor: '#193b47',
    causticAlpha: 0.09,
    kelpColor: '#67a675',
    rockColor: '#6d5443',
    rockAccent: '#a88463',
    darknessAlpha: 0.06,
    currentCount: 2,
    kelpCount: 5,
    obstacleCount: 15,
    preyDensity: 1.0,
    predatorDensity: 1.1
  },
  biolume_trench: {
    id: 'biolume_trench',
    name: 'Parıldayan Derin Çukur',
    subtitle: 'Canlı fenerlerle aydınlanan lacivert uçurum',
    description:
      'Kadifemsi bir alacakaranlık çukuru. Görüş haleni büyütmek için Fener Krili ye ve pusudaki Fenerbalıklarına dikkat et.',
    topColor: '#15224c',
    bottomColor: '#070b1f',
    silhouetteColor: '#0e1738',
    causticAlpha: 0.03,
    kelpColor: '#36d6c3',
    rockColor: '#292e54',
    rockAccent: '#5f68b5',
    darknessAlpha: 0.42,
    currentCount: 3,
    kelpCount: 4,
    obstacleCount: 11,
    preyDensity: 1.1,
    predatorDensity: 1.15
  },
  stormy_water: {
    id: 'stormy_water',
    name: 'Fırtınalı Açık Deniz',
    subtitle: 'Hızlı akıntılar ve dalış yapan deniz kartalı gölgeleri',
    description:
      'Güçlü akıntılar açık denizde eser. Yüzeyde büyüyen Deniz Kartalı dalış gölgelerine karşı tetikte ol!',
    topColor: '#205166',
    bottomColor: '#0c2330',
    silhouetteColor: '#133342',
    causticAlpha: 0.08,
    kelpColor: '#48a894',
    rockColor: '#3c5361',
    rockAccent: '#7192a3',
    darknessAlpha: 0.05,
    currentCount: 4,
    kelpCount: 4,
    obstacleCount: 8,
    preyDensity: 1.15,
    predatorDensity: 1.2,
    hasSeaHawks: true
  }
};

export const ALL_REGION_IDS: RegionId[] = [
  'kelp_garden',
  'tide_pool',
  'shipwreck_maze',
  'biolume_trench',
  'stormy_water'
];

export function generateRouteFork(
  zoneIndex: number,
  totalZones: number,
  currentRegion: RegionId,
  rng: SeededRNG,
  visitedRegions: RegionId[]
): [RouteOption, RouteOption] {
  const candidates = ALL_REGION_IDS.filter((r) => r !== currentRegion);
  const unvisited = candidates.filter((r) => !visitedRegions.includes(r));

  const calmPool = unvisited.length >= 2 ? unvisited : candidates;
  const calmRegion =
    calmPool.find((r) => r === 'kelp_garden' || r === 'tide_pool') ?? rng.pick(calmPool);

  const wildCandidates = candidates.filter((r) => r !== calmRegion);
  const wildUnvisited = wildCandidates.filter((r) => !visitedRegions.includes(r));
  const wildPool = wildUnvisited.length > 0 ? wildUnvisited : wildCandidates;
  const wildRegion =
    wildPool.find((r) => r === 'biolume_trench' || r === 'stormy_water' || r === 'shipwreck_maze') ??
    rng.pick(wildPool);

  const isBossNext = zoneIndex === totalZones - 1;

  const calmOption: RouteOption = {
    id: 'calm',
    label: 'Sakin Akıntı',
    regionId: calmRegion,
    dangerLevel: 1,
    shellBonusMult: 1.0,
    guaranteedHealing: true,
    guaranteedGrotto: false,
    rareUpgradeBoost: false,
    description: isBossNext
      ? 'Kral Pelagia ile karşılaşmadan önce garantili İyileştirici Yosun içeren sakin sular.'
      : 'Daha dengeli akıntılar, bol saklanma yosunu ve garantili İyileştirici Yosun.'
  };

  const wildOption: RouteOption = {
    id: 'wild',
    label: 'Hırçın Girdap',
    regionId: wildRegion,
    dangerLevel: zoneIndex >= 2 ? 3 : 2,
    shellBonusMult: 1.4,
    guaranteedHealing: false,
    guaranteedGrotto: true,
    rareUpgradeBoost: true,
    description:
      '+%40 Kabuk ödülü, garantili Gizli Mağara ve artırılmış Nadir/Mutasyon geliştirme şansı.'
  };

  return [calmOption, wildOption];
}
