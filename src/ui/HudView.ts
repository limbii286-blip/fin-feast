import { REGIONS } from '../data/regions';
import { UPGRADE_MAP } from '../data/upgrades';
import type { Simulation } from '../engine/Simulation';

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
      return `<span style="font-size:1.15rem;opacity:${full ? 1 : 0.25}">${full ? '❤️' : '🤍'}</span>`;
    }).join('');

    const shieldBadge =
      p.shellShieldReady || p.bubbleShieldTimer > 0
        ? `<span class="badge badge-common" title="Absorbs 1 hit">🛡️ Shield</span>`
        : '';

    const dashPct =
      p.dashCooldown <= 0
        ? 100
        : Math.max(0, Math.round((1 - p.dashCooldown / (p.dashCooldownMax * p.stats.dashCooldownMult)) * 100));

    const growthPct = Math.min(100, Math.round((p.growth / p.growthToNext) * 100));

    let goalHtml = '';
    if (w.isTutorial) {
      const tutLabels: Record<typeof sim.tutorialStep, string> = {
        move: 'Swim around (WASD / Arrows / Drag)',
        eat: `Eat 4 small treats (${sim.tutorialEaten}/4)`,
        dash: 'Press Space / Right-Click to Dash!',
        gate: 'Swim into the glowing Exit Gate!'
      };
      goalHtml = `<span>🎓 ${tutLabels[sim.tutorialStep]}</span>
        <button class="btn btn-secondary" id="hud-skip-tut" style="padding:4px 10px;font-size:0.8rem">Skip</button>`;
    } else if (w.guardian) {
      goalHtml = `<span>👑 ${w.guardian.name}: Harmony <strong>${w.guardian.harmony}%</strong></span>`;
    } else {
      const zonePct = w.exitGate.open
        ? 100
        : Math.min(99, Math.round((sim.zoneGrowth / Math.max(1, w.growthGoal)) * 100));
      goalHtml = `<span>${w.exitGate.open ? '✅ Exit Open!' : `🌊 Zone Feed: ${zonePct}%`}</span>`;
    }

    const objHtml = w.objective
      ? `<div class="hud-pill" style="font-size:0.85rem">
          <span>${w.objective.completed ? '✅' : w.objective.failed ? '❌' : '🎯'} ${w.objective.title}: ${
            w.objective.completed
              ? 'Done!'
              : w.objective.failed
                ? 'Missed'
                : `${w.objective.progress}/${w.objective.target}`
          }</span>
        </div>`
      : '';

    const upgradesHtml = p.upgrades
      .map((id) => {
        const u = UPGRADE_MAP[id];
        return u ? `<span title="${u.name}: ${u.description}" style="font-size:1.1rem">${u.icon}</span>` : '';
      })
      .join('');

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-pill">
          <div>${heartsHtml} ${shieldBadge}</div>
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted)">Size Tier ${p.sizeTier.toFixed(1)}</div>
            <div class="bar-wrap"><div class="bar-fill" style="width:${growthPct}%;background:var(--accent-gold)"></div></div>
          </div>
          <div>
            <div style="font-size:0.75rem;color:var(--text-muted)">Dash ${dashPct === 100 ? 'Ready' : dashPct + '%'}</div>
            <div class="bar-wrap" style="width:76px"><div class="bar-fill" style="width:${dashPct}%;background:var(--accent-sky)"></div></div>
          </div>
        </div>

        <div class="stack-v" style="align-items:center">
          <div class="hud-pill">
            <span><strong>${w.isTutorial ? 'Tutorial Cove' : `${reg.name} (${w.zoneIndex}/${w.totalZones})`}</strong></span>
            <span>|</span>
            ${goalHtml}
          </div>
          ${objHtml}
        </div>

        <div class="hud-pill">
          <span style="font-weight:800;color:#fef08a">🐚 ${sim.totalShellsInRun}</span>
          ${upgradesHtml ? `<span>| ${upgradesHtml}</span>` : ''}
          <button class="btn btn-secondary" id="hud-mute-btn" style="padding:5px 10px" aria-label="Toggle Mute">${muted ? '🔇' : '🔊'}</button>
          <button class="btn btn-secondary" id="hud-pause-btn" style="padding:5px 10px" aria-label="Pause Game">⏸</button>
        </div>
      </div>
      ${hintText ? `<div class="hud-hint">${hintText}</div>` : ''}
    `;

    this.root.querySelector('#hud-pause-btn')?.addEventListener('click', this.onPause);
    this.root.querySelector('#hud-mute-btn')?.addEventListener('click', this.onToggleMute);
    this.root.querySelector('#hud-skip-tut')?.addEventListener('click', this.onSkipTutorial);
  }
}
