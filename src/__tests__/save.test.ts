import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVE_STORAGE_KEY, SaveManager } from '../persistence/SaveManager';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    }
  };
}

describe('SaveManager persistence', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  it('initializes defaults and persists unlocks, journal, achievements, and settings', () => {
    const mgr = new SaveManager();
    const data = mgr.getData();
    expect(data.shells).toBe(25);
    expect(data.unlockedFish).toContain('pip');

    data.shells += 50;
    data.unlockedFish.push('dart');
    data.settings.masterMuted = true;
    data.settings.keybindings.dash = 'KeyE';

    expect(mgr.recordCreature('sun_minnow', true)).toBe(true);
    expect(mgr.recordCreature('sun_minnow', true)).toBe(false);
    expect(mgr.unlockAchievement('first_feast')).toBe(true);
    expect(mgr.unlockAchievement('first_feast')).toBe(false);

    mgr.save();

    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    expect(raw).not.toBeNull();

    const reloaded = new SaveManager().getData();
    expect(reloaded.shells).toBe(75);
    expect(reloaded.unlockedFish).toContain('dart');
    expect(reloaded.journal.eatCounts.sun_minnow).toBe(2);
    expect(reloaded.achievements).toEqual(['first_feast']);
    expect(reloaded.settings.masterMuted).toBe(true);
    expect(reloaded.settings.keybindings.dash).toBe('KeyE');
  });
});
