import type { ClientStatus, Game, Platform } from "../types";
import { steamArt } from "./seed";

export type StorePlatform = "windows" | "macos";
export type StoreFront = "STEAM" | "EPIC" | "ROBLOX" | "RIOT" | "HOMEBREW";

export interface StoreDownload {
  url: string;
  fileName: string;
}

export interface StoreItem {
  id: string;
  title: string;
  publisher: string;
  tagline: string;
  genre: string;
  priceLabel: string;
  storefront: StoreFront;
  category: "popular" | "free" | "homebrew";
  platforms: StorePlatform[];
  cover?: string;
  hero?: string;
  header?: string;
  colors: [string, string];
  /** İstemci yüklüyse doğrudan tetiklenecek yerel protokol (steam://, com.epicgames.launcher://) */
  clientProtocol?: string;
  /** İstemci yüklü değilse açılacak resmi indirme / mağaza URL'si */
  webUrl?: string;
  /** Doğrudan indirilebilen açık kaynak dosyalar */
  downloads?: Partial<Record<StorePlatform, StoreDownload>> & { any?: StoreDownload };
  /** Kütüphaneye eklendiğinde oluşturulacak giriş */
  library?: Pick<Game, "kind" | "target"> & Partial<Game>;
}

export const STORE: StoreItem[] = [
  // ---------------- STEAM & EPIC GAMES KARMA VİTRİN ----------------
  {
    id: "gtav",
    title: "Grand Theft Auto V",
    publisher: "Rockstar Games",
    tagline: "Los Santos ve Blaine County'nin suç dünyasına geri dön.",
    genre: "Açık Dünya",
    priceLabel: "Çok Satan",
    storefront: "STEAM",
    category: "popular",
    platforms: ["windows"],
    ...steamArt(271590),
    colors: ["#10b981", "#064e3b"],
    clientProtocol: "steam://store/271590",
    webUrl: "https://store.steampowered.com/app/271590/",
    library: { kind: "url", target: "steam://rungameid/271590", platformLabel: "Rockstar / Steam", ...steamArt(271590) },
  },
  {
    id: "fortnite",
    title: "Fortnite",
    publisher: "Epic Games",
    tagline: "Battle Royale, Zero Build ve Yaratıcı adalarda ekibinle mücadele et.",
    genre: "Battle Royale",
    priceLabel: "Ücretsiz",
    storefront: "EPIC",
    category: "free",
    platforms: ["windows"],
    cover:
      "https://cdn1.epicgames.com/offer/fn/EN_FNBR_Reload_41-30_Ropesmile_EGS_Launcher_Blade_1200x1600_1200x1600-5af35b51f6b34261a71cc12bd872dd4b",
    hero: "https://cdn2.unrealengine.com/Epic+Games+Node%2Ffortnite-1920x1080-b981104fd54dd7013375f26bc9c98c9a2072819e.jpg",
    colors: ["#6366f1", "#1e1b4b"],
    clientProtocol: "com.epicgames.launcher://store/p/fortnite",
    webUrl: "https://store.epicgames.com/p/fortnite",
    library: {
      kind: "url",
      platformLabel: "Epic Games",
      target:
        "com.epicgames.launcher://apps/fn%3A4fe75bbc5a674f4f9b356b5c90567da5%3AFortnite?action=launch&silent=true",
    },
  },
  {
    id: "roblox",
    title: "Roblox",
    publisher: "Roblox Corporation",
    tagline: "Milyonlarca 3D deneyimi keşfet, inşa et ve arkadaşlarınla oyna.",
    genre: "Sandbox",
    priceLabel: "Ücretsiz",
    storefront: "ROBLOX",
    category: "free",
    platforms: ["windows", "macos"],
    cover: "/art/roblox-cover.jpg",
    hero: "/art/roblox-hero.svg",
    colors: ["#cbd5e1", "#0f172a"],
    clientProtocol: "roblox-player:",
    webUrl: "https://www.roblox.com/download",
    library: { kind: "url", target: "roblox-player:", platformLabel: "Roblox Player" },
  },
  {
    id: "cs2",
    title: "Counter-Strike 2",
    publisher: "Valve",
    tagline: "Efsanevi rekabetçi taktiksel FPS deneyimi, Source 2 motoruyla.",
    genre: "FPS",
    priceLabel: "Ücretsiz",
    storefront: "STEAM",
    category: "free",
    platforms: ["windows"],
    ...steamArt(730),
    colors: ["#f59e0b", "#1e293b"],
    clientProtocol: "steam://install/730",
    webUrl: "https://store.steampowered.com/app/730/",
    library: { kind: "url", target: "steam://rungameid/730", platformLabel: "Valve / Steam", ...steamArt(730) },
  },
  {
    id: "valorant",
    title: "VALORANT",
    publisher: "Riot Games",
    tagline: "5v5 karakter tabanlı taktiksel nişancı oyunu.",
    genre: "Taktiksel FPS",
    priceLabel: "Ücretsiz",
    storefront: "EPIC",
    category: "free",
    platforms: ["windows"],
    colors: ["#ff4655", "#0f1923"],
    clientProtocol: "com.epicgames.launcher://store/p/valorant",
    webUrl: "https://playvalorant.com/tr-tr/download/",
    library: { kind: "url", target: "com.epicgames.launcher://store/p/valorant", platformLabel: "Riot / Epic" },
  },
  {
    id: "rocket-league",
    title: "Rocket League",
    publisher: "Psyonix / Epic Games",
    tagline: "Yüksek oktanlı araba futbolu arenasında rakiplerini yen.",
    genre: "Spor / Yarış",
    priceLabel: "Ücretsiz",
    storefront: "EPIC",
    category: "free",
    platforms: ["windows"],
    ...steamArt(252950),
    colors: ["#2563eb", "#0f172a"],
    clientProtocol: "com.epicgames.launcher://store/p/rocket-league",
    webUrl: "https://store.epicgames.com/p/rocket-league",
    library: { kind: "url", target: "com.epicgames.launcher://store/p/rocket-league", platformLabel: "Epic Games", ...steamArt(252950) },
  },
  {
    id: "fall-guys",
    title: "Fall Guys",
    publisher: "Mediatonic / Epic Games",
    tagline: "Çok oyunculu parti royale engelli parkurlarında sona kal.",
    genre: "Parti Royale",
    priceLabel: "Ücretsiz",
    storefront: "EPIC",
    category: "free",
    platforms: ["windows"],
    ...steamArt(1097150),
    colors: ["#ec4899", "#3b0764"],
    clientProtocol: "com.epicgames.launcher://store/p/fall-guys",
    webUrl: "https://store.epicgames.com/p/fall-guys",
    library: { kind: "url", target: "com.epicgames.launcher://store/p/fall-guys", platformLabel: "Epic Games", ...steamArt(1097150) },
  },
  {
    id: "cyberpunk",
    title: "Cyberpunk 2077",
    publisher: "CD PROJEKT RED",
    tagline: "Night City'nin karanlık geleceğinde kendi efsaneni yaz.",
    genre: "RPG",
    priceLabel: "Çok Satan",
    storefront: "STEAM",
    category: "popular",
    platforms: ["windows", "macos"],
    ...steamArt(1091500),
    colors: ["#eab308", "#422006"],
    clientProtocol: "steam://store/1091500",
    webUrl: "https://store.steampowered.com/app/1091500/",
    library: { kind: "url", target: "steam://rungameid/1091500", platformLabel: "CD PROJEKT RED / Steam", ...steamArt(1091500) },
  },
  {
    id: "rdr2",
    title: "Red Dead Redemption 2",
    publisher: "Rockstar Games",
    tagline: "1899 Amerika'sında Van der Linde çetesinin hayatta kalma hikayesi.",
    genre: "Aksiyon / Macera",
    priceLabel: "Çok Satan",
    storefront: "STEAM",
    category: "popular",
    platforms: ["windows"],
    ...steamArt(1174180),
    colors: ["#dc2626", "#450a0a"],
    clientProtocol: "steam://store/1174180",
    webUrl: "https://store.steampowered.com/app/1174180/",
    library: { kind: "url", target: "steam://rungameid/1174180", platformLabel: "Rockstar / Steam", ...steamArt(1174180) },
  },
  {
    id: "dota2",
    title: "Dota 2",
    publisher: "Valve",
    tagline: "Her gün milyonlarca oyuncunun rekabet ettiği MOBA.",
    genre: "MOBA",
    priceLabel: "Ücretsiz",
    storefront: "STEAM",
    category: "free",
    platforms: ["windows", "macos"],
    ...steamArt(570),
    colors: ["#a3271c", "#0b0b0b"],
    clientProtocol: "steam://install/570",
    webUrl: "https://store.steampowered.com/app/570/",
    library: { kind: "url", target: "steam://rungameid/570", platformLabel: "Valve / Steam", ...steamArt(570) },
  },
  {
    id: "apex",
    title: "Apex Legends",
    publisher: "Electronic Arts",
    tagline: "Efsanelerin hızlı tempolu kahraman nişancı oyunu.",
    genre: "Battle Royale",
    priceLabel: "Ücretsiz",
    storefront: "STEAM",
    category: "free",
    platforms: ["windows"],
    ...steamArt(1172470),
    colors: ["#da292a", "#111827"],
    clientProtocol: "steam://install/1172470",
    webUrl: "https://store.steampowered.com/app/1172470/",
    library: { kind: "url", target: "steam://rungameid/1172470", platformLabel: "EA / Steam", ...steamArt(1172470) },
  },
  {
    id: "marvel-rivals",
    title: "Marvel Rivals",
    publisher: "NetEase Games",
    tagline: "Süper kahramanlarla 6v6 dinamik takım savaşları.",
    genre: "Hero Shooter",
    priceLabel: "Ücretsiz",
    storefront: "STEAM",
    category: "free",
    platforms: ["windows"],
    ...steamArt(2767030),
    colors: ["#f2c230", "#1a0f3a"],
    clientProtocol: "steam://install/2767030",
    webUrl: "https://store.steampowered.com/app/2767030/",
    library: { kind: "url", target: "steam://rungameid/2767030", platformLabel: "Steam", ...steamArt(2767030) },
  },

  // ---------------- AÇIK KAYNAK / HOMEBREW (KEŞFET SEKMESİ) ----------------
  {
    id: "supertux",
    title: "SuperTux",
    publisher: "SuperTux Ekibi (GPL)",
    tagline: "Tux ile klasik 2D platform macerası.",
    genre: "Platform",
    priceLabel: "Açık Kaynak",
    storefront: "HOMEBREW",
    category: "homebrew",
    platforms: ["windows", "macos"],
    colors: ["#0284c7", "#0c4a6e"],
    downloads: {
      windows: {
        url: "https://github.com/SuperTux/supertux/releases/download/v0.6.3/SuperTux-v0.6.3-win64.msi",
        fileName: "SuperTux-v0.6.3-win64.msi",
      },
    },
    webUrl: "https://www.supertux.org/download.html",
  },
  {
    id: "mindustry",
    title: "Mindustry",
    publisher: "Anuke (GPL)",
    tagline: "Fabrika kurma + kule savunma. (Java 17 gerekir)",
    genre: "Strateji",
    priceLabel: "Açık Kaynak",
    storefront: "HOMEBREW",
    category: "homebrew",
    platforms: ["windows", "macos"],
    colors: ["#d97706", "#292524"],
    downloads: {
      any: {
        url: "https://github.com/Anuken/Mindustry/releases/latest/download/Mindustry.jar",
        fileName: "Mindustry.jar",
      },
    },
    webUrl: "https://anuke.itch.io/mindustry",
  },
  {
    id: "supertuxkart",
    title: "SuperTuxKart",
    publisher: "STK Ekibi (GPL)",
    tagline: "Çevrimiçi çok oyunculu kart yarışı.",
    genre: "Yarış",
    priceLabel: "Açık Kaynak",
    storefront: "HOMEBREW",
    category: "homebrew",
    platforms: ["windows", "macos"],
    colors: ["#ea580c", "#431407"],
    webUrl: "https://supertuxkart.net/Download",
  },
  {
    id: "0ad",
    title: "0 A.D.",
    publisher: "Wildfire Games (GPL)",
    tagline: "Antik çağda geçen tarihi RTS.",
    genre: "RTS",
    priceLabel: "Açık Kaynak",
    storefront: "HOMEBREW",
    category: "homebrew",
    platforms: ["windows", "macos"],
    colors: ["#8e6e53", "#2c1e12"],
    webUrl: "https://play0ad.com/download/",
  },
];

/** Bilgisayarda ilgili istemci yüklüyse doğrudan istemci protokolünü, değilse resmi indirme adresini seçer. */
export function resolveStoreAction(
  item: StoreItem,
  clients: ClientStatus,
): { url?: string; viaClient: boolean } {
  const hasClient =
    (item.storefront === "STEAM" && clients.steam) ||
    (item.storefront === "EPIC" && clients.epic) ||
    (item.storefront === "ROBLOX" && clients.roblox);

  if (hasClient && item.clientProtocol) {
    return { url: item.clientProtocol, viaClient: true };
  }
  return { url: item.webUrl ?? item.clientProtocol, viaClient: false };
}

export function storeDownload(item: StoreItem, p: Platform): StoreDownload | undefined {
  const key = p === "macos" ? "macos" : "windows";
  return item.downloads?.[key] ?? item.downloads?.any;
}
