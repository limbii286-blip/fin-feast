import type { UpgradeDef, UpgradeRarity } from '../types/game';
import type { SeededRNG } from '../utils/prng';

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'jetstream_fins',
    name: 'Jetstream Fins',
    rarity: 'common',
    icon: 'upg_fins',
    shortTag: 'Mobility',
    description: '+18% Swim Speed and +25% sharper turning control.',
    synergyHint: 'Pairs well with Riptide Dancer'
  },
  {
    id: 'gulp_magnet',
    name: 'Gulp Magnet',
    rarity: 'common',
    icon: 'upg_magnet',
    shortTag: 'Feeding',
    description: '+30% Bite Range and +20% wider feeding arc.',
    synergyHint: 'Pairs well with Titan Jaw'
  },
  {
    id: 'gourmet_palate',
    name: 'Gourmet Palate',
    rarity: 'rare',
    icon: 'upg_gourmet',
    shortTag: 'Diet Combo',
    description: 'Eating 3 different species in a row triggers Feast Surge (+35% Growth & +15% Speed for 8s).',
    synergyHint: 'Great in varied reefs'
  },
  {
    id: 'sugar_rush',
    name: 'Sea-Berry Rush',
    rarity: 'common',
    icon: 'upg_rush',
    shortTag: 'Feeding',
    description: 'Every meal grants a crisp 1.4s speed burst (+25% Speed).',
    synergyHint: 'Chains cleanly with Siphon Dash'
  },
  {
    id: 'decoy_bubble',
    name: 'Decoy Bubble',
    rarity: 'rare',
    icon: 'upg_decoy',
    shortTag: 'Defense',
    description: 'Dashing leaves behind a shimmering decoy fish for 3s that lures predators away.',
    synergyHint: 'Strong vs. Guardians & Anglers'
  },
  {
    id: 'nautilus_shell',
    name: 'Nautilus Shell',
    rarity: 'rare',
    icon: 'upg_nautilus',
    shortTag: 'Shield',
    description: 'Absorbs 1 hit per zone (or recharges after eating 16 prey).'
  },
  {
    id: 'risk_compass',
    name: 'Risk Compass',
    rarity: 'rare',
    icon: 'upg_compass',
    shortTag: 'Exploration',
    description: 'Reveals Secret Grottos on your compass, +35% Shell drops, and +1 Upgrade Reroll.'
  },
  {
    id: 'pip_wrasse',
    name: 'Pip the Cleaner Wrasse',
    rarity: 'rare',
    icon: 'upg_wrasse',
    shortTag: 'Companion',
    description: 'A friendly companion swims beside you, nibbling nearby plankton and dropping a Heal Bubble every 25s.'
  },
  {
    id: 'glowfin_buddy',
    name: 'Glowfin Buddy',
    rarity: 'common',
    icon: 'upg_glowfin',
    shortTag: 'Companion',
    description: 'A luminous little friend widens your trench light aura and gently nudges hidden prey toward you.'
  },
  {
    id: 'puffer_counter',
    name: 'Puffer Puff',
    rarity: 'common',
    icon: 'upg_puffer',
    shortTag: 'Defense',
    description: 'Dashing releases a soft water shockwave that nudges nearby predators back.'
  },
  {
    id: 'riptide_dancer',
    name: 'Riptide Dancer',
    rarity: 'common',
    icon: 'upg_riptide',
    shortTag: 'Mobility',
    description: 'Swimming inside ocean currents doubles Dash recharge speed and boosts speed +25%.'
  },
  {
    id: 'kelp_ghost',
    name: 'Kelp Ghost',
    rarity: 'common',
    icon: 'upg_kelp',
    shortTag: 'Stealth',
    description: 'Slipping out of hiding kelp keeps you camouflaged from predators for 2.5s.'
  },
  {
    id: 'pearl_harvester',
    name: 'Pearl Harvester',
    rarity: 'common',
    icon: 'upg_harvester',
    shortTag: 'Economy',
    description: '+25% Shell value and restores 1 Heart every 25 Shells collected.'
  },
  {
    id: 'siphon_dash',
    name: 'Siphon Dash',
    rarity: 'rare',
    icon: 'upg_siphon',
    shortTag: 'Feeding',
    description: 'Dashing through edible prey automatically gulps them and refunds 35% Dash cooldown.'
  },
  {
    id: 'hearty_coral',
    name: 'Hearty Coral',
    rarity: 'common',
    icon: 'upg_coral',
    shortTag: 'Vitality',
    description: '+1 Max Heart and immediately restores 1 Heart.'
  },

  // === 4 ABYSSAL MUTATIONS ===
  {
    id: 'mut_glass_minnow',
    name: 'Glass-Minnow Form',
    rarity: 'mutation',
    icon: 'upg_mut_glass',
    shortTag: 'Mutation',
    description: '22% smaller hurtbox, +28% Swim Speed, and -20% Dash cooldown.',
    tradeOff: 'Trade-off: -1 Max Heart (minimum 2).'
  },
  {
    id: 'mut_titan_jaw',
    name: 'Titan-Jaw Mutation',
    rarity: 'mutation',
    icon: 'upg_mut_jaw',
    shortTag: 'Mutation',
    description: 'Eat creatures 0.45 tiers larger than normal with +40% Bite Range.',
    tradeOff: 'Trade-off: +40% Dash cooldown and slightly heavier turning.'
  },
  {
    id: 'mut_electric_scales',
    name: 'Electric Scales',
    rarity: 'mutation',
    icon: 'upg_mut_electric',
    shortTag: 'Mutation',
    description: 'Dashing emits a 1.6s stun pulse that briefly dazes nearby predators.',
    tradeOff: 'Trade-off: Glowing scales let predators spot you from +25% further away.'
  },
  {
    id: 'mut_tide_glutton',
    name: 'Tide-Glutton Metabolism',
    rarity: 'mutation',
    icon: 'upg_mut_glutton',
    shortTag: 'Mutation',
    description: '+45% Growth per meal and every eat refunds 25% Dash cooldown.',
    tradeOff: 'Trade-off: Going 8s without eating slowly nibbles away excess growth.'
  }
];

export const UPGRADE_MAP: Record<string, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
);

export function rollUpgradeChoices(
  ownedIds: string[],
  rng: SeededRNG,
  rareBoost: boolean,
  forceMutation = false
): UpgradeDef[] {
  const available = UPGRADES.filter((u) => !ownedIds.includes(u.id));
  if (available.length <= 3) return available;

  const poolByRarity = (r: UpgradeRarity) => available.filter((u) => u.rarity === r);
  const chosen: UpgradeDef[] = [];

  const pickFrom = (list: UpgradeDef[]) => {
    const filtered = list.filter((u) => !chosen.some((c) => c.id === u.id));
    if (filtered.length === 0) return null;
    const picked = rng.pick(filtered);
    chosen.push(picked);
    return picked;
  };

  if (forceMutation) {
    pickFrom(poolByRarity('mutation'));
  }

  while (chosen.length < 3) {
    const roll = rng.next();
    let targetRarity: UpgradeRarity = 'common';
    if (roll < (rareBoost ? 0.24 : 0.14)) {
      targetRarity = 'mutation';
    } else if (roll < (rareBoost ? 0.68 : 0.44)) {
      targetRarity = 'rare';
    }
    if (!pickFrom(poolByRarity(targetRarity))) {
      pickFrom(available);
    }
  }

  return chosen;
}
