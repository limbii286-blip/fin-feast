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
    name: 'Gentle Current',
    tagline: 'Cozy exploration with forgiving tides',
    extraHearts: 1,
    predatorSpeedMult: 0.85,
    hazardDensityMult: 0.78,
    shellMult: 0.85,
    rareBoost: false,
    rulesSummary: ['+1 Starting Max Heart', '15% slower predators', '22% fewer hazards', '85% Shell rewards']
  },
  living: {
    id: 'living',
    name: 'Living Sea',
    tagline: 'Balanced adventure & fair danger',
    extraHearts: 0,
    predatorSpeedMult: 1.0,
    hazardDensityMult: 1.0,
    shellMult: 1.0,
    rareBoost: false,
    rulesSummary: ['Standard Hearts & Growth', 'Standard predator speed', 'Standard Shell rewards']
  },
  riptide: {
    id: 'riptide',
    name: 'Riptide Challenge',
    tagline: 'Lively threats & richer treasures',
    extraHearts: 0,
    predatorSpeedMult: 1.18,
    hazardDensityMult: 1.25,
    shellMult: 1.35,
    rareBoost: true,
    rulesSummary: ['18% faster predators', '+25% hazard density', '+35% Shell rewards & boosted Rare odds']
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
    name: 'Swift Currents',
    description: 'All swimmers move 15% faster across the sea.',
    speedMult: 1.15
  },
  {
    id: 'bountiful_bloom',
    name: 'Bountiful Bloom',
    description: '+35% Shell drops from all prey and caches.',
    shellMult: 1.35
  },
  {
    id: 'lantern_fog',
    name: 'Twilight Mist',
    description: 'A moody twilight settles over every region (+15% ambient shadow), +25% Shells.',
    extraDarkness: 0.15,
    shellMult: 1.25
  },
  {
    id: 'fierce_patrol',
    name: 'Lively Patrols',
    description: 'Predators swim 15% faster, but drop +30% more Shells.',
    predatorSpeedMult: 1.15,
    shellMult: 1.3
  },
  {
    id: 'mutation_tide',
    name: 'Mutation Tide',
    description: 'Your first upgrade offer guarantees an Abyssal Mutation.',
    forceMutationFirst: true
  }
];

export function getSeededModifier(seed: number): TideModifier {
  const rng = new SeededRNG(seed ^ 0x9e3779b9);
  return rng.pick(MODIFIERS);
}
