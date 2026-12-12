import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_SETTINGS, seedGames } from "../data/seed";
import { rumble } from "../hooks/useGamepad";
import * as api from "../lib/api";
import { sfx } from "../lib/sound";
import type {
  ClientStatus,
  CompatLayer,
  Emulator,
  Game,
  PersistedState,
  Platform,
  ScannedGame,
  Settings,
} from "../types";

export interface Toast {
  id: number;
  message: string;
  kind: "info" | "success" | "error";
}

interface AppCtx {
  ready: boolean;
  platform: Platform;
  clients: ClientStatus;
  games: Game[];
  settings: Settings;
  compatLayers: CompatLayer[];
  emulators: Emulator[];
  running: Set<string>;
  launching: Game | null;
  scanning: boolean;
  toasts: Toast[];
  toast(message: string, kind?: Toast["kind"]): void;
  addGame(g: Game): void;
  updateGame(id: string, patch: Partial<Game>): void;
  removeGame(id: string): void;
  updateSettings(patch: Partial<Settings>): void;
  launch(g: Game): Promise<void>;
  rescan(silent?: boolean): Promise<void>;
  resetLibrary(): void;
}

const Ctx = createContext<AppCtx | null>(null);

function fromScan(s: ScannedGame): Game {
  return {
    id: s.id,
    title: s.title,
    kind: s.kind,
    target: s.target,
    source: s.source,
    cover: s.cover ?? undefined,
    hero: s.hero ?? undefined,
    logo: s.logo ?? undefined,
    addedAt: Date.now(),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [platform, setPlatform] = useState<Platform>("windows");
  const [clients, setClients] = useState<ClientStatus>({ steam: false, epic: false, roblox: false });
  const [games, setGames] = useState<Game[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hidden, setHidden] = useState<string[]>([]);
  const [compatLayers, setCompat] = useState<CompatLayer[]>([]);
  const [emulators, setEmulators] = useState<Emulator[]>([]);
  const [running, setRunning] = useState<Set<string>>(new Set());
  const [launching, setLaunching] = useState<Game | null>(null);
  const [scanning, setScanning] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);
  const enrichedIds = useRef<Set<string>>(new Set());

  const toast = useCallback((message: string, kind: Toast["kind"] = "info") => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t.slice(-3), { id, message, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  useEffect(() => {
    sfx.enabled = settings.sound;
    sfx.volume = settings.volume;
  }, [settings.sound, settings.volume]);

  useEffect(() => {
    if (!ready) return;
    const t = setTimeout(() => {
      const state: PersistedState = { version: 1, games, settings, hiddenScanIds: hidden };
      api.saveState(state).catch((e) => console.error("Kaydedilemedi", e));
    }, 300);
    return () => clearTimeout(t);
  }, [games, settings, hidden, ready]);

  const gamesRef = useRef(games);
  gamesRef.current = games;

  /** Kapağı eksik yerel oyunlar için arka planda Steam Store / Epic GraphQL'den otomatik kapak çeker. */
  const enrichMissingArt = useCallback((list: Game[]) => {
    if (!api.isTauri()) return;
    const missing = list.filter((g) => !g.cover && !enrichedIds.current.has(g.id)).slice(0, 8);
    if (!missing.length) return;
    missing.forEach((g) => enrichedIds.current.add(g.id));

    (async () => {
      for (const g of missing) {
        try {
          const art = await api.fetchGameArtwork(g.title);
          if (art.cover || art.hero) {
            setGames((cur) =>
              cur.map((x) =>
                x.id === g.id
                  ? {
                      ...x,
                      cover: x.cover ?? art.cover ?? undefined,
                      hero: x.hero ?? art.hero ?? undefined,
                      logo: x.logo ?? art.logo ?? undefined,
                    }
                  : x,
              ),
            );
          }
        } catch {
          /* sessizce geç */
        }
      }
    })();
  }, []);

  /** Taranan oyunları kütüphaneye ekler; aynı isimli vitrin kartı varsa gerçek kurulumla günceller. */
  const mergeScan = useCallback(
    (found: ScannedGame[], hiddenIds: string[], base?: Game[]) => {
      const cur = base ?? gamesRef.current;
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
      const ids = new Set(cur.map((g) => g.id));
      const targets = new Set(cur.map((g) => g.target.toLowerCase()));
      const seedByTitle = new Map(
        cur.filter((g) => g.source === "seed").map((g) => [norm(g.title), g]),
      );

      const upgrades = new Map<string, ScannedGame>();
      const fresh: Game[] = [];

      for (const s of found) {
        if (ids.has(s.id) || targets.has(s.target.toLowerCase()) || hiddenIds.includes(s.id)) continue;
        const matchedSeed = seedByTitle.get(norm(s.title));
        if (matchedSeed) {
          upgrades.set(matchedSeed.id, s);
        } else {
          fresh.push(fromScan(s));
        }
      }

      if (upgrades.size || fresh.length) {
        setGames((gs) => {
          const updated = gs.map((g) => {
            const u = upgrades.get(g.id);
            return u
              ? {
                  ...g,
                  kind: u.kind,
                  target: u.target,
                  source: u.source,
                  cover: g.cover ?? u.cover ?? undefined,
                  hero: g.hero ?? u.hero ?? undefined,
                  logo: g.logo ?? u.logo ?? undefined,
                }
              : g;
          });
          const next = [...updated, ...fresh.filter((f) => !updated.some((g) => g.id === f.id))];
          enrichMissingArt(next);
          return next;
        });
      }
      return fresh.length + upgrades.size;
    },
    [enrichMissingArt],
  );

  const rescan = useCallback(
    async (silent = false) => {
      setScanning(true);
      try {
        const [found, layers, emus, cls] = await Promise.all([
          api.scanGames(),
          api.detectCompatLayers(),
          api.detectEmulators(),
          api.detectClients(),
        ]);
        setCompat(layers);
        setEmulators(emus);
        setClients(cls);
        const n = mergeScan(found, hidden);
        if (!silent || n > 0) {
          toast(n > 0 ? `${n} yeni oyun bulundu` : "Yeni oyun bulunamadı", n ? "success" : "info");
        }
      } catch (e) {
        toast(`Tarama başarısız: ${String(e)}`, "error");
      } finally {
        setScanning(false);
      }
    },
    [hidden, mergeScan, toast],
  );

  useEffect(() => {
    (async () => {
      const p = await api.getPlatform().catch(() => "windows" as Platform);
      setPlatform(p);
      let state: PersistedState | null = null;
      try {
        state = await api.loadState();
      } catch (e) {
        console.error(e);
      }
      const s = state?.settings ? { ...DEFAULT_SETTINGS, ...state.settings } : DEFAULT_SETTINGS;
      const seeds = seedGames();
      let g: Game[];
      if (!state?.games || state.games.length === 0) {
        g = seeds;
      } else {
        const seedIds = new Set(seeds.map((x) => x.id));
        const hasAllVortexSeeds = seeds.every((sd) => state!.games.some((x) => x.id === sd.id));
        if (!hasAllVortexSeeds) {
          const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
          const seedTitles = new Set(seeds.map((x) => norm(x.title)));
          const extras = state.games.filter(
            (x) => !x.id.startsWith("seed-") && !seedIds.has(x.id) && !seedTitles.has(norm(x.title)),
          );
          g = [
            ...seeds.map((sd) => {
              const existing = state!.games.find(
                (x) => x.id === sd.id || norm(x.title) === norm(sd.title),
              );
              return existing && existing.source !== "seed"
                ? { ...sd, kind: existing.kind, target: existing.target, source: existing.source }
                : sd;
            }),
            ...extras,
          ];
        } else {
          const seedMap = new Map(seeds.map((sd) => [sd.id, sd]));
          g = state.games.map((x) => {
            const sd = seedMap.get(x.id);
            if (!sd) return x;
            // Eski IGDB / Cloudflare veya eski kırmızı Roblox görsellerini en güncel CDN/modern sanata yükselt.
            const legacy =
              /igdb\.com|cdn\.cloudflare\.steamstatic\.com/.test(`${x.cover ?? ""} ${x.hero ?? ""}`) ||
              (x.id === "roblox" && x.cover !== sd.cover);
            return legacy ? { ...x, cover: sd.cover, hero: sd.hero, colors: sd.colors, accent: sd.accent } : x;
          });
        }
      }
      const h = state?.hiddenScanIds ?? [];
      setSettings(s);
      setGames(g);
      setHidden(h);
      setReady(true);
      enrichMissingArt(g);

      try {
        const [layers, emus, cls] = await Promise.all([
          api.detectCompatLayers(),
          api.detectEmulators(),
          api.detectClients(),
        ]);
        setCompat(layers);
        setEmulators(emus);
        setClients(cls);
        if (s.autoScan) {
          setScanning(true);
          const found = await api.scanGames();
          const n = mergeScan(found, h, g);
          if (n > 0) toast(`Kütüphaneye ${n} kurulu oyun eklendi`, "success");
        }
      } catch (e) {
        console.error(e);
      } finally {
        setScanning(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return api.onSessionEvent((e) => {
      if (e.state === "started") {
        setRunning((r) => new Set(r).add(e.id));
      } else {
        setRunning((r) => {
          const n = new Set(r);
          n.delete(e.id);
          return n;
        });
        if (e.seconds > 0) {
          setGames((gs) =>
            gs.map((g) => (g.id === e.id ? { ...g, playtime: (g.playtime ?? 0) + e.seconds } : g)),
          );
        }
      }
    });
  }, []);

  const addGame = useCallback(
    (g: Game) => {
      const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
      setGames((gs) => {
        const key = norm(g.title);
        const existingIdx = gs.findIndex(
          (x) => x.id === g.id || x.target.toLowerCase() === g.target.toLowerCase() || norm(x.title) === key,
        );
        if (existingIdx >= 0) {
          return gs.map((x, idx) =>
            idx === existingIdx
              ? {
                  ...x,
                  target: g.target || x.target,
                  source: g.source !== "seed" ? g.source : x.source,
                  platformLabel: x.platformLabel ?? g.platformLabel,
                  cover: x.cover ?? g.cover,
                  hero: x.hero ?? g.hero,
                  playtime: Math.max(x.playtime ?? 0, g.playtime ?? 0),
                }
              : x,
          );
        }
        return [g, ...gs];
      });
      if (!g.cover) enrichMissingArt([g]);
    },
    [enrichMissingArt],
  );
  const updateGame = useCallback(
    (id: string, patch: Partial<Game>) =>
      setGames((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g))),
    [],
  );
  const removeGame = useCallback((id: string) => {
    setGames((gs) => {
      const g = gs.find((x) => x.id === id);
      if (g && ["steam", "epic", "app", "folder"].includes(g.source)) setHidden((h) => [...h, id]);
      return gs.filter((x) => x.id !== id);
    });
  }, []);
  const updateSettings = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);

  /** Ultra-hızlı anında başlatma (gecikmesiz Rust tokio::process::Command). */
  const launch = useCallback(
    async (g: Game) => {
      if (launching) return;
      sfx.launch();
      rumble(0.75, 0.45, 180);
      setLaunching(g);
      try {
        await api.launchGame(g, settings.compatPreference);
        setGames((gs) => gs.map((x) => (x.id === g.id ? { ...x, lastPlayed: Date.now() } : x)));
        setTimeout(() => setLaunching(null), 420);
      } catch (e) {
        setLaunching(null);
        sfx.error();
        toast(String(e).replace(/^Error:\s*/, ""), "error");
      }
    },
    [launching, settings.compatPreference, toast],
  );

  const resetLibrary = useCallback(() => {
    setGames(seedGames());
    setHidden([]);
    toast("Kütüphane varsayılana sıfırlandı", "info");
  }, [toast]);

  const value = useMemo<AppCtx>(
    () => ({
      ready,
      platform,
      clients,
      games,
      settings,
      compatLayers,
      emulators,
      running,
      launching,
      scanning,
      toasts,
      toast,
      addGame,
      updateGame,
      removeGame,
      updateSettings,
      launch,
      rescan,
      resetLibrary,
    }),
    [
      ready,
      platform,
      clients,
      games,
      settings,
      compatLayers,
      emulators,
      running,
      launching,
      scanning,
      toasts,
      toast,
      addGame,
      updateGame,
      removeGame,
      updateSettings,
      launch,
      rescan,
      resetLibrary,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("AppProvider eksik");
  return c;
}
