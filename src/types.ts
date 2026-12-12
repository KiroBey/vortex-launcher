export type Platform = "macos" | "windows" | "linux";
export type Tab = "library" | "media" | "store" | "discover" | "settings";

export interface ArtworkResult {
  title?: string | null;
  cover?: string | null;
  hero?: string | null;
  logo?: string | null;
  source?: string | null;
  steamAppId?: number | null;
}

export interface ClientStatus {
  steam: boolean;
  epic: boolean;
  roblox: boolean;
}

export type LaunchKind = "url" | "app" | "exe" | "rom" | "file";
export type GameSource = "seed" | "manual" | "steam" | "epic" | "app" | "folder" | "store";
export type CompatChoice = "auto" | "whisky" | "crossover";

export interface Game {
  id: string;
  title: string;
  kind: LaunchKind;
  target: string;
  args?: string[];
  emulator?: string;
  compat?: CompatChoice;
  compatBottle?: string;
  cover?: string;
  hero?: string;
  logo?: string;
  /** İki renkli yedek gradyan (görsel yoksa) */
  colors?: [string, string];
  /** Arka plan vurgu gradyanı (Tailwind `from-...`) */
  accent?: string;
  /** Platform etiketi (Örn: "Rockstar / Steam") */
  platformLabel?: string;
  tagline?: string;
  source: GameSource;
  favorite?: boolean;
  lastPlayed?: number;
  /** saniye */
  playtime?: number;
  addedAt: number;
}

export interface Settings {
  sound: boolean;
  volume: number;
  autoScan: boolean;
  compatPreference: CompatChoice;
  reduceMotion: boolean;
}

export interface PersistedState {
  version: 1;
  games: Game[];
  settings: Settings;
  hiddenScanIds: string[];
}

export interface ScannedGame {
  id: string;
  title: string;
  kind: LaunchKind;
  target: string;
  source: GameSource;
  cover?: string | null;
  hero?: string | null;
  logo?: string | null;
  installPath?: string | null;
}

export interface CompatLayer {
  id: "whisky" | "crossover";
  name: string;
  path: string;
  bottles: string[];
}

export interface Emulator {
  id: string;
  name: string;
  path: string;
  systems: string[];
}

export interface BatteryStatus {
  present: boolean;
  level: number;
  charging: boolean;
}

export interface SessionEvent {
  id: string;
  state: "started" | "ended";
  seconds: number;
}

export type InputAction =
  | "up"
  | "down"
  | "left"
  | "right"
  | "confirm"
  | "back"
  | "add"
  | "option"
  | "tabPrev"
  | "tabNext"
  | "menu";

export type ControllerType = "playstation" | "xbox" | "generic" | "keyboard";

export interface Hint {
  action: InputAction | "nav";
  label: string;
}
