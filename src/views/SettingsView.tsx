import { useEffect, useState } from "react";
import { useI18n } from "../i18n";
import { useInput, useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import type { CompatChoice, Game } from "../types";

interface SettingRow {
  id: string;
  title: string;
  desc: string;
  value: string;
  danger?: boolean;
  onActivate: () => void;
  onStep?: (dir: -1 | 1) => void;
}

export function SettingsView({
  active,
  onFocusGame,
}: {
  active: boolean;
  onFocusGame: (g: Game | null) => void;
}) {
  const {
    settings,
    updateSettings,
    platform,
    compatLayers,
    rescan,
    scanning,
    resetLibrary,
    toast,
  } = useApp();
  const { padConnected, padName, controller } = useInput();
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (active) onFocusGame(null);
  }, [active, onFocusGame]);

  useEffect(() => setConfirmReset(false), [idx]);

  const compatChoices: CompatChoice[] = ["auto", "whisky", "crossover"];
  const compatLabel = (c: CompatChoice) =>
    c === "auto" ? "Otomatik" : c === "whisky" ? "Whisky" : "CrossOver";

  const rows: SettingRow[] = [
    {
      id: "sound",
      title: t.settings.sound,
      desc: t.settings.soundDesc,
      value: settings.sound ? t.settings.on : t.settings.off,
      onActivate: () => {
        const next = !settings.sound;
        updateSettings({ sound: next });
        if (next) setTimeout(() => sfx.confirm(), 20);
      },
      onStep: () => updateSettings({ sound: !settings.sound }),
    },
    {
      id: "volume",
      title: t.settings.volume,
      desc: t.settings.volumeDesc,
      value: `${Math.round(settings.volume * 100)}%`,
      onActivate: () => {
        const v = settings.volume >= 0.95 ? 0.2 : Math.min(1, +(settings.volume + 0.2).toFixed(1));
        updateSettings({ volume: v });
        setTimeout(() => sfx.move(), 20);
      },
      onStep: (d) => {
        const v = Math.max(0.1, Math.min(1, +(settings.volume + d * 0.1).toFixed(1)));
        updateSettings({ volume: v });
        setTimeout(() => sfx.move(), 20);
      },
    },
    {
      id: "autoScan",
      title: t.settings.autoScan,
      desc:
        platform === "macos"
          ? "/Applications, ~/Applications & Steam libraryfolders.vdf"
          : "Steam, Epic Games, Roblox, Riot Games & XboxGames",
      value: settings.autoScan ? t.settings.on : t.settings.off,
      onActivate: () => {
        sfx.confirm();
        updateSettings({ autoScan: !settings.autoScan });
      },
      onStep: () => {
        sfx.move();
        updateSettings({ autoScan: !settings.autoScan });
      },
    },
    {
      id: "compat",
      title: t.settings.compat,
      desc:
        compatLayers.length > 0
          ? compatLayers.map((l) => l.name).join(", ")
          : "Whisky / CrossOver (macOS)",
      value: compatLabel(settings.compatPreference),
      onActivate: () => {
        const next = compatChoices[(compatChoices.indexOf(settings.compatPreference) + 1) % compatChoices.length];
        sfx.move();
        updateSettings({ compatPreference: next });
      },
      onStep: (d) => {
        const i = (compatChoices.indexOf(settings.compatPreference) + d + compatChoices.length) % compatChoices.length;
        sfx.move();
        updateSettings({ compatPreference: compatChoices[i] });
      },
    },
    {
      id: "motion",
      title: t.settings.motion,
      desc: t.settings.motionDesc,
      value: settings.reduceMotion ? t.settings.on : t.settings.off,
      onActivate: () => {
        sfx.confirm();
        updateSettings({ reduceMotion: !settings.reduceMotion });
      },
    },
    {
      id: "rescan",
      title: t.settings.rescan,
      desc: t.settings.rescanDesc,
      value: scanning ? "..." : t.settings.scan,
      onActivate: () => {
        sfx.confirm();
        void rescan(false);
      },
    },
    {
      id: "fullscreen",
      title: t.settings.fullscreen,
      desc: t.settings.fullscreenDesc,
      value: t.settings.toggle,
      onActivate: () => {
        sfx.confirm();
        api.toggleFullscreen().catch((e) => toast(String(e), "error"));
      },
    },
    {
      id: "reset",
      title: t.settings.reset,
      desc: t.settings.resetDesc,
      value: confirmReset ? t.settings.confirmAgain : t.settings.resetBtn,
      danger: true,
      onActivate: () => {
        if (!confirmReset) {
          sfx.error();
          setConfirmReset(true);
          return;
        }
        sfx.confirm();
        resetLibrary();
        setConfirmReset(false);
      },
    },
    {
      id: "quit",
      title: t.settings.quit,
      desc: t.settings.quitDesc,
      value: t.settings.exit,
      danger: true,
      onActivate: () => {
        sfx.back();
        void api.quitApp();
      },
    },
  ];

  useInputLayer(
    (a) => {
      if (a === "up") return setIdx((i) => Math.max(0, i - 1)), sfx.move(), true;
      if (a === "down") return setIdx((i) => Math.min(rows.length - 1, i + 1)), sfx.move(), true;
      if (a === "left" && rows[idx]?.onStep) return rows[idx].onStep!(-1), true;
      if (a === "right" && rows[idx]?.onStep) return rows[idx].onStep!(1), true;
      if (a === "confirm") return rows[idx]?.onActivate(), true;
      return false;
    },
    {
      enabled: active,
      hints: [
        { action: "nav", label: "Gezin / Ayarla" },
        { action: "confirm", label: "Seç" },
        { action: "tabNext", label: "Sekme Değiştir" },
      ],
    },
  );

  return (
    <div className="grid h-full grid-cols-[1fr_360px] gap-8 overflow-hidden px-12 pb-8 pt-2">
      {/* Ayar listesi */}
      <div className="no-scrollbar flex flex-col gap-2.5 overflow-y-auto pr-2">
        <h2 className="mb-2 text-3xl font-black tracking-tight">{t.settings.title}</h2>
        {rows.map((r, i) => {
          const foc = i === idx;
          return (
            <button
              key={r.id}
              onClick={() => {
                setIdx(i);
                r.onActivate();
              }}
              className={`flex items-center justify-between rounded-2xl px-6 py-4 text-left transition ${
                foc
                  ? r.danger
                    ? "bg-red-500/25 ring-2 ring-red-400"
                    : "bg-white/15 ring-2 ring-white shadow-lg"
                  : "glass hover:bg-white/10"
              }`}
            >
              <div className="pr-6">
                <div className={`text-base font-bold ${r.danger ? "text-red-300" : "text-white"}`}>
                  {r.title}
                </div>
                <div className="mt-0.5 text-xs text-white/60">{r.desc}</div>
              </div>
              <span
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${
                  foc
                    ? r.danger
                      ? "bg-red-500 text-white"
                      : "bg-white text-black"
                    : "bg-white/10 text-white/90"
                }`}
              >
                {r.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sistem bilgisi kartı */}
      <aside className="flex flex-col gap-4 pt-12">
        <div className="glass rounded-2xl p-6">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-white/50">{t.settings.system}</div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white/60">{t.settings.platform}</dt>
              <dd className="font-semibold">
                {platform === "macos" ? "macOS" : platform === "windows" ? "Windows" : "Linux"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/60">{t.settings.mode}</dt>
              <dd className="font-semibold">{api.isTauri() ? t.settings.desktopMode : t.settings.browserMode}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/60">{t.settings.inputDevice}</dt>
              <dd className="font-semibold capitalize">{controller}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="shrink-0 text-white/60">{t.settings.gamepad}</dt>
              <dd className="truncate font-semibold text-emerald-300">
                {padConnected ? padName ?? "OK" : t.settings.notConnected}
              </dd>
            </div>
          </dl>
        </div>

        <div className="glass rounded-2xl p-6">
          <div className="text-xs font-bold uppercase tracking-[0.22em] text-white/50">
            {t.settings.shortcuts}
          </div>
          <ul className="mt-3 space-y-1.5 text-xs text-white/75">
            <li><b className="text-white">Ok Tuşları / WASD</b> — Gezinme</li>
            <li><b className="text-white">Enter / Boşluk</b> — Seç / Başlat</li>
            <li><b className="text-white">Esc / Backspace</b> — Geri</li>
            <li><b className="text-white">Q / E</b> — Sekme Değiştir (L1 / R1)</li>
            <li><b className="text-white">Y</b> — Oyun Ekle (△ / Y)</li>
            <li><b className="text-white">O</b> — Favori / Seçenek (□ / X)</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
