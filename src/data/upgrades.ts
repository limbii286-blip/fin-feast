import type { UpgradeDef, UpgradeRarity } from '../types/game';
import type { SeededRNG } from '../utils/prng';

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'jetstream_fins',
    name: 'Jet Akımı Yüzgeçleri',
    rarity: 'common',
    icon: 'upg_fins',
    shortTag: 'Hareket',
    description: '+%18 Yüzme Hızı ve +%25 daha keskin dönüş kontrolü.',
    synergyHint: 'Akıntı Dansçısı ile harika uyum sağlar'
  },
  {
    id: 'gulp_magnet',
    name: 'Yutma Mıknatısı',
    rarity: 'common',
    icon: 'upg_magnet',
    shortTag: 'Beslenme',
    description: '+%30 Isırma Menzili ve +%20 daha geniş beslenme açısı.',
    synergyHint: 'Dev Çene ile çok güçlüdür'
  },
  {
    id: 'gourmet_palate',
    name: 'Gurme Damak',
    rarity: 'rare',
    icon: 'upg_gourmet',
    shortTag: 'Diyet Kombosu',
    description: 'Üst üste 3 farklı tür yemek Şölen Coşkusunu tetikler (8 sn +%35 Büyüme ve +%15 Hız).',
    synergyHint: 'Çeşitli resiflerde parlar'
  },
  {
    id: 'sugar_rush',
    name: 'Pufmeyve Coşkusu',
    rarity: 'common',
    icon: 'upg_rush',
    shortTag: 'Beslenme',
    description: 'Her lokmadan sonra 1.4 sn boyunca +%25 Hız patlaması kazanırsın.',
    synergyHint: 'Sifon Atılımı ile akıcı zincirlenir'
  },
  {
    id: 'decoy_bubble',
    name: 'Yem Baloncuğu',
    rarity: 'rare',
    icon: 'upg_decoy',
    shortTag: 'Savunma',
    description: 'Atılım yaptığında 3 sn boyunca avcıları üzerine çeken parıldayan bir sahte balık bırakır.',
    synergyHint: 'Muhafızlara karşı çok etkilidir'
  },
  {
    id: 'nautilus_shell',
    name: 'Nautilus Kabuğu',
    rarity: 'rare',
    icon: 'upg_nautilus',
    shortTag: 'Kalkan',
    description: 'Bölge başına 1 darbeyi emer (veya 16 av yedikten sonra yeniden şarj olur).'
  },
  {
    id: 'risk_compass',
    name: 'Risk Pusulası',
    rarity: 'rare',
    icon: 'upg_compass',
    shortTag: 'Keşif',
    description: 'Gizli Mağaraları pusulada gösterir, +%35 Kabuk düşürür ve +1 Yenileme hakkı verir.'
  },
  {
    id: 'pip_wrasse',
    name: 'Temizleyici Balık Pip',
    rarity: 'rare',
    icon: 'upg_wrasse',
    shortTag: 'Yoldaş',
    description: 'Yanında yüzen sevimli bir dost her 25 saniyede bir İyileşme Baloncuğu bırakır.'
  },
  {
    id: 'glowfin_buddy',
    name: 'Parıltı Dostu',
    rarity: 'common',
    icon: 'upg_glowfin',
    shortTag: 'Yoldaş',
    description: 'Işıldayan küçük dostun derin çukurlardaki görüş haleni genişletir.'
  },
  {
    id: 'puffer_counter',
    name: 'Balon Dalgası',
    rarity: 'common',
    icon: 'upg_puffer',
    shortTag: 'Savunma',
    description: 'Atılım yaptığında yakındaki avcıları geri iten yumuşak bir su dalgası yayar.'
  },
  {
    id: 'riptide_dancer',
    name: 'Akıntı Dansçısı',
    rarity: 'common',
    icon: 'upg_riptide',
    shortTag: 'Hareket',
    description: 'Okyanus akıntılarında yüzerken Atılım dolumu iki kat hızlanır ve hızın +%25 artar.'
  },
  {
    id: 'kelp_ghost',
    name: 'Yosun Hayaleti',
    rarity: 'common',
    icon: 'upg_kelp',
    shortTag: 'Gizlilik',
    description: 'Saklanma yosunundan çıktıktan sonra 2.5 sn daha avcılara görünmez kalırsın.'
  },
  {
    id: 'pearl_harvester',
    name: 'İnci Toplayıcı',
    rarity: 'common',
    icon: 'upg_harvester',
    shortTag: 'Ekonomi',
    description: '+%25 Kabuk değeri ve toplanan her 25 Kabukta 1 Kalp iyileştirir.'
  },
  {
    id: 'siphon_dash',
    name: 'Sifon Atılımı',
    rarity: 'rare',
    icon: 'upg_siphon',
    shortTag: 'Beslenme',
    description: 'Yenebilir avların içinden atılmak onları otomatik yutar ve %35 Atılım süresi iade eder.'
  },
  {
    id: 'hearty_coral',
    name: 'Can Mercanı',
    rarity: 'common',
    icon: 'upg_coral',
    shortTag: 'Dayanıklılık',
    description: '+1 Maks. Kalp ve anında 1 Kalp iyileştirir.'
  },

  // === 4 DERİNLİK MUTASYONU ===
  {
    id: 'mut_glass_minnow',
    name: 'Cam Sazan Formu',
    rarity: 'mutation',
    icon: 'upg_mut_glass',
    shortTag: 'Mutasyon',
    description: '%22 daha küçük isabet alanı, +%28 Yüzme Hızı ve -%20 Atılım bekleme süresi.',
    tradeOff: 'Bedel: -1 Maks. Kalp (en az 2).'
  },
  {
    id: 'mut_titan_jaw',
    name: 'Dev Çene Mutasyonu',
    rarity: 'mutation',
    icon: 'upg_mut_jaw',
    shortTag: 'Mutasyon',
    description: 'Normalden 0.45 kademe daha büyük canlıları ye ve +%40 Isırma Menzili kazan.',
    tradeOff: 'Bedel: +%40 Atılım bekleme süresi ve biraz daha ağır dönüş.'
  },
  {
    id: 'mut_electric_scales',
    name: 'Elektrikli Pullar',
    rarity: 'mutation',
    icon: 'upg_mut_electric',
    shortTag: 'Mutasyon',
    description: 'Atılım yaptığında yakındaki avcıları 1.6 sn sersemleten bir şok halkası yayar.',
    tradeOff: 'Bedel: Parlayan pullar avcıların seni +%25 daha uzaktan fark etmesine yol açar.'
  },
  {
    id: 'mut_tide_glutton',
    name: 'Gelgit Oburu Metabolizması',
    rarity: 'mutation',
    icon: 'upg_mut_glutton',
    shortTag: 'Mutasyon',
    description: 'Öğün başına +%45 Büyüme ve her yeme %25 Atılım süresi iadesi.',
    tradeOff: 'Bedel: 8 sn boyunca yemek yemezsen fazla büyümen yavaşça azalır.'
  }
];

export const UPGRADE_MAP: Record<string, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
);

export function rollUpgradeChoices(
  ownedIds: string[],
  rng: SeededRNG,
  rareBoost: boolean,
  forceMutation = false
): UpgradeDef[] {
  const available = UPGRADES.filter((u) => !ownedIds.includes(u.id));
  if (available.length <= 3) return available;

  const poolByRarity = (r: UpgradeRarity) => available.filter((u) => u.rarity === r);
  const chosen: UpgradeDef[] = [];

  const pickFrom = (list: UpgradeDef[]) => {
    const filtered = list.filter((u) => !chosen.some((c) => c.id === u.id));
    if (filtered.length === 0) return null;
    const picked = rng.pick(filtered);
    chosen.push(picked);
    return picked;
  };

  if (forceMutation) {
    pickFrom(poolByRarity('mutation'));
  }

  while (chosen.length < 3) {
    const roll = rng.next();
    let targetRarity: UpgradeRarity = 'common';
    if (roll < (rareBoost ? 0.24 : 0.14)) {
      targetRarity = 'mutation';
    } else if (roll < (rareBoost ? 0.68 : 0.44)) {
      targetRarity = 'rare';
    }
    if (!pickFrom(poolByRarity(targetRarity))) {
      pickFrom(available);
    }
  }

  return chosen;
}
