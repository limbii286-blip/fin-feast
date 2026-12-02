import { CREATURES, PREY_IDS, PREDATOR_IDS } from '../data/creatures';
import { REGIONS } from '../data/regions';
import type {
  ActiveObjective,
  CurrentLane,
  DifficultyId,
  Entity,
  EscortEntity,
  ExitGate,
  GuardianState,
  KelpPatch,
  ObjectiveKind,
  Obstacle,
  PowerOrb,
  RegionId,
  RouteOption,
  SeaHawkHazard,
  SecretGrotto
} from '../types/game';
import { dist } from '../utils/math';
import type { SeededRNG } from '../utils/prng';

export interface ZoneWorld {
  width: number;
  height: number;
  regionId: RegionId;
  zoneIndex: number;
  totalZones: number;
  isTutorial: boolean;
  isGuardianZone: boolean;
  isBossZone: boolean;
  playerStartX: number;
  playerStartY: number;
  growthGoal: number;
  obstacles: Obstacle[];
  kelpPatches: KelpPatch[];
  currents: CurrentLane[];
  powerOrbs: PowerOrb[];
  entities: Entity[];
  grotto: SecretGrotto | null;
  objective: ActiveObjective | null;
  escort: EscortEntity | null;
  guardian: GuardianState | null;
  exitGate: ExitGate;
  seaHawks: SeaHawkHazard[];
  seaHawkTimer: number;
}

let nextUid = 1;
export function allocUid(): number {
  return nextUid++;
}

export function spawnCreatureEntity(
  defId: string,
  x: number,
  y: number,
  rng: SeededRNG,
  predatorSpeedMult = 1
): Entity {
  const def = CREATURES[defId];
  const isPred = def.category === 'predator';
  return {
    uid: allocUid(),
    defId: def.id,
    category: def.category,
    shape: def.shape,
    behavior: def.behavior,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: rng.range(-Math.PI, Math.PI),
    radius: def.radius,
    sizeTier: def.sizeTier,
    baseSpeed: def.baseSpeed * (isPred ? predatorSpeedMult : 1),
    growthValue: def.growthValue,
    shellValue: def.shellValue,
    primaryColor: def.primaryColor,
    accentColor: def.accentColor,
    eyeColor: def.eyeColor,
    aiState: 'patrol',
    stateTimer: rng.range(0.5, 2.5),
    homeX: x,
    homeY: y,
    patrolAngle: rng.range(0, Math.PI * 2),
    targetAngle: 0,
    animPhase: rng.range(0, Math.PI * 2),
    stunTimer: 0
  };
}

export function generateTutorialWorld(rng: SeededRNG): ZoneWorld {
  const width = 1400;
  const height = 920;
  const entities: Entity[] = [];
  for (let i = 0; i < 10; i++) {
    const x = rng.range(360, width - 220);
    const y = rng.range(160, height - 160);
    const id = i % 2 === 0 ? 'plankton_puff' : 'puffberry';
    entities.push(spawnCreatureEntity(id, x, y, rng));
  }

  return {
    width,
    height,
    regionId: 'kelp_garden',
    zoneIndex: 0,
    totalZones: 1,
    isTutorial: true,
    isGuardianZone: false,
    isBossZone: false,
    playerStartX: 200,
    playerStartY: height / 2,
    growthGoal: 50,
    obstacles: [
      { x: 560, y: 260, radius: 48, kind: 'rock', color: '#486b73', accent: '#6fa89c', hitFlash: 0 },
      { x: 840, y: 650, radius: 52, kind: 'rock', color: '#486b73', accent: '#6fa89c', hitFlash: 0 }
    ],
    kelpPatches: [
      { x: 420, y: 540, radius: 68, healing: false, used: false, swayOffset: 0.4 },
      { x: 930, y: 310, radius: 64, healing: true, used: false, swayOffset: 1.8 }
    ],
    currents: [{ x1: 420, y1: 180, x2: 960, y2: 180, width: 70, strength: 130 }],
    powerOrbs: [],
    entities,
    grotto: null,
    objective: null,
    escort: null,
    guardian: null,
    exitGate: { x: width - 140, y: height / 2, radius: 54, open: false, pulsePhase: 0 },
    seaHawks: [],
    seaHawkTimer: 99
  };
}

export interface ZoneGenParams {
  regionId: RegionId;
  zoneIndex: number;
  totalZones: number;
  difficulty: DifficultyId;
  hazardMult: number;
  predatorSpeedMult: number;
  routeOption: RouteOption | null;
  hasSanctuaryUpgrade: boolean;
  playerSizeTier: number;
  rng: SeededRNG;
}

export function generateZoneWorld(params: ZoneGenParams): ZoneWorld {
  const {
    regionId,
    zoneIndex,
    totalZones,
    hazardMult,
    predatorSpeedMult,
    routeOption,
    hasSanctuaryUpgrade,
    playerSizeTier,
    rng
  } = params;

  const region = REGIONS[regionId];
  const isBossZone = zoneIndex === totalZones;
  const isGuardianZone = !isBossZone && zoneIndex === Math.ceil(totalZones / 2);

  const width = isBossZone || isGuardianZone ? 1950 : 2350;
  const height = isBossZone || isGuardianZone ? 1320 : 1480;
  const playerStartX = 180;
  const playerStartY = height / 2;
  const exitGate: ExitGate = {
    x: width - 170,
    y: height / 2,
    radius: 56,
    open: false,
    pulsePhase: 0
  };

  const obstacles: Obstacle[] = [];
  const kelpPatches: KelpPatch[] = [];
  const currents: CurrentLane[] = [];
  const powerOrbs: PowerOrb[] = [];
  const entities: Entity[] = [];

  if (isGuardianZone || isBossZone) {
    // Arena layout with 4 Coral Pillars for baiting charges
    const cx = width * 0.56;
    const cy = height * 0.5;
    const pillarOffsets = [
      [-230, -200],
      [230, -200],
      [-230, 200],
      [230, 200]
    ];
    for (const [ox, oy] of pillarOffsets) {
      obstacles.push({
        x: cx + ox,
        y: cy + oy,
        radius: 44,
        kind: regionId === 'shipwreck_maze' ? 'barrel' : 'coral_pillar',
        color: region.rockColor,
        accent: '#fbbf24',
        hitFlash: 0
      });
    }
    for (let i = 0; i < 4; i++) {
      kelpPatches.push({
        x: rng.range(260, width - 260),
        y: rng.range(180, height - 180),
        radius: 64,
        healing: i === 0,
        used: false,
        swayOffset: rng.range(0, Math.PI * 2)
      });
    }
  } else {
    // Standard exploration zone obstacles
    for (let i = 0; i < region.obstacleCount; i++) {
      for (let tries = 0; tries < 12; tries++) {
        const x = rng.range(340, width - 300);
        const y = rng.range(150, height - 150);
        const r = rng.range(34, 62);
        if (
          dist(x, y, playerStartX, playerStartY) > 220 &&
          dist(x, y, exitGate.x, exitGate.y) > 220 &&
          obstacles.every((o) => dist(x, y, o.x, o.y) > o.radius + r + 80)
        ) {
          obstacles.push({
            x,
            y,
            radius: r,
            kind: regionId === 'shipwreck_maze' ? 'wreck_beam' : 'rock',
            color: region.rockColor,
            accent: region.rockAccent,
            hitFlash: 0
          });
          break;
        }
      }
    }

    // Kelp patches
    const kelpCount = region.kelpCount + (routeOption?.id === 'calm' ? 2 : 0);
    for (let i = 0; i < kelpCount; i++) {
      const healing =
        (i === 0 && (routeOption?.guaranteedHealing || zoneIndex === 1)) ||
        (i === 1 && hasSanctuaryUpgrade && zoneIndex >= 2);
      kelpPatches.push({
        x: rng.range(280, width - 260),
        y: rng.range(160, height - 160),
        radius: rng.range(58, 76),
        healing,
        used: false,
        swayOffset: rng.range(0, Math.PI * 2)
      });
    }

    // Current lanes
    for (let i = 0; i < region.currentCount; i++) {
      const y = rng.range(200, height - 200);
      const x1 = rng.range(300, width * 0.45);
      const x2 = x1 + rng.range(340, 620);
      currents.push({
        x1,
        y1: y,
        x2: Math.min(width - 260, x2),
        y2: clampY(y + rng.range(-120, 120), height),
        width: 72,
        strength: regionId === 'stormy_water' ? 190 : 140,
        reversing: region.reversingCurrents
      });
    }
  }

  // Power orbs
  const orbKinds: PowerOrb['kind'][] = ['current_surge', 'bubble_shield', 'pearl_magnet'];
  const orbCount = isBossZone || isGuardianZone ? 2 : 3;
  for (let i = 0; i < orbCount; i++) {
    powerOrbs.push({
      uid: allocUid(),
      kind: rng.pick(orbKinds),
      x: rng.range(380, width - 320),
      y: rng.range(160, height - 160),
      radius: 17,
      collected: false,
      bobPhase: rng.range(0, Math.PI * 2)
    });
  }

  // Secret Grotto
  const hasGrotto = !isBossZone && !isGuardianZone && (routeOption?.guaranteedGrotto || rng.chance(0.55));
  const grotto: SecretGrotto | null = hasGrotto
    ? {
        x: rng.range(width * 0.42, width * 0.82),
        y: rng.chance(0.5) ? 115 : height - 115,
        radius: 56,
        discovered: false,
        shellsGranted: 18 + zoneIndex * 4
      }
    : null;

  // Prey spawning (balanced to region + player size)
  const regionPrey = PREY_IDS.filter((id) => CREATURES[id].regions.includes(regionId));
  const preyPool = regionPrey.length > 0 ? regionPrey : ['plankton_puff', 'sun_minnow'];
  const preyCount = Math.round((isBossZone || isGuardianZone ? 16 : 28) * region.preyDensity);

  for (let i = 0; i < preyCount; i++) {
    const x = rng.range(240, width - 160);
    const y = rng.range(100, height - 100);
    // Guarantee some starter edible prey for player's current size
    const ediblePool = preyPool.filter((id) => CREATURES[id].sizeTier <= playerSizeTier + 0.15);
    const id =
      i < 8 && ediblePool.length > 0 ? rng.pick(ediblePool) : rng.pick(preyPool);
    entities.push(spawnCreatureEntity(id, x, y, rng));
  }

  // Predator spawning (only in non-boss/guardian or light patrol in guardian)
  const regionPreds = PREDATOR_IDS.filter((id) => CREATURES[id].regions.includes(regionId));
  const predPool = regionPreds.length > 0 ? regionPreds : ['snapper_perch'];
  const basePreds = isBossZone ? 0 : isGuardianZone ? 2 : 5 + zoneIndex * 2;
  const predCount = Math.max(0, Math.round(basePreds * region.predatorDensity * hazardMult));

  for (let i = 0; i < predCount; i++) {
    for (let tries = 0; tries < 10; tries++) {
      const x = rng.range(520, width - 200);
      const y = rng.range(120, height - 120);
      if (dist(x, y, playerStartX, playerStartY) >= 420) {
        entities.push(spawnCreatureEntity(rng.pick(predPool), x, y, rng, predatorSpeedMult));
        break;
      }
    }
  }

  // Guardian / Boss setup
  let guardian: GuardianState | null = null;
  if (isGuardianZone || isBossZone) {
    const cx = width * 0.56;
    const cy = height * 0.5;
    guardian = {
      defId: isBossZone ? 'king_pelagia' : 'barnacle_maw',
      name: isBossZone ? 'King Pelagia, Crowned Storm-Ray' : 'Old Barnacle Maw',
      x: cx + 140,
      y: cy,
      vx: 0,
      vy: 0,
      angle: Math.PI,
      radius: isBossZone ? 54 : 46,
      harmony: 0,
      aiState: 'patrol',
      stateTimer: 2.2,
      targetX: cx,
      targetY: cy,
      sweepAngle: 0,
      pearls: [
        { x: cx - 320, y: cy, collected: false, phase: 0 },
        { x: cx, y: cy - 300, collected: false, phase: 1.5 },
        { x: cx + 320, y: cy, collected: false, phase: 3.0 },
        { x: cx, y: cy + 300, collected: false, phase: 4.5 }
      ],
      pearlRespawnTimer: 6.5,
      calmedTimer: 0,
      animPhase: 0
    };
  }

  // Optional Zone Objective (not on boss/guardian zones to keep focus clear)
  let objective: ActiveObjective | null = null;
  let escort: EscortEntity | null = null;
  if (!isBossZone && !isGuardianZone) {
    const kinds: ObjectiveKind[] = ['eat_variety', 'no_damage', 'eat_variety', 'escort_hatchling', 'deliver_pearl'];
    if (grotto) kinds.push('find_grotto');
    const kind = rng.pick(kinds);

    if (kind === 'eat_variety') {
      objective = {
        kind,
        title: 'Reef Taster',
        description: 'Eat 4 different species in this zone',
        progress: 0,
        target: 4,
        completed: false,
        failed: false,
        rewardShells: 15,
        speciesSeen: []
      };
    } else if (kind === 'no_damage') {
      objective = {
        kind,
        title: 'Smooth Sailing',
        description: 'Clear this zone without taking damage',
        progress: 1,
        target: 1,
        completed: false,
        failed: false,
        rewardShells: 18,
        speciesSeen: []
      };
    } else if (kind === 'find_grotto' && grotto) {
      objective = {
        kind,
        title: 'Hidden Grotto',
        description: 'Discover the Secret Grotto in this zone',
        progress: 0,
        target: 1,
        completed: false,
        failed: false,
        rewardShells: 16,
        speciesSeen: []
      };
    } else {
      const escortKind = kind === 'deliver_pearl' ? 'pearl_parcel' : 'hatchling';
      escort = {
        x: rng.range(380, 720),
        y: rng.range(240, height - 240),
        vx: 0,
        vy: 0,
        angle: 0,
        active: false,
        rescued: false,
        targetX: exitGate.x,
        targetY: exitGate.y,
        kind: escortKind
      };
      objective = {
        kind: escortKind === 'hatchling' ? 'escort_hatchling' : 'deliver_pearl',
        title: escortKind === 'hatchling' ? 'Lost Hatchling' : 'Pearl Delivery',
        description:
          escortKind === 'hatchling'
            ? 'Guide the lost baby fish to the Exit Gate'
            : 'Carry the Pearl Parcel to the Exit Gate',
        progress: 0,
        target: 1,
        completed: false,
        failed: false,
        rewardShells: 20,
        speciesSeen: []
      };
    }
  }

  const growthGoal = isBossZone || isGuardianZone ? 0 : 95 + zoneIndex * 35;

  return {
    width,
    height,
    regionId,
    zoneIndex,
    totalZones,
    isTutorial: false,
    isGuardianZone,
    isBossZone,
    playerStartX,
    playerStartY,
    growthGoal,
    obstacles,
    kelpPatches,
    currents,
    powerOrbs,
    entities,
    grotto,
    objective,
    escort,
    guardian,
    exitGate,
    seaHawks: [],
    seaHawkTimer: region.hasSeaHawks ? 3.5 : 999
  };
}

function clampY(y: number, h: number): number {
  return Math.max(140, Math.min(h - 140, y));
}
