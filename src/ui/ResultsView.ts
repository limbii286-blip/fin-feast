import { UPGRADE_MAP } from '../data/upgrades';
import type { RunSummary } from '../types/game';
import { iconSvg } from './Icons';

export class ResultsView {
  private root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  render(summary: RunSummary, onPlayAgain: () => void, onReturnReef: () => void): void {
    const upgradesHtml =
      summary.upgrades.length > 0
        ? summary.upgrades
            .map((id) => {
              const u = UPGRADE_MAP[id];
              return u
                ? `<span class="badge badge-${u.rarity}">${iconSvg(u.icon, 14)} ${u.name}</span>`
                : '';
            })
            .join(' ')
        : '<span style="color:var(--text-muted);font-size:0.88rem">Geliştirme alınmadı</span>';

    const newAchHtml =
      summary.newAchievements.length > 0
        ? `<div class="card" style="border-color:var(--accent-gold)">
            <strong class="row-inline">${iconSvg('badge', 16)} Yeni Rozetler Açıldı:</strong>
            <div class="row">${summary.newAchievements.map((a) => `<span class="badge badge-rare">${a}</span>`).join('')}</div>
          </div>`
        : '';

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:640px">
        <div style="text-align:center;margin-bottom:16px">
          <div style="margin-bottom:6px">${iconSvg(summary.victory ? 'crown' : 'shell', 44)}</div>
          <h2 style="font-size:1.7rem;color:${summary.victory ? '#86efac' : '#fef08a'}">
            ${summary.victory ? 'Sefer Tamamlandı!' : 'Fener Koyu’na Dönüldü'}
          </h2>
          <p style="color:var(--text-muted);font-size:0.92rem">
            ${
              summary.victory
                ? 'Kral Pelagia sakinleşti ve tüm resif zaferini kutluyor!'
                : 'Topladığın kabuklar ve keşiflerin ana resifinde güvende.'
            }
          </p>
        </div>

        <div class="grid-2" style="margin-bottom:14px">
          <div class="card">
            <div>Geçilen Bölge: <strong>${summary.zonesCleared}/${summary.totalZones}</strong></div>
            <div>Yenilen Av: <strong>${summary.preyEaten}</strong></div>
            <div>En Yüksek Boyut: <strong>${summary.peakSizeTier.toFixed(1)}</strong></div>
          </div>
          <div class="card">
            <div class="row-inline">Kazanılan Kabuk: <strong style="color:#fef08a" class="row-inline">+${summary.shellsEarned} ${iconSvg('shell', 15)}</strong></div>
            <div>Tamamlanan Görev: <strong>${summary.objectivesCompleted}</strong></div>
            <div>Sefer Puanı: <strong>${summary.score}</strong></div>
          </div>
        </div>

        <div class="card" style="margin-bottom:12px">
          <strong>Sefer Geliştirmeleri</strong>
          <div class="row">${upgradesHtml}</div>
        </div>

        ${newAchHtml}

        <div class="row" style="justify-content:center;margin-top:18px;gap:14px">
          <button class="btn btn-primary btn-lg" id="res-again-btn">Yeniden Denize Açıl</button>
          <button class="btn btn-secondary btn-lg" id="res-reef-btn">Ana Resif</button>
        </div>
      </div>
    `;

    this.root.querySelector('#res-again-btn')?.addEventListener('click', onPlayAgain);
    this.root.querySelector('#res-reef-btn')?.addEventListener('click', onReturnReef);
  }
}
