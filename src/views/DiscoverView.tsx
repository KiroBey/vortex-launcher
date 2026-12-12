import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { GameArt } from "../components/GameArt";
import { STORE, storeDownload, type StoreItem } from "../data/store";
import { useI18n } from "../i18n";
import { useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import { formatPlaytime, timeAgo } from "../lib/format";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import type { Emulator, Game } from "../types";

/** Keşfet sekmesi: Açık kaynak (Homebrew) doğrudan indirilebilir oyunlar + Emülatörler & Retro ROM'lar. */
export function DiscoverView({
  active,
  onFocusGame,
  onAddRom,
}: {
  active: boolean;
  onFocusGame: (g: Game | null) => void;
  onAddRom: (preset?: { kind: "rom"; emulator?: string }) => void;
}) {
  const { games, emulators, addGame, launch, rescan, scanning, platform, toast } = useApp();
  const { t } = useI18n();
  const homebrew = useMemo(() => STORE.filter((it) => it.category === "homebrew"), []);
  const roms = useMemo(() => games.filter((g) => g.kind === "rom"), [games]);
  const [downloads, setDownloads] = useState<Record<string, { received: number; total: number }>>({});
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    return api.onDownloadProgress((p) => {
      setDownloads((d) => ({ ...d, [p.id]: { received: p.received, total: p.total } }));
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const hb = homebrew[idx];
    if (hb) {
      onFocusGame({
        id: `hb-${hb.id}`,
        title: hb.title,
        kind: "url",
        target: "",
        colors: hb.colors,
        source: "store",
        addedAt: 0,
      });
    } else {
      onFocusGame(null);
    }
  }, [active, idx, homebrew, onFocusGame]);

  const installHomebrew = async (item: StoreItem) => {
    if (downloads[item.id]) return;
    const dl = storeDownload(item, platform);
    if (dl) {
      sfx.confirm();
      toast(`${item.title} indiriliyor...`, "info");
      setDownloads((d) => ({ ...d, [item.id]: { received: 0, total: 0 } }));
      try {
        const saved = await api.downloadGame(item.id, dl.url, dl.fileName);
        addGame({
          id: `hb-${item.id}`,
          title: item.title,
          tagline: item.tagline,
          platformLabel: "Homebrew / Açık Kaynak",
          kind: saved.toLowerCase().endsWith(".exe") ? "exe" : "file",
          target: saved,
          colors: item.colors,
          source: "store",
          addedAt: Date.now(),
        });
        toast(`${item.title} indirildi ve kütüphaneye eklendi!`, "success");
      } catch (e) {
        sfx.error();
        toast(String(e).replace(/^Error:\s*/, ""), "error");
      } finally {
        setDownloads((d) => {
          const n = { ...d };
          delete n[item.id];
          return n;
        });
      }
      return;
    }
    if (item.webUrl) {
      sfx.confirm();
      await api.openUrl(item.webUrl).catch((e) => toast(String(e), "error"));
    }
  };

  const launchEmulator = (emu: Emulator) => {
    void launch({
      id: `emu-${emu.id}`,
      title: emu.name,
      kind: emu.path.toLowerCase().endsWith(".app") ? "app" : "exe",
      target: emu.path,
      source: "app",
      addedAt: Date.now(),
    });
  };

  useInputLayer(
    (a) => {
      if (a === "left" && idx > 0) return setIdx(idx - 1), sfx.move(), true;
      if (a === "right" && idx < homebrew.length - 1) return setIdx(idx + 1), sfx.move(), true;
      if (a === "confirm" && homebrew[idx]) return void installHomebrew(homebrew[idx]), true;
      return false;
    },
    { enabled: active, priority: 10 },
  );

  return (
    <div className="no-scrollbar flex h-full flex-col gap-7 overflow-y-auto px-10 pb-10 pt-3 xl:px-14">
      {/* Açık Kaynak / Homebrew */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight">{t.discover.title}</h2>
            <p className="text-xs text-white/60">{t.discover.subtitle}</p>
          </div>
          <div className="flex gap-2.5">
            <button
              onClick={() => void rescan()}
              disabled={scanning}
              className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/10"
            >
              {scanning ? t.discover.scanning : t.discover.scanEmulators}
            </button>
            <button
              onClick={() => {
                sfx.open();
                onAddRom({ kind: "rom", emulator: emulators[0]?.path });
              }}
              className="cursor-pointer rounded-full bg-white px-5 py-2 text-xs font-bold text-black hover:bg-white/90"
            >
              {t.discover.addRom}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {homebrew.map((item, i) => {
            const dl = downloads[item.id];
            const pct = dl && dl.total > 0 ? Math.min(100, Math.round((dl.received / dl.total) * 100)) : null;
            const foc = i === idx;
            return (
              <motion.button
                key={item.id}
                onClick={() => {
                  setIdx(i);
                  void installHomebrew(item);
                }}
                animate={{ scale: foc ? 1.02 : 1 }}
                className={`relative h-44 cursor-pointer overflow-hidden rounded-2xl bg-white/5 text-left outline-none ${
                  foc ? "ring-2 ring-white shadow-[0_0_24px_rgba(103,232,249,0.4)]" : "ring-1 ring-white/15"
                }`}
              >
                <div className="absolute inset-0">
                  <GameArt game={{ title: item.title, colors: item.colors }} variant="hero" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/15" />
                </div>
                <div className="relative z-10 flex h-full flex-col justify-between p-4">
                  <span className="w-fit rounded bg-emerald-500/80 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                    HOMEBREW
                  </span>
                  <div>
                    <div className="text-base font-extrabold">{item.title}</div>
                    <div className="mt-0.5 line-clamp-1 text-xs text-white/70">{item.tagline}</div>
                    <div className="mt-2 text-xs font-semibold text-sky-300">
                      {dl
                        ? pct !== null
                          ? `${t.discover.downloading} %${pct}`
                          : `${(dl.received / 1048576).toFixed(1)} MB`
                        : storeDownload(item, platform)
                          ? t.discover.directDownload
                          : t.discover.downloadPage}
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Emülatörler & ROM Kütüphanesi */}
      <section>
        <div className="mb-3 flex items-baseline gap-3">
          <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-white/75">
            {t.discover.emulatorsHeading}
          </h3>
          <span className="text-xs text-white/50">
            {emulators.length} • {roms.length} ROM
          </span>
        </div>

        {emulators.length === 0 && roms.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 text-sm text-white/65">
            {t.discover.emptyEmulators}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {roms.map((g) => (
              <button
                key={g.id}
                onClick={() => void launch(g)}
                className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 p-4 text-left hover:bg-white/10"
              >
                <div className="text-base font-bold">{g.title}</div>
                <div className="mt-1 text-xs text-white/60">
                  ROM • {timeAgo(g.lastPlayed)} • {formatPlaytime(g.playtime)}
                </div>
              </button>
            ))}
            {emulators.map((emu) => (
              <button
                key={emu.id}
                onClick={() => launchEmulator(emu)}
                className="cursor-pointer rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-left transition hover:bg-white/10"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-extrabold">{emu.name}</span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    Hazır
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {emu.systems.map((sys) => (
                    <span key={sys} className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
                      {sys}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
