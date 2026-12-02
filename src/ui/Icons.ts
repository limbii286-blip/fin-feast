export type IconName =
  | 'emblem'
  | 'heart'
  | 'heartEmpty'
  | 'shield'
  | 'shell'
  | 'pearl'
  | 'volumeOn'
  | 'volumeOff'
  | 'pause'
  | 'play'
  | 'settings'
  | 'compass'
  | 'target'
  | 'check'
  | 'cross'
  | 'crown'
  | 'wave'
  | 'sparkles'
  | 'reroll'
  | 'heal'
  | 'warning'
  | 'signpost'
  | 'tutorial'
  | 'reef'
  | 'journal'
  | 'fish'
  | 'badge'
  | 'star'
  | 'upg_fins'
  | 'upg_magnet'
  | 'upg_gourmet'
  | 'upg_rush'
  | 'upg_decoy'
  | 'upg_nautilus'
  | 'upg_compass'
  | 'upg_wrasse'
  | 'upg_glowfin'
  | 'upg_puffer'
  | 'upg_riptide'
  | 'upg_kelp'
  | 'upg_harvester'
  | 'upg_siphon'
  | 'upg_coral'
  | 'upg_mut_glass'
  | 'upg_mut_jaw'
  | 'upg_mut_electric'
  | 'upg_mut_glutton'
  | 'reef_garden'
  | 'reef_signpost'
  | 'reef_sanctuary'
  | 'reef_shrine'
  | 'ach_feast'
  | 'ach_gourmet'
  | 'ach_sail'
  | 'ach_bait'
  | 'ach_grotto'
  | 'ach_hatchling'
  | 'ach_courier'
  | 'ach_mutation'
  | 'ach_champion'
  | 'ach_deep'
  | 'ach_daily'
  | 'ach_journal';

const ICON_PATHS: Record<IconName, string> = {
  emblem: `
    <circle cx="12" cy="12" r="10.5" fill="#0d3b54" stroke="#fde047" stroke-width="1.2"/>
    <path d="M4.2 15.5c2.2-1.2 4.3-1.2 6.5 0s4.3 1.2 6.5 0" stroke="#38bdf8" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    <path d="M6.5 11.2C8.5 7.8 13.5 7.4 16.8 10.6c-1.8 3.2-6.8 4-10.3.6Z" fill="#ffbe55" stroke="#fff3c4" stroke-width="0.9"/>
    <path d="M6.5 11.2 3.8 8.7v5l2.7-2.5Z" fill="#ff7b54"/>
    <circle cx="13.8" cy="10.2" r="1" fill="#0f172a"/>
    <circle cx="14.1" cy="9.9" r="0.35" fill="#ffffff"/>
    <circle cx="18.2" cy="6.8" r="0.9" fill="#bae6fd"/>
  `,
  heart: `<path d="M12 20.4s-7-4.4-9.2-8.4C1.2 9.1 2.7 5.2 6.4 4.6c2-.3 3.9.6 5.6 2.4 1.7-1.8 3.6-2.7 5.6-2.4 3.7.6 5.2 4.5 3.6 7.4-2.2 4-9.2 8.4-9.2 8.4Z" fill="#fb7185" stroke="#ffe4e6" stroke-width="1.2"/>`,
  heartEmpty: `<path d="M12 20.4s-7-4.4-9.2-8.4C1.2 9.1 2.7 5.2 6.4 4.6c2-.3 3.9.6 5.6 2.4 1.7-1.8 3.6-2.7 5.6-2.4 3.7.6 5.2 4.5 3.6 7.4-2.2 4-9.2 8.4-9.2 8.4Z" fill="none" stroke="#94a3b8" stroke-width="1.6"/>`,
  shield: `<path d="M12 3 4.5 6v5.8c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z" fill="#38bdf8" fill-opacity="0.28" stroke="#bae6fd" stroke-width="1.7" stroke-linejoin="round"/>`,
  shell: `
    <path d="M12 20c-4.8 0-8.5-3.4-8.5-7.6C3.5 7.9 7.3 4.5 12 4.5s8.5 3.4 8.5 7.9c0 4.2-3.7 7.6-8.5 7.6Z" fill="#fde68a" stroke="#f59e0b" stroke-width="1.5"/>
    <path d="M12 4.8v14.8M8.2 5.7 10.5 19M15.8 5.7 13.5 19" stroke="#d97706" stroke-width="1.2" stroke-linecap="round"/>
  `,
  pearl: `<circle cx="12" cy="12" r="7.5" fill="#fef9c3" stroke="#fbbf24" stroke-width="1.6"/><circle cx="9.6" cy="9.4" r="2.1" fill="#ffffff"/>`,
  volumeOn: `<path d="M4 9.5h4l5-4v13l-5-4H4v-5Z" fill="#e0f2fe"/><path d="M16.2 8.4a5 5 0 0 1 0 7.2M18.8 6a8.5 8.5 0 0 1 0 12" stroke="#7dd3fc" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
  volumeOff: `<path d="M4 9.5h4l5-4v13l-5-4H4v-5Z" fill="#94a3b8"/><path d="m16.5 9 4 6m0-6-4 6" stroke="#fb7185" stroke-width="2" stroke-linecap="round"/>`,
  pause: `<rect x="6.5" y="5" width="3.8" height="14" rx="1.4" fill="#e0f2fe"/><rect x="13.7" y="5" width="3.8" height="14" rx="1.4" fill="#e0f2fe"/>`,
  play: `<path d="M7 5.2 19 12 7 18.8V5.2Z" fill="#4ade80" stroke="#dcfce7" stroke-width="1.2" stroke-linejoin="round"/>`,
  settings: `<circle cx="12" cy="12" r="3.2" fill="none" stroke="#bae6fd" stroke-width="1.8"/><path d="M12 3.2v2.2m0 13.2v2.2M3.2 12h2.2m13.2 0h2.2M5.8 5.8l1.6 1.6m9.2 9.2 1.6 1.6m0-12.4-1.6 1.6m-9.2 9.2-1.6 1.6" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/>`,
  compass: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="#fde047" stroke-width="1.7"/><path d="m15.2 8.8-2 5.2-5.2 2 2-5.2 5.2-2Z" fill="#fb7185" stroke="#fef08a" stroke-width="1"/>`,
  target: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="#7dd3fc" stroke-width="1.6"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="#bae6fd" stroke-width="1.5"/><circle cx="12" cy="12" r="1.8" fill="#fde047"/>`,
  check: `<circle cx="12" cy="12" r="9" fill="#4ade80" fill-opacity="0.24" stroke="#4ade80" stroke-width="1.6"/><path d="m8.2 12.2 2.6 2.6 5-5.4" fill="none" stroke="#86efac" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  cross: `<circle cx="12" cy="12" r="9" fill="#fb7185" fill-opacity="0.22" stroke="#fb7185" stroke-width="1.6"/><path d="m9 9 6 6m0-6-6 6" stroke="#fecdd3" stroke-width="2" stroke-linecap="round"/>`,
  crown: `<path d="M4 17.5 5.5 8l4.2 3.8L12 6.5l2.3 5.3L18.5 8l1.5 9.5H4Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.3" stroke-linejoin="round"/>`,
  wave: `<path d="M3 10.5c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.5-1.5 5 0M3 15.5c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.5-1.5 5 0" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>`,
  sparkles: `<path d="M12 3.5 13.8 8.2 18.5 10l-4.7 1.8L12 16.5l-1.8-4.7L5.5 10l4.7-1.8L12 3.5Z" fill="#fde047"/><circle cx="18.5" cy="17.5" r="1.5" fill="#7dd3fc"/>`,
  reroll: `<path d="M4.5 12a7.5 7.5 0 0 1 13-5.2M19.5 12a7.5 7.5 0 0 1-13 5.2" fill="none" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round"/><path d="M17.5 3.8v3.4h-3.4M6.5 20.2v-3.4h3.4" fill="none" stroke="#bae6fd" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  heal: `<circle cx="12" cy="12" r="8.5" fill="#4ade80" fill-opacity="0.24" stroke="#4ade80" stroke-width="1.6"/><path d="M12 8v8M8 12h8" stroke="#86efac" stroke-width="2.2" stroke-linecap="round"/>`,
  warning: `<path d="M12 4 3.5 19h17L12 4Z" fill="#fbbf24" fill-opacity="0.25" stroke="#fbbf24" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10v4.2" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="0.9" fill="#fef08a"/>`,
  signpost: `<path d="M12 4v16M6 6.5h10.5l2 2-2 2H6v-4Zm12 5.5H7.5l-2 2 2 2H18v-4Z" fill="#d97706" fill-opacity="0.35" stroke="#fcd34d" stroke-width="1.5" stroke-linejoin="round"/>`,
  tutorial: `<path d="M4.5 6.5C7 5.2 9.5 5.2 12 6.5c2.5-1.3 5-1.3 7.5 0v11c-2.5-1.3-5-1.3-7.5 0-2.5-1.3-5-1.3-7.5 0v-11Z" fill="#38bdf8" fill-opacity="0.2" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 6.5v11" stroke="#bae6fd" stroke-width="1.5"/>`,
  reef: `<path d="M6 19c0-5 2-9 2-12m4 12c0-6 1.5-10 3-13m3 13c0-4 1-7 2.5-9.5" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round"/><path d="M4 19h16" stroke="#38bdf8" stroke-width="1.8" stroke-linecap="round"/>`,
  journal: `<rect x="5" y="4" width="14" height="16" rx="2" fill="#1e3a5f" stroke="#7dd3fc" stroke-width="1.6"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" stroke="#bae6fd" stroke-width="1.5" stroke-linecap="round"/>`,
  fish: `<path d="M5.5 12c2.5-4.2 8.5-4.6 13-.5-4.5 4.2-10.5 3.8-13 .5Z" fill="#ffbe55" stroke="#fff3c4" stroke-width="1.2"/><path d="M5.5 12 3 9v6l2.5-3Z" fill="#ff7b54"/><circle cx="14.5" cy="11.2" r="1" fill="#0f172a"/>`,
  badge: `<circle cx="12" cy="10" r="6" fill="#fbbf24" fill-opacity="0.28" stroke="#fde047" stroke-width="1.6"/><path d="m9 15-1 5 4-2 4 2-1-5" fill="none" stroke="#fde047" stroke-width="1.6" stroke-linejoin="round"/>`,
  star: `<path d="m12 3.5 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8L12 3.5Z" fill="#fde047" stroke="#f59e0b" stroke-width="1.2" stroke-linejoin="round"/>`,

  // Upgrades
  upg_fins: `<path d="M4 16c4-1 7-4 9-10 3 2 5 6 6 10-4 1-10 1-15 0Z" fill="#38bdf8" fill-opacity="0.35" stroke="#7dd3fc" stroke-width="1.6" stroke-linejoin="round"/>`,
  upg_magnet: `<path d="M6.5 6v6.5a5.5 5.5 0 0 0 11 0V6" fill="none" stroke="#fb7185" stroke-width="2.6" stroke-linecap="round"/><path d="M6.5 6h2.8M14.7 6h2.8" stroke="#e2e8f0" stroke-width="2.4" stroke-linecap="round"/>`,
  upg_gourmet: `<circle cx="12" cy="12" r="7.5" fill="none" stroke="#fde047" stroke-width="1.6"/><circle cx="12" cy="12" r="3.5" fill="#fbbf24" fill-opacity="0.5"/>`,
  upg_rush: `<path d="M13.5 3.5 6.5 13h5l-1 7.5 7-9.5h-5l1-7.5Z" fill="#fde047" stroke="#f59e0b" stroke-width="1.3" stroke-linejoin="round"/>`,
  upg_decoy: `<circle cx="10.5" cy="12" r="5.5" fill="#a5f3fc" fill-opacity="0.35" stroke="#e0f2fe" stroke-width="1.6"/><circle cx="17.5" cy="7.5" r="2.2" fill="#a5f3fc" fill-opacity="0.45" stroke="#e0f2fe" stroke-width="1.2"/>`,
  upg_nautilus: `<path d="M12 19a7 7 0 1 0-7-7c0 2.5 2 4.5 4.5 4.5a2.8 2.8 0 0 0 2.8-2.8c0-1.2-1-2.2-2.2-2.2" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>`,
  upg_compass: `<circle cx="12" cy="12" r="8.5" fill="none" stroke="#fde047" stroke-width="1.7"/><path d="m15.2 8.8-2 5.2-5.2 2 2-5.2 5.2-2Z" fill="#fb7185"/>`,
  upg_wrasse: `<path d="M6 12c2.5-3.5 7.5-3.8 11.5-.5-4 3.5-9 3.2-11.5-.5Z" fill="#52d6a6" stroke="#bbf7d0" stroke-width="1.2"/><path d="M6 12 3.5 9.5v5L6 12Z" fill="#1b998b"/>`,
  upg_glowfin: `<circle cx="12" cy="12" r="4.5" fill="#5eead4" stroke="#ccfbf1" stroke-width="1.4"/><path d="M12 4v2m0 12v2M4 12h2m12 0h2" stroke="#5eead4" stroke-width="1.8" stroke-linecap="round"/>`,
  upg_puffer: `<circle cx="12" cy="12" r="6" fill="#fda4af" stroke="#ffe4e6" stroke-width="1.5"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.5 1.5M16.5 16.5 18 18M18 6l-1.5 1.5M7.5 16.5 6 18" stroke="#fecdd3" stroke-width="1.5" stroke-linecap="round"/>`,
  upg_riptide: `<path d="M12 4.5a7.5 7.5 0 1 1-6.5 3.8M12 8.5a3.5 3.5 0 1 1-3 1.8" fill="none" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>`,
  upg_kelp: `<path d="M8 20c0-5 2-9 0-14M13 20c1-5-1-10 1-15M17 20c0-4 1.5-7 0-11" fill="none" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round"/>`,
  upg_harvester: `<path d="m12 4 6.5 6.5L12 19.5 5.5 10.5 12 4Z" fill="#7dd3fc" fill-opacity="0.4" stroke="#bae6fd" stroke-width="1.6" stroke-linejoin="round"/>`,
  upg_siphon: `<path d="M4 12h11m-4-4 4 4-4 4M18 7v10" fill="none" stroke="#7dd3fc" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  upg_coral: `<path d="M12 20.4s-7-4.4-9.2-8.4C1.2 9.1 2.7 5.2 6.4 4.6c2-.3 3.9.6 5.6 2.4 1.7-1.8 3.6-2.7 5.6-2.4 3.7.6 5.2 4.5 3.6 7.4-2.2 4-9.2 8.4-9.2 8.4Z" fill="#fb7185" stroke="#ffe4e6" stroke-width="1.2"/>`,
  upg_mut_glass: `<circle cx="12" cy="12" r="7.5" fill="#c084fc" fill-opacity="0.28" stroke="#e9d5ff" stroke-width="1.6"/><path d="M9 9.5c1.5-1.5 4-1.5 5.5 0" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>`,
  upg_mut_jaw: `<path d="M5 10c2-3.5 5-5 7-5s5 1.5 7 5l-2 2-2.5-2-2.5 2-2.5-2L7 12l-2-2Zm0 4 2 2 2.5-2 2.5 2 2.5-2 2.5 2 2-2c-2 3.5-5 5-7 5s-5-1.5-7-5Z" fill="#e9d5ff" fill-opacity="0.35" stroke="#c084fc" stroke-width="1.4" stroke-linejoin="round"/>`,
  upg_mut_electric: `<path d="M13.5 3.5 6.5 13h5l-1 7.5 7-9.5h-5l1-7.5Z" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.4" stroke-linejoin="round"/>`,
  upg_mut_glutton: `<circle cx="12" cy="12" r="7" fill="#c084fc" fill-opacity="0.3" stroke="#e9d5ff" stroke-width="1.6"/><circle cx="12" cy="12" r="3" fill="#fde047"/>`,

  // Reef Upgrades
  reef_garden: `<path d="M12 20c-4.8 0-8.5-3.4-8.5-7.6C3.5 7.9 7.3 4.5 12 4.5s8.5 3.4 8.5 7.9c0 4.2-3.7 7.6-8.5 7.6Z" fill="#fde68a" stroke="#f59e0b" stroke-width="1.5"/>`,
  reef_signpost: `<path d="M12 4v16M6 6.5h10.5l2 2-2 2H6v-4Z" fill="#fcd34d" fill-opacity="0.4" stroke="#fcd34d" stroke-width="1.6"/>`,
  reef_sanctuary: `<path d="M8 20c0-5 2-9 0-14M13 20c1-5-1-10 1-15M17 20c0-4 1.5-7 0-11" fill="none" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round"/>`,
  reef_shrine: `<rect x="8" y="7" width="8" height="10" rx="2" fill="#fbbf24" fill-opacity="0.35" stroke="#fde047" stroke-width="1.6"/><path d="M6 7h12M9 4h6M10 17v3m4-3v3" stroke="#fde047" stroke-width="1.6" stroke-linecap="round"/>`,

  // Achievements
  ach_feast: `<circle cx="12" cy="12" r="7.5" fill="#fde047" fill-opacity="0.25" stroke="#fde047" stroke-width="1.6"/><path d="M8 12h8M12 8v8" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/>`,
  ach_gourmet: `<circle cx="9" cy="10" r="3" fill="#fb7185"/><circle cx="15" cy="10" r="3" fill="#38bdf8"/><circle cx="12" cy="15" r="3" fill="#4ade80"/>`,
  ach_sail: `<path d="M12 4v13M12 5l6 7h-6M5 17h14l-2 3H7l-2-3Z" fill="#7dd3fc" fill-opacity="0.35" stroke="#bae6fd" stroke-width="1.5" stroke-linejoin="round"/>`,
  ach_bait: `<circle cx="12" cy="12" r="7" fill="#a8a29e" fill-opacity="0.4" stroke="#fbbf24" stroke-width="1.8"/>`,
  ach_grotto: `<path d="m12 4 6.5 6.5L12 19.5 5.5 10.5 12 4Z" fill="#c4b5fd" fill-opacity="0.45" stroke="#e9d5ff" stroke-width="1.6"/>`,
  ach_hatchling: `<path d="M6.5 12c2-3.2 6.5-3.4 9.5-.4-3 3-7.5 2.8-9.5-.4Z" fill="#fda4af" stroke="#ffe4e6" stroke-width="1.3"/>`,
  ach_courier: `<circle cx="12" cy="12" r="6.5" fill="#fef08a" stroke="#f59e0b" stroke-width="1.6"/>`,
  ach_mutation: `<circle cx="12" cy="12" r="7" fill="#c084fc" fill-opacity="0.35" stroke="#e9d5ff" stroke-width="1.6"/>`,
  ach_champion: `<path d="M4 17.5 5.5 8l4.2 3.8L12 6.5l2.3 5.3L18.5 8l1.5 9.5H4Z" fill="#fbbf24" stroke="#fef08a" stroke-width="1.3"/>`,
  ach_deep: `<path d="M3 10.5c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.5-1.5 5 0M3 15.5c2.2-2 4.3-2 6.5 0s4.3 2 6.5 0 3.5-1.5 5 0" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>`,
  ach_daily: `<rect x="4.5" y="5.5" width="15" height="14" rx="2" fill="#1e3a5f" stroke="#7dd3fc" stroke-width="1.6"/><path d="M8 3.5v3m8-3v3M4.5 9.5h15" stroke="#bae6fd" stroke-width="1.6" stroke-linecap="round"/>`,
  ach_journal: `<rect x="5" y="4" width="14" height="16" rx="2" fill="#1e3a5f" stroke="#fde047" stroke-width="1.6"/><path d="M8.5 8h7M8.5 12h7" stroke="#fef08a" stroke-width="1.5" stroke-linecap="round"/>`
};

export function iconSvg(name: IconName | string, size = 18, className = ''): string {
  const path = ICON_PATHS[name as IconName] ?? ICON_PATHS.star;
  const cls = className ? `ico ${className}` : 'ico';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${path}</svg>`;
}
