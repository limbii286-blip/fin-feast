import { REGIONS } from '../data/regions';
import { UPGRADE_MAP } from '../data/upgrades';
import type { Simulation } from '../engine/Simulation';
import { iconSvg } from './Icons';

export class HudView {
  private root: HTMLElement;
  private onPause: () => void;
  private onToggleMute: () => void;
  private onSkipTutorial: () => void;

  constructor(
    root: HTMLElement,
    onPause: () => void,
    onToggleMute: () => void,
    onSkipTutorial: () => void
  ) {
    this.root = root;
    this.onPause = onPause;
    this.onToggleMute = onToggleMute;
    this.onSkipTutorial = onSkipTutorial;
  }

  clear(): void {
    this.root.innerHTML = '';
  }

  render(sim: Simulation, muted: boolean, hintText: string | null): void {
    const p = sim.player;
    const w = sim.world;
    const reg = REGIONS[w.regionId];

    const heartsHtml = Array.from({ length: p.maxHearts }, (_, i) => {
      const full = i < p.hearts;
      return `<span class="heart-slot" style="opacity:${full ? 1 : 0.35}">${iconSvg(full ? 'heart' : 'heartEmpty', 18)}</span>`;
    }).join('');

    const shieldBadge =
      p.shellShieldReady || p.bubbleShieldTimer > 0
        ? `<span class="badge badge-common" title="1 darbeyi emer">${iconSvg('shield', 13)} Kalkan</span>`
        : '';

    const comboBadge =
      p.comboCount >= 2
        ? `<span class="badge badge-rare" title="Şölen Kombo Serisi">${iconSvg('sparkles', 13)} x${p.comboCount}</span>`
        : '';

    const dashPct =
      p.dashCooldown <= 0
        ? 100
        : Math.max(0, Math.round((1 - p.dashCooldown / (p.dashCooldownMax * p.stats.dashCooldownMult)) * 100));

    const growthPct = Math.min(100, Math.round((p.growth / p.growthToNext) * 100));

    let goalHtml = '';
    if (w.isTutorial) {
      const tutLabels: Record<typeof sim.tutorialStep, string> = {
        move: 'Etrafta yüz (WASD / Oklar / Sürükle)',
        eat: `4 küçük ikram ye (${sim.tutorialEaten}/4)`,
        dash: 'Atılım için Boşluk / Sağ Tık kullan!',
        gate: 'Parlayan Çıkış Portalına yüz!'
      };
      goalHtml = `<span class="row-inline">${iconSvg('tutorial', 16)} ${tutLabels[sim.tutorialStep]}</span>
        <button class="btn btn-secondary" id="hud-skip-tut" style="padding:4px 10px;font-size:0.8rem">Atla</button>`;
    } else if (w.guardian) {
      goalHtml = w.exitGate.open
        ? `<span class="row-inline" style="color:#86efac">${iconSvg('check', 16)} Çıkış Portalı Açık — Kapıya Yüz!</span>`
        : `<span class="row-inline">${iconSvg('crown', 16)} ${w.guardian.name}: Uyum <strong>%${w.guardian.harmony}</strong></span>`;
    } else {
      const zonePct = w.exitGate.open
        ? 100
        : Math.min(99, Math.round((sim.zoneGrowth / Math.max(1, w.growthGoal)) * 100));
      goalHtml = w.exitGate.open
        ? `<span class="row-inline" style="color:#86efac">${iconSvg('check', 16)} Çıkış Portalı Açık!</span>`
        : `<span class="row-inline">${iconSvg('wave', 16)} Bölge Doygunluğu: <strong>%${zonePct}</strong></span>`;
    }

    const objHtml = w.objective
      ? `<div class="hud-pill" style="font-size:0.84rem">
          <span class="row-inline">${iconSvg(
            w.objective.completed ? 'check' : w.objective.failed ? 'cross' : 'target',
            15
          )} ${w.objective.title}: ${
            w.objective.completed
              ? 'Tamamlandı!'
              : w.objective.failed
                ? 'Kaçırıldı'
                : `${w.objective.progress}/${w.objective.target}`
          }</span>
        </div>`
      : '';

    const upgradesHtml = p.upgrades
      .map((id) => {
        const u = UPGRADE_MAP[id];
        return u ? `<span class="hud-upg-ico" title="${u.name}: ${u.description}">${iconSvg(u.icon, 16)}</span>` : '';
      })
      .join('');

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <div class="row-inline" style="gap:3px">${heartsHtml} ${shieldBadge} ${comboBadge}</div>
          <div>
            <div style="font-size:0.74rem;color:var(--text-muted)">Boyut ${p.sizeTier.toFixed(1)}</div>
            <div class="bar-wrap"><div class="bar-fill" style="width:${growthPct}%;background:var(--accent-gold)"></div></div>
          </div>
          <div>
            <div style="font-size:0.74rem;color:var(--text-muted)">Atılım ${dashPct === 100 ? 'Hazır' : '%' + dashPct}</div>
            <div class="bar-wrap" style="width:74px"><div class="bar-fill" style="width:${dashPct}%;background:var(--accent-sky)"></div></div>
          </div>
        </div>

        <div class="stack-v" style="align-items:center;gap:6px">
          <div class="hud-pill">
            <span><strong>${w.isTutorial ? 'Eğitim Koyu' : `${reg.name} (${w.zoneIndex}/${w.totalZones})`}</strong></span>
            <span style="opacity:0.35">|</span>
            ${goalHtml}
          </div>
          ${objHtml}
        </div>

        <div class="hud-pill">
          <span class="row-inline" style="font-weight:800;color:#fef08a">${iconSvg('shell', 16)} ${sim.totalShellsInRun}</span>
          ${upgradesHtml ? `<span class="row-inline" style="gap:4px">| ${upgradesHtml}</span>` : ''}
          <button class="btn btn-secondary btn-icon" id="hud-mute-btn" aria-label="Sesi Kapat/Aç">${iconSvg(muted ? 'volumeOff' : 'volumeOn', 16)}</button>
          <button class="btn btn-secondary btn-icon" id="hud-pause-btn" aria-label="Oyunu Duraklat">${iconSvg('pause', 16)}</button>
        </div>
      </div>
      ${hintText ? `<div class="hud-hint">${hintText}</div>` : ''}
    `;

    this.root.querySelector('#hud-pause-btn')?.addEventListener('click', this.onPause);
    this.root.querySelector('#hud-mute-btn')?.addEventListener('click', this.onToggleMute);
    this.root.querySelector('#hud-skip-tut')?.addEventListener('click', this.onSkipTutorial);
  }
}
