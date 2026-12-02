import { ALL_JOURNAL_CREATURES } from '../data/creatures';
import { DIFFICULTIES, getSeededModifier } from '../data/difficulties';
import {
  ACHIEVEMENTS,
  FISH_DEFS,
  HATS,
  PALETTES,
  PATTERNS,
  REEF_UPGRADES,
  STARTING_BLESSINGS,
  TRAILS
} from '../data/meta';
import { ALL_REGION_IDS, REGIONS } from '../data/regions';
import type { DifficultyId, FishId, HatId, PatternId, RunMode, SaveData, TrailId } from '../types/game';
import { getDailySeed, getWeeklySeed } from '../utils/prng';

export interface ExpeditionLaunchConfig {
  mode: RunMode;
  difficulty: DifficultyId;
  blessingId: string | null;
}

export class ReefView {
  private root: HTMLElement;
  private activeTab: 'expedition' | 'fish' | 'reef' | 'journal' = 'expedition';
  private selectedMode: RunMode = 'standard';
  private selectedDiff: DifficultyId = 'living';
  private selectedBlessing: string | null = 'bless_heart';

  constructor(root: HTMLElement) {
    this.root = root;
  }

  render(
    save: SaveData,
    onLaunch: (cfg: ExpeditionLaunchConfig) => void,
    onTutorial: () => void,
    onSettings: () => void,
    onSaveMutated: () => void
  ): void {
    const tabHtml = this.renderTabContent(save);

    this.root.innerHTML = `
      <div class="panel reef-shell">
        <div class="row" style="justify-content:space-between;margin-bottom:14px">
          <div>
            <h1 style="font-size:1.55rem;color:#fef08a">Lantern Cove — Home Reef</h1>
            <div style="font-size:0.86rem;color:var(--text-muted)">
              Swimmer: <strong>${FISH_DEFS[save.equipped.fish].name}</strong> · Runs Won: <strong>${save.stats.runsWon}</strong>
            </div>
          </div>
          <div class="row">
            <span class="hud-pill" style="padding:6px 12px;font-weight:800;color:#fef08a">🐚 ${save.shells} Shells</span>
            <button class="btn btn-secondary" id="reef-tut-btn">Tutorial</button>
            <button class="btn btn-secondary" id="reef-set-btn">⚙️ Settings</button>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn ${this.activeTab === 'expedition' ? 'active' : ''}" data-tab="expedition">🌊 Expedition</button>
          <button class="tab-btn ${this.activeTab === 'fish' ? 'active' : ''}" data-tab="fish">🐠 Fish & Style</button>
          <button class="tab-btn ${this.activeTab === 'reef' ? 'active' : ''}" data-tab="reef">🪸 Reef Upgrades</button>
          <button class="tab-btn ${this.activeTab === 'journal' ? 'active' : ''}" data-tab="journal">📖 Sea Journal & Badges</button>
        </div>

        ${tabHtml}
      </div>
    `;

    this.root.querySelector('#reef-tut-btn')?.addEventListener('click', onTutorial);
    this.root.querySelector('#reef-set-btn')?.addEventListener('click', onSettings);

    this.root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as typeof this.activeTab;
        this.render(save, onLaunch, onTutorial, onSettings, onSaveMutated);
      });
    });

    this.wireTabEvents(save, onLaunch, onTutorial, onSettings, onSaveMutated);
  }

  private renderTabContent(save: SaveData): string {
    if (this.activeTab === 'expedition') {
      const daily = getDailySeed();
      const weekly = getWeeklySeed();
      const dailyMod = getSeededModifier(daily.seed);
      const weeklyMod = getSeededModifier(weekly.seed);
      const diffDef = DIFFICULTIES[this.selectedDiff];
      const hasShrine = save.unlockedReefUpgrades.includes('reef_shrine');

      return `
        <div class="grid-2">
          <div class="card">
            <h3>1. Choose Voyage</h3>
            <div class="stack-v">
              ${(
                [
                  ['standard', 'Standard Expedition (4 Zones)', 'Explore 3 regions & calm King Pelagia (~10 min)'],
                  ['deep', 'Deep Voyage (5 Zones)', 'Longer expedition with extra upgrades & deeper challenge'],
                  ['daily', `${daily.label}`, `Modifier: ${dailyMod.name} — ${dailyMod.description}`],
                  ['weekly', `${weekly.label}`, `Modifier: ${weeklyMod.name} — ${weeklyMod.description}`]
                ] as Array<[RunMode, string, string]>
              )
                .map(
                  ([id, title, desc]) => `
                <button class="card upgrade-card ${this.selectedMode === id ? 'selected' : ''}" data-mode="${id}" style="padding:10px 12px">
                  <strong>${title}</strong>
                  <span style="font-size:0.8rem;color:var(--text-muted)">${desc}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="card">
            <h3>2. Tide Difficulty</h3>
            <div class="stack-v">
              ${(['gentle', 'living', 'riptide'] as DifficultyId[])
                .map((d) => {
                  const df = DIFFICULTIES[d];
                  return `
                  <button class="card upgrade-card ${this.selectedDiff === d ? 'selected' : ''}" data-diff="${d}" style="padding:10px 12px">
                    <div class="row" style="justify-content:space-between">
                      <strong>${df.name}</strong>
                      <span style="font-size:0.78rem;color:#7dd3fc">${df.tagline}</span>
                    </div>
                    <div style="font-size:0.78rem;color:var(--text-muted)">${df.rulesSummary.join(' · ')}</div>
                  </button>
                `;
                })
                .join('')}
            </div>

            ${
              hasShrine
                ? `<div style="margin-top:8px">
                    <strong style="font-size:0.88rem">🏮 Lantern Shrine Blessing:</strong>
                    <div class="row" style="margin-top:6px">
                      ${STARTING_BLESSINGS.slice(0, 2)
                        .map(
                          (b) => `
                        <button class="btn ${this.selectedBlessing === b.id ? 'btn-primary' : 'btn-secondary'}" data-bless="${b.id}" style="font-size:0.8rem;padding:6px 10px">
                          ${b.icon} ${b.name}
                        </button>
                      `
                        )
                        .join('')}
                    </div>
                  </div>`
                : `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px">Current rules: ${diffDef.rulesSummary.join(' · ')}</div>`
            }
          </div>
        </div>

        <div class="row" style="justify-content:center;margin-top:18px">
          <button class="btn btn-primary btn-lg" id="launch-run-btn">🌊 Set Sail!</button>
        </div>
      `;
    }

    if (this.activeTab === 'fish') {
      return `
        <div class="grid-2" style="margin-bottom:14px">
          ${(Object.keys(FISH_DEFS) as FishId[])
            .map((fid) => {
              const f = FISH_DEFS[fid];
              const unlocked = save.unlockedFish.includes(fid);
              const equipped = save.equipped.fish === fid;
              return `
              <div class="card ${equipped ? 'selected' : ''}">
                <div class="row" style="justify-content:space-between">
                  <strong>${f.name} — ${f.title}</strong>
                  <span style="font-size:0.82rem;color:#fca5a5">${'❤️'.repeat(f.maxHearts)}</span>
                </div>
                <div style="font-size:0.83rem;color:#86efac">✦ ${f.strength}</div>
                <div style="font-size:0.8rem;color:var(--text-muted)">• ${f.weakness}</div>
                <div style="margin-top:auto">
                  ${
                    unlocked
                      ? `<button class="btn ${equipped ? 'btn-primary' : 'btn-secondary'}" data-equip-fish="${fid}">${
                          equipped ? 'Equipped' : 'Select'
                        }</button>`
                      : `<button class="btn btn-gold" data-buy-fish="${fid}" ${save.shells < f.cost ? 'disabled' : ''}>Unlock (${f.cost} 🐚)</button>`
                  }
                </div>
              </div>
            `;
            })
            .join('')}
        </div>

        <div class="grid-2">
          <div class="card">
            <h4>Colors & Patterns</h4>
            <div class="row">
              ${PALETTES.map((p) => {
                const unl = save.unlockedPalettes.includes(p.id);
                const eq = save.equipped.palette === p.id;
                return `<button class="btn ${eq ? 'btn-primary' : 'btn-secondary'}" data-pal="${p.id}" style="padding:6px 10px;font-size:0.8rem">
                  <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${p.body}"></span>
                  ${p.name}${unl ? '' : ` (${p.cost} 🐚)`}
                </button>`;
              }).join('')}
            </div>
            <div class="row" style="margin-top:6px">
              ${PATTERNS.map((pt) => {
                const unl = save.unlockedPatterns.includes(pt.id);
                const eq = save.equipped.pattern === pt.id;
                return `<button class="btn ${eq ? 'btn-primary' : 'btn-secondary'}" data-pat="${pt.id}" style="padding:6px 10px;font-size:0.8rem">
                  ${pt.name}${unl ? '' : ` (${pt.cost} 🐚)`}
                </button>`;
              }).join('')}
            </div>
          </div>

          <div class="card">
            <h4>Hats & Swim Trails</h4>
            <div class="row">
              ${HATS.map((h) => {
                const unl = save.unlockedHats.includes(h.id);
                const eq = save.equipped.hat === h.id;
                return `<button class="btn ${eq ? 'btn-primary' : 'btn-secondary'}" data-hat="${h.id}" style="padding:6px 10px;font-size:0.8rem">
                  ${h.name}${unl ? '' : ` (${h.cost} 🐚)`}
                </button>`;
              }).join('')}
            </div>
            <div class="row" style="margin-top:6px">
              ${TRAILS.map((tr) => {
                const unl = save.unlockedTrails.includes(tr.id);
                const eq = save.equipped.trail === tr.id;
                return `<button class="btn ${eq ? 'btn-primary' : 'btn-secondary'}" data-trail="${tr.id}" style="padding:6px 10px;font-size:0.8rem">
                  ${tr.name}${unl ? '' : ` (${tr.cost} 🐚)`}
                </button>`;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (this.activeTab === 'reef') {
      return `
        <p style="color:var(--text-muted);margin-bottom:12px;font-size:0.9rem">
          Upgrade Lantern Cove with modest conveniences. Watch your home reef grow livelier behind the menu!
        </p>
        <div class="grid-2">
          ${REEF_UPGRADES.map((ru) => {
            const owned = save.unlockedReefUpgrades.includes(ru.id);
            return `
              <div class="card ${owned ? 'selected' : ''}">
                <div class="row" style="justify-content:space-between">
                  <strong>${ru.icon} ${ru.name}</strong>
                  ${owned ? '<span class="badge badge-common">Built</span>' : `<span style="color:#fef08a;font-weight:700">${ru.cost} 🐚</span>`}
                </div>
                <p style="font-size:0.85rem;color:var(--text-muted)">${ru.description}</p>
                ${
                  owned
                    ? ''
                    : `<button class="btn btn-gold" data-buy-reef="${ru.id}" ${save.shells < ru.cost ? 'disabled' : ''}>Build (${ru.cost} 🐚)</button>`
                }
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    // Sea Journal & Badges
    return `
      <div class="stack-v">
        <div>
          <h3 style="margin-bottom:8px">Regions (${save.journal.regions.length}/${ALL_REGION_IDS.length})</h3>
          <div class="row">
            ${ALL_REGION_IDS.map((rid) => {
              const seen = save.journal.regions.includes(rid);
              const reg = REGIONS[rid];
              return `<span class="badge ${seen ? 'badge-common' : ''}" style="${seen ? '' : 'opacity:0.4;background:rgba(255,255,255,0.1)'}">
                ${seen ? reg.name : '??? Region'}
              </span>`;
            }).join('')}
          </div>
        </div>

        <div>
          <h3 style="margin-bottom:8px">Creatures (${save.journal.creatures.length}/${ALL_JOURNAL_CREATURES.length})</h3>
          <div class="grid-3">
            ${ALL_JOURNAL_CREATURES.map((c) => {
              const seen = save.journal.creatures.includes(c.id);
              return `
                <div class="card" style="padding:10px;opacity:${seen ? 1 : 0.48}">
                  <strong>${seen ? c.name : '???'}</strong>
                  <span style="font-size:0.75rem;color:#7dd3fc">${seen ? c.category.toUpperCase() : 'Undiscovered'}</span>
                  <p style="font-size:0.78rem;color:var(--text-muted)">${seen ? c.journalNote : 'Explore more regions to record this creature.'}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div>
          <h3 style="margin-bottom:8px">Badges (${save.achievements.length}/${ACHIEVEMENTS.length})</h3>
          <div class="grid-3">
            ${ACHIEVEMENTS.map((a) => {
              const got = save.achievements.includes(a.id);
              return `
                <div class="card ${got ? 'selected' : ''}" style="padding:10px;opacity:${got ? 1 : 0.55}">
                  <strong>${a.icon} ${a.name}</strong>
                  <span style="font-size:0.78rem;color:var(--text-muted)">${a.description}</span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  private wireTabEvents(
    save: SaveData,
    onLaunch: (cfg: ExpeditionLaunchConfig) => void,
    onTutorial: () => void,
    onSettings: () => void,
    onSaveMutated: () => void
  ): void {
    const rerender = () => this.render(save, onLaunch, onTutorial, onSettings, onSaveMutated);

    this.root.querySelectorAll<HTMLElement>('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedMode = el.dataset.mode as RunMode;
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-diff]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedDiff = el.dataset.diff as DifficultyId;
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-bless]').forEach((el) => {
      el.addEventListener('click', () => {
        this.selectedBlessing = el.dataset.bless ?? null;
        rerender();
      });
    });

    this.root.querySelector('#launch-run-btn')?.addEventListener('click', () => {
      const hasShrine = save.unlockedReefUpgrades.includes('reef_shrine');
      onLaunch({
        mode: this.selectedMode,
        difficulty: this.selectedDiff,
        blessingId: hasShrine ? this.selectedBlessing : null
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-equip-fish]').forEach((el) => {
      el.addEventListener('click', () => {
        save.equipped.fish = el.dataset.equipFish as FishId;
        onSaveMutated();
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-buy-fish]').forEach((el) => {
      el.addEventListener('click', () => {
        const fid = el.dataset.buyFish as FishId;
        const def = FISH_DEFS[fid];
        if (save.shells >= def.cost && !save.unlockedFish.includes(fid)) {
          save.shells -= def.cost;
          save.unlockedFish.push(fid);
          save.equipped.fish = fid;
          onSaveMutated();
          rerender();
        }
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-pal]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.pal!;
        const pal = PALETTES.find((p) => p.id === id);
        if (!pal) return;
        if (save.unlockedPalettes.includes(id)) {
          save.equipped.palette = id;
        } else if (save.shells >= pal.cost) {
          save.shells -= pal.cost;
          save.unlockedPalettes.push(id);
          save.equipped.palette = id;
        }
        onSaveMutated();
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-pat]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.pat as PatternId;
        const pat = PATTERNS.find((p) => p.id === id);
        if (!pat) return;
        if (save.unlockedPatterns.includes(id)) {
          save.equipped.pattern = id;
        } else if (save.shells >= pat.cost) {
          save.shells -= pat.cost;
          save.unlockedPatterns.push(id);
          save.equipped.pattern = id;
        }
        onSaveMutated();
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-hat]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.hat as HatId;
        const hat = HATS.find((h) => h.id === id);
        if (!hat) return;
        if (save.unlockedHats.includes(id)) {
          save.equipped.hat = id;
        } else if (save.shells >= hat.cost) {
          save.shells -= hat.cost;
          save.unlockedHats.push(id);
          save.equipped.hat = id;
        }
        onSaveMutated();
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-trail]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.trail as TrailId;
        const tr = TRAILS.find((t) => t.id === id);
        if (!tr) return;
        if (save.unlockedTrails.includes(id)) {
          save.equipped.trail = id;
        } else if (save.shells >= tr.cost) {
          save.shells -= tr.cost;
          save.unlockedTrails.push(id);
          save.equipped.trail = id;
        }
        onSaveMutated();
        rerender();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-buy-reef]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.buyReef!;
        const ru = REEF_UPGRADES.find((r) => r.id === id);
        if (ru && save.shells >= ru.cost && !save.unlockedReefUpgrades.includes(id)) {
          save.shells -= ru.cost;
          save.unlockedReefUpgrades.push(id);
          onSaveMutated();
          rerender();
        }
      });
    });
  }
}
