import { PALETTES } from '../data/meta';
import { REGIONS } from '../data/regions';
import type {
  Entity,
  FishId,
  HatId,
  Obstacle,
  PatternId,
  PlayerState,
  RegionId,
  SaveData,
  SettingsData
} from '../types/game';
import { clamp, dist } from '../utils/math';
import type { Simulation } from './Simulation';

interface ReefSwimmer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  fishId: FishId;
  palette: string;
  phase: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;

  private camX = 0;
  private camY = 0;
  private camZoom = 1;
  private shakeMag = 0;
  private time = 0;

  private reefSwimmers: ReefSwimmer[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = context;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize(): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  addShake(amount: number, settings: SettingsData): void {
    this.shakeMag = Math.min(18, this.shakeMag + amount * settings.screenShake);
  }

  getPlayerScreenPos(player: PlayerState): { x: number; y: number } {
    return {
      x: (player.x - this.camX) * this.camZoom + this.width / 2,
      y: (player.y - this.camY) * this.camZoom + this.height / 2
    };
  }

  renderHomeReef(dt: number, save: SaveData): void {
    this.time += dt;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const reg = REGIONS.kelp_garden;
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#1e7f96');
    grad.addColorStop(0.55, '#124e66');
    grad.addColorStop(1, '#082636');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Distant parallax coral ridges
    this.drawParallaxBackdrop('kelp_garden', 0, save.settings.reducedFx);

    // Caustics
    if (!save.settings.reducedFx) {
      this.drawCaustics(0.11, 0);
      this.drawAmbientMotes(18, 0);
    }

    // Layered reef floor
    ctx.fillStyle = '#0f3f52';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width + 80; x += 60) {
      const y = this.height - 92 + Math.sin(x * 0.008 + 1.2) * 24;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#185468';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width + 80; x += 60) {
      const y = this.height - 54 + Math.cos(x * 0.011 + 0.5) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Decorative coral tufts & swaying kelp
    for (let i = 0; i < 9; i++) {
      const kx = (i + 0.5) * (this.width / 9);
      const ky = this.height - 58;
      this.drawKelpFrond(kx, ky, 98 + (i % 3) * 32, reg.kelpColor, i * 0.8);
      if (i % 2 === 0) {
        this.drawCoralTuft(kx + 28, ky + 16, 16, i % 4 === 0 ? '#fb7185' : '#fbbf24');
      }
    }

    // Visual Reef Upgrades in Lantern Cove
    if (save.unlockedReefUpgrades.includes('shell_garden')) {
      for (let i = 0; i < 5; i++) {
        const sx = this.width * (0.14 + i * 0.18);
        const sy = this.height - 46 + (i % 2) * 12;
        this.drawScallopShell(sx, sy, 11);
      }
    }
    if (save.unlockedReefUpgrades.includes('reef_shrine')) {
      const lx = this.width * 0.84;
      const ly = this.height - 130;
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 68 + Math.sin(this.time * 2) * 6);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx - 10, ly - 14, 20, 26, 6);
      ctx.fill();
      ctx.stroke();
    }

    // Populate swimmers matching unlocked fish
    if (this.reefSwimmers.length !== save.unlockedFish.length) {
      this.reefSwimmers = save.unlockedFish.map((fid, idx) => ({
        x: this.width * (0.22 + idx * 0.19),
        y: this.height * (0.34 + (idx % 2) * 0.22),
        vx: (idx % 2 === 0 ? 1 : -1) * 58,
        vy: 12,
        angle: idx % 2 === 0 ? 0 : Math.PI,
        fishId: fid,
        palette: fid === save.equipped.fish ? save.equipped.palette : 'sunbeam',
        phase: idx * 1.4
      }));
    }

    for (const sw of this.reefSwimmers) {
      sw.phase += dt * 4.5;
      sw.x += sw.vx * dt;
      sw.y += Math.sin(this.time * 1.5 + sw.phase) * 18 * dt;
      if (sw.x < 90) {
        sw.x = 90;
        sw.vx = Math.abs(sw.vx);
      } else if (sw.x > this.width - 90) {
        sw.x = this.width - 90;
        sw.vx = -Math.abs(sw.vx);
      }
      sw.angle = sw.vx >= 0 ? 0 : Math.PI;
      const isEquipped = sw.fishId === save.equipped.fish;
      this.drawFishSprite(
        sw.x,
        sw.y,
        isEquipped ? 29 : 22,
        sw.angle,
        sw.phase,
        sw.fishId,
        isEquipped ? save.equipped.palette : sw.palette,
        isEquipped ? save.equipped.pattern : 'solid',
        isEquipped ? save.equipped.hat : 'none',
        false,
        0
      );
    }

    ctx.restore();
  }

  renderWorld(dt: number, sim: Simulation, save: SaveData, extraDarkness = 0): void {
    this.time += dt;
    const settings = save.settings;
    const world = sim.world;
    const p = sim.player;

    // Camera follow + zoom
    const targetZoom = clamp(1.06 - (p.sizeTier - 1) * 0.08, 0.78, 1.06);
    this.camZoom += (targetZoom - this.camZoom) * Math.min(1, 4 * dt);

    const lookAheadX = Math.cos(p.angle) * 45;
    const lookAheadY = Math.sin(p.angle) * 45;
    const targetCamX = clamp(p.x + lookAheadX, this.width / (2 * this.camZoom), world.width - this.width / (2 * this.camZoom));
    const targetCamY = clamp(p.y + lookAheadY, this.height / (2 * this.camZoom), world.height - this.height / (2 * this.camZoom));

    this.camX += (targetCamX - this.camX) * Math.min(1, 7 * dt);
    this.camY += (targetCamY - this.camY) * Math.min(1, 7 * dt);

    if (this.shakeMag > 0.1) {
      this.shakeMag *= Math.exp(-10 * dt);
    } else {
      this.shakeMag = 0;
    }

    const shakeX = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.shakeMag > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

    const ctx = this.ctx;
    const reg = REGIONS[world.regionId];

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Ocean Backdrop Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.height);
    bgGrad.addColorStop(0, reg.topColor);
    bgGrad.addColorStop(1, reg.bottomColor);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Parallax Silhouettes, Caustics & Ambient Motes
    this.drawParallaxBackdrop(world.regionId, this.camX, settings.reducedFx);
    if (!settings.reducedFx) {
      if (reg.causticAlpha > 0) this.drawCaustics(reg.causticAlpha, this.camX);
      this.drawAmbientMotes(22, this.camX * 0.4);
    }

    // World space transform
    ctx.save();
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // Soft reef boundary frame
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.roundRect(10, 10, world.width - 20, world.height - 20, 28);
    ctx.stroke();

    // 3. Current Lanes
    for (const c of world.currents) {
      const angle = Math.atan2(c.y2 - c.y1, c.x2 - c.x1);
      const len = dist(c.x1, c.y1, c.x2, c.y2);
      const sign = c.reversing && Math.floor(performance.now() / 5000) % 2 === 1 ? -1 : 1;

      ctx.save();
      ctx.translate(c.x1, c.y1);
      ctx.rotate(angle);
      const laneGrad = ctx.createLinearGradient(0, -c.width / 2, 0, c.width / 2);
      laneGrad.addColorStop(0, 'rgba(125, 211, 252, 0.02)');
      laneGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.16)');
      laneGrad.addColorStop(1, 'rgba(125, 211, 252, 0.02)');
      ctx.fillStyle = laneGrad;
      ctx.beginPath();
      ctx.roundRect(0, -c.width / 2, len, c.width, c.width / 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      const offset = ((this.time * 78 * sign) % 64 + 64) % 64;
      for (let cx = offset; cx < len - 24; cx += 64) {
        ctx.beginPath();
        if (sign > 0) {
          ctx.moveTo(cx - 10, -13);
          ctx.lineTo(cx + 8, 0);
          ctx.lineTo(cx - 10, 13);
        } else {
          ctx.moveTo(cx + 10, -13);
          ctx.lineTo(cx - 8, 0);
          ctx.lineTo(cx + 10, 13);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Secret Grotto
    if (world.grotto) {
      const g = world.grotto;
      ctx.save();
      const gGlow = ctx.createRadialGradient(g.x, g.y, 6, g.x, g.y, g.radius);
      gGlow.addColorStop(0, g.discovered ? 'rgba(253, 224, 71, 0.25)' : 'rgba(196, 181, 253, 0.34)');
      gGlow.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = gGlow;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = g.discovered ? '#fde047' : '#c4b5fd';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.discovered ? 'Grotto Cleared' : 'Secret Grotto', g.x, g.y - g.radius - 10);
      ctx.restore();
    }

    // 5. Ornate Exit Vortex Portal
    this.drawExitPortal(sim);

    // 6. Kelp Patches
    for (const kp of world.kelpPatches) {
      ctx.save();
      ctx.fillStyle = kp.healing && !kp.used ? 'rgba(74, 222, 128, 0.16)' : 'rgba(63, 185, 132, 0.1)';
      ctx.beginPath();
      ctx.arc(kp.x, kp.y, kp.radius, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        this.drawKelpFrond(
          kp.x + i * 14,
          kp.y + kp.radius * 0.55,
          kp.radius * 1.2,
          kp.healing && !kp.used ? '#4ade80' : reg.kelpColor,
          kp.swayOffset + i * 0.55
        );
      }
      if (kp.healing && !kp.used) {
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('+ Heal Kelp', kp.x, kp.y - kp.radius - 8);
      }
      ctx.restore();
    }

    // 7. Organic Obstacles / Coral Pillars
    for (const obs of world.obstacles) {
      this.drawObstacle(obs);
    }

    // 8. Power Orbs & Illustrated Shell Pickups
    for (const orb of world.powerOrbs) {
      if (orb.collected) continue;
      this.drawPowerOrb(orb.x, orb.y + Math.sin(orb.bobPhase) * 5, orb.radius, orb.kind);
    }

    for (const sp of sim.shellPickups) {
      this.drawScallopShell(sp.x, sp.y + Math.sin(sp.bobPhase) * 3, sp.radius + 1);
    }

    // 9. Escort Hatchling / Parcel
    if (world.escort && !world.escort.rescued) {
      const esc = world.escort;
      ctx.save();
      if (esc.kind === 'hatchling') {
        this.drawFishSprite(esc.x, esc.y, 13, esc.angle, this.time * 6, 'pip', 'coral', 'solid', 'none', false, 0);
      } else {
        const g = ctx.createRadialGradient(esc.x - 3, esc.y - 3, 2, esc.x, esc.y, 14);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, '#fef08a');
        g.addColorStop(1, '#f59e0b');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(esc.x, esc.y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (!esc.active) {
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Rescue!', esc.x, esc.y - 20);
      }
      ctx.restore();
    }

    // 10. Decoy Bubbles
    for (const dec of sim.decoys) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, dec.life);
      ctx.fillStyle = 'rgba(165, 243, 252, 0.45)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dec.x, dec.y, dec.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(dec.x - dec.radius * 0.3, dec.y - dec.radius * 0.3, dec.radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 11. Entities (Prey & Predators)
    const effectiveBiteTier = sim.getEffectiveBiteTier();
    for (const ent of world.entities) {
      this.drawEntity(ent, ent.sizeTier <= effectiveBiteTier, settings.highContrastShapes);
    }

    // 12. Guardian / Boss + Pearls
    if (world.guardian && world.guardian.aiState !== 'calmed') {
      this.drawGuardian(world.guardian);
    }

    // 13. Sea-Hawk Dive Shadows
    for (const sh of world.seaHawks) {
      ctx.save();
      if (!sh.triggered) {
        const progress = 1 - sh.timer / sh.duration;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.38)';
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.maxRadius * (0.25 + 0.75 * progress), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.maxRadius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.maxRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 14. Player Bite Arc & Sprite
    this.drawPlayer(sim, save);

    // 15. Particles & Floating Texts
    for (const pt of sim.particles) {
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (1 - alpha * 0.5), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = 'rgba(6, 24, 38, 0.7)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore(); // end world space

    // 16. Bioluminescent Trench Darkness Overlay
    const totalDarkness = clamp(reg.darknessAlpha + extraDarkness, 0, 0.72);
    if (totalDarkness > 0.02) {
      const pScreen = this.getPlayerScreenPos(p);
      const lightRadius = (p.fishId === 'luma' || sim.hasUpgrade('glowfin_buddy') ? 320 : 230) * this.camZoom;
      const darkGrad = ctx.createRadialGradient(pScreen.x, pScreen.y, lightRadius * 0.35, pScreen.x, pScreen.y, lightRadius);
      darkGrad.addColorStop(0, 'rgba(5, 8, 22, 0)');
      darkGrad.addColorStop(1, `rgba(5, 8, 22, ${totalDarkness})`);
      ctx.fillStyle = darkGrad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // 17. Compass Edge Indicators
    if (world.exitGate.open) {
      this.drawCompassArrow(world.exitGate.x, world.exitGate.y, '#4ade80', 'EXIT');
    }
    if (world.grotto && !world.grotto.discovered && sim.hasUpgrade('risk_compass')) {
      this.drawCompassArrow(world.grotto.x, world.grotto.y, '#fde047', 'GROTTO');
    }

    // 18. Ocean Radar Minimap (desktop / non-touch-cramped viewports)
    if (this.width >= 680) {
      this.drawMinimap(sim);
    }

    ctx.restore();
  }

  private drawParallaxBackdrop(regionId: RegionId, camX: number, reducedFx: boolean): void {
    const ctx = this.ctx;
    const reg = REGIONS[regionId];
    ctx.save();
    ctx.fillStyle = reg.silhouetteColor;
    ctx.globalAlpha = 0.48;

    // Distant rolling reef ridge
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    const shift = camX * 0.14;
    for (let x = 0; x <= this.width + 60; x += 60) {
      const wx = x + shift;
      const ridge =
        this.height * 0.78 +
        Math.sin(wx * 0.004) * 38 +
        Math.cos(wx * 0.0095) * 22;
      ctx.lineTo(x, ridge);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Region-specific silhouettes
    if (regionId === 'shipwreck_maze') {
      ctx.globalAlpha = 0.25;
      for (let i = 0; i < 4; i++) {
        const sx = ((i * 380 - camX * 0.2) % (this.width + 260) + (this.width + 260)) % (this.width + 260) - 130;
        ctx.fillRect(sx, this.height * 0.42, 16, this.height * 0.58);
        ctx.fillRect(sx - 24, this.height * 0.52, 64, 12);
      }
    } else if (regionId === 'biolume_trench' && !reducedFx) {
      ctx.globalAlpha = 0.4;
      for (let i = 0; i < 6; i++) {
        const cx = ((i * 250 - camX * 0.18) % (this.width + 160) + (this.width + 160)) % (this.width + 160) - 80;
        const cy = this.height * (0.28 + (i % 3) * 0.2);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(54, 214, 195, 0.16)' : 'rgba(192, 132, 252, 0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + Math.sin(this.time * 1.5 + i) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawCaustics(alpha: number, camX: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#bae6fd';
    for (let i = 0; i < 6; i++) {
      const bx =
        ((i * 290 + this.time * 18 - camX * 0.25) % (this.width + 320) + (this.width + 320)) %
          (this.width + 320) -
        160;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 85, 0);
      ctx.lineTo(bx - 65, this.height);
      ctx.lineTo(bx - 150, this.height);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAmbientMotes(count: number, offsetX: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    for (let i = 0; i < count; i++) {
      const mx = ((i * 173 - offsetX + Math.sin(this.time + i) * 18) % this.width + this.width) % this.width;
      const my = ((i * 97 - this.time * (14 + (i % 4) * 5)) % this.height + this.height) % this.height;
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawObstacle(obs: Obstacle): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(obs.x, obs.y);

    if (obs.kind === 'wreck_beam') {
      ctx.rotate((obs.x % 5) * 0.25 - 0.5);
      ctx.fillStyle = obs.hitFlash > 0 ? '#fef08a' : obs.color;
      ctx.strokeStyle = obs.accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(-obs.radius, -obs.radius * 0.52, obs.radius * 2, obs.radius * 1.04, 10);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-obs.radius * 0.7, 0);
      ctx.lineTo(obs.radius * 0.7, 0);
      ctx.stroke();
    } else {
      // Organic multi-lobe boulder / pillar
      const grad = ctx.createRadialGradient(-obs.radius * 0.3, -obs.radius * 0.3, obs.radius * 0.15, 0, 0, obs.radius);
      grad.addColorStop(0, obs.hitFlash > 0 ? '#fef08a' : obs.accent);
      grad.addColorStop(1, obs.hitFlash > 0 ? '#fbbf24' : obs.color);
      ctx.fillStyle = grad;
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const lobes = 9;
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const wob = 0.88 + 0.14 * Math.sin(i * 2.7 + obs.x * 0.05);
        const rx = Math.cos(a) * obs.radius * wob;
        const ry = Math.sin(a) * obs.radius * wob;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (obs.kind === 'coral_pillar' || obs.kind === 'barrel') {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.35 + pulse * 0.45})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, obs.radius + 6 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, obs.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        this.drawCoralTuft(-obs.radius * 0.3, -obs.radius * 0.35, 11, '#fb7185');
      }
    }

    ctx.restore();
  }

  private drawCoralTuft(x: number, y: number, size: number, color: string): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, size * 0.25);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - size * 0.45, y - size * 0.85);
    ctx.moveTo(x, y);
    ctx.lineTo(x + size * 0.1, y - size);
    ctx.moveTo(x, y);
    ctx.lineTo(x + size * 0.5, y - size * 0.7);
    ctx.stroke();
    ctx.restore();
  }

  private drawExitPortal(sim: Simulation): void {
    const gate = sim.world.exitGate;
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(gate.x, gate.y);

    const pulse = 1 + Math.sin(gate.pulsePhase) * 0.06;
    const r = gate.radius * pulse;

    // Outer progress ring when locked
    if (!gate.open && !sim.world.guardian && !sim.world.isTutorial && sim.world.growthGoal > 0) {
      const pct = clamp(sim.zoneGrowth / sim.world.growthGoal, 0, 1);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
      ctx.stroke();
    }

    // Portal vortex
    const vGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
    if (gate.open) {
      vGrad.addColorStop(0, 'rgba(167, 243, 208, 0.9)');
      vGrad.addColorStop(0.6, 'rgba(45, 212, 191, 0.45)');
      vGrad.addColorStop(1, 'rgba(16, 185, 129, 0.08)');
    } else {
      vGrad.addColorStop(0, 'rgba(148, 163, 184, 0.3)');
      vGrad.addColorStop(1, 'rgba(71, 85, 105, 0.08)');
    }
    ctx.fillStyle = vGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating swirl arcs
    ctx.save();
    ctx.rotate(this.time * (gate.open ? 2.4 : 0.6));
    ctx.strokeStyle = gate.open ? '#4ade80' : '#94a3b8';
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, (i * Math.PI * 2) / 3, (i * Math.PI * 2) / 3 + 1.2);
      ctx.stroke();
    }
    ctx.restore();

    // Twin carved reef pillars flanking gate
    ctx.fillStyle = '#3b5c69';
    ctx.strokeStyle = '#94d2bd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-r - 12, -26, 14, 52, 6);
    ctx.roundRect(r - 2, -26, 14, 52, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(gate.open ? 'EXIT OPEN' : 'LOCKED', 0, r + 20);
    ctx.restore();
  }

  private drawPowerOrb(x: number, y: number, r: number, kind: string): void {
    const ctx = this.ctx;
    const col =
      kind === 'current_surge'
        ? '#38bdf8'
        : kind === 'bubble_shield'
          ? '#a5f3fc'
          : kind === 'pearl_magnet'
            ? '#fde047'
            : '#4ade80';
    ctx.save();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r * 1.4);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  private drawScallopShell(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#fde68a';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.75);
    ctx.arc(0, 0, r, Math.PI * 0.85, Math.PI * 0.15, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.65);
      ctx.lineTo(i * r * 0.48, -r * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawCompassArrow(wx: number, wy: number, color: string, label: string): void {
    const sx = (wx - this.camX) * this.camZoom + this.width / 2;
    const sy = (wy - this.camY) * this.camZoom + this.height / 2;
    if (sx > 40 && sx < this.width - 40 && sy > 40 && sy < this.height - 40) return;

    const angle = Math.atan2(sy - this.height / 2, sx - this.width / 2);
    const pad = 44;
    const ax = clamp(this.width / 2 + Math.cos(angle) * (this.width * 0.42), pad, this.width - pad);
    const ay = clamp(this.height / 2 + Math.sin(angle) * (this.height * 0.38), pad + 40, this.height - pad);

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-angle);
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 22);
    ctx.restore();
  }

  private drawMinimap(sim: Simulation): void {
    const ctx = this.ctx;
    const w = sim.world;
    const r = 50;
    const cx = this.width - r - 18;
    const cy = this.height - r - 18;
    const scaleX = (r * 1.72) / w.width;
    const scaleY = (r * 1.72) / w.height;
    const scale = Math.min(scaleX, scaleY);

    const mapX = (wx: number) => cx + (wx - w.width / 2) * scale;
    const mapY = (wy: number) => cy + (wy - w.height / 2) * scale;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 25, 38, 0.72)';
    ctx.strokeStyle = 'rgba(148, 226, 255, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    // Healing kelp dots
    for (const kp of w.kelpPatches) {
      if (kp.healing && !kp.used) {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(mapX(kp.x), mapY(kp.y), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Secret grotto
    if (w.grotto && (w.grotto.discovered || sim.hasUpgrade('risk_compass'))) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(mapX(w.grotto.x), mapY(w.grotto.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Exit gate
    ctx.fillStyle = w.exitGate.open ? '#4ade80' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(mapX(w.exitGate.x), mapY(w.exitGate.y), 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Guardian
    if (w.guardian && w.guardian.aiState !== 'calmed') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(mapX(w.guardian.x), mapY(w.guardian.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(mapX(sim.player.x), mapY(sim.player.y), 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer(sim: Simulation, save: SaveData): void {
    const p = sim.player;
    const ctx = this.ctx;

    // Subtle feeding arc in front of player
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const arcRange = (p.radius + 16) * p.stats.biteRangeMult;
    ctx.strokeStyle = p.chompTimer > 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, arcRange, -0.7 * p.stats.biteArcMult, 0.7 * p.stats.biteArcMult);
    ctx.stroke();
    ctx.restore();

    // Companion fish (Pip / Glowfin)
    if (sim.hasUpgrade('pip_wrasse') || sim.hasUpgrade('glowfin_buddy')) {
      const cx = p.x - Math.cos(p.angle - 0.7) * (p.radius + 22);
      const cy = p.y - Math.sin(p.angle - 0.7) * (p.radius + 22);
      this.drawFishSprite(
        cx,
        cy,
        10,
        p.angle,
        this.time * 8,
        'pip',
        sim.hasUpgrade('glowfin_buddy') ? 'seafoam' : 'azure',
        'stripes',
        'none',
        false,
        0
      );
    }

    // Invulnerability blink
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      this.drawFishSprite(
        p.x,
        p.y,
        p.radius,
        p.angle,
        p.animPhase,
        p.fishId,
        save.equipped.palette,
        save.equipped.pattern,
        save.equipped.hat,
        p.inKelp || p.stealthTimer > 0,
        p.chompTimer
      );
      ctx.restore();
    } else {
      this.drawFishSprite(
        p.x,
        p.y,
        p.radius,
        p.angle,
        p.animPhase,
        p.fishId,
        save.equipped.palette,
        save.equipped.pattern,
        save.equipped.hat,
        p.inKelp || p.stealthTimer > 0,
        p.chompTimer
      );
    }

    // Shell / Bubble Shield ring
    if (p.shellShieldReady || p.bubbleShieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = p.bubbleShieldTimer > 0 ? '#a5f3fc' : '#fde68a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawEntity(ent: Entity, canEat: boolean, highContrast: boolean): void {
    const ctx = this.ctx;
    ctx.save();

    // Telegraph aim line for pike_lancer or ambush_tether
    if (ent.aiState === 'windup') {
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(ent.x, ent.y);
      ctx.lineTo(ent.x + Math.cos(ent.targetAngle) * 260, ent.y + Math.sin(ent.targetAngle) * 260);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Readability indicator (Color + Shape)
    if (canEat) {
      ctx.strokeStyle = highContrast ? '#fde047' : 'rgba(134, 239, 172, 0.6)';
      ctx.lineWidth = highContrast ? 2.5 : 1.6;
      ctx.beginPath();
      ctx.arc(ent.x, ent.y, ent.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (ent.category === 'predator') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(ent.x, ent.y - ent.radius - 13);
      ctx.lineTo(ent.x - 6, ent.y - ent.radius - 4);
      ctx.lineTo(ent.x + 6, ent.y - ent.radius - 4);
      ctx.closePath();
      ctx.fill();
    }

    ctx.translate(ent.x, ent.y);
    ctx.rotate(ent.angle);

    const wag = Math.sin(ent.animPhase) * 0.24;
    const r = ent.radius;

    if (ent.shape === 'jelly') {
      ctx.rotate(-ent.angle);
      const jGrad = ctx.createRadialGradient(0, -8, 2, 0, -4, r);
      jGrad.addColorStop(0, '#fdf4ff');
      jGrad.addColorStop(1, ent.primaryColor);
      ctx.fillStyle = jGrad;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(0, -4, r * 0.86, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = ent.accentColor;
      ctx.lineWidth = 2.4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -4);
        ctx.quadraticCurveTo(i * 6 + Math.sin(this.time * 4 + i) * 7, 11, i * 6, 23);
        ctx.stroke();
      }
    } else if (ent.shape === 'crab') {
      // Animated crab legs
      ctx.strokeStyle = ent.primaryColor;
      ctx.lineWidth = 3;
      for (let s = -1; s <= 1; s += 2) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 7, s * r * 0.5);
          ctx.lineTo(i * 11, s * r * 0.95 + Math.sin(ent.animPhase + i) * 3);
          ctx.stroke();
        }
      }
      ctx.fillStyle = ent.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.88, r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ent.accentColor;
      ctx.beginPath();
      ctx.arc(r * 0.78, -11, 8, 0, Math.PI * 2);
      ctx.arc(r * 0.78, 11, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ent.eyeColor;
      ctx.beginPath();
      ctx.arc(r * 0.45, -7, 3, 0, Math.PI * 2);
      ctx.arc(r * 0.45, 7, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (ent.shape === 'eel') {
      // Multi-segment undulating eel body
      ctx.fillStyle = ent.primaryColor;
      for (let seg = 4; seg >= 0; seg--) {
        const sx = -seg * r * 0.45;
        const sy = Math.sin(ent.animPhase - seg * 0.8) * 6;
        const sr = r * (0.58 - seg * 0.08);
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = ent.eyeColor;
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (ent.shape === 'clam') {
      ctx.rotate(-ent.angle);
      const openAmt = 0.25 + 0.25 * Math.sin(this.time * 2.5 + ent.uid);
      ctx.fillStyle = ent.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 4, r * 0.9, r * 0.45, 0, 0, Math.PI);
      ctx.fill();
      ctx.save();
      ctx.rotate(-openAmt);
      ctx.beginPath();
      ctx.ellipse(0, -2, r * 0.9, r * 0.45, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (ent.shape === 'berry' || ent.shape === 'plankton') {
      const bGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 2, 0, 0, r);
      bGrad.addColorStop(0, ent.accentColor);
      bGrad.addColorStop(1, ent.primaryColor);
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      if (ent.shape === 'plankton') {
        ctx.strokeStyle = ent.accentColor;
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + wag;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7);
          ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
          ctx.stroke();
        }
      }
    } else {
      // Articulated fish/shrimp/pike/angler
      const tailLen = ent.shape === 'pike' ? 1.45 : 1.25;
      ctx.fillStyle = ent.accentColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, 0);
      ctx.lineTo(-r * tailLen, -r * 0.55 + wag * 10);
      ctx.lineTo(-r * (tailLen - 0.2), 0);
      ctx.lineTo(-r * tailLen, r * 0.55 + wag * 10);
      ctx.closePath();
      ctx.fill();

      // Dorsal fin for predators
      if (ent.category === 'predator') {
        ctx.fillStyle = ent.accentColor;
        ctx.beginPath();
        ctx.moveTo(-r * 0.25, -r * 0.52);
        ctx.lineTo(-r * 0.55, -r * 0.92);
        ctx.lineTo(r * 0.15, -r * 0.55);
        ctx.closePath();
        ctx.fill();
      }

      const bodyGrad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.65);
      bodyGrad.addColorStop(0, ent.primaryColor);
      bodyGrad.addColorStop(1, ent.accentColor);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      const rx = ent.shape === 'pike' ? r * 1.22 : r;
      const ry = ent.shape === 'pike' ? r * 0.45 : r * 0.66;
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Angler lure
      if (ent.shape === 'angler') {
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.45, -r * 0.4);
        ctx.quadraticCurveTo(r * 1.1, -r * 0.95, r * 1.38, -2);
        ctx.stroke();
        ctx.fillStyle = '#5eead4';
        ctx.beginPath();
        ctx.arc(r * 1.38, -2, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eye
      ctx.fillStyle = ent.eyeColor;
      ctx.beginPath();
      ctx.arc(r * 0.46, -r * 0.18, Math.max(2.4, r * 0.17), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r * 0.5, -r * 0.22, Math.max(1, r * 0.06), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    if (ent.aiState === 'alert' || ent.aiState === 'windup') {
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', ent.x, ent.y - ent.radius - 16);
    }
    if (ent.stunTimer > 0) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DAZED', ent.x, ent.y - ent.radius - 14);
    }
  }

  private drawGuardian(g: Simulation['world']['guardian']): void {
    if (!g) return;
    const ctx = this.ctx;

    // Orbiting Harmony Pearls
    for (const pearl of g.pearls) {
      if (pearl.collected) continue;
      const py = pearl.y + Math.sin(pearl.phase) * 5;
      ctx.save();
      const glow = ctx.createRadialGradient(pearl.x, py, 2, pearl.x, py, 22);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.5, '#fef08a');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pearl.x, py, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pearl.x, py, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (g.aiState === 'windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x + Math.cos(g.angle) * 440, g.y + Math.sin(g.angle) * 440);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);

    if (g.defId === 'king_pelagia') {
      const wing = Math.sin(g.animPhase * 0.9) * 8;
      // Whip tail
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-g.radius * 0.7, 0);
      ctx.quadraticCurveTo(-g.radius * 1.4, wing, -g.radius * 1.85, -wing * 0.5);
      ctx.stroke();

      // Manta wings
      const rayGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, g.radius * 1.2);
      rayGrad.addColorStop(0, '#7dd3fc');
      rayGrad.addColorStop(1, '#0284c7');
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(g.radius * 1.15, 0);
      ctx.quadraticCurveTo(g.radius * 0.1, -g.radius * 1.35 - wing, -g.radius * 0.55, -g.radius * 1.15);
      ctx.lineTo(-g.radius * 0.85, 0);
      ctx.lineTo(-g.radius * 0.55, g.radius * 1.15);
      ctx.quadraticCurveTo(g.radius * 0.1, g.radius * 1.35 + wing, g.radius * 1.15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    } else {
      // Old Barnacle Maw
      const mawGrad = ctx.createRadialGradient(8, 0, 8, 0, 0, g.radius * 1.1);
      mawGrad.addColorStop(0, '#fdba74');
      mawGrad.addColorStop(1, '#c2410c');
      ctx.fillStyle = mawGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, g.radius * 1.12, g.radius * 0.84, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(g.radius * 0.45, -14, 7, 0, Math.PI * 2);
    ctx.arc(g.radius * 0.45, 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(g.radius * 0.49, -14, 3.2, 0, Math.PI * 2);
    ctx.arc(g.radius * 0.49, 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (g.aiState === 'stunned') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STUNNED — COLLECT PEARLS!', g.x, g.y - g.radius - 18);
    }
  }

  private drawFishSprite(
    x: number,
    y: number,
    radius: number,
    angle: number,
    phase: number,
    fishId: FishId,
    paletteId: string,
    pattern: PatternId,
    hat: HatId,
    camouflaged: boolean,
    chompTimer: number
  ): void {
    const pal = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (camouflaged) ctx.globalAlpha = 0.55;

    // Squash-stretch pop on chomp
    if (chompTimer > 0) {
      const pop = 1 + Math.sin((chompTimer / 0.22) * Math.PI) * 0.16;
      ctx.scale(pop, 2 - pop);
    }

    const wag = Math.sin(phase) * 0.25;
    const rx = fishId === 'dart' ? radius * 1.24 : fishId === 'bramble' ? radius * 0.94 : radius;
    const ry = fishId === 'dart' ? radius * 0.54 : fishId === 'bramble' ? radius * 0.84 : radius * 0.68;

    // Tail fin (split fan)
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.68, 0);
    ctx.lineTo(-rx * 1.42, -ry * 0.85 + wag * 12);
    ctx.lineTo(-rx * 1.15, wag * 6);
    ctx.lineTo(-rx * 1.42, ry * 0.85 + wag * 12);
    ctx.closePath();
    ctx.fill();

    // Dorsal fin
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.15, -ry * 0.88);
    ctx.quadraticCurveTo(-rx * 0.45, -ry * 1.42, -rx * 0.6, -ry * 0.72);
    ctx.closePath();
    ctx.fill();

    // Main body gradient
    const bGrad = ctx.createLinearGradient(0, -ry, 0, ry);
    bGrad.addColorStop(0, pal.body);
    bGrad.addColorStop(0.68, pal.body);
    bGrad.addColorStop(1, pal.belly);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bramble puffer spines
    if (fishId === 'bramble') {
      ctx.strokeStyle = pal.fin;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rx * 0.92, Math.sin(a) * ry * 0.92);
        ctx.lineTo(Math.cos(a) * rx * 1.14, Math.sin(a) * ry * 1.14);
        ctx.stroke();
      }
    }

    // Luma forehead lantern
    if (fishId === 'luma') {
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rx * 0.45, -ry * 0.72);
      ctx.quadraticCurveTo(rx * 0.9, -ry * 1.25, rx * 1.15, -ry * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(rx * 1.15, -ry * 0.4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clipped Pattern
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.clip();
    if (pattern === 'stripes') {
      ctx.fillStyle = pal.fin;
      ctx.globalAlpha *= 0.55;
      ctx.fillRect(-rx * 0.4, -ry, rx * 0.2, ry * 2);
      ctx.fillRect(rx * 0.04, -ry, rx * 0.2, ry * 2);
    } else if (pattern === 'spots') {
      ctx.fillStyle = pal.belly;
      ctx.globalAlpha *= 0.7;
      ctx.beginPath();
      ctx.arc(-rx * 0.25, -ry * 0.24, ry * 0.2, 0, Math.PI * 2);
      ctx.arc(rx * 0.08, ry * 0.2, ry * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'iridescent') {
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();

    // Pectoral fin flutter
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.ellipse(-rx * 0.05, ry * 0.48, rx * 0.24, ry * 0.16, 0.4 + wag * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheek + Eye
    ctx.fillStyle = 'rgba(251, 113, 133, 0.35)';
    ctx.beginPath();
    ctx.arc(rx * 0.38, ry * 0.22, Math.max(2.5, radius * 0.15), 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(rx * 0.48, -ry * 0.22, Math.max(3.2, radius * 0.19), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(rx * 0.53, -ry * 0.27, Math.max(1.3, radius * 0.08), 0, Math.PI * 2);
    ctx.fill();

    // Hats
    if (hat === 'sailor_cap') {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-rx * 0.18, -ry * 1.15, rx * 0.62, ry * 0.42, 4);
      ctx.fill();
      ctx.stroke();
    } else if (hat === 'kelp_crown') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(-rx * 0.22, -ry * 0.78);
      ctx.lineTo(-rx * 0.1, -ry * 1.28);
      ctx.lineTo(rx * 0.08, -ry * 0.9);
      ctx.lineTo(rx * 0.24, -ry * 1.28);
      ctx.lineTo(rx * 0.36, -ry * 0.78);
      ctx.closePath();
      ctx.fill();
    } else if (hat === 'pearl_tiara') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(rx * 0.12, -ry * 0.96, radius * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else if (hat === 'bubble_dome') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawKelpFrond(x: number, baseY: number, height: number, color: string, offset: number): void {
    const ctx = this.ctx;
    const sway = Math.sin(this.time * 1.8 + offset) * 16;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.55, baseY - height * 0.5, x + sway, baseY - height);
    ctx.stroke();

    // Alternating kelp blades
    ctx.fillStyle = color;
    for (let i = 1; i <= 3; i++) {
      const t = i * 0.25;
      const bx = x + sway * t;
      const by = baseY - height * t;
      const side = i % 2 === 0 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(bx + side * 8, by, 9, 4.2, side * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
