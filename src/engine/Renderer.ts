import { PALETTES } from '../data/meta';
import { REGIONS } from '../data/regions';
import type {
  Entity,
  FishId,
  HatId,
  PatternId,
  PlayerState,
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
    grad.addColorStop(0, '#1d7588');
    grad.addColorStop(1, '#0b3144');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Caustics
    if (!save.settings.reducedFx) {
      ctx.save();
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = '#a5f3fc';
      for (let i = 0; i < 6; i++) {
        const x = ((i * 260 + this.time * 24) % (this.width + 240)) - 120;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 90, 0);
        ctx.lineTo(x - 40, this.height);
        ctx.lineTo(x - 130, this.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Reef floor
    ctx.fillStyle = '#124559';
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let x = 0; x <= this.width + 80; x += 80) {
      const y = this.height - 85 + Math.sin(x * 0.008 + 1.2) * 22;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();

    // Swaying reef kelp
    for (let i = 0; i < 9; i++) {
      const kx = (i + 0.5) * (this.width / 9);
      const ky = this.height - 65;
      this.drawKelpFrond(kx, ky, 95 + (i % 3) * 28, reg.kelpColor, i * 0.8);
    }

    // Visual Reef Upgrades in Lantern Cove
    if (save.unlockedReefUpgrades.includes('shell_garden')) {
      for (let i = 0; i < 5; i++) {
        const sx = this.width * (0.15 + i * 0.18);
        const sy = this.height - 55 + (i % 2) * 12;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(sx, sy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (save.unlockedReefUpgrades.includes('reef_shrine')) {
      const lx = this.width * 0.82;
      const ly = this.height - 135;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
      ctx.beginPath();
      ctx.arc(lx, ly, 58 + Math.sin(this.time * 2) * 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(lx, ly, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    // Populate swimmers matching unlocked fish
    if (this.reefSwimmers.length !== save.unlockedFish.length) {
      this.reefSwimmers = save.unlockedFish.map((fid, idx) => ({
        x: this.width * (0.25 + idx * 0.18),
        y: this.height * (0.35 + (idx % 2) * 0.2),
        vx: (idx % 2 === 0 ? 1 : -1) * 55,
        vy: 12,
        angle: idx % 2 === 0 ? 0 : Math.PI,
        fishId: fid,
        palette: fid === save.equipped.fish ? save.equipped.palette : 'sunbeam',
        phase: idx * 1.4
      }));
    }

    for (const sw of this.reefSwimmers) {
      sw.phase += dt * 4;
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
        isEquipped ? 28 : 22,
        sw.angle,
        sw.phase,
        isEquipped ? save.equipped.palette : sw.palette,
        isEquipped ? save.equipped.pattern : 'solid',
        isEquipped ? save.equipped.hat : 'none',
        false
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

    // 2. Parallax Silhouettes & Caustics
    if (!settings.reducedFx && reg.causticAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = reg.causticAlpha;
      ctx.fillStyle = '#bae6fd';
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 290 + this.time * 18 - this.camX * 0.25) % (this.width + 300)) - 150;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 80, 0);
        ctx.lineTo(bx - 60, this.height);
        ctx.lineTo(bx - 140, this.height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // World space transform
    ctx.save();
    ctx.translate(this.width / 2 + shakeX, this.height / 2 + shakeY);
    ctx.scale(this.camZoom, this.camZoom);
    ctx.translate(-this.camX, -this.camY);

    // World border reef frame
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, world.width - 16, world.height - 16);

    // 3. Current Lanes
    for (const c of world.currents) {
      const angle = Math.atan2(c.y2 - c.y1, c.x2 - c.x1);
      const len = dist(c.x1, c.y1, c.x2, c.y2);
      const sign = c.reversing && Math.floor(performance.now() / 5000) % 2 === 1 ? -1 : 1;

      ctx.save();
      ctx.translate(c.x1, c.y1);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(125, 211, 252, 0.11)';
      ctx.beginPath();
      ctx.roundRect(0, -c.width / 2, len, c.width, c.width / 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
      ctx.lineWidth = 3;
      const offset = ((this.time * 70 * sign) % 60 + 60) % 60;
      for (let cx = offset; cx < len - 24; cx += 60) {
        ctx.beginPath();
        if (sign > 0) {
          ctx.moveTo(cx - 10, -14);
          ctx.lineTo(cx + 8, 0);
          ctx.lineTo(cx - 10, 14);
        } else {
          ctx.moveTo(cx + 10, -14);
          ctx.lineTo(cx - 8, 0);
          ctx.lineTo(cx + 10, 14);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Secret Grotto
    if (world.grotto) {
      const g = world.grotto;
      ctx.save();
      ctx.fillStyle = g.discovered ? 'rgba(253, 224, 71, 0.18)' : 'rgba(167, 139, 250, 0.16)';
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = g.discovered ? '#fde047' : '#c4b5fd';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.discovered ? 'Grotto Cleared' : '✦ Secret Grotto', g.x, g.y - g.radius - 10);
      ctx.restore();
    }

    // 5. Exit Gate
    const gate = world.exitGate;
    ctx.save();
    const pulse = 1 + Math.sin(gate.pulsePhase) * 0.08;
    ctx.strokeStyle = gate.open ? '#4ade80' : '#94a3b8';
    ctx.fillStyle = gate.open ? 'rgba(74, 222, 128, 0.2)' : 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, gate.radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(gate.open ? 'EXIT OPEN' : 'EXIT LOCKED', gate.x, gate.y + 4);
    ctx.restore();

    // 6. Kelp Patches
    for (const kp of world.kelpPatches) {
      ctx.save();
      ctx.fillStyle = kp.healing && !kp.used ? 'rgba(74, 222, 128, 0.16)' : 'rgba(63, 185, 132, 0.12)';
      ctx.beginPath();
      ctx.arc(kp.x, kp.y, kp.radius, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        this.drawKelpFrond(
          kp.x + i * 14,
          kp.y + kp.radius * 0.5,
          kp.radius * 1.15,
          kp.healing && !kp.used ? '#4ade80' : reg.kelpColor,
          kp.swayOffset + i * 0.5
        );
      }
      if (kp.healing && !kp.used) {
        ctx.fillStyle = '#86efac';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('♥ Heal Kelp', kp.x, kp.y - kp.radius - 6);
      }
      ctx.restore();
    }

    // 7. Obstacles / Coral Pillars
    for (const obs of world.obstacles) {
      ctx.save();
      ctx.fillStyle = obs.hitFlash > 0 ? '#fef08a' : obs.color;
      ctx.strokeStyle = obs.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, obs.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (obs.kind === 'coral_pillar' || obs.kind === 'barrel') {
        ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 8. Power Orbs & Shell Pickups
    for (const orb of world.powerOrbs) {
      if (orb.collected) continue;
      const by = orb.y + Math.sin(orb.bobPhase) * 5;
      const col =
        orb.kind === 'current_surge'
          ? '#38bdf8'
          : orb.kind === 'bubble_shield'
            ? '#a5f3fc'
            : orb.kind === 'pearl_magnet'
              ? '#fde047'
              : '#4ade80';
      ctx.save();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(orb.x, by, orb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    for (const sp of sim.shellPickups) {
      const by = sp.y + Math.sin(sp.bobPhase) * 3;
      ctx.save();
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x, by, sp.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 9. Escort Hatchling / Parcel
    if (world.escort && !world.escort.rescued) {
      const esc = world.escort;
      ctx.save();
      if (esc.kind === 'hatchling') {
        this.drawFishSprite(esc.x, esc.y, 13, esc.angle, this.time * 6, 'coral', 'solid', 'none', false);
      } else {
        ctx.fillStyle = '#fde047';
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
      ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dec.x, dec.y, dec.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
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
    if (gate.open) {
      this.drawCompassArrow(gate.x, gate.y, '#4ade80', 'EXIT');
    }
    if (world.grotto && !world.grotto.discovered && sim.hasUpgrade('risk_compass')) {
      this.drawCompassArrow(world.grotto.x, world.grotto.y, '#fde047', 'GROTTO');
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
    ctx.moveTo(14, 0);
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

  private drawPlayer(sim: Simulation, save: SaveData): void {
    const p = sim.player;
    const ctx = this.ctx;

    // Subtle feeding arc in front of player
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const arcRange = (p.radius + 16) * p.stats.biteRangeMult;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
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
        sim.hasUpgrade('glowfin_buddy') ? 'seafoam' : 'azure',
        'stripes',
        'none',
        false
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
        save.equipped.palette,
        save.equipped.pattern,
        save.equipped.hat,
        p.inKelp || p.stealthTimer > 0
      );
      ctx.restore();
    } else {
      this.drawFishSprite(
        p.x,
        p.y,
        p.radius,
        p.angle,
        p.animPhase,
        save.equipped.palette,
        save.equipped.pattern,
        save.equipped.hat,
        p.inKelp || p.stealthTimer > 0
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
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.75)';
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
      ctx.strokeStyle = highContrast ? '#fde047' : 'rgba(134, 239, 172, 0.55)';
      ctx.lineWidth = highContrast ? 2.5 : 1.5;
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

    // Body rendering
    ctx.translate(ent.x, ent.y);
    ctx.rotate(ent.angle);

    const wag = Math.sin(ent.animPhase) * 0.2;
    if (ent.shape === 'jelly') {
      ctx.rotate(-ent.angle);
      ctx.fillStyle = ent.primaryColor;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(0, -4, ent.radius * 0.85, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = ent.accentColor;
      ctx.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 6, -4);
        ctx.quadraticCurveTo(i * 6 + Math.sin(this.time * 4 + i) * 6, 12, i * 6, 22);
        ctx.stroke();
      }
    } else if (ent.shape === 'crab') {
      ctx.fillStyle = ent.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, ent.radius * 0.9, ent.radius * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ent.accentColor;
      ctx.beginPath();
      ctx.arc(ent.radius * 0.75, -10, 8, 0, Math.PI * 2);
      ctx.arc(ent.radius * 0.75, 10, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tail
      ctx.fillStyle = ent.accentColor;
      ctx.beginPath();
      ctx.moveTo(-ent.radius * 0.65, 0);
      ctx.lineTo(-ent.radius * 1.25, -ent.radius * 0.55 + wag * 10);
      ctx.lineTo(-ent.radius * 1.25, ent.radius * 0.55 + wag * 10);
      ctx.closePath();
      ctx.fill();

      // Main body
      ctx.fillStyle = ent.primaryColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, ent.radius, ent.radius * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();

      // Angler lure
      if (ent.shape === 'angler') {
        ctx.strokeStyle = '#c4b5fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ent.radius * 0.5, -ent.radius * 0.4);
        ctx.quadraticCurveTo(ent.radius * 1.1, -ent.radius * 0.9, ent.radius * 1.35, -2);
        ctx.stroke();
        ctx.fillStyle = '#5eead4';
        ctx.beginPath();
        ctx.arc(ent.radius * 1.35, -2, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eye
      ctx.fillStyle = ent.eyeColor;
      ctx.beginPath();
      ctx.arc(ent.radius * 0.45, -ent.radius * 0.2, Math.max(2.2, ent.radius * 0.16), 0, Math.PI * 2);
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
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ DAZED', ent.x, ent.y - ent.radius - 14);
    }
  }

  private drawGuardian(g: Simulation['world']['guardian']): void {
    if (!g) return;
    const ctx = this.ctx;

    // Orbiting Harmony Pearls
    for (const pearl of g.pearls) {
      if (pearl.collected) continue;
      ctx.save();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(pearl.x, pearl.y + Math.sin(pearl.phase) * 5, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    if (g.aiState === 'windup') {
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.8)';
      ctx.lineWidth = 6;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(g.x + Math.cos(g.angle) * 420, g.y + Math.sin(g.angle) * 420);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.rotate(g.angle);
    ctx.fillStyle = g.defId === 'king_pelagia' ? '#38bdf8' : '#fb923c';
    ctx.beginPath();
    if (g.defId === 'king_pelagia') {
      ctx.moveTo(g.radius * 1.1, 0);
      ctx.lineTo(-g.radius * 0.4, -g.radius * 1.15);
      ctx.lineTo(-g.radius * 0.9, 0);
      ctx.lineTo(-g.radius * 0.4, g.radius * 1.15);
    } else {
      ctx.ellipse(0, 0, g.radius * 1.1, g.radius * 0.82, 0, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(g.radius * 0.45, -14, 7, 0, Math.PI * 2);
    ctx.arc(g.radius * 0.45, 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (g.aiState === 'stunned') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦ STUNNED — COLLECT PEARLS! ✦', g.x, g.y - g.radius - 18);
    }
  }

  private drawFishSprite(
    x: number,
    y: number,
    radius: number,
    angle: number,
    phase: number,
    paletteId: string,
    pattern: PatternId,
    hat: HatId,
    camouflaged: boolean
  ): void {
    const pal = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (camouflaged) ctx.globalAlpha = 0.55;

    const wag = Math.sin(phase) * 0.25;

    // Tail fin
    ctx.fillStyle = pal.fin;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.7, 0);
    ctx.lineTo(-radius * 1.4, -radius * 0.65 + wag * 12);
    ctx.lineTo(-radius * 1.4, radius * 0.65 + wag * 12);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = pal.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pattern
    if (pattern === 'stripes') {
      ctx.fillStyle = pal.fin;
      ctx.fillRect(-radius * 0.35, -radius * 0.5, radius * 0.18, radius);
      ctx.fillRect(radius * 0.05, -radius * 0.55, radius * 0.18, radius * 1.1);
    } else if (pattern === 'spots') {
      ctx.fillStyle = pal.belly;
      ctx.beginPath();
      ctx.arc(-radius * 0.25, -radius * 0.18, radius * 0.14, 0, Math.PI * 2);
      ctx.arc(radius * 0.1, radius * 0.16, radius * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (pattern === 'iridescent') {
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Cute Eye
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(radius * 0.48, -radius * 0.18, Math.max(3, radius * 0.18), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(radius * 0.52, -radius * 0.22, Math.max(1.2, radius * 0.07), 0, Math.PI * 2);
    ctx.fill();

    // Hats
    if (hat === 'sailor_cap') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-radius * 0.2, -radius * 0.92, radius * 0.6, radius * 0.32);
    } else if (hat === 'kelp_crown') {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(0, -radius * 0.68, radius * 0.35, Math.PI, 0);
      ctx.fill();
    } else if (hat === 'pearl_tiara') {
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(radius * 0.1, -radius * 0.72, radius * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (hat === 'bubble_dome') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  private drawKelpFrond(x: number, baseY: number, height: number, color: string, offset: number): void {
    const ctx = this.ctx;
    const sway = Math.sin(this.time * 1.8 + offset) * 16;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.6, baseY - height * 0.5, x + sway, baseY - height);
    ctx.stroke();
    ctx.restore();
  }
}
