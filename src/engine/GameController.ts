import { AudioEngine } from '../audio/AudioEngine';
import { DIFFICULTIES, getSeededModifier, type TideModifier } from '../data/difficulties';
import { ACHIEVEMENTS } from '../data/meta';
import { generateRouteFork } from '../data/regions';
import { rollUpgradeChoices, UPGRADE_MAP } from '../data/upgrades';
import { SaveManager } from '../persistence/SaveManager';
import type {
  DifficultyId,
  GameScreen,
  PlayerState,
  RegionId,
  RouteOption,
  RunSummary,
  UpgradeDef
} from '../types/game';
import { getDailySeed, getWeeklySeed, SeededRNG } from '../utils/prng';
import { InputManager } from './InputManager';
import { Renderer } from './Renderer';
import { applyUpgradeToPlayer, createInitialPlayer, Simulation } from './Simulation';
import { generateTutorialWorld, generateZoneWorld } from './WorldGenerator';
import type { ExpeditionLaunchConfig } from '../ui/ReefView';
import { UIManager } from '../ui/UIManager';

export class GameController {
  private saveManager: SaveManager;
  private audio: AudioEngine;
  private renderer: Renderer;
  private input: InputManager;
  private ui: UIManager;

  private screen: GameScreen = 'TITLE';
  private returnScreenFromSettings: GameScreen = 'TITLE';
  private settingsOpen = false;

  private sim: Simulation | null = null;
  private runRng: SeededRNG = new SeededRNG(1);
  private runConfig: ExpeditionLaunchConfig = { mode: 'standard', difficulty: 'living', blessingId: null };
  private runModifier: TideModifier | null = null;
  private runStartTime = 0;
  private zoneIndex = 1;
  private totalZones = 4;
  private currentRegion: RegionId = 'kelp_garden';
  private visitedRegions: RegionId[] = [];
  private rerollsLeft = 1;
  private pendingUpgradeChoices: UpgradeDef[] = [];
  private pendingRouteOptions: [RouteOption, RouteOption] | null = null;
  private peakSizeTier = 1.0;
  private newJournalEntries: string[] = [];
  private newAchievements: string[] = [];

  private activeHint: string | null = null;
  private hintTimer = 0;
  private hudSyncTimer = 0;
  private lastFrameTime = performance.now();

  constructor(canvas: HTMLCanvasElement) {
    this.saveManager = new SaveManager();
    const save = this.saveManager.getData();

    this.audio = new AudioEngine(save.settings);
    this.renderer = new Renderer(canvas);
    this.input = new InputManager(canvas, save.settings);
    this.ui = new UIManager(
      () => this.pauseGame(),
      () => this.toggleMute(),
      () => this.finishTutorial(true)
    );

    window.addEventListener('keydown', (e) => {
      if (this.screen === 'UPGRADE_PICK' && ['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const choice = this.pendingUpgradeChoices[idx];
        if (choice) this.pickUpgrade(choice.id);
      } else if (this.screen === 'ROUTE_PICK' && ['Digit1', 'Digit2'].includes(e.code) && this.pendingRouteOptions) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        const opt = this.pendingRouteOptions[idx];
        if (opt) this.selectRoute(opt);
      }
    });

    this.showTitle();
    requestAnimationFrame((t) => this.loop(t));
  }

  private loop(now: number): void {
    const dt = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    const save = this.saveManager.getData();

    if (this.input.consumePause()) {
      if (this.screen === 'PLAYING' || this.screen === 'TUTORIAL') {
        this.pauseGame();
      } else if (this.screen === 'PAUSED' && !this.settingsOpen) {
        this.resumeGame();
      }
    }

    if ((this.screen === 'PLAYING' || this.screen === 'TUTORIAL') && this.sim) {
      const pScreen = this.renderer.getPlayerScreenPos(this.sim.player);
      const inputVec = this.input.getInput(pScreen.x, pScreen.y, true);
      this.sim.update(dt, inputVec);

      // update() may have transitioned to REEF, UPGRADE_PICK, or RESULTS
      if ((this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL') || !this.sim) {
        requestAnimationFrame((t) => this.loop(t));
        return;
      }

      this.peakSizeTier = Math.max(this.peakSizeTier, this.sim.player.sizeTier);

      this.renderer.renderWorld(dt, this.sim, save, this.runModifier?.extraDarkness ?? 0);

      if (this.input.isTouchMode()) {
        this.ui.setTouchControlsVisible(true, this.input);
      }

      if (this.hintTimer > 0) {
        this.hintTimer -= dt;
        if (this.hintTimer <= 0) this.activeHint = null;
      }

      this.hudSyncTimer -= dt;
      if (this.hudSyncTimer <= 0) {
        this.hudSyncTimer = 0.08;
        this.ui.renderHud(this.sim, save.settings.masterMuted, this.activeHint);
      }
    } else {
      if (this.sim && (this.screen === 'PAUSED' || this.screen === 'UPGRADE_PICK' || this.screen === 'ROUTE_PICK')) {
        this.renderer.renderWorld(0, this.sim, save, this.runModifier?.extraDarkness ?? 0);
      } else {
        this.renderer.renderHomeReef(dt, save);
      }
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  private showTitle(): void {
    this.screen = 'TITLE';
    this.sim = null;
    this.audio.setIntensity('calm');
    const save = this.saveManager.getData();
    this.ui.renderTitle(
      save.tutorialCompleted,
      () => {
        this.audio.unlock();
        this.audio.playUiClick();
        if (!save.tutorialCompleted) {
          this.startTutorial();
        } else {
          this.showReef();
        }
      },
      () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.startTutorial();
      },
      () => {
        this.audio.unlock();
        this.openSettings('TITLE');
      }
    );
  }

  private showReef(): void {
    this.screen = 'REEF';
    this.sim = null;
    this.audio.setIntensity('calm');
    const save = this.saveManager.getData();
    this.ui.renderReef(
      save,
      (cfg) => this.startExpedition(cfg),
      () => this.startTutorial(),
      () => this.openSettings('REEF'),
      () => this.saveManager.save()
    );
  }

  private openSettings(returnTo: GameScreen): void {
    this.returnScreenFromSettings = returnTo;
    this.settingsOpen = true;
    const save = this.saveManager.getData();
    this.ui.renderSettings(
      save,
      this.input,
      () => {
        this.audio.updateSettings(save.settings);
        this.input.updateSettings(save.settings);
        this.saveManager.save();
      },
      () => {
        this.settingsOpen = false;
        if (this.returnScreenFromSettings === 'TITLE') this.showTitle();
        else if (this.returnScreenFromSettings === 'REEF') this.showReef();
        else if (this.returnScreenFromSettings === 'PAUSED') this.pauseGame();
      },
      returnTo === 'REEF' || returnTo === 'TITLE'
        ? () => {
            this.saveManager.reset();
            this.audio.updateSettings(this.saveManager.getData().settings);
            this.ui.showToast('Kayıtlı ilerleme sıfırlandı.');
          }
        : undefined
    );
  }

  private startTutorial(): void {
    this.screen = 'TUTORIAL';
    this.ui.clearOverlay();
    const save = this.saveManager.getData();
    const rng = new SeededRNG(4242);
    const player = createInitialPlayer(save.equipped.fish, 0, null);
    const world = generateTutorialWorld(rng);
    this.sim = this.createSimulation(player, world, 'living', rng);
    this.ui.renderHud(this.sim, save.settings.masterMuted, 'Hoş geldin! Etrafında yüz ve 4 küçük ikram ye.');
  }

  private finishTutorial(skipped = false): void {
    const save = this.saveManager.getData();
    save.tutorialCompleted = true;
    this.saveManager.save();
    this.ui.showToast(skipped ? 'Eğitim atlandı — Fener Koyu’na hoş geldin!' : 'Eğitim tamamlandı! Fener Koyu’na hoş geldin!');
    this.showReef();
  }

  private startExpedition(cfg: ExpeditionLaunchConfig): void {
    this.audio.unlock();
    this.audio.playRegionEnter();
    this.runConfig = cfg;

    let seed = Date.now() & 0xffffffff;
    this.runModifier = null;
    if (cfg.mode === 'daily') {
      const d = getDailySeed();
      seed = d.seed;
      this.runModifier = getSeededModifier(seed);
    } else if (cfg.mode === 'weekly') {
      const w = getWeeklySeed();
      seed = w.seed;
      this.runModifier = getSeededModifier(seed);
    }

    this.runRng = new SeededRNG(seed);
    this.zoneIndex = 1;
    this.totalZones = cfg.mode === 'deep' ? 5 : 4;
    this.currentRegion = 'kelp_garden';
    this.visitedRegions = ['kelp_garden'];
    this.runStartTime = performance.now();
    this.peakSizeTier = 1.0;
    this.newJournalEntries = [];
    this.newAchievements = [];

    const save = this.saveManager.getData();
    this.rerollsLeft = save.unlockedReefUpgrades.includes('shell_garden') ? 2 : 1;

    const diff = DIFFICULTIES[cfg.difficulty];
    const player = createInitialPlayer(save.equipped.fish, diff.extraHearts, cfg.blessingId);
    this.launchZone(player, null);
  }

  private launchZone(player: PlayerState, routeOption: RouteOption | null): void {
    const save = this.saveManager.getData();
    const diff = DIFFICULTIES[this.runConfig.difficulty];
    const hasSanctuary = save.unlockedReefUpgrades.includes('tidepool_sanctuary');

    if (!save.journal.regions.includes(this.currentRegion)) {
      save.journal.regions.push(this.currentRegion);
      this.newJournalEntries.push(this.currentRegion);
    }

    const predMult = diff.predatorSpeedMult * (this.runModifier?.predatorSpeedMult ?? 1);
    const hazMult = diff.hazardDensityMult * (routeOption?.id === 'wild' ? 1.2 : routeOption?.id === 'calm' ? 0.85 : 1);

    const world = generateZoneWorld({
      regionId: this.currentRegion,
      zoneIndex: this.zoneIndex,
      totalZones: this.totalZones,
      difficulty: this.runConfig.difficulty,
      hazardMult: hazMult,
      predatorSpeedMult: predMult,
      routeOption,
      hasSanctuaryUpgrade: hasSanctuary,
      playerSizeTier: player.sizeTier,
      rng: this.runRng
    });

    const prevShells = this.sim?.totalShellsInRun ?? 0;
    const prevPrey = this.sim?.totalPreyInRun ?? 0;
    const prevObj = this.sim?.objectivesCompleted ?? 0;

    this.sim = this.createSimulation(player, world, this.runConfig.difficulty, this.runRng);
    this.sim.totalShellsInRun = prevShells;
    this.sim.totalPreyInRun = prevPrey;
    this.sim.objectivesCompleted = prevObj;

    this.audio.setIntensity(world.isBossZone || world.isGuardianZone ? 'boss' : 'calm');
    this.screen = 'PLAYING';
    this.ui.clearOverlay();
    this.ui.renderHud(this.sim, save.settings.masterMuted, null);
  }

  private createSimulation(
    player: PlayerState,
    world: ReturnType<typeof generateZoneWorld>,
    difficulty: DifficultyId,
    rng: SeededRNG
  ): Simulation {
    const save = this.saveManager.getData();
    const diff = DIFFICULTIES[difficulty];
    const speedMult = this.runModifier?.speedMult ?? 1;
    const shellMult = diff.shellMult * (this.runModifier?.shellMult ?? 1);

    return new Simulation(
      player,
      world,
      difficulty,
      rng,
      {
        onEat: (defId, combo) => {
          this.audio.playEat(combo);
          if (this.saveManager.recordCreature(defId, true)) {
            this.newJournalEntries.push(defId);
          }
          if (this.sim && this.sim.player.sizeTier >= 2.0) {
            this.tryUnlockAchievement('first_feast');
          }
        },
        onShell: () => this.audio.playShell(),
        onDash: () => this.audio.playDash(),
        onDamage: () => this.audio.playDamage(),
        onShellBlock: () => this.audio.playShellBlock(),
        onTelegraph: () => this.audio.playTelegraph(),
        onGuardianStun: () => {
          this.audio.playGuardianStun();
          this.tryUnlockAchievement('outsmarted');
        },
        onObjectiveComplete: (kind, rewardShells) => {
          if (kind === 'heal' || kind === 'guardian_stun') return;
          if (kind === 'grotto_discovered') {
            this.tryUnlockAchievement('secret_seeker');
            return;
          }
          this.audio.playObjectiveComplete();
          this.ui.showToast(`Görev Tamamlandı! +${rewardShells} Kabuk`);
          if (kind === 'eat_variety') this.tryUnlockAchievement('picky_eater');
          if (kind === 'escort_hatchling') this.tryUnlockAchievement('hatchling_hero');
          if (kind === 'deliver_pearl') this.tryUnlockAchievement('courier_tide');
        },
        onHint: (id, text) => {
          if (!save.hintsShown.includes(id)) {
            save.hintsShown.push(id);
            this.activeHint = text;
            this.hintTimer = 5.0;
            this.saveManager.save();
          }
        },
        onScreenShake: (amt) => this.renderer.addShake(amt, save.settings),
        onZoneCleared: () => this.handleZoneCleared(),
        onPlayerDefeated: () => this.finishExpedition(false)
      },
      speedMult,
      shellMult
    );
  }

  private handleZoneCleared(): void {
    if (!this.sim) return;
    if (this.sim.world.isTutorial) {
      this.finishTutorial(false);
      return;
    }

    if (this.sim.zoneDamageTaken === 0) {
      this.tryUnlockAchievement('smooth_sailing');
    }

    if (this.zoneIndex >= this.totalZones) {
      this.finishExpedition(true);
      return;
    }

    // Open Upgrade Picker
    this.screen = 'UPGRADE_PICK';
    this.ui.clearHud();
    this.input.clearTransient();
    const diff = DIFFICULTIES[this.runConfig.difficulty];
    const forceMut = this.zoneIndex === 1 && Boolean(this.runModifier?.forceMutationFirst);
    this.pendingUpgradeChoices = rollUpgradeChoices(
      this.sim.player.upgrades,
      this.runRng,
      diff.rareBoost,
      forceMut
    );
    this.renderUpgradeOverlay();
  }

  private renderUpgradeOverlay(): void {
    if (!this.sim) return;
    const canHeal = this.sim.player.hearts < this.sim.player.maxHearts;
    this.ui.renderUpgradePicker(
      this.pendingUpgradeChoices,
      this.rerollsLeft,
      canHeal,
      (id) => this.pickUpgrade(id),
      () => {
        if (this.rerollsLeft > 0 && this.sim) {
          this.rerollsLeft--;
          const diff = DIFFICULTIES[this.runConfig.difficulty];
          this.pendingUpgradeChoices = rollUpgradeChoices(this.sim.player.upgrades, this.runRng, diff.rareBoost);
          this.renderUpgradeOverlay();
        }
      },
      () => {
        if (this.sim) {
          this.sim.player.hearts = Math.min(this.sim.player.maxHearts, this.sim.player.hearts + 1);
          this.audio.playUpgrade();
          this.advanceToRouteFork();
        }
      }
    );
  }

  private pickUpgrade(id: string): void {
    if (!this.sim) return;
    applyUpgradeToPlayer(this.sim.player, id);
    if (id === 'risk_compass') this.rerollsLeft += 1;
    if (UPGRADE_MAP[id]?.rarity === 'mutation') {
      this.saveManager.recordMutation(id);
    }
    this.audio.playUpgrade();
    this.advanceToRouteFork();
  }

  private advanceToRouteFork(): void {
    if (!this.sim) return;
    this.zoneIndex += 1;
    this.screen = 'ROUTE_PICK';
    this.ui.clearHud();
    const options = generateRouteFork(
      this.zoneIndex,
      this.totalZones,
      this.currentRegion,
      this.runRng,
      this.visitedRegions
    );
    this.pendingRouteOptions = options;
    const hasSignpost = this.saveManager.getData().unlockedReefUpgrades.includes('driftwood_signpost');
    this.ui.renderRoutePicker(options, this.zoneIndex, this.totalZones, hasSignpost, (opt) =>
      this.selectRoute(opt)
    );
  }

  private selectRoute(opt: RouteOption): void {
    this.pendingRouteOptions = null;
    this.currentRegion = opt.regionId;
    this.visitedRegions.push(opt.regionId);
    this.audio.playRegionEnter();
    if (this.sim) {
      this.launchZone(this.sim.player, opt);
    }
  }

  private finishExpedition(victory: boolean): void {
    if (!this.sim) return;
    this.screen = 'RESULTS';
    this.input.clearTransient();
    this.audio.setIntensity('calm');
    if (victory) this.audio.playVictory();

    const save = this.saveManager.getData();
    const shellsEarned = this.sim.totalShellsInRun + (victory ? 25 : 0);
    save.shells += shellsEarned;
    save.stats.runsPlayed += 1;
    if (victory) save.stats.runsWon += 1;
    save.stats.totalPreyEaten += this.sim.totalPreyInRun;
    save.stats.totalShellsEarned += shellsEarned;

    if (victory) {
      if (this.runConfig.mode === 'standard') this.tryUnlockAchievement('reef_champion');
      if (this.runConfig.mode === 'deep') this.tryUnlockAchievement('deep_voyager');
      if (this.runConfig.mode === 'daily') {
        const k = getDailySeed().key;
        if (!save.stats.completedDailies.includes(k)) save.stats.completedDailies.push(k);
        this.tryUnlockAchievement('daily_navigator');
      }
      if (this.runConfig.mode === 'weekly') {
        const k = getWeeklySeed().key;
        if (!save.stats.completedWeeklies.includes(k)) save.stats.completedWeeklies.push(k);
        this.tryUnlockAchievement('daily_navigator');
      }
      if (this.sim.player.upgrades.some((u) => UPGRADE_MAP[u]?.rarity === 'mutation')) {
        this.tryUnlockAchievement('tiny_terror');
      }
    }
    if (save.journal.creatures.length >= 12) {
      this.tryUnlockAchievement('full_journal');
    }

    const durationSec = Math.round((performance.now() - this.runStartTime) / 1000);
    const score =
      this.sim.totalPreyInRun * 15 +
      shellsEarned * 10 +
      this.sim.objectivesCompleted * 120 +
      (victory ? 500 : 0);
    save.stats.bestScore = Math.max(save.stats.bestScore, score);
    this.saveManager.save();

    const summary: RunSummary = {
      victory,
      mode: this.runConfig.mode,
      difficulty: this.runConfig.difficulty,
      fishId: this.sim.player.fishId,
      zonesCleared: victory ? this.totalZones : Math.max(0, this.zoneIndex - 1),
      totalZones: this.totalZones,
      preyEaten: this.sim.totalPreyInRun,
      peakSizeTier: this.peakSizeTier,
      shellsEarned,
      objectivesCompleted: this.sim.objectivesCompleted,
      upgrades: [...this.sim.player.upgrades],
      newJournalEntries: [...this.newJournalEntries],
      newAchievements: [...this.newAchievements],
      score,
      durationSec,
      modifierLabel: this.runModifier?.name
    };

    this.ui.renderResults(
      summary,
      () => this.startExpedition(this.runConfig),
      () => this.showReef()
    );
  }

  private tryUnlockAchievement(id: string): void {
    if (this.saveManager.unlockAchievement(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      const label = def ? def.name : id;
      this.newAchievements.push(label);
      this.ui.showToast(`Rozet Açıldı: ${label}!`);
      this.saveManager.save();
    }
  }

  private pauseGame(): void {
    if (this.screen !== 'PLAYING' && this.screen !== 'TUTORIAL' && this.screen !== 'PAUSED') return;
    this.screen = 'PAUSED';
    this.input.clearTransient();
    this.ui.renderPause(
      () => this.resumeGame(),
      () => this.openSettings('PAUSED'),
      () => this.showReef()
    );
  }

  private resumeGame(): void {
    if (!this.sim) return;
    this.screen = this.sim.world.isTutorial ? 'TUTORIAL' : 'PLAYING';
    this.ui.clearOverlay();
  }

  private toggleMute(): void {
    const save = this.saveManager.getData();
    save.settings.masterMuted = !save.settings.masterMuted;
    this.audio.updateSettings(save.settings);
    this.saveManager.save();
    if (this.sim) {
      this.ui.renderHud(this.sim, save.settings.masterMuted, this.activeHint);
    }
  }
}
