import type { KeyBindings, SaveData, SettingsData } from '../types/game';

export const SAVE_STORAGE_KEY = 'finn_feast_save_v1';
const LEGACY_SAVE_STORAGE_KEY = 'tidelet_save_v1';

export const DEFAULT_KEYBINDINGS: KeyBindings = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  dash: 'Space',
  pause: 'Escape'
};

export function createDefaultSettings(): SettingsData {
  return {
    masterVolume: 0.8,
    musicVolume: 0.65,
    ambienceVolume: 0.55,
    sfxVolume: 0.85,
    masterMuted: false,
    musicMuted: false,
    ambienceMuted: false,
    sfxMuted: false,
    controlMode: 'hybrid',
    screenShake: 0.8,
    reducedFx: false,
    highContrastShapes: false,
    keybindings: { ...DEFAULT_KEYBINDINGS }
  };
}

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    shells: 25,
    unlockedFish: ['pip'],
    unlockedPalettes: ['sunbeam'],
    unlockedPatterns: ['solid'],
    unlockedHats: ['none'],
    unlockedTrails: ['bubbles'],
    unlockedReefUpgrades: [],
    equipped: {
      fish: 'pip',
      palette: 'sunbeam',
      pattern: 'solid',
      hat: 'none',
      trail: 'bubbles'
    },
    journal: {
      creatures: [],
      regions: ['kelp_garden'],
      mutations: [],
      eatCounts: {}
    },
    achievements: [],
    hintsShown: [],
    tutorialCompleted: false,
    stats: {
      runsPlayed: 0,
      runsWon: 0,
      bestScore: 0,
      totalPreyEaten: 0,
      totalShellsEarned: 0,
      completedDailies: [],
      completedWeeklies: []
    },
    settings: createDefaultSettings()
  };
}

export class SaveManager {
  private data: SaveData;

  constructor() {
    this.data = this.load();
  }

  getData(): SaveData {
    return this.data;
  }

  load(): SaveData {
    try {
      const raw =
        localStorage.getItem(SAVE_STORAGE_KEY) ??
        localStorage.getItem(LEGACY_SAVE_STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        equipped: { ...def.equipped, ...(parsed.equipped ?? {}) },
        journal: {
          ...def.journal,
          ...(parsed.journal ?? {}),
          eatCounts: { ...def.journal.eatCounts, ...(parsed.journal?.eatCounts ?? {}) }
        },
        stats: { ...def.stats, ...(parsed.stats ?? {}) },
        settings: {
          ...def.settings,
          ...(parsed.settings ?? {}),
          keybindings: {
            ...DEFAULT_KEYBINDINGS,
            ...(parsed.settings?.keybindings ?? {})
          }
        }
      };
    } catch {
      return createDefaultSave();
    }
  }

  save(): void {
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
  }

  reset(): SaveData {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  recordCreature(id: string, eaten = false): boolean {
    let isNew = false;
    if (!this.data.journal.creatures.includes(id)) {
      this.data.journal.creatures.push(id);
      isNew = true;
    }
    if (eaten) {
      this.data.journal.eatCounts[id] = (this.data.journal.eatCounts[id] ?? 0) + 1;
    }
    return isNew;
  }

  recordMutation(id: string): boolean {
    if (!this.data.journal.mutations.includes(id)) {
      this.data.journal.mutations.push(id);
      return true;
    }
    return false;
  }

  unlockAchievement(id: string): boolean {
    if (!this.data.achievements.includes(id)) {
      this.data.achievements.push(id);
      return true;
    }
    return false;
  }
}
