import { HudView } from './HudView';
import { iconSvg } from './Icons';
import { ReefView, type ExpeditionLaunchConfig } from './ReefView';
import { ResultsView } from './ResultsView';
import { SettingsView } from './SettingsView';
import { UpgradeRouteView } from './UpgradeRouteView';
import type { InputManager } from '../engine/InputManager';
import type { Simulation } from '../engine/Simulation';
import type { RouteOption, RunSummary, SaveData, UpgradeDef } from '../types/game';

export class UIManager {
  private hudRoot: HTMLElement;
  private overlayRoot: HTMLElement;
  private toastRoot: HTMLElement;
  private touchRoot: HTMLElement;

  readonly hud: HudView;
  readonly reef: ReefView;
  readonly upgradeRoute: UpgradeRouteView;
  readonly settings: SettingsView;
  readonly results: ResultsView;

  private touchWired = false;

  constructor(
    onPause: () => void,
    onToggleMute: () => void,
    onSkipTutorial: () => void
  ) {
    this.hudRoot = document.getElementById('hud-root')!;
    this.overlayRoot = document.getElementById('overlay-root')!;
    this.toastRoot = document.getElementById('toast-root')!;
    this.touchRoot = document.getElementById('touch-controls')!;

    this.hud = new HudView(this.hudRoot, onPause, onToggleMute, onSkipTutorial);
    this.reef = new ReefView(this.overlayRoot);
    this.upgradeRoute = new UpgradeRouteView(this.overlayRoot);
    this.settings = new SettingsView(this.overlayRoot);
    this.results = new ResultsView(this.overlayRoot);
  }

  clearOverlay(): void {
    this.overlayRoot.innerHTML = '';
  }

  clearHud(): void {
    this.hud.clear();
  }

  showToast(message: string): void {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.toastRoot.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  }

  renderTitle(
    tutorialDone: boolean,
    onPlay: () => void,
    onTutorial: () => void,
    onSettings: () => void
  ): void {
    this.clearHud();
    this.setTouchControlsVisible(false);
    this.overlayRoot.innerHTML = `
      <div class="panel title-card">
        <div style="margin-bottom:8px">${iconSvg('emblem', 68)}</div>
        <h1 class="title-logo">FIN'N FEAST</h1>
        <p class="title-sub">
          A cozy, bite-sized ocean roguelike. Swim through living reefs, feast on smaller creatures,
          outsmart playful predators, and grow your home cove.
        </p>
        <div class="stack-v" style="align-items:center">
          <button class="btn btn-primary btn-lg" id="title-play-btn" style="width:240px">
            ${tutorialDone ? 'Enter Lantern Cove' : 'Start Adventure'}
          </button>
          <button class="btn btn-secondary" id="title-tut-btn" style="width:240px">
            ${tutorialDone ? 'Replay Short Tutorial' : 'Play Short Tutorial'}
          </button>
          <button class="btn btn-secondary row-inline" id="title-set-btn" style="width:240px;justify-content:center">
            ${iconSvg('settings', 16)} Settings & Guide
          </button>
        </div>
      </div>
    `;

    this.overlayRoot.querySelector('#title-play-btn')?.addEventListener('click', onPlay);
    this.overlayRoot.querySelector('#title-tut-btn')?.addEventListener('click', onTutorial);
    this.overlayRoot.querySelector('#title-set-btn')?.addEventListener('click', onSettings);
  }

  renderPause(onResume: () => void, onSettings: () => void, onQuit: () => void): void {
    this.setTouchControlsVisible(false);
    this.overlayRoot.innerHTML = `
      <div class="panel title-card" style="max-width:400px">
        <h2 style="font-size:1.7rem;margin-bottom:8px">Expedition Paused</h2>
        <p style="color:var(--text-muted);margin-bottom:18px;font-size:0.9rem">
          Take a breath in the calm water.
        </p>
        <div class="stack-v" style="align-items:center">
          <button class="btn btn-primary btn-lg" id="pause-resume-btn" style="width:220px">Resume</button>
          <button class="btn btn-secondary row-inline" id="pause-set-btn" style="width:220px;justify-content:center">${iconSvg('settings', 16)} Settings & Guide</button>
          <button class="btn btn-danger" id="pause-quit-btn" style="width:220px">Return to Home Reef</button>
        </div>
      </div>
    `;
    this.overlayRoot.querySelector('#pause-resume-btn')?.addEventListener('click', onResume);
    this.overlayRoot.querySelector('#pause-set-btn')?.addEventListener('click', onSettings);
    this.overlayRoot.querySelector('#pause-quit-btn')?.addEventListener('click', onQuit);
  }

  renderHud(sim: Simulation, muted: boolean, hintText: string | null): void {
    this.hud.render(sim, muted, hintText);
  }

  renderReef(
    save: SaveData,
    onLaunch: (cfg: ExpeditionLaunchConfig) => void,
    onTutorial: () => void,
    onSettings: () => void,
    onSaveMutated: () => void
  ): void {
    this.clearHud();
    this.setTouchControlsVisible(false);
    this.reef.render(save, onLaunch, onTutorial, onSettings, onSaveMutated);
  }

  renderUpgradePicker(
    choices: UpgradeDef[],
    rerollsLeft: number,
    canRestHeal: boolean,
    onPick: (id: string) => void,
    onReroll: () => void,
    onRestHeal: () => void
  ): void {
    this.setTouchControlsVisible(false);
    this.upgradeRoute.renderUpgradePicker(choices, rerollsLeft, canRestHeal, onPick, onReroll, onRestHeal);
  }

  renderRoutePicker(
    options: [RouteOption, RouteOption],
    zoneIndex: number,
    totalZones: number,
    hasSignpost: boolean,
    onSelect: (opt: RouteOption) => void
  ): void {
    this.setTouchControlsVisible(false);
    this.upgradeRoute.renderRoutePicker(options, zoneIndex, totalZones, hasSignpost, onSelect);
  }

  renderResults(summary: RunSummary, onPlayAgain: () => void, onReturnReef: () => void): void {
    this.clearHud();
    this.setTouchControlsVisible(false);
    this.results.render(summary, onPlayAgain, onReturnReef);
  }

  renderSettings(
    save: SaveData,
    input: InputManager,
    onChange: () => void,
    onClose: () => void,
    onResetSave?: () => void
  ): void {
    this.settings.render(save.settings, input, onChange, onClose, onResetSave);
  }

  setTouchControlsVisible(visible: boolean, input?: InputManager): void {
    if (!visible) {
      this.touchRoot.innerHTML = '';
      this.touchWired = false;
      return;
    }
    if (this.touchWired || !input) return;
    this.touchWired = true;
    this.touchRoot.innerHTML = `
      <div class="touch-joystick-base" id="joy-base">
        <div class="touch-joystick-knob" id="joy-knob"></div>
      </div>
      <button class="touch-dash-btn" id="touch-dash">DASH</button>
    `;

    const base = this.touchRoot.querySelector('#joy-base') as HTMLElement;
    const knob = this.touchRoot.querySelector('#joy-knob') as HTMLElement;
    const dashBtn = this.touchRoot.querySelector('#touch-dash') as HTMLElement;

    let activeId: number | null = null;
    const updateJoy = (clientX: number, clientY: number) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.38;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      input.setTouchSteer(dx / maxR, dy / maxR);
    };

    base.addEventListener('pointerdown', (e) => {
      activeId = e.pointerId;
      base.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId === activeId) updateJoy(e.clientX, e.clientY);
    });
    const resetJoy = (e: PointerEvent) => {
      if (e.pointerId === activeId) {
        activeId = null;
        knob.style.transform = 'translate(0px, 0px)';
        input.setTouchSteer(0, 0);
      }
    };
    base.addEventListener('pointerup', resetJoy);
    base.addEventListener('pointercancel', resetJoy);

    dashBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.triggerDash();
    });
  }
}
