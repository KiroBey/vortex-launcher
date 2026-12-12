import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { GameArt } from "../components/GameArt";
import { useInputLayer } from "../input/InputContext";
import { sfx } from "../lib/sound";
import { formatPlaytime, timeAgo } from "../lib/format";
import { useApp } from "../state/AppContext";
import type { Emulator, Game } from "../types";

export function EmulatorsView({
  active,
  onFocusGame,
  onAddRom,
}: {
  active: boolean;
  onFocusGame: (g: Game | null) => void;
  onAddRom: (preset?: { kind: "rom"; emulator?: string }) => void;
}) {
  const { games, emulators, launch, rescan, scanning } = useApp();
  const roms = useMemo(() => games.filter((g) => g.kind === "rom"), [games]);
  const [section, setSection] = useState<"roms" | "emus">(roms.length ? "roms" : "emus");
  const [romIdx, setRomIdx] = useState(0);
  const [emuIdx, setEmuIdx] = useState(0);

  useEffect(() => {
    if (!roms.length && section === "roms") setSection("emus");
  }, [roms.length, section]);

  useEffect(() => {
    if (!active) return;
    if (section === "roms" && roms[romIdx]) {
      onFocusGame(roms[romIdx]);
    } else if (emulators[emuIdx]) {
      onFocusGame({
        id: `emu-bg-${emulators[emuIdx].id}`,
        title: emulators[emuIdx].name,
        kind: "app",
        target: emulators[emuIdx].path,
        colors: ["#6366f1", "#0f172a"],
        source: "app",
        addedAt: 0,
      });
    } else {
      onFocusGame(null);
    }
  }, [active, section, romIdx, emuIdx, roms, emulators, onFocusGame]);

  const launchEmulator = (emu: Emulator) => {
    const isApp = emu.path.toLowerCase().endsWith(".app");
    void launch({
      id: `emu-${emu.id}`,
      title: emu.name,
      kind: isApp ? "app" : "exe",
      target: emu.path,
      source: "app",
      addedAt: Date.now(),
    });
  };

  useInputLayer(
    (a) => {
      if (a === "add") {
        sfx.open();
        onAddRom({ kind: "rom", emulator: emulators[emuIdx]?.path });
        return true;
      }
      if (section === "roms") {
        if (a === "left") return setRomIdx((i) => Math.max(0, i - 1)), sfx.move(), true;
        if (a === "right") return setRomIdx((i) => Math.min(roms.length - 1, i + 1)), sfx.move(), true;
        if (a === "down" && emulators.length) return setSection("emus"), sfx.move(), true;
        if (a === "confirm" && roms[romIdx]) return void launch(roms[romIdx]), true;
      } else {
        if (a === "left") return setEmuIdx((i) => Math.max(0, i - 1)), sfx.move(), true;
        if (a === "right") return setEmuIdx((i) => Math.min(emulators.length - 1, i + 1)), sfx.move(), true;
        if (a === "up" && roms.length) return setSection("roms"), sfx.move(), true;
        if (a === "confirm" && emulators[emuIdx]) return launchEmulator(emulators[emuIdx]), true;
        if (a === "option") return void rescan(), true;
      }
      return false;
    },
    {
      enabled: active,
      hints: [
        { action: "nav", label: "Gezin" },
        { action: "confirm", label: "Başlat" },
        { action: "add", label: "ROM Ekle" },
        { action: "tabNext", label: "Sekme Değiştir" },
      ],
    },
  );

  return (
    <div className="no-scrollbar flex h-full flex-col gap-8 overflow-y-auto px-12 pb-10 pt-2">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black tracking-tight">Emülatörler & Retro ROM'lar</h2>
          <p className="text-sm text-white/60">
            RetroArch, Dolphin, PCSX2, PPSSPP, DuckStation, mGBA ve daha fazlası
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => void rescan()}
            disabled={scanning}
            className="glass rounded-full px-5 py-2.5 text-sm font-semibold text-white/85 hover:bg-white/15"
          >
            {scanning ? "Taranıyor..." : "↻ Emülatörleri Tara"}
          </button>
          <button
            onClick={() => {
              sfx.open();
              onAddRom({ kind: "rom", emulator: emulators[0]?.path });
            }}
            className="rounded-full bg-white px-6 py-2.5 text-sm font-black text-black shadow-lg shadow-white/20 hover:bg-white/90"
          >
            + ROM Ekle
          </button>
        </div>
      </div>

      {/* ROM Kütüphanesi */}
      <section>
        <div className="mb-3 flex items-baseline gap-3">
          <h3 className="text-sm font-bold uppercase tracking-[0.22em] text-white/75">
            ROM Kütüphanesi
          </h3>
          <span className="text-xs text-white/50">{roms.length} oyun</span>
        </div>

        {roms.length === 0 ? (
          <div className="glass flex items-center justify-between rounded-2xl px-6 py-6">
            <div>
              <div className="text-lg font-bold">Henüz ROM eklenmedi</div>
              <p className="mt-1 text-sm text-white/60">
                Bilgisayarındaki <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.nes</code>,{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.sfc</code>,{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.gba</code>,{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.iso</code>,{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.chd</code> veya{" "}
                <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs">.rvz</code> dosyalarını ekle ve seçili emülatörle tek tuşla başlat.
              </p>
            </div>
            <button
              onClick={() => onAddRom({ kind: "rom", emulator: emulators[0]?.path })}
              className="rounded-full bg-white/90 px-6 py-2.5 text-sm font-bold text-black"
            >
              İlk ROM'u Ekle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-5">
            {roms.map((g, i) => {
              const foc = section === "roms" && i === romIdx;
              return (
                <motion.button
                  key={g.id}
                  onClick={() => {
                    setSection("roms");
                    if (i === romIdx) void launch(g);
                    else {
                      setRomIdx(i);
                      sfx.move();
                    }
                  }}
                  animate={{ scale: foc ? 1.03 : 1 }}
                  className={`relative h-52 overflow-hidden rounded-2xl bg-white/5 text-left outline-none ${
                    foc ? "ring-3 ring-white shadow-[0_0_35px_rgba(255,255,255,.25)]" : "ring-1 ring-white/10"
                  }`}
                >
                  <GameArt game={g} variant="cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <div className="text-lg font-extrabold">{g.title}</div>
                    <div className="mt-0.5 text-xs text-white/70">
                      {timeAgo(g.lastPlayed)} • {formatPlaytime(g.playtime)}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* Kurulu Emülatörler */}
      <section>
        <div className="mb-3 flex items-baseline gap-3">
          <h3 className="text-sm font-bold uppercase tracking-[0.22em] text-white/75">
            Algılanan Emülatörler
          </h3>
          <span className="text-xs text-white/50">{emulators.length} kurulu</span>
        </div>

        {emulators.length === 0 ? (
          <div className="glass rounded-2xl px-6 py-6 text-sm text-white/65">
            Sistemde otomatik algılanan emülatör bulunamadı. RetroArch, Dolphin, PCSX2, PPSSPP veya OpenEmu kurduktan sonra
            yeniden tarayabilir ya da ROM eklerken emülatör dosyasını manuel seçebilirsin.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {emulators.map((emu, i) => {
              const foc = section === "emus" && i === emuIdx;
              return (
                <motion.button
                  key={emu.id}
                  onClick={() => {
                    setSection("emus");
                    if (i === emuIdx) launchEmulator(emu);
                    else {
                      setEmuIdx(i);
                      sfx.move();
                    }
                  }}
                  animate={{ scale: foc ? 1.02 : 1 }}
                  className={`glass flex flex-col justify-between rounded-2xl p-5 text-left transition ${
                    foc ? "!bg-white/15 ring-2 ring-white" : "hover:bg-white/10"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xl font-extrabold">{emu.name}</span>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        Hazır
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {emu.systems.map((sys) => (
                        <span
                          key={sys}
                          className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white/80"
                        >
                          {sys}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 truncate text-xs text-white/45">{emu.path}</div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
