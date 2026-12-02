import { UPGRADE_MAP } from '../data/upgrades';
import { REGIONS } from '../data/regions';
import type { RouteOption, UpgradeDef, UpgradeRarity } from '../types/game';
import { iconSvg } from './Icons';

const RARITY_LABELS: Record<UpgradeRarity, string> = {
  common: 'Sıradan',
  rare: 'Nadir',
  mutation: 'Mutasyon'
};

export class UpgradeRouteView {
  private root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  renderUpgradePicker(
    choices: UpgradeDef[],
    rerollsLeft: number,
    canRestHeal: boolean,
    onPick: (id: string) => void,
    onReroll: () => void,
    onRestHeal: () => void
  ): void {
    const cardsHtml = choices
      .map(
        (u, idx) => `
      <button class="card upgrade-card" data-upgrade-id="${u.id}">
        <div class="row" style="justify-content:space-between;width:100%">
          <span class="icon-badge">${iconSvg(u.icon, 24)}</span>
          <span class="badge badge-${u.rarity}">${RARITY_LABELS[u.rarity]}</span>
        </div>
        <div style="font-size:1.05rem;font-weight:800">${idx + 1}. ${u.name}</div>
        <div style="font-size:0.88rem;color:var(--text-muted);line-height:1.4">${u.description}</div>
        ${u.tradeOff ? `<div style="font-size:0.82rem;color:#fda4af;font-weight:600">${u.tradeOff}</div>` : ''}
        ${u.synergyHint ? `<div style="font-size:0.78rem;color:#86efac" class="row-inline">${iconSvg('sparkles', 13)} ${u.synergyHint}</div>` : ''}
      </button>
    `
      )
      .join('');

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:820px">
        <h2 style="font-size:1.5rem;margin-bottom:4px">Bir Okyanus Ödülü Seç</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:0.92rem">
          Devam etmeden önce bir geliştirme seç (1, 2 veya 3 tuşuna bas).
        </p>
        <div class="grid-3">${cardsHtml}</div>
        <div class="row" style="margin-top:16px;justify-content:space-between">
          <div class="row">
            <button class="btn btn-secondary row-inline" id="reroll-btn" ${rerollsLeft <= 0 ? 'disabled' : ''}>
              ${iconSvg('reroll', 16)} Yenile (${rerollsLeft} hak)
            </button>
            ${
              canRestHeal
                ? `<button class="btn btn-primary row-inline" id="rest-heal-btn">${iconSvg('heal', 16)} Gelgit Dinlenmesi (Bunun yerine +1 Kalp)</button>`
                : ''
            }
          </div>
          <span style="font-size:0.82rem;color:var(--text-muted)">İpucu: Geliştirmeler sefer boyunca birleşir!</span>
        </div>
      </div>
    `;

    this.root.querySelectorAll<HTMLElement>('[data-upgrade-id]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.upgradeId;
        if (id && UPGRADE_MAP[id]) onPick(id);
      });
    });
    this.root.querySelector('#reroll-btn')?.addEventListener('click', onReroll);
    this.root.querySelector('#rest-heal-btn')?.addEventListener('click', onRestHeal);
  }

  renderRoutePicker(
    options: [RouteOption, RouteOption],
    zoneIndex: number,
    totalZones: number,
    hasSignpost: boolean,
    onSelect: (opt: RouteOption) => void
  ): void {
    const cardsHtml = options
      .map((opt, idx) => {
        const reg = REGIONS[opt.regionId];
        const dangerIcons = Array.from({ length: opt.dangerLevel }, () => iconSvg('warning', 16)).join('');
        return `
        <button class="card upgrade-card" data-route-idx="${idx}">
          <div class="row" style="justify-content:space-between;width:100%">
            <span class="badge ${opt.id === 'calm' ? 'badge-common' : 'badge-rare'}">${idx + 1}. ${opt.label}</span>
            <span class="row-inline" style="gap:2px" title="Tehlike seviyesi ${opt.dangerLevel}/3">${dangerIcons}</span>
          </div>
          <div style="font-size:1.2rem;font-weight:800">${reg.name}</div>
          <div style="font-size:0.86rem;color:#7dd3fc">${reg.subtitle}</div>
          <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.4">${opt.description}</p>
          ${
            hasSignpost
              ? `<div style="font-size:0.8rem;color:#fde047" class="row-inline">${iconSvg('signpost', 14)} Tabela: ${
                  opt.guaranteedGrotto ? 'İleride Gizli Mağara var' : 'İleride İyileştirici Yosun var'
                }</div>`
              : ''
          }
          <div style="margin-top:auto;padding-top:6px;font-weight:700;color:var(--accent-seafoam)">
            ${reg.name} bölgesine dal →
          </div>
        </button>
      `;
      })
      .join('');

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:740px">
        <h2 style="font-size:1.5rem;margin-bottom:4px">Sonraki Rotayı Seç (Bölge ${zoneIndex}/${totalZones})</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:0.92rem">
          Daha güvenli bir akıntı seç ya da zengin ödüller için hırçın sulara dal (1 veya 2’ye bas).
        </p>
        <div class="grid-2">${cardsHtml}</div>
      </div>
    `;

    this.root.querySelectorAll<HTMLElement>('[data-route-idx]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = Number(el.dataset.routeIdx);
        onSelect(options[idx]);
      });
    });
  }
}
