import type { DifficultyId } from '../types/game';
import { SeededRNG } from '../utils/prng';

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  tagline: string;
  extraHearts: number;
  predatorSpeedMult: number;
  hazardDensityMult: number;
  shellMult: number;
  rareBoost: boolean;
  rulesSummary: string[];
}

export const DIFFICULTIES: Record<DifficultyId, DifficultyDef> = {
  gentle: {
    id: 'gentle',
    name: 'Hafif Akıntı',
    tagline: 'Rahat keşif ve affedici gelgitler',
    extraHearts: 1,
    predatorSpeedMult: 0.85,
    hazardDensityMult: 0.78,
    shellMult: 0.85,
    rareBoost: false,
    rulesSummary: ['+1 Başlangıç Maks. Kalp', '%15 daha yavaş avcılar', '%22 daha az tehlike', '%85 Kabuk ödülü']
  },
  living: {
    id: 'living',
    name: 'Canlı Deniz',
    tagline: 'Dengeli macera ve adil tehlike',
    extraHearts: 0,
    predatorSpeedMult: 1.0,
    hazardDensityMult: 1.0,
    shellMult: 1.0,
    rareBoost: false,
    rulesSummary: ['Standart Kalp ve Büyüme', 'Standart avcı hızı', 'Standart Kabuk ödülleri']
  },
  riptide: {
    id: 'riptide',
    name: 'Hırçın Gelgit',
    tagline: 'Hareketli tehditler ve zengin hazineler',
    extraHearts: 0,
    predatorSpeedMult: 1.18,
    hazardDensityMult: 1.25,
    shellMult: 1.35,
    rareBoost: true,
    rulesSummary: ['%18 daha hızlı avcılar', '+%25 tehlike yoğunluğu', '+%35 Kabuk ödülü ve Nadir şansı']
  }
};

export interface TideModifier {
  id: string;
  name: string;
  description: string;
  speedMult?: number;
  shellMult?: number;
  predatorSpeedMult?: number;
  forceMutationFirst?: boolean;
  extraDarkness?: number;
}

const MODIFIERS: TideModifier[] = [
  {
    id: 'swift_currents',
    name: 'Hızlı Akıntılar',
    description: 'Denizdeki tüm yüzücüler %15 daha hızlı hareket eder.',
    speedMult: 1.15
  },
  {
    id: 'bountiful_bloom',
    name: 'Bereketli Çiçeklenme',
    description: 'Tüm avlardan ve zulalardan +%35 daha fazla Kabuk düşer.',
    shellMult: 1.35
  },
  {
    id: 'lantern_fog',
    name: 'Alacakaranlık Sisi',
    description: 'Her bölgeye gizemli bir alacakaranlık çöker (+%15 gölge), +%25 Kabuk.',
    extraDarkness: 0.15,
    shellMult: 1.25
  },
  {
    id: 'fierce_patrol',
    name: 'Hareketli Devriyeler',
    description: 'Avcılar %15 daha hızlı yüzer, ancak +%30 daha fazla Kabuk bırakır.',
    predatorSpeedMult: 1.15,
    shellMult: 1.3
  },
  {
    id: 'mutation_tide',
    name: 'Mutasyon Gelgiti',
    description: 'İlk geliştirme seçiminde mutlaka bir Derinlik Mutasyonu çıkar.',
    forceMutationFirst: true
  }
];

export function getSeededModifier(seed: number): TideModifier {
  const rng = new SeededRNG(seed ^ 0x9e3779b9);
  return rng.pick(MODIFIERS);
}
