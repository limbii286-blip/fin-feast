import { CREATURES } from '../data/creatures';
import { FISH_DEFS } from '../data/meta';
import type {
  DecoyBubble,
  DifficultyId,
  Entity,
  FishId,
  FloatingText,
  Particle,
  PlayerState,
  SeaHawkHazard,
  ShellPickup
} from '../types/game';
import { angleLerp, circleIntersect, clamp, dist, pointToSegmentDist } from '../utils/math';
import type { SeededRNG } from '../utils/prng';
import type { InputVector } from './InputManager';
import { allocUid, spawnCreatureEntity, type ZoneWorld } from './WorldGenerator';

export interface SimCallbacks {
  onEat: (defId: string, combo: number) => void;
  onShell: (amount: number) => void;
  onDash: () => void;
  onDamage: () => void;
  onShellBlock: () => void;
  onTelegraph: () => void;
  onGuardianStun: () => void;
  onObjectiveComplete: (kind: string, rewardShells: number) => void;
  onHint: (id: string, text: string) => void;
  onZoneCleared: () => void;
  onPlayerDefeated: () => void;
  onScreenShake: (amount: number) => void;
}

export function createInitialPlayer(
  fishId: FishId,
  difficultyExtraHearts: number,
  startingBlessing: string | null
): PlayerState {
  const fish = FISH_DEFS[fishId];
  const bonusHeart = startingBlessing === 'bless_heart' ? 1 : 0;
  const maxHearts = fish.maxHearts + difficultyExtraHearts + bonusHeart;

  return {
    x: 180,
    y: 500,
    vx: 0,
    vy: 0,
    angle: 0,
    fishId,
    hearts: maxHearts,
    maxHearts,
    shellShieldReady: false,
    shellShieldKills: 0,
    bubbleShieldTimer: 0,
    currentSurgeTimer: 0,
    pearlMagnetTimer: 0,
    sugarRushTimer: 0,
    stealthTimer: 0,
    inKelp: false,
    sizeTier: 1.0,
    growth: 0,
    growthToNext: 100,
    biteTier: 1.0,
    radius: 22,
    dashCooldown: 0,
    dashCooldownMax: 1.85,
    dashActiveTimer: 0,
    invulnTimer: 0,
    animPhase: 0,
    chompTimer: 0,
    comboCount: 0,
    comboTimer: 0,
    dietSpecies: [],
    feastTimer: 0,
    starveTimer: 0,
    upgrades: [],
    stats: {
      speedMult: fish.speedMult * (startingBlessing === 'bless_fins' ? 1.1 : 1),
      accelMult: 1.0,
      turnMult: fish.turnMult,
      biteArcMult: 1.0,
      biteRangeMult: fish.biteRangeMult,
      biteTierBonus: 0,
      hitboxMult: 1.0,
      dashCooldownMult: fish.dashCooldownMult * (startingBlessing === 'bless_fins' ? 0.85 : 1),
      dashPowerMult: 1.0,
      growthMult: 1.0,
      shellMult: (fishId === 'luma' ? 1.15 : 1.0) * (startingBlessing === 'bless_shells' ? 1.2 : 1),
      detectRangeMult: fish.detectRangeMult
    }
  };
}

export function applyUpgradeToPlayer(player: PlayerState, upgradeId: string): void {
  if (!player.upgrades.includes(upgradeId)) {
    player.upgrades.push(upgradeId);
  }
  const s = player.stats;
  switch (upgradeId) {
    case 'jetstream_fins':
      s.speedMult *= 1.18;
      s.turnMult *= 1.25;
      break;
    case 'gulp_magnet':
      s.biteRangeMult *= 1.3;
      s.biteArcMult *= 1.2;
      break;
    case 'nautilus_shell':
      player.shellShieldReady = true;
      player.shellShieldKills = 0;
      break;
    case 'risk_compass':
      s.shellMult *= 1.35;
      break;
    case 'pearl_harvester':
      s.shellMult *= 1.25;
      break;
    case 'hearty_coral':
      player.maxHearts += 1;
      player.hearts = Math.min(player.maxHearts, player.hearts + 1);
      break;
    case 'mut_glass_minnow':
      s.hitboxMult *= 0.78;
      s.speedMult *= 1.28;
      s.dashCooldownMult *= 0.8;
      player.maxHearts = Math.max(2, player.maxHearts - 1);
      player.hearts = Math.min(player.hearts, player.maxHearts);
      break;
    case 'mut_titan_jaw':
      s.biteTierBonus += 0.45;
      s.biteRangeMult *= 1.4;
      s.dashCooldownMult *= 1.4;
      s.turnMult *= 0.82;
      break;
    case 'mut_electric_scales':
      s.detectRangeMult *= 1.25;
      break;
    case 'mut_tide_glutton':
      s.growthMult *= 1.45;
      break;
    default:
      break;
  }
}

export class Simulation {
  player: PlayerState;
  world: ZoneWorld;
  difficulty: DifficultyId;
  rng: SeededRNG;
  callbacks: SimCallbacks;

  shellPickups: ShellPickup[] = [];
  decoys: DecoyBubble[] = [];
  particles: Particle[] = [];
  floatingTexts: FloatingText[] = [];

  zoneGrowth = 0;
  zonePreyEaten = 0;
  zoneShellsEarned = 0;
  zoneDamageTaken = 0;
  totalShellsInRun = 0;
  totalPreyInRun = 0;
  objectivesCompleted = 0;
  tutorialStep: 'move' | 'eat' | 'dash' | 'gate' = 'move';
  tutorialMovedDist = 0;
  tutorialEaten = 0;
  tutorialDashed = false;

  private wrasseTimer = 8;
  private pearlHeartCounter = 0;
  private spawnTimer = 2.0;
  private trailTimer = 0;
  private zoneClearedTriggered = false;
  private modifierSpeedMult: number;
  private modifierShellMult: number;

  constructor(
    player: PlayerState,
    world: ZoneWorld,
    difficulty: DifficultyId,
    rng: SeededRNG,
    callbacks: SimCallbacks,
    modifierSpeedMult = 1,
    modifierShellMult = 1
  ) {
    this.player = player;
    this.world = world;
    this.difficulty = difficulty;
    this.rng = rng;
    this.callbacks = callbacks;
    this.modifierSpeedMult = modifierSpeedMult;
    this.modifierShellMult = modifierShellMult;

    this.player.x = world.playerStartX;
    this.player.y = world.playerStartY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = 0;
    this.player.invulnTimer = 1.0;

    if (this.player.upgrades.includes('nautilus_shell')) {
      this.player.shellShieldReady = true;
    }
  }

  hasUpgrade(id: string): boolean {
    return this.player.upgrades.includes(id);
  }

  getEffectiveBiteTier(): number {
    return this.player.sizeTier + this.player.stats.biteTierBonus;
  }

  update(dtRaw: number, input: InputVector): void {
    const dt = Math.min(dtRaw, 0.05);

    this.updateTimers(dt);
    this.updatePlayer(dt, input);
    this.updateKelpAndCurrents(dt);
    this.updateCompanion(dt);
    this.updatePowerOrbs(dt);
    this.updateGrotto();
    this.updateEscort(dt);
    this.updateEntities(dt);
    this.updateGuardian(dt);
    this.updateSeaHawks(dt);
    this.updateShellPickups(dt);
    this.updateDecoys(dt);
    this.updateParticles(dt);
    this.checkGateAndTutorial(dt);
    this.maintainPreyPopulation(dt);
  }

  private updateTimers(dt: number): void {
    const p = this.player;
    const inCurrent = this.isPointInCurrent(p.x, p.y);
    const dashRechargeRate = inCurrent && this.hasUpgrade('riptide_dancer') ? 2.0 : 1.0;

    if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt * dashRechargeRate);
    if (p.dashActiveTimer > 0) p.dashActiveTimer = Math.max(0, p.dashActiveTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.bubbleShieldTimer > 0) p.bubbleShieldTimer = Math.max(0, p.bubbleShieldTimer - dt);
    if (p.currentSurgeTimer > 0) p.currentSurgeTimer = Math.max(0, p.currentSurgeTimer - dt);
    if (p.pearlMagnetTimer > 0) p.pearlMagnetTimer = Math.max(0, p.pearlMagnetTimer - dt);
    if (p.sugarRushTimer > 0) p.sugarRushTimer = Math.max(0, p.sugarRushTimer - dt);
    if (p.stealthTimer > 0) p.stealthTimer = Math.max(0, p.stealthTimer - dt);
    if (p.feastTimer > 0) p.feastTimer = Math.max(0, p.feastTimer - dt);
    if (p.chompTimer > 0) p.chompTimer = Math.max(0, p.chompTimer - dt);
    if (p.comboTimer > 0) {
      p.comboTimer = Math.max(0, p.comboTimer - dt);
      if (p.comboTimer === 0) p.comboCount = 0;
    }

    if (this.hasUpgrade('mut_tide_glutton')) {
      p.starveTimer += dt;
      if (p.starveTimer > 8 && p.growth > 0) {
        p.growth = Math.max(0, p.growth - 4 * dt);
      }
    }

    for (const obs of this.world.obstacles) {
      if (obs.hitFlash > 0) obs.hitFlash = Math.max(0, obs.hitFlash - dt);
    }
  }

  private updatePlayer(dt: number, input: InputVector): void {
    const p = this.player;
    const prevX = p.x;
    const prevY = p.y;

    const surgeMult = p.currentSurgeTimer > 0 ? 1.35 : 1.0;
    const sugarMult = p.sugarRushTimer > 0 ? 1.25 : 1.0;
    const feastMult = p.feastTimer > 0 ? 1.15 : 1.0;
    const riptideMult = this.isPointInCurrent(p.x, p.y) && this.hasUpgrade('riptide_dancer') ? 1.25 : 1.0;

    const maxSpeed = 245 * p.stats.speedMult * surgeMult * sugarMult * feastMult * riptideMult * this.modifierSpeedMult;
    const accel = 980 * p.stats.accelMult;

    if (input.dashPressed && p.dashCooldown <= 0) {
      const dashAngle = Math.hypot(input.dx, input.dy) > 0.15 ? Math.atan2(input.dy, input.dx) : p.angle;
      const dashSpeed = 540 * p.stats.dashPowerMult;
      p.vx = Math.cos(dashAngle) * dashSpeed;
      p.vy = Math.sin(dashAngle) * dashSpeed;
      p.angle = dashAngle;
      p.dashActiveTimer = 0.24;
      p.dashCooldown = p.dashCooldownMax * p.stats.dashCooldownMult;
      this.callbacks.onDash();
      this.spawnRing(p.x, p.y, p.radius * 1.4, '#a5f3fc');

      if (this.world.isTutorial && this.tutorialStep === 'dash') {
        this.tutorialDashed = true;
        this.tutorialStep = 'gate';
      }

      if (this.hasUpgrade('decoy_bubble')) {
        this.decoys.push({
          x: p.x,
          y: p.y,
          vx: -Math.cos(dashAngle) * 35,
          vy: -Math.sin(dashAngle) * 35,
          life: 3.0,
          radius: p.radius * 0.9
        });
      }

      if (this.hasUpgrade('puffer_counter') || this.hasUpgrade('mut_electric_scales')) {
        const stun = this.hasUpgrade('mut_electric_scales');
        const range = stun ? 140 : 120;
        this.spawnRing(p.x, p.y, range, stun ? '#fde047' : '#fbcfe8');
        for (const ent of this.world.entities) {
          if (ent.category === 'predator' && dist(p.x, p.y, ent.x, ent.y) <= range) {
            const pushAngle = Math.atan2(ent.y - p.y, ent.x - p.x);
            ent.vx += Math.cos(pushAngle) * 260;
            ent.vy += Math.sin(pushAngle) * 260;
            if (stun) ent.stunTimer = Math.max(ent.stunTimer, 1.6);
          }
        }
      }
    }

    if (Math.hypot(input.dx, input.dy) > 0.05) {
      p.vx += input.dx * accel * dt;
      p.vy += input.dy * accel * dt;
      const targetAngle = Math.atan2(input.dy, input.dx);
      p.angle = angleLerp(p.angle, targetAngle, Math.min(1, 12 * p.stats.turnMult * dt));
    }

    // Water drag
    const drag = Math.exp((p.dashActiveTimer > 0 ? -2.2 : -4.6) * dt);
    p.vx *= drag;
    p.vy *= drag;

    const speed = Math.hypot(p.vx, p.vy);
    if (p.dashActiveTimer <= 0 && speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // World bounds
    p.x = clamp(p.x, p.radius + 16, this.world.width - p.radius - 16);
    p.y = clamp(p.y, p.radius + 16, this.world.height - p.radius - 16);

    // Obstacle collision
    for (const obs of this.world.obstacles) {
      const dx = p.x - obs.x;
      const dy = p.y - obs.y;
      const d = Math.hypot(dx, dy);
      const minD = p.radius * p.stats.hitboxMult + obs.radius;
      if (d < minD && d > 0.001) {
        const push = minD - d;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }

    p.animPhase += dt * (4 + speed * 0.035);

    if (this.world.isTutorial && this.tutorialStep === 'move') {
      this.tutorialMovedDist += dist(prevX, prevY, p.x, p.y);
      if (this.tutorialMovedDist >= 180) {
        this.tutorialStep = this.tutorialEaten >= 4 ? 'dash' : 'eat';
      }
    }

    // Swim trail particles
    this.trailTimer -= dt;
    if (this.trailTimer <= 0 && speed > 45) {
      this.trailTimer = p.dashActiveTimer > 0 ? 0.03 : 0.11;
      this.particles.push({
        x: p.x - Math.cos(p.angle) * p.radius * 0.9,
        y: p.y - Math.sin(p.angle) * p.radius * 0.9,
        vx: (this.rng.next() - 0.5) * 18,
        vy: -14 - this.rng.next() * 14,
        radius: p.dashActiveTimer > 0 ? 4.5 : 3,
        life: 0.45,
        maxLife: 0.45,
        color: '#bae6fd',
        kind: 'trail'
      });
    }
  }

  private isPointInCurrent(x: number, y: number): boolean {
    for (const c of this.world.currents) {
      const res = pointToSegmentDist(x, y, c.x1, c.y1, c.x2, c.y2);
      if (res.distance <= c.width * 0.5) return true;
    }
    return false;
  }

  private updateKelpAndCurrents(dt: number): void {
    const p = this.player;
    let inKelp = false;

    for (const kp of this.world.kelpPatches) {
      if (dist(p.x, p.y, kp.x, kp.y) <= kp.radius) {
        inKelp = true;
        if (kp.healing && !kp.used && p.hearts < p.maxHearts) {
          kp.used = true;
          p.hearts = Math.min(p.maxHearts, p.hearts + 1);
          this.spawnFloatingText(p.x, p.y - 24, '+1 Kalp!', '#86efac');
          this.spawnRing(kp.x, kp.y, kp.radius, '#4ade80');
          this.callbacks.onObjectiveComplete('heal', 0);
        }
      }
    }

    if (p.inKelp && !inKelp && this.hasUpgrade('kelp_ghost')) {
      p.stealthTimer = 2.5;
    }
    p.inKelp = inKelp;
    if (inKelp) {
      this.callbacks.onHint('kelp', 'Yosun yaprakları seni arayan avcılardan gizler!');
    }

    // Apply current forces
    for (const c of this.world.currents) {
      const res = pointToSegmentDist(p.x, p.y, c.x1, c.y1, c.x2, c.y2);
      if (res.distance <= c.width * 0.5) {
        const dirAngle = Math.atan2(c.y2 - c.y1, c.x2 - c.x1);
        const sign = c.reversing && Math.floor(performance.now() / 5000) % 2 === 1 ? -1 : 1;
        p.vx += Math.cos(dirAngle) * c.strength * sign * dt * 2.1;
        p.vy += Math.sin(dirAngle) * c.strength * sign * dt * 2.1;
      }
    }
  }

  private updateCompanion(dt: number): void {
    if (!this.hasUpgrade('pip_wrasse')) return;
    this.wrasseTimer -= dt;
    if (this.wrasseTimer <= 0) {
      this.wrasseTimer = 25;
      this.world.powerOrbs.push({
        uid: allocUid(),
        kind: 'healing_kelp',
        x: clamp(this.player.x + 48, 80, this.world.width - 80),
        y: clamp(this.player.y - 36, 80, this.world.height - 80),
        radius: 15,
        collected: false,
        bobPhase: 0
      });
      this.spawnFloatingText(this.player.x, this.player.y - 30, 'Pip İyileşme Baloncuğu bıraktı!', '#86efac');
    }
  }

  private updatePowerOrbs(dt: number): void {
    const p = this.player;
    for (const orb of this.world.powerOrbs) {
      if (orb.collected) continue;
      orb.bobPhase += dt * 3;
      if (circleIntersect(p.x, p.y, p.radius, orb.x, orb.y, orb.radius)) {
        orb.collected = true;
        this.callbacks.onUpgradeOrb?.();
        if (orb.kind === 'current_surge') {
          p.currentSurgeTimer = 6.0;
          this.spawnFloatingText(orb.x, orb.y, 'Akıntı Dalgası!', '#38bdf8');
        } else if (orb.kind === 'bubble_shield') {
          p.bubbleShieldTimer = 12.0;
          this.spawnFloatingText(orb.x, orb.y, 'Baloncuk Kalkanı!', '#a5f3fc');
        } else if (orb.kind === 'pearl_magnet') {
          p.pearlMagnetTimer = 10.0;
          this.spawnFloatingText(orb.x, orb.y, 'İnci Mıknatısı!', '#fde047');
        } else if (orb.kind === 'healing_kelp') {
          if (p.hearts < p.maxHearts) {
            p.hearts += 1;
            this.spawnFloatingText(orb.x, orb.y, '+1 Kalp!', '#86efac');
          } else {
            this.addShells(5, orb.x, orb.y);
          }
        }
        this.spawnRing(orb.x, orb.y, 40, '#e0f2fe');
      }
    }
  }

  private updateGrotto(): void {
    const g = this.world.grotto;
    if (!g || g.discovered) return;
    if (dist(this.player.x, this.player.y, g.x, g.y) <= g.radius + this.player.radius) {
      g.discovered = true;
      this.addShells(g.shellsGranted, g.x, g.y);
      this.spawnFloatingText(g.x, g.y - 24, `Gizli Mağara! +${g.shellsGranted} Kabuk`, '#fde047');
      this.spawnRing(g.x, g.y, g.radius * 1.5, '#fde047');
      this.callbacks.onObjectiveComplete('grotto_discovered', 0);

      if (this.world.objective?.kind === 'find_grotto' && !this.world.objective.completed) {
        this.world.objective.progress = 1;
        this.world.objective.completed = true;
        this.objectivesCompleted++;
        this.addShells(this.world.objective.rewardShells, g.x, g.y - 20);
        this.callbacks.onObjectiveComplete('find_grotto', this.world.objective.rewardShells);
      }
    }
  }

  private updateEscort(dt: number): void {
    const esc = this.world.escort;
    if (!esc || esc.rescued) return;
    const p = this.player;
    if (!esc.active && dist(p.x, p.y, esc.x, esc.y) <= 95) {
      esc.active = true;
      this.spawnFloatingText(
        esc.x,
        esc.y - 20,
        esc.kind === 'hatchling' ? 'Seni takip ediyor!' : 'Paket alındı!',
        '#a5f3fc'
      );
    }
    if (esc.active) {
      const targetX = p.x - Math.cos(p.angle) * (p.radius + 26);
      const targetY = p.y - Math.sin(p.angle) * (p.radius + 26);
      esc.x += (targetX - esc.x) * Math.min(1, 6 * dt);
      esc.y += (targetY - esc.y) * Math.min(1, 6 * dt);
      esc.angle = Math.atan2(p.y - esc.y, p.x - esc.x);

      if (this.world.exitGate.open && dist(esc.x, esc.y, this.world.exitGate.x, this.world.exitGate.y) <= 80) {
        esc.rescued = true;
        if (this.world.objective && !this.world.objective.completed) {
          this.world.objective.progress = 1;
          this.world.objective.completed = true;
          this.objectivesCompleted++;
          this.addShells(this.world.objective.rewardShells, esc.x, esc.y);
          this.callbacks.onObjectiveComplete(this.world.objective.kind, this.world.objective.rewardShells);
        }
      }
    }
  }

  private updateEntities(dt: number): void {
    const p = this.player;
    const effectiveBiteTier = this.getEffectiveBiteTier();
    const biteDist = (p.radius + 16) * p.stats.biteRangeMult;
    const biteX = p.x + Math.cos(p.angle) * (p.radius * 0.45);
    const biteY = p.y + Math.sin(p.angle) * (p.radius * 0.45);

    const remaining: Entity[] = [];

    for (const ent of this.world.entities) {
      ent.animPhase += dt * 5;
      if (ent.stunTimer > 0) {
        ent.stunTimer = Math.max(0, ent.stunTimer - dt);
        ent.vx *= Math.exp(-5 * dt);
        ent.vy *= Math.exp(-5 * dt);
        ent.x += ent.vx * dt;
        ent.y += ent.vy * dt;
        remaining.push(ent);
        continue;
      }

      const canEat = ent.sizeTier <= effectiveBiteTier;
      const dPlayer = dist(p.x, p.y, ent.x, ent.y);

      // Check feeding
      const dBite = dist(biteX, biteY, ent.x, ent.y);
      const siphonEat = p.dashActiveTimer > 0 && this.hasUpgrade('siphon_dash') && dPlayer <= biteDist + ent.radius + 14;
      if (canEat && (dBite <= biteDist + ent.radius * 0.7 || siphonEat)) {
        this.handleEatEntity(ent);
        if (siphonEat) {
          p.dashCooldown = Math.max(0, p.dashCooldown - p.dashCooldownMax * 0.35);
        }
        continue;
      }

      // AI update
      this.stepEntityAI(ent, dt, canEat);

      // Move & keep in bounds
      ent.x = clamp(ent.x + ent.vx * dt, ent.radius + 12, this.world.width - ent.radius - 12);
      ent.y = clamp(ent.y + ent.vy * dt, ent.radius + 12, this.world.height - ent.radius - 12);

      // Obstacle bounce for entities
      for (const obs of this.world.obstacles) {
        const dx = ent.x - obs.x;
        const dy = ent.y - obs.y;
        const d = Math.hypot(dx, dy);
        const minD = ent.radius + obs.radius;
        if (d < minD && d > 0.001) {
          ent.x += (dx / d) * (minD - d);
          ent.y += (dy / d) * (minD - d);
          ent.patrolAngle += Math.PI * 0.6;
        }
      }

      // Predator collision with player
      if (!canEat && p.invulnTimer <= 0) {
        const hurtRadius = p.radius * p.stats.hitboxMult;
        if (circleIntersect(p.x, p.y, hurtRadius, ent.x, ent.y, ent.radius * 0.85)) {
          this.damagePlayer(ent.x, ent.y);
        }
      }

      remaining.push(ent);
    }

    this.world.entities = remaining;
  }

  private stepEntityAI(ent: Entity, dt: number, canEat: boolean): void {
    const p = this.player;
    // Choose target: decoy bubble takes priority if closer
    let targetX = p.x;
    let targetY = p.y;
    let playerVisible = !p.inKelp && p.stealthTimer <= 0;

    for (const dec of this.decoys) {
      if (dist(ent.x, ent.y, dec.x, dec.y) < 320) {
        targetX = dec.x;
        targetY = dec.y;
        playerVisible = true;
        break;
      }
    }

    const dTarget = dist(ent.x, ent.y, targetX, targetY);
    const detectRange = 260 * p.stats.detectRangeMult;

    if (ent.category === 'prey' || canEat) {
      // Prey / smaller creatures flee when approached if skittish
      if (ent.behavior === 'skittish' && dTarget < 175 && playerVisible) {
        const fleeAngle = Math.atan2(ent.y - targetY, ent.x - targetX);
        ent.vx = Math.cos(fleeAngle) * ent.baseSpeed * 1.35;
        ent.vy = Math.sin(fleeAngle) * ent.baseSpeed * 1.35;
        ent.angle = fleeAngle;
      } else {
        ent.stateTimer -= dt;
        if (ent.stateTimer <= 0) {
          ent.patrolAngle += this.rng.range(-1.2, 1.2);
          ent.stateTimer = this.rng.range(1.2, 3.0);
        }
        ent.vx = Math.cos(ent.patrolAngle) * ent.baseSpeed * 0.65;
        ent.vy = Math.sin(ent.patrolAngle) * ent.baseSpeed * 0.65;
        ent.angle = angleLerp(ent.angle, ent.patrolAngle, 5 * dt);
      }
      return;
    }

    // Predator behaviors
    switch (ent.behavior) {
      case 'patrol_chase': {
        if (ent.aiState === 'patrol') {
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.patrolAngle += this.rng.range(-1.4, 1.4);
            ent.stateTimer = this.rng.range(1.5, 3.2);
          }
          ent.vx = Math.cos(ent.patrolAngle) * ent.baseSpeed * 0.55;
          ent.vy = Math.sin(ent.patrolAngle) * ent.baseSpeed * 0.55;
          ent.angle = angleLerp(ent.angle, ent.patrolAngle, 4 * dt);

          if (playerVisible && dTarget < detectRange) {
            ent.aiState = 'alert';
            ent.stateTimer = 0.55;
            this.callbacks.onTelegraph();
            this.callbacks.onHint('telegraph', 'Avcılar atılmadan önce "!" uyarılarına ve nişan çizgilerine dikkat et!');
          }
        } else if (ent.aiState === 'alert') {
          ent.vx *= 0.85;
          ent.vy *= 0.85;
          ent.angle = Math.atan2(targetY - ent.y, targetX - ent.x);
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.aiState = 'chase';
            ent.stateTimer = 2.4;
          }
        } else if (ent.aiState === 'chase') {
          const chaseAngle = Math.atan2(targetY - ent.y, targetX - ent.x);
          ent.angle = angleLerp(ent.angle, chaseAngle, 5 * dt);
          ent.vx = Math.cos(ent.angle) * ent.baseSpeed * 1.15;
          ent.vy = Math.sin(ent.angle) * ent.baseSpeed * 1.15;
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0 || !playerVisible || dTarget > detectRange * 1.6) {
            ent.aiState = 'patrol';
            ent.stateTimer = 1.6;
          }
        }
        break;
      }

      case 'telegraph_dart': {
        if (ent.aiState === 'patrol') {
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.patrolAngle += this.rng.range(-1.1, 1.1);
            ent.stateTimer = 2.0;
          }
          ent.vx = Math.cos(ent.patrolAngle) * ent.baseSpeed * 0.45;
          ent.vy = Math.sin(ent.patrolAngle) * ent.baseSpeed * 0.45;
          ent.angle = angleLerp(ent.angle, ent.patrolAngle, 4 * dt);
          if (playerVisible && dTarget < detectRange * 1.2) {
            ent.aiState = 'windup';
            ent.stateTimer = 0.85;
            ent.targetAngle = Math.atan2(targetY - ent.y, targetX - ent.x);
            this.callbacks.onTelegraph();
          }
        } else if (ent.aiState === 'windup') {
          ent.vx *= 0.8;
          ent.vy *= 0.8;
          ent.angle = angleLerp(ent.angle, ent.targetAngle, 8 * dt);
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.aiState = 'lunge';
            ent.stateTimer = 0.65;
            ent.vx = Math.cos(ent.targetAngle) * ent.baseSpeed * 2.45;
            ent.vy = Math.sin(ent.targetAngle) * ent.baseSpeed * 2.45;
          }
        } else if (ent.aiState === 'lunge') {
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.aiState = 'recover';
            ent.stateTimer = 1.2;
          }
        } else {
          ent.vx *= 0.9;
          ent.vy *= 0.9;
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.aiState = 'patrol';
            ent.stateTimer = 1.4;
          }
        }
        break;
      }

      case 'ambush_tether': {
        const dHome = dist(ent.x, ent.y, ent.homeX, ent.homeY);
        if (ent.aiState === 'patrol') {
          const orbitAngle = Math.atan2(ent.y - ent.homeY, ent.x - ent.homeX) + dt * 1.1;
          ent.vx = Math.cos(orbitAngle + Math.PI / 2) * 35;
          ent.vy = Math.sin(orbitAngle + Math.PI / 2) * 35;
          ent.angle = Math.atan2(ent.vy, ent.vx);
          if (playerVisible && dTarget < 210) {
            ent.aiState = 'windup';
            ent.stateTimer = 0.65;
            ent.targetAngle = Math.atan2(targetY - ent.y, targetX - ent.x);
            this.callbacks.onTelegraph();
          }
        } else if (ent.aiState === 'windup') {
          ent.vx = 0;
          ent.vy = 0;
          ent.angle = ent.targetAngle;
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0) {
            ent.aiState = 'lunge';
            ent.stateTimer = 0.55;
            ent.vx = Math.cos(ent.targetAngle) * ent.baseSpeed * 2.1;
            ent.vy = Math.sin(ent.targetAngle) * ent.baseSpeed * 2.1;
          }
        } else if (ent.aiState === 'lunge') {
          ent.stateTimer -= dt;
          if (ent.stateTimer <= 0 || dHome > 240) {
            ent.aiState = 'recover';
            ent.stateTimer = 1.1;
          }
        } else {
          const backAngle = Math.atan2(ent.homeY - ent.y, ent.homeX - ent.x);
          ent.vx = Math.cos(backAngle) * ent.baseSpeed * 0.9;
          ent.vy = Math.sin(backAngle) * ent.baseSpeed * 0.9;
          ent.angle = backAngle;
          ent.stateTimer -= dt;
          if (dHome < 25 || ent.stateTimer <= 0) {
            ent.aiState = 'patrol';
          }
        }
        break;
      }

      case 'guard_cache': {
        const orbit = ent.animPhase * 0.28;
        const tx = ent.homeX + Math.cos(orbit) * 75;
        const ty = ent.homeY + Math.sin(orbit) * 75;
        ent.vx = (tx - ent.x) * 1.8;
        ent.vy = (ty - ent.y) * 1.8;
        ent.angle = Math.atan2(ent.vy, ent.vx);
        break;
      }

      case 'lure_drift': {
        ent.stateTimer -= dt;
        if (ent.stateTimer <= 0) {
          ent.patrolAngle += this.rng.range(-1, 1);
          ent.stateTimer = 2.5;
        }
        ent.vx = Math.cos(ent.patrolAngle) * ent.baseSpeed * 0.5;
        ent.vy = Math.sin(ent.patrolAngle) * ent.baseSpeed * 0.5;
        ent.angle = angleLerp(ent.angle, ent.patrolAngle, 3 * dt);
        // Gentle suction lure when close
        if (dTarget < 210 && playerVisible) {
          const pullAngle = Math.atan2(ent.y - p.y, ent.x - p.x);
          p.vx += Math.cos(pullAngle) * 145 * dt;
          p.vy += Math.sin(pullAngle) * 145 * dt;
        }
        break;
      }

      case 'jelly_pulse':
      default: {
        const pulse = 0.5 + 0.5 * Math.sin(ent.animPhase * 0.65);
        ent.vx = Math.cos(ent.patrolAngle) * ent.baseSpeed * pulse;
        ent.vy = Math.sin(ent.patrolAngle) * ent.baseSpeed * pulse - 8 * Math.sin(ent.animPhase * 0.65);
        ent.angle = -Math.PI / 2;
        break;
      }
    }
  }

  private handleEatEntity(ent: Entity): void {
    const p = this.player;
    const def = CREATURES[ent.defId];

    // Diet diversity tracking (Gourmet Palate + Reef Taster objective)
    if (p.dietSpecies[p.dietSpecies.length - 1] !== ent.defId) {
      p.dietSpecies.push(ent.defId);
      if (p.dietSpecies.length > 3) p.dietSpecies.shift();
      if (
        this.hasUpgrade('gourmet_palate') &&
        p.dietSpecies.length === 3 &&
        new Set(p.dietSpecies).size === 3
      ) {
        p.feastTimer = 8.0;
        this.spawnFloatingText(p.x, p.y - 28, 'Şölen Coşkusu!', '#fbbf24');
        p.dietSpecies = [];
      }
    }

    if (this.world.objective?.kind === 'eat_variety' && !this.world.objective.completed) {
      if (!this.world.objective.speciesSeen.includes(ent.defId)) {
        this.world.objective.speciesSeen.push(ent.defId);
        this.world.objective.progress = this.world.objective.speciesSeen.length;
        if (this.world.objective.progress >= this.world.objective.target) {
          this.world.objective.completed = true;
          this.objectivesCompleted++;
          this.addShells(this.world.objective.rewardShells, p.x, p.y - 26);
          this.callbacks.onObjectiveComplete('eat_variety', this.world.objective.rewardShells);
        }
      }
    }

    // Growth & Size Tier + Feast Combo Streak
    p.chompTimer = 0.22;
    p.comboCount = p.comboTimer > 0 ? Math.min(5, p.comboCount + 1) : 1;
    p.comboTimer = 3.2;
    const comboBonus = p.comboCount >= 2 ? 1 + (p.comboCount - 1) * 0.1 : 1.0;
    if (p.comboCount >= 3) {
      this.spawnFloatingText(p.x, p.y - 44, `Kombo x${p.comboCount}!`, '#7dd3fc');
    }

    const feastBonus = p.feastTimer > 0 ? 1.35 : 1.0;
    const gain = ent.growthValue * p.stats.growthMult * feastBonus * comboBonus;
    p.growth += gain;
    this.zoneGrowth += gain;
    p.starveTimer = 0;

    if (ent.isMorsel && this.world.guardian && this.world.guardian.aiState !== 'calmed') {
      this.world.guardian.harmony = Math.min(100, this.world.guardian.harmony + 10);
      this.spawnFloatingText(ent.x, ent.y - 20, 'Uyum +%10!', '#fef08a');
    }

    if (p.growth >= p.growthToNext) {
      p.growth -= p.growthToNext;
      p.sizeTier = Math.min(4.0, Number((p.sizeTier + 0.35).toFixed(2)));
      p.growthToNext = Math.round(p.growthToNext * 1.28);
      p.radius = Math.min(38, 22 + (p.sizeTier - 1) * 7.5);
      this.spawnRing(p.x, p.y, p.radius * 2.2, '#fde047');
      this.spawnFloatingText(p.x, p.y - 32, `Boyut Arttı! Kademe ${p.sizeTier.toFixed(1)}`, '#fde047');
    }

    // Upgrade hooks on eat
    if (this.hasUpgrade('sugar_rush')) p.sugarRushTimer = 1.4;
    if (this.hasUpgrade('mut_tide_glutton')) {
      p.dashCooldown = Math.max(0, p.dashCooldown - p.dashCooldownMax * 0.25);
    }
    if (this.hasUpgrade('nautilus_shell') && !p.shellShieldReady) {
      p.shellShieldKills++;
      if (p.shellShieldKills >= 16) {
        p.shellShieldReady = true;
        p.shellShieldKills = 0;
        this.spawnFloatingText(p.x, p.y - 24, 'Nautilus Kabuğu Hazır!', '#bae6fd');
      }
    }
    if (ent.defId === 'lantern_krill') {
      this.spawnFloatingText(ent.x, ent.y - 16, 'Fener Parıltısı!', '#5eead4');
    }

    // Spawn shell pickups
    if (ent.shellValue > 0) {
      this.shellPickups.push({
        uid: allocUid(),
        x: ent.x,
        y: ent.y,
        vx: (this.rng.next() - 0.5) * 60,
        vy: (this.rng.next() - 0.5) * 60,
        value: ent.shellValue,
        radius: 10,
        life: 14,
        bobPhase: 0
      });
    }

    // Particles
    for (let i = 0; i < 6; i++) {
      const a = this.rng.range(0, Math.PI * 2);
      const sp = this.rng.range(30, 90);
      this.particles.push({
        x: ent.x,
        y: ent.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        radius: 3.5,
        life: 0.4,
        maxLife: 0.4,
        color: def?.primaryColor ?? '#fef08a',
        kind: 'sparkle'
      });
    }

    this.zonePreyEaten++;
    this.totalPreyInRun++;
    if (this.world.isTutorial && (this.tutorialStep === 'eat' || this.tutorialStep === 'move')) {
      this.tutorialEaten++;
      if (this.tutorialStep === 'eat' && this.tutorialEaten >= 4) {
        this.tutorialStep = 'dash';
      }
    }

    this.callbacks.onEat(ent.defId, p.dietSpecies.length);
  }

  private damagePlayer(srcX: number, srcY: number): void {
    const p = this.player;
    const pushAngle = Math.atan2(p.y - srcY, p.x - srcX);
    p.vx = Math.cos(pushAngle) * 340;
    p.vy = Math.sin(pushAngle) * 340;

    if (p.bubbleShieldTimer > 0) {
      p.bubbleShieldTimer = 0;
      p.invulnTimer = 1.2;
      this.callbacks.onShellBlock();
      this.spawnRing(p.x, p.y, 48, '#a5f3fc');
      this.spawnFloatingText(p.x, p.y - 24, 'Baloncuk Korudu!', '#a5f3fc');
      return;
    }

    if (p.shellShieldReady) {
      p.shellShieldReady = false;
      p.shellShieldKills = 0;
      p.invulnTimer = 1.3;
      this.callbacks.onShellBlock();
      this.spawnRing(p.x, p.y, 50, '#bae6fd');
      this.spawnFloatingText(p.x, p.y - 24, 'Kabuk Emdi!', '#bae6fd');
      return;
    }

    p.hearts = Math.max(0, p.hearts - 1);
    p.invulnTimer = 1.5;
    this.zoneDamageTaken++;
    if (this.world.objective?.kind === 'no_damage') {
      this.world.objective.failed = true;
      this.world.objective.progress = 0;
    }

    this.callbacks.onDamage();
    this.callbacks.onScreenShake(10);
    this.spawnFloatingText(p.x, p.y - 24, '-1 Kalp', '#fb7185');

    if (p.hearts <= 0) {
      this.callbacks.onPlayerDefeated();
    }
  }

  private updateGuardian(dt: number): void {
    const g = this.world.guardian;
    if (!g) return;
    if (g.aiState === 'calmed') {
      if (this.world.isBossZone && !this.zoneClearedTriggered) {
        g.calmedTimer += dt;
        if (g.calmedTimer >= 1.5) {
          this.zoneClearedTriggered = true;
          this.callbacks.onZoneCleared();
        }
      }
      return;
    }

    g.animPhase += dt * 4;
    const p = this.player;

    // Respawn Harmony Pearls so player can never get soft-locked below 100%
    const activePearls = g.pearls.filter((pr) => !pr.collected).length;
    if (activePearls < 3) {
      g.pearlRespawnTimer -= dt;
      if (g.pearlRespawnTimer <= 0) {
        g.pearlRespawnTimer = 6.5;
        const collectedPearl = g.pearls.find((pr) => pr.collected);
        if (collectedPearl) {
          collectedPearl.collected = false;
          this.spawnRing(collectedPearl.x, collectedPearl.y, 40, '#fef08a');
        }
      }
    }

    // Collect orbiting Guardian Pearls
    for (const pearl of g.pearls) {
      if (pearl.collected) continue;
      pearl.phase += dt * 3;
      if (circleIntersect(p.x, p.y, p.radius + 6, pearl.x, pearl.y, 16)) {
        pearl.collected = true;
        g.harmony = Math.min(100, g.harmony + 20);
        this.spawnRing(pearl.x, pearl.y, 45, '#fef08a');
        this.spawnFloatingText(pearl.x, pearl.y - 16, 'Uyum +%20!', '#fef08a');
        this.callbacks.onShell(3);
      }
    }

    if (g.harmony >= 100) {
      g.aiState = 'calmed';
      this.world.exitGate.open = true;
      this.spawnRing(g.x, g.y, 140, '#86efac');
      this.spawnFloatingText(g.x, g.y - 40, `${g.name} Sakinleşti!`, '#86efac');
      return;
    }

    let targetX = p.x;
    let targetY = p.y;
    for (const dec of this.decoys) {
      targetX = dec.x;
      targetY = dec.y;
      break;
    }

    if (g.aiState === 'stunned') {
      g.vx *= Math.exp(-5 * dt);
      g.vy *= Math.exp(-5 * dt);
      g.stateTimer -= dt;
      if (g.stateTimer <= 0) {
        g.aiState = 'patrol';
        g.stateTimer = 2.0;
      }
    } else if (g.aiState === 'patrol') {
      const orbitAngle = Math.atan2(targetY - g.y, targetX - g.x);
      g.angle = angleLerp(g.angle, orbitAngle, 2.5 * dt);
      g.vx = Math.cos(g.angle) * 95;
      g.vy = Math.sin(g.angle) * 95;
      g.stateTimer -= dt;
      if (g.stateTimer <= 0) {
        g.aiState = 'windup';
        g.stateTimer = 1.05;
        g.targetX = targetX;
        g.targetY = targetY;
        this.callbacks.onTelegraph();
        this.callbacks.onHint('guardian', 'Sersemletmek için hücumunu parlayan bir Mercan Sütununa çek!');
      }
    } else if (g.aiState === 'windup') {
      g.vx *= 0.85;
      g.vy *= 0.85;
      const aimAngle = Math.atan2(g.targetY - g.y, g.targetX - g.x);
      g.angle = angleLerp(g.angle, aimAngle, 8 * dt);
      g.stateTimer -= dt;
      if (g.stateTimer <= 0) {
        g.aiState = 'charge';
        g.stateTimer = 0.95;
        g.vx = Math.cos(g.angle) * (g.defId === 'king_pelagia' ? 430 : 390);
        g.vy = Math.sin(g.angle) * (g.defId === 'king_pelagia' ? 430 : 390);
      }
    } else if (g.aiState === 'charge') {
      g.stateTimer -= dt;
      // Check collision with Coral Pillars / Barrels -> Stun + Harmony!
      for (const obs of this.world.obstacles) {
        if (circleIntersect(g.x, g.y, g.radius, obs.x, obs.y, obs.radius)) {
          g.aiState = 'stunned';
          g.stateTimer = 3.5;
          g.vx = -g.vx * 0.25;
          g.vy = -g.vy * 0.25;
          obs.hitFlash = 0.8;
          g.harmony = Math.min(100, g.harmony + 35);
          this.callbacks.onGuardianStun();
          this.callbacks.onScreenShake(12);
          this.spawnRing(obs.x, obs.y, 110, '#fbbf24');
          this.spawnFloatingText(g.x, g.y - 36, 'Sersemledi! Uyum +%35', '#fbbf24');
          this.callbacks.onObjectiveComplete('guardian_stun', 0);

          // Spill edible morsels
          for (let i = 0; i < 4; i++) {
            const a = this.rng.range(0, Math.PI * 2);
            const morsel = spawnCreatureEntity(
              'puffberry',
              g.x + Math.cos(a) * 70,
              g.y + Math.sin(a) * 70,
              this.rng
            );
            morsel.isMorsel = true;
            this.world.entities.push(morsel);
          }
          break;
        }
      }
      if (g.stateTimer <= 0 && g.aiState === 'charge') {
        g.aiState = 'patrol';
        g.stateTimer = 1.8;
      }
    }

    g.x = clamp(g.x + g.vx * dt, g.radius + 30, this.world.width - g.radius - 30);
    g.y = clamp(g.y + g.vy * dt, g.radius + 30, this.world.height - g.radius - 30);

    if (
      g.aiState !== 'stunned' &&
      p.invulnTimer <= 0 &&
      circleIntersect(p.x, p.y, p.radius * p.stats.hitboxMult, g.x, g.y, g.radius * 0.85)
    ) {
      this.damagePlayer(g.x, g.y);
    }
  }

  private updateSeaHawks(dt: number): void {
    if (this.world.seaHawkTimer > 900) return;
    this.world.seaHawkTimer -= dt;
    if (this.world.seaHawkTimer <= 0) {
      this.world.seaHawkTimer = this.rng.range(3.2, 5.5);
      this.world.seaHawks.push({
        x: clamp(this.player.x + this.rng.range(-180, 180), 120, this.world.width - 120),
        y: clamp(this.player.y + this.rng.range(-140, 140), 120, this.world.height - 120),
        maxRadius: 72,
        timer: 1.5,
        duration: 1.5,
        splashTimer: 0.35,
        triggered: false
      });
      this.callbacks.onTelegraph();
    }

    const active: SeaHawkHazard[] = [];
    for (const sh of this.world.seaHawks) {
      if (!sh.triggered) {
        sh.timer -= dt;
        if (sh.timer <= 0) {
          sh.triggered = true;
          this.spawnRing(sh.x, sh.y, sh.maxRadius, '#e0f2fe');
          if (
            this.player.invulnTimer <= 0 &&
            dist(this.player.x, this.player.y, sh.x, sh.y) <= sh.maxRadius * 0.85
          ) {
            this.damagePlayer(sh.x, sh.y);
          }
        }
        active.push(sh);
      } else {
        sh.splashTimer -= dt;
        if (sh.splashTimer > 0) active.push(sh);
      }
    }
    this.world.seaHawks = active;
  }

  private updateShellPickups(dt: number): void {
    const p = this.player;
    const magnetRange = p.pearlMagnetTimer > 0 ? 240 : p.radius + 45;
    const nextPickups: ShellPickup[] = [];

    for (const sp of this.shellPickups) {
      sp.life -= dt;
      if (sp.life <= 0) continue;
      sp.bobPhase += dt * 4;
      sp.vx *= Math.exp(-4 * dt);
      sp.vy *= Math.exp(-4 * dt);

      const d = dist(p.x, p.y, sp.x, sp.y);
      if (d <= magnetRange) {
        const a = Math.atan2(p.y - sp.y, p.x - sp.x);
        sp.vx += Math.cos(a) * 620 * dt;
        sp.vy += Math.sin(a) * 620 * dt;
      }

      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      if (circleIntersect(p.x, p.y, p.radius + 6, sp.x, sp.y, sp.radius)) {
        this.addShells(sp.value, sp.x, sp.y);
        continue;
      }
      nextPickups.push(sp);
    }

    this.shellPickups = nextPickups;
  }

  private addShells(rawAmount: number, x: number, y: number): void {
    const amount = Math.max(1, Math.round(rawAmount * this.player.stats.shellMult * this.modifierShellMult));
    this.zoneShellsEarned += amount;
    this.totalShellsInRun += amount;
    this.callbacks.onShell(amount);
    this.spawnFloatingText(x, y - 10, `+${amount} Kabuk`, '#fef08a');

    if (this.hasUpgrade('pearl_harvester')) {
      this.pearlHeartCounter += amount;
      if (this.pearlHeartCounter >= 25) {
        this.pearlHeartCounter -= 25;
        if (this.player.hearts < this.player.maxHearts) {
          this.player.hearts += 1;
          this.spawnFloatingText(this.player.x, this.player.y - 26, '+1 Kalp!', '#86efac');
        }
      }
    }
  }

  private updateDecoys(dt: number): void {
    const next: DecoyBubble[] = [];
    for (const d of this.decoys) {
      d.life -= dt;
      if (d.life <= 0) continue;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      next.push(d);
    }
    this.decoys = next;
  }

  private updateParticles(dt: number): void {
    const nextP: Particle[] = [];
    for (const pt of this.particles) {
      pt.life -= dt;
      if (pt.life <= 0) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      nextP.push(pt);
    }
    this.particles = nextP;

    const nextF: FloatingText[] = [];
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      if (ft.life <= 0) continue;
      ft.y += ft.vy * dt;
      nextF.push(ft);
    }
    this.floatingTexts = nextF;
  }

  private checkGateAndTutorial(dt: number): void {
    const gate = this.world.exitGate;
    gate.pulsePhase += dt * 3;

    if (this.world.isTutorial) {
      if (this.tutorialStep === 'gate' && !gate.open) {
        gate.open = true;
        this.spawnRing(gate.x, gate.y, 90, '#4ade80');
      }
    } else if (!this.world.isGuardianZone && !this.world.isBossZone) {
      if (!gate.open && this.zoneGrowth >= this.world.growthGoal) {
        gate.open = true;
        this.spawnRing(gate.x, gate.y, 110, '#4ade80');
        this.spawnFloatingText(this.player.x, this.player.y - 28, 'Çıkış Akıntısı Açıldı!', '#86efac');
      }
    }

    if (gate.open && !this.zoneClearedTriggered && dist(this.player.x, this.player.y, gate.x, gate.y) <= gate.radius + this.player.radius * 0.6) {
      this.zoneClearedTriggered = true;
      if (this.world.objective?.kind === 'no_damage' && !this.world.objective.failed && !this.world.objective.completed) {
        this.world.objective.completed = true;
        this.objectivesCompleted++;
        this.addShells(this.world.objective.rewardShells, gate.x, gate.y);
        this.callbacks.onObjectiveComplete('no_damage', this.world.objective.rewardShells);
      }
      this.callbacks.onZoneCleared();
    }
  }

  private maintainPreyPopulation(dt: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnTimer = 2.4;

    const preyCount = this.world.entities.filter((e) => e.category === 'prey').length;
    const minPrey = this.world.isTutorial ? 6 : 14;
    if (preyCount < minPrey) {
      const ediblePool = Object.values(CREATURES).filter(
        (c) =>
          c.category === 'prey' &&
          c.regions.includes(this.world.regionId) &&
          c.sizeTier <= this.getEffectiveBiteTier() + 0.1
      );
      const chosen = this.world.isTutorial
        ? (this.rng.chance(0.5) ? CREATURES.plankton_puff : CREATURES.puffberry)
        : ediblePool.length > 0
          ? this.rng.pick(ediblePool)
          : CREATURES.plankton_puff;
      const x = this.rng.range(160, this.world.width - 160);
      const y = this.rng.range(120, this.world.height - 120);
      if (dist(x, y, this.player.x, this.player.y) > 220) {
        this.world.entities.push(spawnCreatureEntity(chosen.id, x, y, this.rng));
      }
    }
  }

  private spawnRing(x: number, y: number, radius: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      life: 0.42,
      maxLife: 0.42,
      color,
      kind: 'ring'
    });
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -28,
      text,
      color,
      life: 1.15,
      maxLife: 1.15
    });
  }
}

// Optional callback extension for power orbs
declare module './Simulation' {
  interface SimCallbacks {
    onUpgradeOrb?: () => void;
  }
}
