import { REGIONS } from '../data/regions';
import type {
  FishId,
  PlayerState,
  RegionId,
  SaveData,
  SettingsData,
  TrailId
} from '../types/game';
import { clamp, dist } from '../utils/math';
import {
  drawCastShadow,
  drawCreature25D,
  drawExitPortal25D,
  drawGrotto25D,
  drawGuardian25D,
  drawKelpFrond25D,
  drawKelpPatch25D,
  drawObstacle25D,
  drawPlayerFish25D,
  drawPowerOrb25D,
  drawScallopShell25D,
  drawSeabedLayer
} from './Art25D';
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

    // 2.5D Distant parallax ridges & seabed
    this.drawParallaxBackdrop('kelp_garden', this.time * 14, save.settings.reducedFx);
    drawSeabedLayer(ctx, this.width, this.height, this.time * 10, 0, 'kelp_garden', this.time);

    if (!save.settings.reducedFx) {
      this.drawCaustics(0.11, 0);
      this.drawAmbientMotes(20, 0);
    }

    // Layered 2.5D reef terraces
    ctx.fillStyle = '#0f3f52';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width + 80; x += 60) {
      const y = this.height - 96 + Math.sin(x * 0.008 + 1.2) * 24;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#185468';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width + 80; x += 60) {
      const y = this.height - 56 + Math.cos(x * 0.011 + 0.5) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // 2.5D Kelp & reef rocks
    for (let i = 0; i < 9; i++) {
      const kx = (i + 0.5) * (this.width / 9);
      const ky = this.height - 58;
      drawKelpFrond25D(ctx, kx, ky, 98 + (i % 3) * 32, reg.kelpColor, i * 0.8, this.time);
    }

    // Visual Reef Upgrades in Fener Koyu
    if (save.unlockedReefUpgrades.includes('shell_garden')) {
      for (let i = 0; i < 5; i++) {
        const sx = this.width * (0.14 + i * 0.18);
        const sy = this.height - 46 + (i % 2) * 12;
        drawScallopShell25D(ctx, sx, sy, 11);
      }
    }
    if (save.unlockedReefUpgrades.includes('reef_shrine')) {
      const lx = this.width * 0.84;
      const ly = this.height - 130;
      const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 72 + Math.sin(this.time * 2) * 6);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.5)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 74, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(lx - 11, ly - 15, 22, 28, 6);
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
      drawPlayerFish25D(
        ctx,
        sw.x,
        sw.y,
        isEquipped ? 30 : 22,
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

    // 2. 2.5D Parallax Silhouettes, Undulating Seabed, Caustics & Ambient Motes
    this.drawParallaxBackdrop(world.regionId, this.camX, settings.reducedFx);
    drawSeabedLayer(ctx, this.width, this.height, this.camX, this.camY, world.regionId, this.time);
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
      laneGrad.addColorStop(0.5, 'rgba(125, 211, 252, 0.18)');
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

    // 4. Secret Grotto 2.5D
    if (world.grotto) {
      drawGrotto25D(ctx, world.grotto, this.time);
    }

    // 5. Ornate 2.5D Exit Vortex Portal
    const gate = world.exitGate;
    const gateProgress = world.growthGoal > 0 ? sim.zoneGrowth / world.growthGoal : 0;
    drawExitPortal25D(
      ctx,
      gate.x,
      gate.y,
      gate.radius,
      gate.open,
      gate.pulsePhase,
      gateProgress,
      !world.guardian && !world.isTutorial && world.growthGoal > 0,
      this.time
    );

    // 6. 2.5D Kelp Patches
    for (const kp of world.kelpPatches) {
      drawKelpPatch25D(ctx, kp, reg.kelpColor, this.time);
    }

    // 7. 2.5D Obstacles / Coral Pillars
    for (const obs of world.obstacles) {
      drawObstacle25D(ctx, obs, this.time);
    }

    // 8. 2.5D Power Orbs & Scallop Shell Pickups
    for (const orb of world.powerOrbs) {
      if (orb.collected) continue;
      drawPowerOrb25D(ctx, orb.x, orb.y + Math.sin(orb.bobPhase) * 5, orb.radius, orb.kind);
    }

    for (const sp of sim.shellPickups) {
      drawScallopShell25D(ctx, sp.x, sp.y + Math.sin(sp.bobPhase) * 3, sp.radius + 1);
    }

    // 9. Escort Hatchling / Parcel
    if (world.escort && !world.escort.rescued) {
      const esc = world.escort;
      ctx.save();
      if (esc.kind === 'hatchling') {
        drawPlayerFish25D(ctx, esc.x, esc.y, 13, esc.angle, this.time * 6, 'pip', 'coral', 'solid', 'none', false, 0);
      } else {
        drawCastShadow(ctx, esc.x, esc.y, 13, 8, 0, 6, 12);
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
        ctx.fillText('Kurtar!', esc.x, esc.y - 20);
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

    // 11. 2.5D Entities (Prey & Predators)
    const effectiveBiteTier = sim.getEffectiveBiteTier();
    for (const ent of world.entities) {
      drawCreature25D(ctx, ent, ent.sizeTier <= effectiveBiteTier, settings.highContrastShapes, this.time);
    }

    // 12. 2.5D Guardian / Boss + Pearls
    if (world.guardian && world.guardian.aiState !== 'calmed') {
      drawGuardian25D(ctx, world.guardian);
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

    // 14. Player Bite Arc & 2.5D Sprite
    this.drawPlayer(sim, save);

    // 15. Swim Trail Particles (styled by equipped trail) & Floating Texts
    this.drawParticles(sim, save.equipped.trail);

    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    for (const ft of sim.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = 'rgba(6, 24, 38, 0.75)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }

    ctx.restore(); // end world space

    // 16. Foreground 2.5D Parallax Silhouettes (1.18x speed)
    if (!settings.reducedFx) {
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#04121c';
      for (let i = 0; i < 5; i++) {
        const fx =
          ((i * 360 - this.camX * 1.18) % (this.width + 240) + (this.width + 240)) %
            (this.width + 240) -
          120;
        drawKelpFrond25D(ctx, fx, this.height + 20, 75 + (i % 2) * 30, '#04121c', i * 1.1, this.time);
      }
      ctx.restore();
    }

    // 17. Bioluminescent Trench Darkness Overlay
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

    // 18. Compass Edge Indicators
    if (world.exitGate.open) {
      this.drawCompassArrow(world.exitGate.x, world.exitGate.y, '#4ade80', 'ÇIKIŞ');
    }
    if (world.grotto && !world.grotto.discovered && sim.hasUpgrade('risk_compass')) {
      this.drawCompassArrow(world.grotto.x, world.grotto.y, '#fde047', 'MAĞARA');
    }

    // 19. Ocean Radar Minimap
    if (this.width >= 680) {
      this.drawMinimap(sim);
    }

    ctx.restore();
  }

  private drawParticles(sim: Simulation, trailId: TrailId): void {
    const ctx = this.ctx;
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
      } else if (pt.kind === 'trail' && trailId === 'starlight') {
        ctx.fillStyle = '#fef08a';
        ctx.translate(pt.x, pt.y);
        ctx.beginPath();
        ctx.moveTo(0, -pt.radius * 1.4);
        ctx.lineTo(pt.radius * 0.45, -pt.radius * 0.45);
        ctx.lineTo(pt.radius * 1.4, 0);
        ctx.lineTo(pt.radius * 0.45, pt.radius * 0.45);
        ctx.lineTo(0, pt.radius * 1.4);
        ctx.lineTo(-pt.radius * 0.45, pt.radius * 0.45);
        ctx.lineTo(-pt.radius * 1.4, 0);
        ctx.lineTo(-pt.radius * 0.45, -pt.radius * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (pt.kind === 'trail' && trailId === 'sakura') {
        ctx.fillStyle = '#fda4af';
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y, pt.radius * 1.4, pt.radius * 0.75, pt.life * 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'trail' && trailId === 'prism') {
        const hue = Math.round((this.time * 240 + pt.x) % 360);
        ctx.fillStyle = `hsl(${hue}, 90%, 72%)`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * 1.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParallaxBackdrop(regionId: RegionId, camX: number, reducedFx: boolean): void {
    const ctx = this.ctx;
    const reg = REGIONS[regionId];
    ctx.save();
    ctx.fillStyle = reg.silhouetteColor;
    ctx.globalAlpha = 0.48;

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
    const scale = Math.min((r * 1.72) / w.width, (r * 1.72) / w.height);

    const mapX = (wx: number) => cx + (wx - w.width / 2) * scale;
    const mapY = (wy: number) => cy + (wy - w.height / 2) * scale;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 25, 38, 0.74)';
    ctx.strokeStyle = 'rgba(148, 226, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();

    for (const kp of w.kelpPatches) {
      if (kp.healing && !kp.used) {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(mapX(kp.x), mapY(kp.y), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (w.grotto && (w.grotto.discovered || sim.hasUpgrade('risk_compass'))) {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(mapX(w.grotto.x), mapY(w.grotto.y), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = w.exitGate.open ? '#4ade80' : '#94a3b8';
    ctx.beginPath();
    ctx.arc(mapX(w.exitGate.x), mapY(w.exitGate.y), 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (w.guardian && w.guardian.aiState !== 'calmed') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(mapX(w.guardian.x), mapY(w.guardian.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(mapX(sim.player.x), mapY(sim.player.y), 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer(sim: Simulation, save: SaveData): void {
    const p = sim.player;
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const arcRange = (p.radius + 16) * p.stats.biteRangeMult;
    ctx.strokeStyle = p.chompTimer > 0 ? 'rgba(253, 224, 71, 0.6)' : 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, arcRange, -0.7 * p.stats.biteArcMult, 0.7 * p.stats.biteArcMult);
    ctx.stroke();
    ctx.restore();

    if (sim.hasUpgrade('pip_wrasse') || sim.hasUpgrade('glowfin_buddy')) {
      const cx = p.x - Math.cos(p.angle - 0.7) * (p.radius + 22);
      const cy = p.y - Math.sin(p.angle - 0.7) * (p.radius + 22);
      drawPlayerFish25D(
        ctx,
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

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawPlayerFish25D(
        ctx,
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
      drawPlayerFish25D(
        ctx,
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
}
