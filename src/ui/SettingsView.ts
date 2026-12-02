import { DEFAULT_KEYBINDINGS } from '../persistence/SaveManager';
import { formatKeyCode, type InputManager } from '../engine/InputManager';
import type { ControlMode, KeyBindings, SettingsData } from '../types/game';

export class SettingsView {
  private root: HTMLElement;
  private activeTab: 'audio_controls' | 'guide' = 'audio_controls';
  private capturingKey: keyof KeyBindings | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  render(
    settings: SettingsData,
    input: InputManager,
    onChange: () => void,
    onClose: () => void,
    onResetSave?: () => void
  ): void {
    const kbRows: Array<{ key: keyof KeyBindings; label: string }> = [
      { key: 'up', label: 'Swim Up' },
      { key: 'down', label: 'Swim Down' },
      { key: 'left', label: 'Swim Left' },
      { key: 'right', label: 'Swim Right' },
      { key: 'dash', label: 'Dash' },
      { key: 'pause', label: 'Pause' }
    ];

    const bodyHtml =
      this.activeTab === 'audio_controls'
        ? `
      <div class="grid-2">
        <div class="card">
          <h3>Audio Mixer</h3>
          ${this.sliderRow('Master', 'masterVolume', 'masterMuted', settings)}
          ${this.sliderRow('Music', 'musicVolume', 'musicMuted', settings)}
          ${this.sliderRow('Water Ambience', 'ambienceVolume', 'ambienceMuted', settings)}
          ${this.sliderRow('Sound Effects', 'sfxVolume', 'sfxMuted', settings)}
        </div>
        <div class="card">
          <h3>Controls & Accessibility</h3>
          <label style="font-size:0.86rem">Control Mode
            <select id="ctrl-mode" class="btn btn-secondary" style="width:100%;margin-top:4px;text-align:left">
              ${(
                [
                  ['hybrid', 'Hybrid (Keyboard + Mouse Drag)'],
                  ['keyboard', 'Keyboard Only'],
                  ['mouse_follow', 'Mouse Follow'],
                  ['touch_joystick', 'Touch Virtual Joystick'],
                  ['touch_drag', 'Touch Drag-to-Steer']
                ] as Array<[ControlMode, string]>
              )
                .map(([v, l]) => `<option value="${v}" ${settings.controlMode === v ? 'selected' : ''}>${l}</option>`)
                .join('')}
            </select>
          </label>
          <label style="font-size:0.86rem">Screen Shake (${Math.round(settings.screenShake * 100)}%)
            <input type="range" id="shake-range" min="0" max="100" value="${Math.round(settings.screenShake * 100)}" style="width:100%" />
          </label>
          <label class="row" style="font-size:0.88rem;cursor:pointer">
            <input type="checkbox" id="chk-reduced-fx" ${settings.reducedFx ? 'checked' : ''} /> Reduced Visual Effects
          </label>
          <label class="row" style="font-size:0.88rem;cursor:pointer">
            <input type="checkbox" id="chk-contrast" ${settings.highContrastShapes ? 'checked' : ''} /> High-Contrast Shape Indicators
          </label>
        </div>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row" style="justify-content:space-between">
          <h3>Keybindings</h3>
          <button class="btn btn-secondary" id="reset-keys-btn" style="padding:5px 10px;font-size:0.8rem">Reset Keys</button>
        </div>
        <div class="grid-3">
          ${kbRows
            .map(
              (r) => `
            <div class="row" style="justify-content:space-between;background:rgba(255,255,255,0.04);padding:6px 10px;border-radius:8px">
              <span style="font-size:0.85rem">${r.label}</span>
              <button class="btn btn-secondary" data-bind-key="${r.key}" style="padding:4px 10px;font-size:0.8rem">
                ${this.capturingKey === r.key ? 'Press key...' : formatKeyCode(settings.keybindings[r.key])}
              </button>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
      ${
        onResetSave
          ? `<div class="row" style="margin-top:12px;justify-content:flex-end">
              <button class="btn btn-danger" id="reset-save-btn">Reset Saved Progress</button>
            </div>`
          : ''
      }
    `
        : `
      <div class="grid-2">
        <div class="card">
          <h3>Swimming & Feeding</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.5">
            Steer with WASD / Arrow keys, click-drag, or touch. Creatures with a soft green/gold outline are small enough to eat.
            Larger predators show a red warning triangle (▲) and flash "!" or an aim line before lunging.
          </p>
        </div>
        <div class="card">
          <h3>Dash, Kelp & Guardians</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.5">
            Press Space (or Right-Click / Touch Dash) to dart out of trouble. Hide inside swaying Kelp patches to break predator sight,
            and bait big Guardians into glowing Coral Pillars to stun them!
          </p>
        </div>
      </div>
    `;

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:780px">
        <div class="row" style="justify-content:space-between;margin-bottom:12px">
          <h2>Settings & Field Guide</h2>
          <button class="btn btn-primary" id="settings-close-btn">Done</button>
        </div>
        <div class="tabs">
          <button class="tab-btn ${this.activeTab === 'audio_controls' ? 'active' : ''}" id="tab-ac">Audio & Controls</button>
          <button class="tab-btn ${this.activeTab === 'guide' ? 'active' : ''}" id="tab-guide">How to Play</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    this.root.querySelector('#settings-close-btn')?.addEventListener('click', () => {
      input.cancelKeyCapture();
      this.capturingKey = null;
      onClose();
    });
    this.root.querySelector('#tab-ac')?.addEventListener('click', () => {
      this.activeTab = 'audio_controls';
      this.render(settings, input, onChange, onClose, onResetSave);
    });
    this.root.querySelector('#tab-guide')?.addEventListener('click', () => {
      this.activeTab = 'guide';
      this.render(settings, input, onChange, onClose, onResetSave);
    });

    this.root.querySelectorAll<HTMLInputElement>('[data-vol]').forEach((el) => {
      el.addEventListener('input', () => {
        const key = el.dataset.vol as 'masterVolume' | 'musicVolume' | 'ambienceVolume' | 'sfxVolume';
        settings[key] = Number(el.value) / 100;
        onChange();
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-mute]').forEach((el) => {
      el.addEventListener('click', () => {
        const key = el.dataset.mute as 'masterMuted' | 'musicMuted' | 'ambienceMuted' | 'sfxMuted';
        settings[key] = !settings[key];
        onChange();
        this.render(settings, input, onChange, onClose, onResetSave);
      });
    });

    this.root.querySelector<HTMLSelectElement>('#ctrl-mode')?.addEventListener('change', (e) => {
      settings.controlMode = (e.target as HTMLSelectElement).value as ControlMode;
      onChange();
    });

    this.root.querySelector<HTMLInputElement>('#shake-range')?.addEventListener('input', (e) => {
      settings.screenShake = Number((e.target as HTMLInputElement).value) / 100;
      onChange();
    });

    this.root.querySelector<HTMLInputElement>('#chk-reduced-fx')?.addEventListener('change', (e) => {
      settings.reducedFx = (e.target as HTMLInputElement).checked;
      onChange();
    });

    this.root.querySelector<HTMLInputElement>('#chk-contrast')?.addEventListener('change', (e) => {
      settings.highContrastShapes = (e.target as HTMLInputElement).checked;
      onChange();
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-bind-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.bindKey as keyof KeyBindings;
        this.capturingKey = key;
        this.render(settings, input, onChange, onClose, onResetSave);
        input.startKeyCapture((code) => {
          settings.keybindings[key] = code;
          this.capturingKey = null;
          onChange();
          this.render(settings, input, onChange, onClose, onResetSave);
        });
      });
    });

    this.root.querySelector('#reset-keys-btn')?.addEventListener('click', () => {
      settings.keybindings = { ...DEFAULT_KEYBINDINGS };
      onChange();
      this.render(settings, input, onChange, onClose, onResetSave);
    });

    this.root.querySelector('#reset-save-btn')?.addEventListener('click', () => {
      if (onResetSave && confirm('Reset all saved shells, unlocks, and journal entries?')) {
        onResetSave();
        onClose();
      }
    });
  }

  private sliderRow(
    label: string,
    volKey: 'masterVolume' | 'musicVolume' | 'ambienceVolume' | 'sfxVolume',
    muteKey: 'masterMuted' | 'musicMuted' | 'ambienceMuted' | 'sfxMuted',
    settings: SettingsData
  ): string {
    const val = Math.round(settings[volKey] * 100);
    const muted = settings[muteKey];
    return `
      <div class="row" style="justify-content:space-between;font-size:0.86rem">
        <span>${label}</span>
        <div class="row" style="gap:6px">
          <input type="range" data-vol="${volKey}" min="0" max="100" value="${val}" style="width:110px" />
          <button class="btn btn-secondary" data-mute="${muteKey}" style="padding:3px 8px;font-size:0.78rem">${muted ? 'Muted' : 'On'}</button>
        </div>
      </div>
    `;
  }
}
