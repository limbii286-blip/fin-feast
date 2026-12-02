export type GameScreen =
  | 'TITLE'
  | 'TUTORIAL'
  | 'REEF'
  | 'ROUTE_PICK'
  | 'PLAYING'
  | 'UPGRADE_PICK'
  | 'PAUSED'
  | 'RESULTS';

export type RegionId =
  | 'kelp_garden'
  | 'tide_pool'
  | 'shipwreck_maze'
  | 'biolume_trench'
  | 'stormy_water';

export type DifficultyId = 'gentle' | 'living' | 'riptide';

export type RunMode = 'standard' | 'deep' | 'daily' | 'weekly';

export type FishId = 'pip' | 'dart' | 'bramble' | 'luma';

export type PatternId = 'solid' | 'stripes' | 'spots' | 'iridescent';

export type HatId =
  | 'none'
  | 'sailor_cap'
  | 'kelp_crown'
  | 'pearl_tiara'
  | 'bubble_dome';

export type TrailId = 'bubbles' | 'starlight' | 'sakura' | 'prism';

export type UpgradeRarity = 'common' | 'rare' | 'mutation';

export type CreatureCategory = 'prey' | 'predator' | 'guardian';

export type CreatureShape =
  | 'plankton'
  | 'minnow'
  | 'berry'
  | 'shrimp'
  | 'krill'
  | 'starlet'
  | 'clam'
  | 'sardine'
  | 'snapper'
  | 'eel'
  | 'crab'
  | 'pike'
  | 'angler'
  | 'jelly'
  | 'maw'
  | 'pelagia';

export type AIBehavior =
  | 'drift'
  | 'skittish'
  | 'clam_pulse'
  | 'patrol_chase'
  | 'ambush_tether'
  | 'guard_cache'
  | 'telegraph_dart'
  | 'lure_drift'
  | 'jelly_pulse';

export interface CreatureDef {
  id: string;
  name: string;
  category: CreatureCategory;
  shape: CreatureShape;
  behavior: AIBehavior;
  sizeTier: number;
  radius: number;
  baseSpeed: number;
  growthValue: number;
  shellValue: number;
  primaryColor: string;
  accentColor: string;
  eyeColor: string;
  regions: RegionId[];
  journalNote: string;
}

export type EntityAIState =
  | 'idle'
  | 'patrol'
  | 'alert'
  | 'chase'
  | 'windup'
  | 'lunge'
  | 'recover'
  | 'stunned'
  | 'flee';

export interface Entity {
  uid: number;
  defId: string;
  category: CreatureCategory;
  shape: CreatureShape;
  behavior: AIBehavior;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  sizeTier: number;
  baseSpeed: number;
  growthValue: number;
  shellValue: number;
  primaryColor: string;
  accentColor: string;
  eyeColor: string;
  aiState: EntityAIState;
  stateTimer: number;
  homeX: number;
  homeY: number;
  patrolAngle: number;
  targetAngle: number;
  animPhase: number;
  stunTimer: number;
  isMorsel?: boolean;
}

export interface PlayerStats {
  speedMult: number;
  accelMult: number;
  turnMult: number;
  biteArcMult: number;
  biteRangeMult: number;
  biteTierBonus: number;
  hitboxMult: number;
  dashCooldownMult: number;
  dashPowerMult: number;
  growthMult: number;
  shellMult: number;
  detectRangeMult: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  fishId: FishId;
  hearts: number;
  maxHearts: number;
  shellShieldReady: boolean;
  shellShieldKills: number;
  bubbleShieldTimer: number;
  currentSurgeTimer: number;
  pearlMagnetTimer: number;
  sugarRushTimer: number;
  stealthTimer: number;
  inKelp: boolean;
  sizeTier: number;
  growth: number;
  growthToNext: number;
  biteTier: number;
  radius: number;
  dashCooldown: number;
  dashCooldownMax: number;
  dashActiveTimer: number;
  invulnTimer: number;
  animPhase: number;
  chompTimer: number;
  comboCount: number;
  comboTimer: number;
  dietSpecies: string[];
  feastTimer: number;
  starveTimer: number;
  upgrades: string[];
  stats: PlayerStats;
}

export interface UpgradeDef {
  id: string;
  name: string;
  rarity: UpgradeRarity;
  icon: string;
  shortTag: string;
  description: string;
  tradeOff?: string;
  synergyHint?: string;
}

export type ObjectiveKind =
  | 'eat_variety'
  | 'no_damage'
  | 'find_grotto'
  | 'escort_hatchling'
  | 'deliver_pearl';

export interface ActiveObjective {
  kind: ObjectiveKind;
  title: string;
  description: string;
  progress: number;
  target: number;
  completed: boolean;
  failed: boolean;
  rewardShells: number;
  speciesSeen: string[];
}

export interface Obstacle {
  x: number;
  y: number;
  radius: number;
  kind: 'rock' | 'coral_pillar' | 'barrel' | 'wreck_beam';
  color: string;
  accent: string;
  hitFlash: number;
}

export interface KelpPatch {
  x: number;
  y: number;
  radius: number;
  healing: boolean;
  used: boolean;
  swayOffset: number;
}

export interface CurrentLane {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  strength: number;
  reversing?: boolean;
}

export interface PowerOrb {
  uid: number;
  kind: 'current_surge' | 'bubble_shield' | 'pearl_magnet' | 'healing_kelp';
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  bobPhase: number;
}

export interface ShellPickup {
  uid: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  radius: number;
  life: number;
  bobPhase: number;
}

export interface SecretGrotto {
  x: number;
  y: number;
  radius: number;
  discovered: boolean;
  shellsGranted: number;
}

export interface EscortEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  active: boolean;
  rescued: boolean;
  targetX: number;
  targetY: number;
  kind: 'hatchling' | 'pearl_parcel';
}

export interface DecoyBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
}

export interface SeaHawkHazard {
  x: number;
  y: number;
  maxRadius: number;
  timer: number;
  duration: number;
  splashTimer: number;
  triggered: boolean;
}

export interface GuardianState {
  defId: 'barnacle_maw' | 'king_pelagia';
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  harmony: number; // 0 to 100
  aiState: 'patrol' | 'windup' | 'charge' | 'sweep_warn' | 'sweep' | 'stunned' | 'calmed';
  stateTimer: number;
  targetX: number;
  targetY: number;
  sweepAngle: number;
  pearls: Array<{ x: number; y: number; collected: boolean; phase: number }>;
  pearlRespawnTimer: number;
  calmedTimer: number;
  animPhase: number;
}

export interface ExitGate {
  x: number;
  y: number;
  radius: number;
  open: boolean;
  pulsePhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'bubble' | 'sparkle' | 'ring' | 'trail';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RouteOption {
  id: 'calm' | 'wild';
  label: string;
  regionId: RegionId;
  dangerLevel: 1 | 2 | 3;
  shellBonusMult: number;
  guaranteedHealing: boolean;
  guaranteedGrotto: boolean;
  rareUpgradeBoost: boolean;
  description: string;
}

export interface KeyBindings {
  up: string;
  down: string;
  left: string;
  right: string;
  dash: string;
  pause: string;
}

export type ControlMode =
  | 'hybrid'
  | 'keyboard'
  | 'mouse_follow'
  | 'touch_joystick'
  | 'touch_drag';

export interface SettingsData {
  masterVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  masterMuted: boolean;
  musicMuted: boolean;
  ambienceMuted: boolean;
  sfxMuted: boolean;
  controlMode: ControlMode;
  screenShake: number; // 0 to 1
  reducedFx: boolean;
  highContrastShapes: boolean;
  keybindings: KeyBindings;
}

export interface SaveData {
  version: number;
  shells: number;
  unlockedFish: FishId[];
  unlockedPalettes: string[];
  unlockedPatterns: PatternId[];
  unlockedHats: HatId[];
  unlockedTrails: TrailId[];
  unlockedReefUpgrades: string[];
  equipped: {
    fish: FishId;
    palette: string;
    pattern: PatternId;
    hat: HatId;
    trail: TrailId;
  };
  journal: {
    creatures: string[];
    regions: RegionId[];
    mutations: string[];
    eatCounts: Record<string, number>;
  };
  achievements: string[];
  hintsShown: string[];
  tutorialCompleted: boolean;
  stats: {
    runsPlayed: number;
    runsWon: number;
    bestScore: number;
    totalPreyEaten: number;
    totalShellsEarned: number;
    completedDailies: string[];
    completedWeeklies: string[];
  };
  settings: SettingsData;
}

export interface RunSummary {
  victory: boolean;
  mode: RunMode;
  difficulty: DifficultyId;
  fishId: FishId;
  zonesCleared: number;
  totalZones: number;
  preyEaten: number;
  peakSizeTier: number;
  shellsEarned: number;
  objectivesCompleted: number;
  upgrades: string[];
  newJournalEntries: string[];
  newAchievements: string[];
  score: number;
  durationSec: number;
  modifierLabel?: string;
}
