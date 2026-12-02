import type { FishId, HatId, PatternId, TrailId } from '../types/game';

export interface FishDef {
  id: FishId;
  name: string;
  title: string;
  cost: number;
  maxHearts: number;
  speedMult: number;
  turnMult: number;
  biteRangeMult: number;
  dashCooldownMult: number;
  detectRangeMult: number;
  strength: string;
  weakness: string;
  defaultPalette: string;
}

export const FISH_DEFS: Record<FishId, FishDef> = {
  pip: {
    id: 'pip',
    name: 'Pip',
    title: 'Güneş Lepistesi',
    cost: 0,
    maxHearts: 4,
    speedMult: 1.0,
    turnMult: 1.05,
    biteRangeMult: 1.0,
    dashCooldownMult: 1.0,
    detectRangeMult: 1.0,
    strength: '4 Kalpli dengeli yüzücü ve kıvrak dönüş kontrolü.',
    weakness: 'Özel bir uç istatistiği yok.',
    defaultPalette: 'sunbeam'
  },
  dart: {
    id: 'dart',
    name: 'Dart',
    title: 'Gök İğnebalığı',
    cost: 45,
    maxHearts: 3,
    speedMult: 1.18,
    turnMult: 1.15,
    biteRangeMult: 1.0,
    dashCooldownMult: 0.82,
    detectRangeMult: 1.0,
    strength: '+%18 Yüzme Hızı ve %18 daha hızlı Atılım dolumu.',
    weakness: '4 yerine 3 Kalp ile başlar.',
    defaultPalette: 'azure'
  },
  bramble: {
    id: 'bramble',
    name: 'Bramble',
    title: 'Mercan Balonbalığı',
    cost: 60,
    maxHearts: 5,
    speedMult: 0.92,
    turnMult: 0.92,
    biteRangeMult: 1.2,
    dashCooldownMult: 1.08,
    detectRangeMult: 1.0,
    strength: '5 Kalp ve +%20 Isırma Menzili ile başlar.',
    weakness: 'Seyir hızı biraz daha yavaştır (-%8).',
    defaultPalette: 'coral'
  },
  luma: {
    id: 'luma',
    name: 'Luma',
    title: 'Yıldız Fenerbalığı',
    cost: 80,
    maxHearts: 4,
    speedMult: 1.04,
    turnMult: 1.0,
    biteRangeMult: 1.08,
    dashCooldownMult: 1.0,
    detectRangeMult: 0.95,
    strength: 'Doğal ışığı derin çukur görüşünü açar ve +%15 Kabuk şansı verir.',
    weakness: 'Standart atılım bekleme süresi.',
    defaultPalette: 'starlight'
  }
};

export interface PaletteDef {
  id: string;
  name: string;
  body: string;
  fin: string;
  belly: string;
  cost: number;
}

export const PALETTES: PaletteDef[] = [
  { id: 'sunbeam', name: 'Güneş Altını', body: '#ffbe55', fin: '#ff7b54', belly: '#fff2cc', cost: 0 },
  { id: 'azure', name: 'Gök Mavisi', body: '#4cc9f0', fin: '#4361ee', belly: '#e0fbfc', cost: 20 },
  { id: 'coral', name: 'Mercan Çiçeği', body: '#ff758f', fin: '#ff4d6d', belly: '#ffe5ec', cost: 25 },
  { id: 'seafoam', name: 'Deniz Köpüğü', body: '#52d6a6', fin: '#1b998b', belly: '#e6fff5', cost: 25 },
  { id: 'starlight', name: 'Yıldız Moru', body: '#a78bfa', fin: '#ec4899', belly: '#f5f3ff', cost: 35 },
  { id: 'pearl', name: 'Ay İncisi', body: '#e2e8f0', fin: '#38bdf8', belly: '#ffffff', cost: 40 }
];

export const PATTERNS: Array<{ id: PatternId; name: string; cost: number }> = [
  { id: 'solid', name: 'Pürüzsüz Pul', cost: 0 },
  { id: 'stripes', name: 'Resif Çizgileri', cost: 20 },
  { id: 'spots', name: 'Çakıl Benekleri', cost: 25 },
  { id: 'iridescent', name: 'Prizma Parıltısı', cost: 45 }
];

export const HATS: Array<{ id: HatId; name: string; cost: number }> = [
  { id: 'none', name: 'Şapkasız', cost: 0 },
  { id: 'sailor_cap', name: 'Denizci Şapkası', cost: 25 },
  { id: 'kelp_crown', name: 'Yosun Tacı', cost: 30 },
  { id: 'pearl_tiara', name: 'İnci Taç', cost: 45 },
  { id: 'bubble_dome', name: 'Baloncuk Kaskı', cost: 50 }
];

export const TRAILS: Array<{ id: TrailId; name: string; cost: number }> = [
  { id: 'bubbles', name: 'Yumuşak Baloncuk', cost: 0 },
  { id: 'starlight', name: 'Yıldız Tozu', cost: 30 },
  { id: 'sakura', name: 'Deniz Yaprağı', cost: 35 },
  { id: 'prism', name: 'Gökkuşağı İzi', cost: 55 }
];

export interface ReefUpgradeDef {
  id: string;
  name: string;
  icon: string;
  cost: number;
  description: string;
}

export const REEF_UPGRADES: ReefUpgradeDef[] = [
  {
    id: 'shell_garden',
    name: 'Kabuk Bahçesi',
    icon: 'reef_garden',
    cost: 40,
    description: 'Her seferin başında +1 Geliştirme Yenileme hakkı verir ve Fener Koyu’nu süsler.'
  },
  {
    id: 'driftwood_signpost',
    name: 'Odun Tabela',
    icon: 'reef_signpost',
    cost: 50,
    description: 'Rota Ayrımı kartlarında Gizli Mağara ve İyileştirici Yosun ipuçlarını gösterir.'
  },
  {
    id: 'tidepool_sanctuary',
    name: 'Gelgit Sığınağı',
    icon: 'reef_sanctuary',
    cost: 65,
    description: '2. bölge ve sonrasında fazladan bir İyileştirici Yosun kümesi garantiler.'
  },
  {
    id: 'reef_shrine',
    name: 'Fener Mabedi',
    icon: 'reef_shrine',
    cost: 85,
    description: 'Yola çıkmadan önce 2 küçük Başlangıç Kutsamasından birini seçmeni sağlar.'
  }
];

export interface AchievementDef {
  id: string;
  name: string;
  icon: string;
  description: string;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_feast', name: 'İlk Şölen', icon: 'ach_feast', description: 'Herhangi bir seferde Boyut Kademesi 2’ye ulaş.' },
  { id: 'picky_eater', name: 'Resif Gurmesi', icon: 'ach_gourmet', description: 'Tek bir bölgede 4 farklı tür ye.' },
  { id: 'smooth_sailing', name: 'Hasarsız Yüzüş', icon: 'ach_sail', description: 'Bir bölgeyi hiç hasar almadan tamamla.' },
  { id: 'outsmarted', name: 'Akıllı Tuzak', icon: 'ach_bait', description: 'Yaşlı Kabukçene veya Kral Pelagia’yı bir Mercan Sütununa çarptır.' },
  { id: 'secret_seeker', name: 'Mağara Kaşifi', icon: 'ach_grotto', description: 'Gizli bir Mağara keşfet.' },
  { id: 'hatchling_hero', name: 'Yavru Kahramanı', icon: 'ach_hatchling', description: 'Kayıp yavru balığı güvenle çıkışa ulaştır.' },
  { id: 'courier_tide', name: 'Gelgit Kuryesi', icon: 'ach_courier', description: 'İnci Paketini çıkış resifine teslim et.' },
  { id: 'tiny_terror', name: 'Meraklı Mutasyon', icon: 'ach_mutation', description: 'Bir Derinlik Mutasyonu taşırken seferi tamamla.' },
  { id: 'reef_champion', name: 'Fırtına Yatıştırıcı', icon: 'ach_champion', description: 'Standart Seferi tamamla ve Kral Pelagia’yı sakinleştir.' },
  { id: 'deep_voyager', name: 'Derinlik Gezgini', icon: 'ach_deep', description: '5 bölgelik Derin Yolculuğu tamamla.' },
  { id: 'daily_navigator', name: 'Günlük Kaptan', icon: 'ach_daily', description: 'Günlük veya Haftalık Gelgit mücadelesini tamamla.' },
  { id: 'full_journal', name: 'Okyanus Doğa Bilgini', icon: 'ach_journal', description: 'Deniz Günlüğüne 12 veya daha fazla canlı kaydet.' }
];

export const STARTING_BLESSINGS = [
  { id: 'bless_heart', name: 'Ilık Gelgit', desc: 'Bu sefer için +1 Maks. Kalp', icon: 'heart' },
  { id: 'bless_fins', name: 'Serin Akıntı', desc: '+%10 Yüzme Hızı ve -%15 Atılım Süresi', icon: 'upg_siphon' },
  { id: 'bless_shells', name: 'Şanslı İnci', desc: 'Bu seferde +%20 Kabuk düşüşü', icon: 'shell' }
];
