import { UPGRADE_MAP } from '../data/upgrades';
import { REGIONS } from '../data/regions';
import type { RouteOption, UpgradeDef } from '../types/game';
import { iconSvg } from './Icons';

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
          <span class="badge badge-${u.rarity}">${u.rarity}</span>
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
        <h2 style="font-size:1.5rem;margin-bottom:4px">Choose an Ocean Reward</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:0.92rem">
          Pick one upgrade (press 1, 2, or 3) before swimming onward.
        </p>
        <div class="grid-3">${cardsHtml}</div>
        <div class="row" style="margin-top:16px;justify-content:space-between">
          <div class="row">
            <button class="btn btn-secondary row-inline" id="reroll-btn" ${rerollsLeft <= 0 ? 'disabled' : ''}>
              ${iconSvg('reroll', 16)} Reroll (${rerollsLeft} left)
            </button>
            ${
              canRestHeal
                ? `<button class="btn btn-primary row-inline" id="rest-heal-btn">${iconSvg('heal', 16)} Tidepool Rest (+1 Heart instead)</button>`
                : ''
            }
          </div>
          <span style="font-size:0.82rem;color:var(--text-muted)">Tip: Upgrades combine across your run!</span>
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
            <span class="row-inline" style="gap:2px" title="Danger level ${opt.dangerLevel}/3">${dangerIcons}</span>
          </div>
          <div style="font-size:1.2rem;font-weight:800">${reg.name}</div>
          <div style="font-size:0.86rem;color:#7dd3fc">${reg.subtitle}</div>
          <p style="font-size:0.86rem;color:var(--text-muted);line-height:1.4">${opt.description}</p>
          ${
            hasSignpost
              ? `<div style="font-size:0.8rem;color:#fde047" class="row-inline">${iconSvg('signpost', 14)} Signpost: ${
                  opt.guaranteedGrotto ? 'Secret Grotto ahead' : 'Healing Kelp ahead'
                }</div>`
              : ''
          }
          <div style="margin-top:auto;padding-top:6px;font-weight:700;color:var(--accent-seafoam)">
            Dive into ${reg.name} →
          </div>
        </button>
      `;
      })
      .join('');

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:740px">
        <h2 style="font-size:1.5rem;margin-bottom:4px">Choose Next Route (Zone ${zoneIndex}/${totalZones})</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;font-size:0.92rem">
          Pick a safer current or brave wilder waters for richer rewards (press 1 or 2).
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
