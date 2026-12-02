import { describe, expect, it, vi } from 'vitest';
import { generateRouteFork } from '../data/regions';
import { applyUpgradeToPlayer, createInitialPlayer, Simulation, type SimCallbacks } from '../engine/Simulation';
import { generateZoneWorld, spawnCreatureEntity } from '../engine/WorldGenerator';
import { getDailySeed, getWeeklySeed, SeededRNG } from '../utils/prng';

function makeCallbacks(overrides: Partial<SimCallbacks> = {}): SimCallbacks {
  return {
    onEat: vi.fn(),
    onShell: vi.fn(),
    onDash: vi.fn(),
    onDamage: vi.fn(),
    onShellBlock: vi.fn(),
    onTelegraph: vi.fn(),
    onGuardianStun: vi.fn(),
    onObjectiveComplete: vi.fn(),
    onHint: vi.fn(),
    onZoneCleared: vi.fn(),
    onPlayerDefeated: vi.fn(),
    onScreenShake: vi.fn(),
    ...overrides
  };
}

describe('Seeded PRNG & Daily/Weekly seeds', () => {
  it('produces deterministic sequences for the same seed', () => {
    const a = new SeededRNG(12345);
    const b = new SeededRNG(12345);
    expect([a.next(), a.next(), a.int(1, 100)]).toEqual([b.next(), b.next(), b.int(1, 100)]);
  });

  it('produces consistent daily and weekly seeds for a given date', () => {
    const d1 = getDailySeed(new Date('2026-12-02T10:00:00Z'));
    const d2 = getDailySeed(new Date('2026-12-02T23:00:00Z'));
    expect(d1.seed).toBe(d2.seed);
    expect(d1.key).toBe('daily-2026-12-02');

    const w1 = getWeeklySeed(new Date('2026-12-02T10:00:00Z'));
    const w2 = getWeeklySeed(new Date('2026-12-04T10:00:00Z'));
    expect(w1.seed).toBe(w2.seed);
  });
});

describe('Simulation feeding, damage, upgrades & guardian mechanics', () => {
  it('eats smaller prey and grows size tier', () => {
    const rng = new SeededRNG(42);
    const player = createInitialPlayer('pip', 0, null);
    const world = generateZoneWorld({
      regionId: 'kelp_garden',
      zoneIndex: 1,
      totalZones: 4,
      difficulty: 'living',
      hazardMult: 1,
      predatorSpeedMult: 1,
      routeOption: null,
      hasSanctuaryUpgrade: false,
      playerSizeTier: 1,
      rng
    });
    world.entities = [spawnCreatureEntity('plankton_puff', world.playerStartX + 18, world.playerStartY, rng)];
    const cb = makeCallbacks();
    const sim = new Simulation(player, world, 'living', rng, cb);

    sim.update(0.016, { dx: 1, dy: 0, dashPressed: false });
    expect(cb.onEat).toHaveBeenCalledWith('plankton_puff', 1);
    expect(sim.totalPreyInRun).toBe(1);
    expect(sim.player.growth).toBeGreaterThan(0);
  });

  it('absorbs first hit with Nautilus Shell and grants invulnerability', () => {
    const rng = new SeededRNG(99);
    const player = createInitialPlayer('pip', 0, null);
    applyUpgradeToPlayer(player, 'nautilus_shell');
    const world = generateZoneWorld({
      regionId: 'kelp_garden',
      zoneIndex: 1,
      totalZones: 4,
      difficulty: 'living',
      hazardMult: 1,
      predatorSpeedMult: 1,
      routeOption: null,
      hasSanctuaryUpgrade: false,
      playerSizeTier: 1,
      rng
    });
    const pred = spawnCreatureEntity('snapper_perch', world.playerStartX + 5, world.playerStartY, rng);
    world.entities = [pred];

    const cb = makeCallbacks();
    const sim = new Simulation(player, world, 'living', rng, cb);
    sim.player.invulnTimer = 0;

    sim.update(0.016, { dx: 0, dy: 0, dashPressed: false });
    expect(cb.onShellBlock).toHaveBeenCalledTimes(1);
    expect(cb.onDamage).not.toHaveBeenCalled();
    expect(sim.player.shellShieldReady).toBe(false);
    expect(sim.player.hearts).toBe(4);
    expect(sim.player.invulnTimer).toBeGreaterThan(0.5);
  });

  it('applies mutation trade-offs and Decoy Bubble on dash', () => {
    const rng = new SeededRNG(77);
    const player = createInitialPlayer('pip', 0, null);
    applyUpgradeToPlayer(player, 'mut_glass_minnow');
    applyUpgradeToPlayer(player, 'mut_titan_jaw');
    applyUpgradeToPlayer(player, 'decoy_bubble');

    expect(player.maxHearts).toBe(3);
    expect(player.stats.hitboxMult).toBeLessThan(0.85);
    expect(player.stats.biteTierBonus).toBeCloseTo(0.45);

    const world = generateZoneWorld({
      regionId: 'tide_pool',
      zoneIndex: 1,
      totalZones: 4,
      difficulty: 'living',
      hazardMult: 1,
      predatorSpeedMult: 1,
      routeOption: null,
      hasSanctuaryUpgrade: false,
      playerSizeTier: 1,
      rng
    });
    const cb = makeCallbacks();
    const sim = new Simulation(player, world, 'living', rng, cb);
    sim.update(0.016, { dx: 1, dy: 0, dashPressed: true });

    expect(cb.onDash).toHaveBeenCalledTimes(1);
    expect(sim.decoys.length).toBe(1);
  });

  it('generates calm and wild route forks and supports guardian pillar stuns', () => {
    const rng = new SeededRNG(101);
    const [calm, wild] = generateRouteFork(2, 4, 'kelp_garden', rng, ['kelp_garden']);
    expect(calm.id).toBe('calm');
    expect(wild.id).toBe('wild');
    expect(wild.shellBonusMult).toBeGreaterThan(calm.shellBonusMult);

    const player = createInitialPlayer('pip', 0, null);
    const bossWorld = generateZoneWorld({
      regionId: 'stormy_water',
      zoneIndex: 4,
      totalZones: 4,
      difficulty: 'living',
      hazardMult: 1,
      predatorSpeedMult: 1,
      routeOption: null,
      hasSanctuaryUpgrade: false,
      playerSizeTier: 2,
      rng
    });
    expect(bossWorld.guardian).not.toBeNull();
    expect(bossWorld.obstacles.length).toBe(4);

    const cb = makeCallbacks();
    const sim = new Simulation(player, bossWorld, 'living', rng, cb);
    const g = bossWorld.guardian!;
    const pillar = bossWorld.obstacles[0];
    g.aiState = 'charge';
    g.stateTimer = 0.8;
    g.x = pillar.x;
    g.y = pillar.y;

    sim.update(0.016, { dx: 0, dy: 0, dashPressed: false });
    expect(g.aiState).toBe('stunned');
    expect(g.harmony).toBe(35);
    expect(cb.onGuardianStun).toHaveBeenCalledTimes(1);
  });
});
