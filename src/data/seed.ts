import type { Game, Settings } from "../types";

/** En güncel Steam Akamai Store Item Assets CDN (2:3 600x900_2x dikey kapak + 16:9 library_hero). */
export const steamArt = (appid: number) => {
  const base = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appid}`;
  return {
    cover: `${base}/library_600x900_2x.jpg`,
    hero: `${base}/library_hero.jpg`,
    header: `${base}/header.jpg`,
    logo: `${base}/logo.png`,
  };
};

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  volume: 0.6,
  autoScan: true,
  compatPreference: "auto",
  reduceMotion: false,
};

/** Vortex Launcher ana vitrin oyunları (2:3 dikey güncel Steam & Epic CDN kapakları). */
export function seedGames(): Game[] {
  const now = Date.now();
  const h = 3600 * 1000;
  return [
    {
      id: "gtav",
      title: "Grand Theft Auto V",
      tagline: "Los Santos ve Blaine County'nin suç dünyasına geri dön.",
      platformLabel: "Rockstar / Steam",
      kind: "url",
      target: "steam://rungameid/271590",
      ...steamArt(271590),
      colors: ["#10b981", "#064e3b"],
      accent: "from-cyan-400/20",
      source: "seed",
      addedAt: now,
      lastPlayed: now - 26 * h,
      playtime: 143 * 3600 + 20 * 60,
    },
    {
      id: "fortnite",
      title: "Fortnite",
      tagline: "Battle Royale, Zero Build ve Yaratıcı adalarda ekibinle mücadele et.",
      platformLabel: "Epic Games",
      kind: "url",
      target:
        "com.epicgames.launcher://apps/fn%3A4fe75bbc5a674f4f9b356b5c90567da5%3AFortnite?action=launch&silent=true",
      cover:
        "https://cdn1.epicgames.com/offer/fn/EN_FNBR_Reload_41-30_Ropesmile_EGS_Launcher_Blade_1200x1600_1200x1600-5af35b51f6b34261a71cc12bd872dd4b",
      hero: "https://cdn2.unrealengine.com/Epic+Games+Node%2Ffortnite-1920x1080-b981104fd54dd7013375f26bc9c98c9a2072819e.jpg",
      colors: ["#6366f1", "#1e1b4b"],
      accent: "from-blue-500/25",
      source: "seed",
      addedAt: now - 1,
      lastPlayed: now - 72 * h,
      playtime: 89 * 3600 + 15 * 60,
    },
    {
      id: "roblox",
      title: "Roblox",
      tagline: "Milyonlarca 3D deneyimi keşfet, inşa et ve arkadaşlarınla oyna.",
      platformLabel: "Roblox Player",
      kind: "url",
      target: "roblox-player:",
      cover: "/art/roblox-cover.jpg",
      hero: "/art/roblox-hero.svg",
      colors: ["#cbd5e1", "#0f172a"],
      accent: "from-slate-300/20",
      source: "seed",
      addedAt: now - 2,
      lastPlayed: now - 2 * h,
      playtime: 64 * 3600 + 40 * 60,
    },
    {
      id: "cs2",
      title: "Counter-Strike 2",
      tagline: "Efsanevi rekabetçi taktiksel FPS deneyimi, Source 2 motoruyla.",
      platformLabel: "Valve / Steam",
      kind: "url",
      target: "steam://rungameid/730",
      ...steamArt(730),
      colors: ["#f59e0b", "#1e293b"],
      accent: "from-amber-500/25",
      source: "seed",
      addedAt: now - 3,
      lastPlayed: now - 14 * h,
      playtime: 218 * 3600 + 10 * 60,
    },
    {
      id: "cyberpunk",
      title: "Cyberpunk 2077",
      tagline: "Night City'nin karanlık geleceğinde kendi efsaneni yaz.",
      platformLabel: "CD PROJEKT RED / Steam",
      kind: "url",
      target: "steam://rungameid/1091500",
      ...steamArt(1091500),
      colors: ["#eab308", "#422006"],
      accent: "from-yellow-400/25",
      source: "seed",
      addedAt: now - 4,
      lastPlayed: now - 7 * 24 * h,
      playtime: 112 * 3600 + 5 * 60,
    },
    {
      id: "rdr2",
      title: "Red Dead Redemption 2",
      tagline: "1899 Amerika'sında Van der Linde çetesinin hayatta kalma hikayesi.",
      platformLabel: "Rockstar / Steam",
      kind: "url",
      target: "steam://rungameid/1174180",
      ...steamArt(1174180),
      colors: ["#dc2626", "#450a0a"],
      accent: "from-red-600/25",
      source: "seed",
      addedAt: now - 5,
      lastPlayed: now - 14 * 24 * h,
      playtime: 198 * 3600 + 50 * 60,
    },
  ];
}
