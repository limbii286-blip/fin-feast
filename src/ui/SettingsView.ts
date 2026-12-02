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
      { key: 'up', label: 'Yukarı Yüz' },
      { key: 'down', label: 'Aşağı Yüz' },
      { key: 'left', label: 'Sola Yüz' },
      { key: 'right', label: 'Sağa Yüz' },
      { key: 'dash', label: 'Atılım (Dash)' },
      { key: 'pause', label: 'Duraklat' }
    ];

    const bodyHtml =
      this.activeTab === 'audio_controls'
        ? `
      <div class="grid-2">
        <div class="card">
          <h3>Ses Mikseri</h3>
          ${this.sliderRow('Ana Ses', 'masterVolume', 'masterMuted', settings)}
          ${this.sliderRow('Müzik', 'musicVolume', 'musicMuted', settings)}
          ${this.sliderRow('Su Ortamı', 'ambienceVolume', 'ambienceMuted', settings)}
          ${this.sliderRow('Efektler', 'sfxVolume', 'sfxMuted', settings)}
        </div>
        <div class="card">
          <h3>Kontroller ve Erişilebilirlik</h3>
          <label style="font-size:0.86rem">Kontrol Modu
            <select id="ctrl-mode" class="btn btn-secondary" style="width:100%;margin-top:4px;text-align:left">
              ${(
                [
                  ['hybrid', 'Hibrit (Klavye + Fare Sürükleme)'],
                  ['keyboard', 'Sadece Klavye'],
                  ['mouse_follow', 'Fare Takibi'],
                  ['touch_joystick', 'Dokunmatik Sanal Çubuk'],
                  ['touch_drag', 'Dokunmatik Sürükle-Yönlendir']
                ] as Array<[ControlMode, string]>
              )
                .map(([v, l]) => `<option value="${v}" ${settings.controlMode === v ? 'selected' : ''}>${l}</option>`)
                .join('')}
            </select>
          </label>
          <label style="font-size:0.86rem">Ekran Sarsıntısı (%${Math.round(settings.screenShake * 100)})
            <input type="range" id="shake-range" min="0" max="100" value="${Math.round(settings.screenShake * 100)}" style="width:100%" />
          </label>
          <label class="row" style="font-size:0.88rem;cursor:pointer">
            <input type="checkbox" id="chk-reduced-fx" ${settings.reducedFx ? 'checked' : ''} /> Azaltılmış Görsel Efektler
          </label>
          <label class="row" style="font-size:0.88rem;cursor:pointer">
            <input type="checkbox" id="chk-contrast" ${settings.highContrastShapes ? 'checked' : ''} /> Yüksek Kontrastlı Şekil Göstergeleri
          </label>
        </div>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row" style="justify-content:space-between">
          <h3>Tuş Atamaları</h3>
          <button class="btn btn-secondary" id="reset-keys-btn" style="padding:5px 10px;font-size:0.8rem">Tuşları Sıfırla</button>
        </div>
        <div class="grid-3">
          ${kbRows
            .map(
              (r) => `
            <div class="row" style="justify-content:space-between;background:rgba(255,255,255,0.04);padding:6px 10px;border-radius:8px">
              <span style="font-size:0.85rem">${r.label}</span>
              <button class="btn btn-secondary" data-bind-key="${r.key}" style="padding:4px 10px;font-size:0.8rem">
                ${this.capturingKey === r.key ? 'Tuşa bas...' : formatKeyCode(settings.keybindings[r.key])}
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
              <button class="btn btn-danger" id="reset-save-btn">Kayıtlı İlerlemeyi Sıfırla</button>
            </div>`
          : ''
      }
    `
        : `
      <div class="grid-2">
        <div class="card">
          <h3>Yüzme ve Beslenme</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.5">
            WASD / Ok tuşları, fare sürükleme veya dokunmatik ile yön ver. Yeşil veya altın halkalı canlılar
            yiyebileceğin kadar küçüktür. Büyük avcılar kırmızı uyarı üçgeni gösterir ve atılmadan önce "!" veya nişan çizgisi çıkarır.
          </p>
        </div>
        <div class="card">
          <h3>Atılım, Yosunlar ve Muhafızlar</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);line-height:1.5">
            Tehlikeden kaçmak için Boşluk (veya Sağ Tık / Dokunmatik Atılım) kullan. Salınan yosunların içine girerek
            avcıların görüşünden gizlenebilir, büyük Muhafızları parlayan Mercan Sütunlarına çarptırarak sersemletebilirsin!
          </p>
        </div>
      </div>
    `;

    this.root.innerHTML = `
      <div class="panel reef-shell" style="max-width:780px">
        <div class="row" style="justify-content:space-between;margin-bottom:12px">
          <h2>Ayarlar ve Saha Rehberi</h2>
          <button class="btn btn-primary" id="settings-close-btn">Tamam</button>
        </div>
        <div class="tabs">
          <button class="tab-btn ${this.activeTab === 'audio_controls' ? 'active' : ''}" id="tab-ac">Ses ve Kontroller</button>
          <button class="tab-btn ${this.activeTab === 'guide' ? 'active' : ''}" id="tab-guide">Nasıl Oynanır?</button>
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
      if (onResetSave && confirm('Tüm kayıtlı kabuklar, açılan içerikler ve günlük kayıtları sıfırlansın mı?')) {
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
          <button class="btn btn-secondary" data-mute="${muteKey}" style="padding:3px 8px;font-size:0.78rem">${muted ? 'Sessiz' : 'Açık'}</button>
        </div>
      </div>
    `;
  }
}
