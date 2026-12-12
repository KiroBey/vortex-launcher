import { motion } from "framer-motion";
import { Glyph } from "./ButtonGuide";
import { useBattery, useClock } from "../hooks/useSystem";
import type { ControllerType, Tab } from "../types";

export const TABS: { id: Tab; label: string }[] = [
  { id: "library", label: "Kütüphane" },
  { id: "store", label: "Mağaza / Keşfet" },
  { id: "discover", label: "Keşfet" },
  { id: "settings", label: "Ayarlar" },
];

export function TopBar({
  tab,
  onTab,
  controller,
  padConnected,
  padName,
  scanning,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  controller: ControllerType;
  padConnected: boolean;
  padName: string | null;
  scanning: boolean;
}) {
  const now = useClock();
  const battery = useBattery();
  const time = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("tr-TR", { weekday: "short", day: "numeric", month: "short" });

  return (
    <header className="relative z-20 flex h-20 items-center justify-between gap-4 px-8 xl:px-12">
      {/* Logo */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-lg shadow-indigo-500/30">
          <span className="text-lg font-black">N</span>
        </div>
        <span className="text-lg font-black tracking-[0.28em] text-white/90">NEXUS</span>
        {scanning && (
          <span className="ml-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-white/50">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-sky-400" /> taranıyor
          </span>
        )}
      </div>

      {/* Sekmeler */}
      <nav className="glass flex shrink-0 items-center gap-1 rounded-full p-1.5">
        <span className="mx-1.5 opacity-70">
          <Glyph action="tabPrev" controller={controller} size="sm" />
        </span>
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => onTab(t.id)}
            className={`relative whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors xl:px-6 xl:text-[15px] ${
              tab === t.id ? "text-black" : "text-white/70 hover:text-white"
            }`}
          >
            {tab === t.id && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-full bg-white shadow-[0_0_30px_rgba(255,255,255,.35)]"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{t.label}</span>
          </button>
        ))}
        <span className="mx-1.5 opacity-70">
          <Glyph action="tabNext" controller={controller} size="sm" />
        </span>
      </nav>

      {/* Durum */}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-4 whitespace-nowrap text-white/85">
        <div title={padConnected ? padName ?? "Oyun kolu" : "Oyun kolu bağlı değil"}>
          <GamepadIcon connected={padConnected} type={controller} />
        </div>
        {battery.present && <BatteryIcon level={battery.level} charging={battery.charging} />}
        <div className="text-right leading-tight">
          <div className="text-xl font-semibold tabular-nums">{time}</div>
          <div className="text-[11px] uppercase tracking-wider text-white/50">{date}</div>
        </div>
      </div>
    </header>
  );
}

function GamepadIcon({ connected, type }: { connected: boolean; type: ControllerType }) {
  const color = !connected ? "rgba(255,255,255,.3)" : type === "playstation" ? "#60a5fa" : type === "xbox" ? "#4ade80" : "#fff";
  return (
    <div className="relative">
      <svg width="30" height="22" viewBox="0 0 24 16" fill="none" stroke={color} strokeWidth="1.6">
        <path d="M6.5 1.5h11a5 5 0 0 1 4.8 3.7l1 4.3a3.2 3.2 0 0 1-5.6 2.7L16 10H8l-1.7 2.2A3.2 3.2 0 0 1 .7 9.5l1-4.3A5 5 0 0 1 6.5 1.5Z" />
        <path d="M6 5v4M4 7h4" strokeLinecap="round" />
        <circle cx="16.5" cy="6" r=".9" fill={color} />
        <circle cx="18.5" cy="8" r=".9" fill={color} />
      </svg>
      {connected && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />}
    </div>
  );
}

function BatteryIcon({ level, charging }: { level: number; charging: boolean }) {
  const pct = Math.round(level * 100);
  const color = pct <= 15 && !charging ? "#f87171" : pct <= 30 && !charging ? "#facc15" : "#ffffff";
  return (
    <div className="flex items-center gap-1.5 text-sm tabular-nums">
      <svg width="28" height="14" viewBox="0 0 28 14">
        <rect x="0.75" y="0.75" width="23.5" height="12.5" rx="3" fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="1.5" />
        <rect x="25.5" y="4.5" width="2" height="5" rx="1" fill="rgba(255,255,255,.6)" />
        <rect x="2.5" y="2.5" width={Math.max(1.5, 20 * level)} height="9" rx="1.5" fill={color} />
        {charging && <path d="M13.5 2 9.5 7.5h3l-1 4.5 4-5.5h-3l1-4.5Z" fill="#000" stroke="#fde047" strokeWidth=".6" />}
      </svg>
      <span className="text-white/70">{pct}%</span>
    </div>
  );
}
