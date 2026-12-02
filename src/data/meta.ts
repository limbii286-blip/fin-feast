import type { FishId, HatId, PatternId, TrailId } from '../types/game';

export interface FishDef {
  id: FishId;
  name: string;
  title: string;
  cost: number;
  maxHearts: number;
  speedMult: number;
  turnMult: number;
  biteRangeMult: number;
  dashCooldownMult: number;
  detectRangeMult: number;
  strength: string;
  weakness: string;
  defaultPalette: string;
}

export const FISH_DEFS: Record<FishId, FishDef> = {
  pip: {
    id: 'pip',
    name: 'Pip',
    title: 'Sunbeam Guppy',
    cost: 0,
    maxHearts: 4,
    speedMult: 1.0,
    turnMult: 1.05,
    biteRangeMult: 1.0,
    dashCooldownMult: 1.0,
    detectRangeMult: 1.0,
    strength: 'Balanced swimmer with 4 Hearts and nimble turning.',
    weakness: 'No specialized stat extreme.',
    defaultPalette: 'sunbeam'
  },
  dart: {
    id: 'dart',
    name: 'Dart',
    title: 'Azure Needlefin',
    cost: 45,
    maxHearts: 3,
    speedMult: 1.18,
    turnMult: 1.15,
    biteRangeMult: 1.0,
    dashCooldownMult: 0.82,
    detectRangeMult: 1.0,
    strength: '+18% Swim Speed and 18% faster Dash cooldown.',
    weakness: 'Starts with 3 Hearts instead of 4.',
    defaultPalette: 'azure'
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble',
    title: 'Coral Puffer',
    cost: 60,
    maxHearts: 5,
    speedMult: 0.92,
    turnMult: 0.92,
    biteRangeMult: 1.2,
    dashCooldownMult: 1.08,
    detectRangeMult: 1.0,
    strength: 'Starts with 5 Hearts and +20% Bite Range.',
    weakness: 'Slightly slower cruising speed (-8%).',
    defaultPalette: 'coral'
  },
  luma: {
    id: 'luma',
    name: 'Luma',
    title: 'Starlight Lantern',
    cost: 80,
    maxHearts: 4,
    speedMult: 1.04,
    turnMult: 1.0,
    biteRangeMult: 1.08,
    dashCooldownMult: 1.0,
    detectRangeMult: 0.95,
    strength: 'Natural bioluminescent glow widens trench vision and grants +15% Shell luck.',
    weakness: 'Standard dash cooldown.',
    defaultPalette: 'starlight'
  }
};

export interface PaletteDef {
  id: string;
  name: string;
  body: string;
  fin: string;
  belly: string;
  cost: number;
}

export const PALETTES: PaletteDef[] = [
  { id: 'sunbeam', name: 'Sunbeam Gold', body: '#ffbe55', fin: '#ff7b54', belly: '#fff2cc', cost: 0 },
  { id: 'azure', name: 'Azure Tide', body: '#4cc9f0', fin: '#4361ee', belly: '#e0fbfc', cost: 20 },
  { id: 'coral', name: 'Coral Blossom', body: '#ff758f', fin: '#ff4d6d', belly: '#ffe5ec', cost: 25 },
  { id: 'seafoam', name: 'Seafoam Mint', body: '#52d6a6', fin: '#1b998b', belly: '#e6fff5', cost: 25 },
  { id: 'starlight', name: 'Starlight Violet', body: '#a78bfa', fin: '#ec4899', belly: '#f5f3ff', cost: 35 },
  { id: 'pearl', name: 'Moon Pearl', body: '#e2e8f0', fin: '#38bdf8', belly: '#ffffff', cost: 40 }
];

export const PATTERNS: Array<{ id: PatternId; name: string; cost: number }> = [
  { id: 'solid', name: 'Smooth Scales', cost: 0 },
  { id: 'stripes', name: 'Reef Stripes', cost: 20 },
  { id: 'spots', name: 'Pebble Spots', cost: 25 },
  { id: 'iridescent', name: 'Prism Shimmer', cost: 45 }
];

export const HATS: Array<{ id: HatId; name: string; cost: number }> = [
  { id: 'none', name: 'No Hat', cost: 0 },
  { id: 'sailor_cap', name: 'Sailor Cap', cost: 25 },
  { id: 'kelp_crown', name: 'Kelp Crown', cost: 30 },
  { id: 'pearl_tiara', name: 'Pearl Tiara', cost: 45 },
  { id: 'bubble_dome', name: 'Bubble Helmet', cost: 50 }
];

export const TRAILS: Array<{ id: TrailId; name: string; cost: number }> = [
  { id: 'bubbles', name: 'Soft Bubbles', cost: 0 },
  { id: 'starlight', name: 'Starlight Dust', cost: 30 },
  { id: 'sakura', name: 'Sea-Petal Drift', cost: 35 },
  { id: 'prism', name: 'Rainbow Wake', cost: 55 }
];

export interface ReefUpgradeDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  description: string;
}

export const REEF_UPGRADES: ReefUpgradeDef[] = [
  {
    id: 'shell_garden',
    name: 'Shell Garden',
    icon: 'reef_garden',
    cost: 40,
    description: 'Grants +1 Upgrade Reroll at the start of every expedition and blooms coral in Lantern Cove.'
  },
  {
    id: 'driftwood_signpost',
    name: 'Driftwood Signpost',
    icon: 'reef_signpost',
    cost: 50,
    description: 'Reveals Secret Grotto and Healing Kelp hints clearly on Route Fork cards.'
  },
  {
    id: 'tidepool_sanctuary',
    name: 'Tidepool Sanctuary',
    icon: 'reef_sanctuary',
    cost: 65,
    description: 'Guarantees an extra Healing Kelp cluster in Zones 2 and beyond.'
  },
  {
    id: 'reef_shrine',
    name: 'Lantern Shrine',
    icon: 'reef_shrine',
    cost: 85,
    description: 'Lets you pick 1 of 2 minor Starting Blessings before departing on an expedition.'
  }
];

export interface AchievementDef {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_feast', name: 'First Feast', icon: 'ach_feast', description: 'Grow to Size Tier 2 in any expedition.' },
  { id: 'picky_eater', name: 'Reef Gourmet', icon: 'ach_gourmet', description: 'Eat 4 different species in a single zone.' },
  { id: 'smooth_sailing', name: 'Smooth Sailing', icon: 'ach_sail', description: 'Clear a zone without taking any damage.' },
  { id: 'outsmarted', name: 'Clever Bait', icon: 'ach_bait', description: 'Bait Old Barnacle Maw or King Pelagia into a Coral Pillar.' },
  { id: 'secret_seeker', name: 'Grotto Seeker', icon: 'ach_grotto', description: 'Discover a hidden Secret Grotto.' },
  { id: 'hatchling_hero', name: 'Hatchling Hero', icon: 'ach_hatchling', description: 'Escort a lost baby fish safely to the exit.' },
  { id: 'courier_tide', name: 'Tide Courier', icon: 'ach_courier', description: 'Deliver a Pearl Parcel to the exit reef.' },
  { id: 'tiny_terror', name: 'Curious Mutation', icon: 'ach_mutation', description: 'Complete an expedition while carrying an Abyssal Mutation.' },
  { id: 'reef_champion', name: 'Storm Calmer', icon: 'ach_champion', description: 'Complete a Standard Expedition and calm King Pelagia.' },
  { id: 'deep_voyager', name: 'Deep Voyager', icon: 'ach_deep', description: 'Complete a 5-zone Deep Voyage.' },
  { id: 'daily_navigator', name: 'Daily Navigator', icon: 'ach_daily', description: 'Complete a Daily or Weekly Tide challenge.' },
  { id: 'full_journal', name: 'Ocean Naturalist', icon: 'ach_journal', description: 'Record 12 or more creatures in your Sea Journal.' }
];

export const STARTING_BLESSINGS = [
  { id: 'bless_heart', name: 'Warm Tide', desc: '+1 Max Heart for this expedition', icon: 'heart' },
  { id: 'bless_fins', name: 'Brisk Current', desc: '+10% Swim Speed & -15% Dash Cooldown', icon: 'upg_siphon' },
  { id: 'bless_shells', name: 'Lucky Pearl', desc: '+20% Shell drops this expedition', icon: 'shell' }
];
