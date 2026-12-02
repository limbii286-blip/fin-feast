import { PALETTES } from '../data/meta';
import type {
  Entity,
  FishId,
  GuardianState,
  HatId,
  KelpPatch,
  Obstacle,
  PatternId,
  RegionId,
  SecretGrotto
} from '../types/game';
import { clamp } from '../utils/math';

const SEABED_PALETTES: Record<RegionId, { sandTop: string; sandMid: string; sandDeep: string; pebble: string }> = {
  kelp_garden: { sandTop: '#165263', sandMid: '#103f4f', sandDeep: '#092a36', pebble: '#296e7d' },
  tide_pool: { sandTop: '#243a69', sandMid: '#192a50', sandDeep: '#0e1933', pebble: '#41598f' },
  shipwreck_maze: { sandTop: '#294c52', sandMid: '#1c363b', sandDeep: '#0e2024', pebble: '#5e503f' },
  biolume_trench: { sandTop: '#161b47', sandMid: '#0e1233', sandDeep: '#06081c', pebble: '#333b7a' },
  stormy_water: { sandTop: '#1a4254', sandMid: '#12303e', sandDeep: '#091c26', pebble: '#3e6273' }
};

export function drawCastShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  angle = 0,
  offsetX = 12,
  offsetY = 18
): void {
  ctx.save();
  ctx.translate(x + offsetX, y + offsetY);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(4, 14, 26, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSeabedLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  camY: number,
  regionId: RegionId,
  time: number
): void {
  const pal = SEABED_PALETTES[regionId];
  ctx.save();

  // 2.5D undulating ocean floor terrace at 0.85x parallax
  const px = camX * 0.85;
  const py = camY * 0.85;

  const floorGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
  floorGrad.addColorStop(0, 'rgba(0,0,0,0)');
  floorGrad.addColorStop(0.4, pal.sandTop);
  floorGrad.addColorStop(0.75, pal.sandMid);
  floorGrad.addColorStop(1, pal.sandDeep);
  ctx.fillStyle = floorGrad;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(0, height * 0.45, width, height * 0.55);

  // Contour sand dunes
  ctx.globalAlpha = 0.22;
  ctx.strokeStyle = pal.pebble;
  ctx.lineWidth = 2.5;
  for (let row = 0; row < 4; row++) {
    const baseY = height * (0.22 + row * 0.22) - ((py * 0.3) % 140);
    ctx.beginPath();
    for (let sx = -40; sx <= width + 60; sx += 50) {
      const wx = sx + px;
      const wy = baseY + Math.sin(wx * 0.0045 + row * 1.3) * 26 + Math.cos(wx * 0.009) * 10;
      if (sx === -40) ctx.moveTo(sx, wy);
      else ctx.lineTo(sx, wy);
    }
    ctx.stroke();
  }

  // Scattered 2.5D pebbles & tiny sea stars
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 16; i++) {
    const rx = ((i * 211 - px * 0.7) % (width + 120) + (width + 120)) % (width + 120) - 60;
    const ry = ((i * 137 - py * 0.7) % (height + 100) + (height + 100)) % (height + 100) - 50;
    const pr = 6 + (i % 4) * 3;
    ctx.fillStyle = pal.sandDeep;
    ctx.beginPath();
    ctx.ellipse(rx + 2, ry + 3, pr, pr * 0.58, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.pebble;
    ctx.beginPath();
    ctx.ellipse(rx, ry, pr, pr * 0.58, 0.2, 0, Math.PI * 2);
    ctx.fill();

    if (i % 5 === 0) {
      // Cute 5-arm seabed starfish
      ctx.save();
      ctx.translate(rx + 24, ry + 12);
      ctx.rotate(i + Math.sin(time * 0.4 + i) * 0.05);
      ctx.fillStyle = regionId === 'biolume_trench' ? '#5eead4' : '#fb7185';
      ctx.beginPath();
      for (let arm = 0; arm < 5; arm++) {
        const a = (arm * Math.PI * 2) / 5;
        ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
        ctx.lineTo(Math.cos(a + 0.62) * 3.2, Math.sin(a + 0.62) * 3.2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

export function drawObstacle25D(ctx: CanvasRenderingContext2D, obs: Obstacle, time: number): void {
  drawCastShadow(ctx, obs.x, obs.y, obs.radius * 1.05, obs.radius * 0.78, 0, 14, 22);

  ctx.save();
  ctx.translate(obs.x, obs.y);

  if (obs.kind === 'wreck_beam') {
    ctx.rotate((obs.x % 5) * 0.22 - 0.45);
    const w = obs.radius * 2;
    const h = obs.radius * 0.92;
    // 3D extruded dark wood side
    ctx.fillStyle = '#3b281c';
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2 + 11, w, h, 10);
    ctx.fill();

    // Top weathered timber face
    const woodGrad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    woodGrad.addColorStop(0, obs.hitFlash > 0 ? '#fef08a' : obs.accent);
    woodGrad.addColorStop(1, obs.hitFlash > 0 ? '#f59e0b' : obs.color);
    ctx.fillStyle = woodGrad;
    ctx.strokeStyle = 'rgba(255, 240, 210, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // Woodgrain & brass rivets
    ctx.strokeStyle = 'rgba(25, 14, 8, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.38, -h * 0.14);
    ctx.lineTo(w * 0.38, -h * 0.14);
    ctx.moveTo(-w * 0.32, h * 0.16);
    ctx.lineTo(w * 0.34, h * 0.16);
    ctx.stroke();
  } else if (obs.kind === 'barrel') {
    // 2.5D wooden barrel
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.ellipse(0, 10, obs.radius * 0.92, obs.radius * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    const barGrad = ctx.createRadialGradient(-obs.radius * 0.28, -obs.radius * 0.28, 4, 0, 0, obs.radius);
    barGrad.addColorStop(0, obs.hitFlash > 0 ? '#fef08a' : '#c08552');
    barGrad.addColorStop(1, obs.hitFlash > 0 ? '#f59e0b' : '#6f4528');
    ctx.fillStyle = barGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, obs.radius * 0.92, obs.radius * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Brass hoop & stun aura
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, obs.radius * 0.72, obs.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // 2.5D Sculpted Rock / Coral Pillar
    const lobes = 9;
    const drawLobePath = (ox: number, oy: number, scale: number) => {
      ctx.beginPath();
      for (let i = 0; i <= lobes; i++) {
        const a = (i / lobes) * Math.PI * 2;
        const wob = 0.87 + 0.13 * Math.sin(i * 2.7 + obs.x * 0.05);
        const rx = ox + Math.cos(a) * obs.radius * wob * scale;
        const ry = oy + Math.sin(a) * obs.radius * wob * scale * 0.88;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
    };

    // Extruded cliff base
    ctx.fillStyle = '#182b36';
    drawLobePath(0, 13, 1.0);
    ctx.fill();

    // Sculpted top rock plateau
    const rockGrad = ctx.createRadialGradient(-obs.radius * 0.3, -obs.radius * 0.32, 4, 0, 0, obs.radius);
    rockGrad.addColorStop(0, obs.hitFlash > 0 ? '#fef08a' : obs.accent);
    rockGrad.addColorStop(0.65, obs.hitFlash > 0 ? '#fbbf24' : obs.color);
    rockGrad.addColorStop(1, '#1e3542');
    ctx.fillStyle = rockGrad;
    drawLobePath(0, 0, 1.0);
    ctx.fill();

    // Rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (obs.kind === 'coral_pillar') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4);
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + pulse * 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, obs.radius + 7 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();

      // Crystal coral obelisk spire on top
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -obs.radius * 0.65);
      ctx.lineTo(obs.radius * 0.32, 4);
      ctx.lineTo(0, obs.radius * 0.35);
      ctx.lineTo(-obs.radius * 0.32, 4);
      ctx.closePath();
      ctx.fill();
    } else {
      // Branching 3D coral tuft
      drawCoralTuft25D(ctx, -obs.radius * 0.26, -obs.radius * 0.2, 13, '#fb7185', time);
    }
  }

  ctx.restore();
}

function drawCoralTuft25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  time: number
): void {
  const sway = Math.sin(time * 2 + x) * 2;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, size * 0.28);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - size * 0.3, y - size * 0.5, x - size * 0.5 + sway, y - size * 0.9);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + size * 0.05, y - size * 0.6, x + size * 0.12 + sway, y - size * 1.05);
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + size * 0.35, y - size * 0.4, x + size * 0.55 + sway, y - size * 0.72);
  ctx.stroke();

  ctx.fillStyle = '#ffe4e6';
  ctx.beginPath();
  ctx.arc(x - size * 0.5 + sway, y - size * 0.9, 2.2, 0, Math.PI * 2);
  ctx.arc(x + size * 0.12 + sway, y - size * 1.05, 2.4, 0, Math.PI * 2);
  ctx.arc(x + size * 0.55 + sway, y - size * 0.72, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKelpPatch25D(
  ctx: CanvasRenderingContext2D,
  kp: KelpPatch,
  baseColor: string,
  time: number
): void {
  drawCastShadow(ctx, kp.x, kp.y, kp.radius * 0.92, kp.radius * 0.62, 0, 8, 16);

  ctx.save();
  const isHeal = kp.healing && !kp.used;
  const col = isHeal ? '#4ade80' : baseColor;

  ctx.fillStyle = isHeal ? 'rgba(74, 222, 128, 0.18)' : 'rgba(45, 168, 130, 0.12)';
  ctx.beginPath();
  ctx.ellipse(kp.x, kp.y, kp.radius, kp.radius * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = -2; i <= 2; i++) {
    drawKelpFrond25D(
      ctx,
      kp.x + i * 14,
      kp.y + kp.radius * 0.48,
      kp.radius * (1.1 + (2 - Math.abs(i)) * 0.12),
      col,
      kp.swayOffset + i * 0.55,
      time
    );
  }

  if (isHeal) {
    // Rising emerald healing motes
    for (let i = 0; i < 3; i++) {
      const prog = ((time * 0.6 + i * 0.33) % 1);
      const mx = kp.x + Math.sin(time * 2 + i * 2) * 18;
      const my = kp.y + 15 - prog * kp.radius * 1.3;
      ctx.globalAlpha = 1 - prog;
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+ Şifa Yosunu', kp.x, kp.y - kp.radius - 8);
  }
  ctx.restore();
}

export function drawKelpFrond25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  height: number,
  color: string,
  offset: number,
  time: number
): void {
  const sway = Math.sin(time * 1.85 + offset) * 17;
  ctx.save();
  // Dark shadow stem
  ctx.strokeStyle = 'rgba(7, 36, 28, 0.45)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 2, baseY + 2);
  ctx.quadraticCurveTo(x + sway * 0.55 + 2, baseY - height * 0.5, x + sway + 2, baseY - height);
  ctx.stroke();

  // Main shaded stem
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.quadraticCurveTo(x + sway * 0.55, baseY - height * 0.5, x + sway, baseY - height);
  ctx.stroke();

  // Alternating veined kelp blades
  for (let i = 1; i <= 4; i++) {
    const t = i * 0.21;
    const bx = x + sway * t;
    const by = baseY - height * t;
    const side = i % 2 === 0 ? 1 : -1;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(bx + side * 9, by, 10, 4.4, side * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGrotto25D(ctx: CanvasRenderingContext2D, g: SecretGrotto, time: number): void {
  drawCastShadow(ctx, g.x, g.y, g.radius * 1.05, g.radius * 0.72, 0, 10, 18);
  ctx.save();
  ctx.translate(g.x, g.y);

  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, g.radius * 1.15);
  glow.addColorStop(0, g.discovered ? 'rgba(253, 224, 71, 0.35)' : 'rgba(196, 181, 253, 0.48)');
  glow.addColorStop(1, 'rgba(167, 139, 250, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, g.radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted shell cave arch
  ctx.fillStyle = '#312e81';
  ctx.strokeStyle = g.discovered ? '#fde047' : '#c4b5fd';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 8, g.radius * 0.78, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!g.discovered) {
    const shimmer = 0.6 + 0.4 * Math.sin(time * 4);
    ctx.fillStyle = `rgba(254, 240, 138, ${shimmer})`;
    ctx.beginPath();
    ctx.arc(0, -4, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(g.discovered ? 'Mağara Toplandı' : 'Gizli Mağara', 0, -g.radius * 0.85);
  ctx.restore();
}

export function drawExitPortal25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  open: boolean,
  pulsePhase: number,
  progressPct: number,
  showProgress: boolean,
  time: number
): void {
  drawCastShadow(ctx, x, y, radius * 1.15, radius * 0.75, 0, 12, 22);
  ctx.save();
  ctx.translate(x, y);

  const pulse = 1 + Math.sin(pulsePhase) * 0.05;
  const r = radius * pulse;

  // Progress arc when locked
  if (!open && showProgress) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, -Math.PI / 2, -Math.PI / 2 + clamp(progressPct, 0, 1) * Math.PI * 2);
    ctx.stroke();
  }

  // Vortex tunnel
  const vGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, r);
  if (open) {
    vGrad.addColorStop(0, '#ecfdf5');
    vGrad.addColorStop(0.35, 'rgba(74, 222, 128, 0.85)');
    vGrad.addColorStop(0.75, 'rgba(20, 184, 166, 0.45)');
    vGrad.addColorStop(1, 'rgba(13, 148, 136, 0.08)');
  } else {
    vGrad.addColorStop(0, 'rgba(148, 163, 184, 0.35)');
    vGrad.addColorStop(1, 'rgba(51, 65, 85, 0.1)');
  }
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Multi-ring swirl
  ctx.save();
  ctx.rotate(time * (open ? 2.6 : 0.6));
  ctx.strokeStyle = open ? '#86efac' : '#94a3b8';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, (i * Math.PI * 2) / 3, (i * Math.PI * 2) / 3 + 1.25);
    ctx.stroke();
  }
  ctx.restore();

  // 2.5D Carved Stone Archway Pillars
  for (const side of [-1, 1]) {
    const px = side * (r + 3);
    ctx.fillStyle = '#1e3540';
    ctx.beginPath();
    ctx.roundRect(px - 8, -28 + 6, 16, 56, 6);
    ctx.fill();

    const pGrad = ctx.createLinearGradient(px - 8, -28, px + 8, 28);
    pGrad.addColorStop(0, '#78a5b3');
    pGrad.addColorStop(1, '#315261');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = open ? '#86efac' : '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 8, -28, 16, 56, 6);
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = open ? '#bbf7d0' : '#e2e8f0';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'ÇIKIŞ AÇIK' : 'KİLİTLİ', 0, r + 24);
  ctx.restore();
}

export function drawScallopShell25D(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  drawCastShadow(ctx, x, y, r * 0.9, r * 0.55, 0, 4, 8);
  ctx.save();
  ctx.translate(x, y);

  // Dark 3D underside rim
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(0, r * 0.85);
  ctx.arc(0, 2, r, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.closePath();
  ctx.fill();

  const sGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 1, 0, 0, r);
  sGrad.addColorStop(0, '#fef9c3');
  sGrad.addColorStop(0.6, '#fde047');
  sGrad.addColorStop(1, '#d97706');
  ctx.fillStyle = sGrad;
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.72);
  ctx.arc(0, 0, r, Math.PI * 0.85, Math.PI * 0.15, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(180, 83, 9, 0.55)';
  ctx.lineWidth = 1.1;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.6);
    ctx.lineTo(i * r * 0.48, -r * 0.68);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPowerOrb25D(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: string
): void {
  drawCastShadow(ctx, x, y, r * 0.9, r * 0.55, 0, 6, 12);
  const col =
    kind === 'current_surge'
      ? '#38bdf8'
      : kind === 'bubble_shield'
        ? '#a5f3fc'
        : kind === 'pearl_magnet'
          ? '#fde047'
          : '#4ade80';

  ctx.save();
  const aura = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 1.6);
  aura.addColorStop(0, col);
  aura.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, 2, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.42, col);
  g.addColorStop(1, '#0f3d52');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glossy specular crescent
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.3, r * 0.25, r * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPlayerFish25D(
  ctx: CanvasRenderingContext2D,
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
  const rx = fishId === 'dart' ? radius * 1.26 : fishId === 'bramble' ? radius * 0.96 : radius;
  const ry = fishId === 'dart' ? radius * 0.52 : fishId === 'bramble' ? radius * 0.86 : radius * 0.7;

  if (!camouflaged) {
    drawCastShadow(ctx, x, y, rx * 0.95, ry * 0.72, angle, 10, 18);
  }

  const pal = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (camouflaged) ctx.globalAlpha = 0.52;

  if (chompTimer > 0) {
    const pop = 1 + Math.sin((chompTimer / 0.22) * Math.PI) * 0.16;
    ctx.scale(pop, 2 - pop);
  }

  const wag = Math.sin(phase) * 0.26;

  // Back pectoral fin
  ctx.fillStyle = pal.fin;
  ctx.globalAlpha *= 0.85;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.1, -ry * 0.52, rx * 0.22, ry * 0.16, -0.45 + wag * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = camouflaged ? 0.52 : 1;

  // Multi-jointed veined caudal tail
  const tailGrad = ctx.createLinearGradient(-rx * 0.65, 0, -rx * 1.5, 0);
  tailGrad.addColorStop(0, pal.fin);
  tailGrad.addColorStop(1, pal.belly);
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.66, 0);
  ctx.quadraticCurveTo(-rx * 1.15, -ry * 0.95 + wag * 12, -rx * 1.48, -ry * 0.85 + wag * 14);
  ctx.quadraticCurveTo(-rx * 1.18, wag * 6, -rx * 1.14, wag * 6);
  ctx.quadraticCurveTo(-rx * 1.18, wag * 6, -rx * 1.48, ry * 0.85 + wag * 14);
  ctx.quadraticCurveTo(-rx * 1.15, ry * 0.95 + wag * 12, -rx * 0.66, 0);
  ctx.closePath();
  ctx.fill();

  // Flowing dorsal fin
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.1, -ry * 0.86);
  ctx.quadraticCurveTo(-rx * 0.45, -ry * 1.48, -rx * 0.64, -ry * 0.68);
  ctx.closePath();
  ctx.fill();

  // 3-stop cylindrical 2.5D body
  const bGrad = ctx.createLinearGradient(0, -ry, 0, ry);
  bGrad.addColorStop(0, pal.fin);
  bGrad.addColorStop(0.28, pal.body);
  bGrad.addColorStop(0.75, pal.body);
  bGrad.addColorStop(1, pal.belly);
  ctx.fillStyle = bGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rim highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Bramble soft spines
  if (fishId === 'bramble') {
    ctx.strokeStyle = pal.fin;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rx * 0.9, Math.sin(a) * ry * 0.9);
      ctx.lineTo(Math.cos(a) * rx * 1.15, Math.sin(a) * ry * 1.15);
      ctx.stroke();
    }
  }

  // Luma forehead lantern
  if (fishId === 'luma') {
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx * 0.42, -ry * 0.72);
    ctx.quadraticCurveTo(rx * 0.92, -ry * 1.32, rx * 1.18, -ry * 0.36);
    ctx.stroke();
    ctx.fillStyle = '#5eead4';
    ctx.beginPath();
    ctx.arc(rx * 1.18, -ry * 0.36, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clipped Pattern + subtle scale arcs
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  if (pattern === 'stripes') {
    ctx.fillStyle = pal.fin;
    ctx.globalAlpha *= 0.5;
    ctx.fillRect(-rx * 0.42, -ry, rx * 0.2, ry * 2);
    ctx.fillRect(rx * 0.02, -ry, rx * 0.2, ry * 2);
  } else if (pattern === 'spots') {
    ctx.fillStyle = pal.belly;
    ctx.globalAlpha *= 0.7;
    ctx.beginPath();
    ctx.arc(-rx * 0.26, -ry * 0.24, ry * 0.2, 0, Math.PI * 2);
    ctx.arc(rx * 0.08, ry * 0.2, ry * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'iridescent') {
    const irGrad = ctx.createLinearGradient(-rx, -ry, rx, ry);
    irGrad.addColorStop(0, 'rgba(165, 243, 252, 0.35)');
    irGrad.addColorStop(0.5, 'rgba(244, 114, 182, 0.3)');
    irGrad.addColorStop(1, 'rgba(253, 224, 71, 0.35)');
    ctx.fillStyle = irGrad;
    ctx.fillRect(-rx, -ry, rx * 2, ry * 2);
  }
  // Gill curve
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(rx * 0.16, 0, ry * 0.5, -0.7, 0.7);
  ctx.stroke();
  ctx.restore();

  // Front pectoral fin
  ctx.fillStyle = pal.fin;
  ctx.beginPath();
  ctx.ellipse(-rx * 0.06, ry * 0.48, rx * 0.25, ry * 0.17, 0.42 + wag * 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek + Chomp mouth
  ctx.fillStyle = 'rgba(251, 113, 133, 0.38)';
  ctx.beginPath();
  ctx.arc(rx * 0.36, ry * 0.22, Math.max(2.6, radius * 0.15), 0, Math.PI * 2);
  ctx.fill();

  if (chompTimer > 0) {
    ctx.fillStyle = '#881337';
    ctx.beginPath();
    ctx.ellipse(rx * 0.85, ry * 0.15, radius * 0.18, radius * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glossy 2.5D storybook eye
  const eyeX = rx * 0.48;
  const eyeY = -ry * 0.22;
  const eyeR = Math.max(3.6, radius * 0.22);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.18, eyeY, eyeR * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(eyeX + eyeR * 0.34, eyeY - eyeR * 0.24, eyeR * 0.26, 0, Math.PI * 2);
  ctx.fill();

  // 3D Hats
  if (hat === 'sailor_cap') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-rx * 0.18, -ry * 1.18, rx * 0.62, ry * 0.44, 4);
    ctx.fill();
    ctx.stroke();
  } else if (hat === 'kelp_crown') {
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(-rx * 0.22, -ry * 0.78);
    ctx.lineTo(-rx * 0.1, -ry * 1.3);
    ctx.lineTo(rx * 0.08, -ry * 0.9);
    ctx.lineTo(rx * 0.24, -ry * 1.3);
    ctx.lineTo(rx * 0.36, -ry * 0.78);
    ctx.closePath();
    ctx.fill();
  } else if (hat === 'pearl_tiara') {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(rx * 0.12, -ry * 0.98, radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (hat === 'bubble_dome') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.28, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawCreature25D(
  ctx: CanvasRenderingContext2D,
  ent: Entity,
  canEat: boolean,
  highContrast: boolean,
  time: number
): void {
  drawCastShadow(ctx, ent.x, ent.y, ent.radius * 0.9, ent.radius * 0.65, ent.angle, 9, 15);

  ctx.save();
  // Telegraph aim beam
  if (ent.aiState === 'windup') {
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.82)';
    ctx.lineWidth = 4.5;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(ent.x, ent.y);
    ctx.lineTo(ent.x + Math.cos(ent.targetAngle) * 270, ent.y + Math.sin(ent.targetAngle) * 270);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Readability halo / danger chevron
  if (canEat) {
    ctx.strokeStyle = highContrast ? '#fde047' : 'rgba(134, 239, 172, 0.62)';
    ctx.lineWidth = highContrast ? 2.6 : 1.7;
    ctx.beginPath();
    ctx.arc(ent.x, ent.y, ent.radius + 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ent.category === 'predator') {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(ent.x, ent.y - ent.radius - 14);
    ctx.lineTo(ent.x - 6, ent.y - ent.radius - 5);
    ctx.lineTo(ent.x + 6, ent.y - ent.radius - 5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.translate(ent.x, ent.y);
  ctx.rotate(ent.angle);

  const wag = Math.sin(ent.animPhase) * 0.24;
  const r = ent.radius;

  if (ent.shape === 'jelly') {
    ctx.rotate(-ent.angle);
    const jGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.4, 2, 0, -4, r);
    jGrad.addColorStop(0, '#fdf4ff');
    jGrad.addColorStop(0.55, ent.primaryColor);
    jGrad.addColorStop(1, '#701a75');
    ctx.fillStyle = jGrad;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(0, -4, r * 0.88, Math.PI, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = ent.accentColor;
    ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -4);
      ctx.quadraticCurveTo(i * 6 + Math.sin(time * 4.5 + i) * 7, 11, i * 6, 23);
      ctx.stroke();
    }
  } else if (ent.shape === 'crab') {
    ctx.strokeStyle = ent.primaryColor;
    ctx.lineWidth = 3.2;
    for (let s = -1; s <= 1; s += 2) {
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 7, s * r * 0.5);
        ctx.lineTo(i * 12, s * r * 0.96 + Math.sin(ent.animPhase + i) * 3);
        ctx.stroke();
      }
    }
    const cGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, 3, 0, 0, r);
    cGrad.addColorStop(0, ent.accentColor);
    cGrad.addColorStop(0.5, ent.primaryColor);
    cGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = cGrad;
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
    for (let seg = 6; seg >= 0; seg--) {
      const sx = -seg * r * 0.36;
      const sy = Math.sin(ent.animPhase - seg * 0.75) * 6;
      const sr = r * (0.56 - seg * 0.06);
      const eGrad = ctx.createRadialGradient(sx, sy - sr * 0.3, 1, sx, sy, sr);
      eGrad.addColorStop(0, ent.accentColor);
      eGrad.addColorStop(1, ent.primaryColor);
      ctx.fillStyle = eGrad;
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
    const openAmt = 0.28 + 0.25 * Math.sin(time * 2.5 + ent.uid);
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
    const pGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, r * 0.3);
    pGrad.addColorStop(0, '#ffffff');
    pGrad.addColorStop(1, '#fef08a');
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (ent.shape === 'berry' || ent.shape === 'plankton') {
    const bGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
    bGrad.addColorStop(0, '#ffffff');
    bGrad.addColorStop(0.4, ent.accentColor);
    bGrad.addColorStop(1, ent.primaryColor);
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    if (ent.shape === 'plankton') {
      ctx.strokeStyle = ent.accentColor;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 + wag;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
        ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18);
        ctx.stroke();
      }
    }
  } else {
    const tailLen = ent.shape === 'pike' ? 1.45 : 1.28;
    ctx.fillStyle = ent.accentColor;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(-r * tailLen, -r * 0.56 + wag * 10);
    ctx.lineTo(-r * (tailLen - 0.2), 0);
    ctx.lineTo(-r * tailLen, r * 0.56 + wag * 10);
    ctx.closePath();
    ctx.fill();

    if (ent.category === 'predator') {
      ctx.fillStyle = ent.accentColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.25, -r * 0.52);
      ctx.lineTo(-r * 0.55, -r * 0.94);
      ctx.lineTo(r * 0.15, -r * 0.55);
      ctx.closePath();
      ctx.fill();
    }

    const bodyGrad = ctx.createLinearGradient(0, -r * 0.65, 0, r * 0.65);
    bodyGrad.addColorStop(0, ent.primaryColor);
    bodyGrad.addColorStop(0.65, ent.primaryColor);
    bodyGrad.addColorStop(1, ent.accentColor);
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    const rx = ent.shape === 'pike' ? r * 1.24 : r;
    const ry = ent.shape === 'pike' ? r * 0.45 : r * 0.68;
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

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

    ctx.fillStyle = ent.eyeColor;
    ctx.beginPath();
    ctx.arc(r * 0.46, -r * 0.18, Math.max(2.5, r * 0.18), 0, Math.PI * 2);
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
    ctx.fillText('SERSEMLEDİ', ent.x, ent.y - ent.radius - 14);
  }
}

export function drawGuardian25D(ctx: CanvasRenderingContext2D, g: GuardianState): void {
  // Orbiting Harmony Pearls
  for (const pearl of g.pearls) {
    if (pearl.collected) continue;
    const py = pearl.y + Math.sin(pearl.phase) * 5;
    drawCastShadow(ctx, pearl.x, py, 12, 7, 0, 5, 11);
    ctx.save();
    const glow = ctx.createRadialGradient(pearl.x, py, 2, pearl.x, py, 24);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.5, '#fef08a');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pearl.x, py, 24, 0, Math.PI * 2);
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

  drawCastShadow(ctx, g.x, g.y, g.radius * 1.15, g.radius * 0.85, g.angle, 16, 26);

  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.angle);

  if (g.defId === 'king_pelagia') {
    const wing = Math.sin(g.animPhase * 0.9) * 9;
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-g.radius * 0.7, 0);
    ctx.quadraticCurveTo(-g.radius * 1.4, wing, -g.radius * 1.88, -wing * 0.5);
    ctx.stroke();

    const rayGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, g.radius * 1.25);
    rayGrad.addColorStop(0, '#bae6fd');
    rayGrad.addColorStop(0.55, '#0284c7');
    rayGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(g.radius * 1.16, 0);
    ctx.quadraticCurveTo(g.radius * 0.1, -g.radius * 1.38 - wing, -g.radius * 0.55, -g.radius * 1.16);
    ctx.lineTo(-g.radius * 0.86, 0);
    ctx.lineTo(-g.radius * 0.55, g.radius * 1.16);
    ctx.quadraticCurveTo(g.radius * 0.1, g.radius * 1.38 + wing, g.radius * 1.16, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  } else {
    const mawGrad = ctx.createRadialGradient(8, -6, 8, 0, 0, g.radius * 1.12);
    mawGrad.addColorStop(0, '#fed7aa');
    mawGrad.addColorStop(0.55, '#ea580c');
    mawGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = mawGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, g.radius * 1.12, g.radius * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(g.radius * 0.45, -14, 7.5, 0, Math.PI * 2);
  ctx.arc(g.radius * 0.45, 14, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(g.radius * 0.49, -14, 3.4, 0, Math.PI * 2);
  ctx.arc(g.radius * 0.49, 14, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (g.aiState === 'stunned') {
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SERSEMLEDİ — İNCİLERİ TOPLA!', g.x, g.y - g.radius - 18);
  }
}
