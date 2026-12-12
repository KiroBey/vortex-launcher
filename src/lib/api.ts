/**
 * Tauri komutlarına ince bir sarmalayıcı. Uygulama düz tarayıcıda (`npm run dev`)
 * açıldığında da çalışabilmesi için localStorage tabanlı yedekler içerir.
 */
import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  ArtworkResult,
  BatteryStatus,
  ClientStatus,
  CompatLayer,
  Emulator,
  Game,
  PersistedState,
  Platform,
  ScannedGame,
  SessionEvent,
} from "../types";

export const isTauri = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

const LS_KEY = "vortex-launcher-state";

export async function getPlatform(): Promise<Platform> {
  if (isTauri()) return invoke<Platform>("get_platform");
  const ua = navigator.userAgent;
  return /Mac/i.test(ua) ? "macos" : /Win/i.test(ua) ? "windows" : "linux";
}

export async function loadState(): Promise<PersistedState | null> {
  if (isTauri()) return (await invoke<PersistedState | null>("load_library")) ?? null;
  const raw = localStorage.getItem(LS_KEY);
  return raw ? (JSON.parse(raw) as PersistedState) : null;
}

export async function saveState(state: PersistedState): Promise<void> {
  if (isTauri()) return invoke("save_library", { data: state });
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

export async function scanGames(): Promise<ScannedGame[]> {
  if (!isTauri()) return [];
  return invoke<ScannedGame[]>("scan_games");
}

export async function fetchGameArtwork(title: string): Promise<ArtworkResult> {
  if (!isTauri()) return {};
  return invoke<ArtworkResult>("fetch_game_artwork", { title });
}

export async function detectClients(): Promise<ClientStatus> {
  if (!isTauri()) return { steam: false, epic: false, roblox: false };
  return invoke<ClientStatus>("detect_clients");
}

export async function detectCompatLayers(): Promise<CompatLayer[]> {
  if (!isTauri()) return [];
  return invoke<CompatLayer[]>("detect_compat_layers");
}

export async function detectEmulators(): Promise<Emulator[]> {
  if (!isTauri()) return [];
  return invoke<Emulator[]>("detect_emulators");
}

export async function launchGame(game: Game, compatPreference: string): Promise<string> {
  if (!isTauri()) {
    if (game.kind === "url") {
      window.location.href = game.target;
      return "url";
    }
    throw new Error("Yerel dosyaları başlatmak için uygulamayı Tauri ile çalıştırın (npm run tauri dev).");
  }
  return invoke<string>("launch_game", {
    request: {
      id: game.id,
      kind: game.kind,
      target: game.target,
      args: game.args ?? [],
      emulator: game.emulator ?? null,
      compat: game.compat && game.compat !== "auto" ? game.compat : compatPreference,
      compatBottle: game.compatBottle ?? null,
    },
  });
}

export async function openUrl(url: string): Promise<void> {
  if (!isTauri()) {
    window.open(url, "_blank");
    return;
  }
  await invoke("launch_game", {
    request: { id: "store-url", kind: "url", target: url, args: [] },
  });
}

export async function launchMediaApp(url: string, appMode = true): Promise<string> {
  if (!isTauri()) {
    window.open(url, "_blank", "noopener,noreferrer");
    return "browser";
  }
  return invoke<string>("launch_media_app", { url, appMode });
}

export async function openFile(path: string): Promise<void> {
  if (!isTauri()) return;
  await invoke("launch_game", { request: { id: "file", kind: "file", target: path, args: [] } });
}

export async function importImage(path: string): Promise<string> {
  if (!isTauri()) return path;
  return invoke<string>("import_image", { path });
}

export async function downloadGame(id: string, url: string, fileName: string): Promise<string> {
  if (!isTauri()) {
    window.open(url, "_blank");
    throw new Error("Tarayıcı modunda indirme yeni sekmede açıldı.");
  }
  return invoke<string>("download_game", { id, url, fileName });
}

export async function getBattery(): Promise<BatteryStatus> {
  if (isTauri()) {
    try {
      return await invoke<BatteryStatus>("get_battery");
    } catch {
      /* yedeğe düş */
    }
  }
  const nav = navigator as Navigator & {
    getBattery?: () => Promise<{ level: number; charging: boolean }>;
  };
  if (nav.getBattery) {
    const b = await nav.getBattery();
    return { present: true, level: b.level, charging: b.charging };
  }
  return { present: false, level: 1, charging: false };
}

export async function toggleFullscreen(): Promise<void> {
  if (isTauri()) {
    await invoke("toggle_fullscreen");
    return;
  }
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
}

export async function quitApp(): Promise<void> {
  if (isTauri()) await invoke("quit_app");
  else window.close();
}

export async function pickFile(
  filters: { name: string; extensions: string[] }[],
  title = "Dosya seç",
): Promise<string | null> {
  if (!isTauri()) return null;
  const { open } = await import("@tauri-apps/plugin-dialog");
  const res = await open({ multiple: false, directory: false, title, filters });
  return typeof res === "string" ? res : null;
}

export function onSessionEvent(cb: (e: SessionEvent) => void): () => void {
  if (!isTauri()) return () => {};
  let un: UnlistenFn | undefined;
  let disposed = false;
  listen<SessionEvent>("game-session", (e) => cb(e.payload)).then((f) => {
    if (disposed) f();
    else un = f;
  });
  return () => {
    disposed = true;
    un?.();
  };
}

export function onDownloadProgress(
  cb: (p: { id: string; received: number; total: number }) => void,
): () => void {
  if (!isTauri()) return () => {};
  let un: UnlistenFn | undefined;
  let disposed = false;
  listen<{ id: string; received: number; total: number }>("download-progress", (e) => cb(e.payload)).then(
    (f) => {
      if (disposed) f();
      else un = f;
    },
  );
  return () => {
    disposed = true;
    un?.();
  };
}

/** Yerel dosya yollarını webview'de gösterilebilir URL'ye çevirir. */
export function mediaSrc(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|data:|blob:|asset:|\/art\/)/i.test(path)) return path;
  return isTauri() ? convertFileSrc(path) : path;
}
