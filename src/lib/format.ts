import type { Game } from "../types";

export function timeAgo(ts?: number): string {
  if (!ts) return "Hiç oynanmadı";
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return "Az önce";
  if (s < 3600) return `${Math.floor(s / 60)} dk önce`;
  if (s < 86400) return `${Math.floor(s / 3600)} saat önce`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} gün önce`;
  return new Date(ts).toLocaleDateString("tr-TR");
}

export function formatPlaytime(sec?: number): string {
  if (!sec || sec < 60) return "0 dk";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h} sa ${m} dk` : `${m} dk`;
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function colorsFor(g: Pick<Game, "title" | "colors">): [string, string] {
  if (g.colors) return g.colors;
  const h = hash(g.title) % 360;
  return [`hsl(${h} 70% 45%)`, `hsl(${(h + 60) % 360} 60% 12%)`];
}

export const SOURCE_LABEL: Record<string, string> = {
  seed: "Önerilen",
  manual: "Manuel",
  steam: "Steam",
  epic: "Epic Games",
  app: "Uygulama",
  folder: "Yerel",
  store: "Mağaza",
};

export const KIND_LABEL: Record<string, string> = {
  url: "Protokol",
  app: "macOS Uygulaması",
  exe: "Windows (.exe)",
  rom: "ROM",
  file: "Dosya",
};

export const ROM_EXTENSIONS = [
  "nes", "sfc", "smc", "gb", "gbc", "gba", "nds", "3ds", "n64", "z64", "v64", "md", "gen", "smd",
  "sms", "gg", "pce", "iso", "cue", "bin", "chd", "pbp", "cso", "gcm", "rvz", "wbfs", "wad", "xci",
  "nsp", "zip", "7z",
];

export const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
