import type { KeyBindings, SettingsData } from '../types/game';
import { clamp } from '../utils/math';

export interface InputVector {
  dx: number;
  dy: number;
  dashPressed: boolean;
}

export class InputManager {
  private keys = new Set<string>();
  private dashQueued = false;
  private pauseQueued = false;

  private pointerActive = false;
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private touchSteerDx = 0;
  private touchSteerDy = 0;
  private touchDetected = false;

  private captureCallback: ((code: string) => void) | null = null;
  private settings: SettingsData;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, settings: SettingsData) {
    this.canvas = canvas;
    this.settings = settings;
    this.bindEvents();
  }

  updateSettings(settings: SettingsData): void {
    this.settings = settings;
  }

  isTouchMode(): boolean {
    return (
      this.settings.controlMode === 'touch_joystick' ||
      this.settings.controlMode === 'touch_drag' ||
      this.touchDetected
    );
  }

  startKeyCapture(cb: (code: string) => void): void {
    this.captureCallback = cb;
  }

  cancelKeyCapture(): void {
    this.captureCallback = null;
  }

  setTouchSteer(dx: number, dy: number): void {
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      this.touchSteerDx = dx / mag;
      this.touchSteerDy = dy / mag;
    } else {
      this.touchSteerDx = dx;
      this.touchSteerDy = dy;
    }
  }

  triggerDash(): void {
    this.dashQueued = true;
  }

  consumePause(): boolean {
    if (this.pauseQueued) {
      this.pauseQueued = false;
      return true;
    }
    return false;
  }

  clearTransient(): void {
    this.keys.clear();
    this.dashQueued = false;
    this.pauseQueued = false;
    this.pointerActive = false;
    this.touchSteerDx = 0;
    this.touchSteerDy = 0;
  }

  getInput(
    playerScreenX: number,
    playerScreenY: number,
    gameplayActive: boolean
  ): InputVector {
    if (!gameplayActive) {
      this.dashQueued = false;
      return { dx: 0, dy: 0, dashPressed: false };
    }

    const kb: KeyBindings = this.settings.keybindings;
    let dx = 0;
    let dy = 0;

    if (this.keys.has(kb.left) || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has(kb.right) || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has(kb.up) || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has(kb.down) || this.keys.has('ArrowDown')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const mag = Math.hypot(dx, dy);
      dx /= mag;
      dy /= mag;
    } else if (Math.hypot(this.touchSteerDx, this.touchSteerDy) > 0.08) {
      dx = this.touchSteerDx;
      dy = this.touchSteerDy;
    } else if (
      this.settings.controlMode !== 'keyboard' &&
      (this.pointerActive || this.settings.controlMode === 'mouse_follow')
    ) {
      const vx = this.pointerScreenX - playerScreenX;
      const vy = this.pointerScreenY - playerScreenY;
      const dist = Math.hypot(vx, vy);
      if (dist > 14) {
        const strength = clamp((dist - 14) / 70, 0.2, 1);
        dx = (vx / dist) * strength;
        dy = (vy / dist) * strength;
      }
    }

    const dashPressed = this.dashQueued;
    this.dashQueued = false;
    return { dx, dy, dashPressed };
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      if (this.captureCallback) {
        e.preventDefault();
        const cb = this.captureCallback;
        this.captureCallback = null;
        cb(e.code);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const kb = this.settings.keybindings;
      if (e.code === kb.pause || e.code === 'KeyP') {
        this.pauseQueued = true;
      }
      if (e.code === kb.dash || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!e.repeat) this.dashQueued = true;
        if (e.code === 'Space') e.preventDefault();
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointerActive = false;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') {
        this.touchDetected = true;
      }
      if (e.button === 2) {
        this.dashQueued = true;
        return;
      }
      this.pointerActive = true;
      this.pointerScreenX = e.clientX;
      this.pointerScreenY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      this.pointerScreenX = e.clientX;
      this.pointerScreenY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      this.pointerActive = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }
}

export function formatKeyCode(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code === 'Space') return 'Boşluk';
  if (code === 'Escape') return 'Esc';
  if (code === 'ArrowUp') return 'Yukarı Ok';
  if (code === 'ArrowDown') return 'Aşağı Ok';
  if (code === 'ArrowLeft') return 'Sol Ok';
  if (code === 'ArrowRight') return 'Sağ Ok';
  return code;
}
