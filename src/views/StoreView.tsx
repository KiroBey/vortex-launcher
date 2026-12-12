import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { GameArt } from "../components/GameArt";
import { resolveStoreAction, STORE, type StoreFront, type StoreItem } from "../data/store";
import { useI18n } from "../i18n";
import { useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import { useAuth } from "../state/AuthContext";
import type { Game } from "../types";

type Filter = "ALL" | "STEAM" | "EPIC" | "FREE";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "ALL", label: "Karma Vitrin" },
  { id: "STEAM", label: "Steam" },
  { id: "EPIC", label: "Epic Games" },
  { id: "FREE", label: "Ücretsiz" },
];

const BADGE_STYLE: Record<StoreFront, string> = {
  STEAM: "bg-sky-500/85 text-white",
  EPIC: "bg-zinc-900/90 text-white ring-1 ring-white/30",
  ROBLOX: "bg-red-600/90 text-white",
  RIOT: "bg-rose-600/90 text-white",
  HOMEBREW: "bg-emerald-600/90 text-white",
};

const COLS = 6;

export function StoreView({
  active,
  onFocusGame,
  onRequestLink,
}: {
  active: boolean;
  onFocusGame: (g: Game | null) => void;
  onRequestLink?: (provider: "steam" | "epic") => void;
}) {
  const { games, addGame, clients, toast } = useApp();
  const { hasSteam, hasEpic } = useAuth();
  const { t } = useI18n();
  const [filter, setFilter] = useState<Filter>("ALL");
  const [idx, setIdx] = useState(0);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const items = useMemo(() => {
    const base = STORE.filter((it) => it.category !== "homebrew");
    if (filter === "STEAM") return base.filter((it) => it.storefront === "STEAM");
    if (filter === "EPIC") return base.filter((it) => it.storefront === "EPIC");
    if (filter === "FREE") return base.filter((it) => it.category === "free");
    return base;
  }, [filter]);

  const selected = items[idx] ?? items[0] ?? null;

  useEffect(() => {
    setIdx((i) => Math.min(i, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    if (!active) return;
    if (!selected) {
      onFocusGame(null);
      return;
    }
    onFocusGame({
      id: `store-${selected.id}`,
      title: selected.title,
      tagline: selected.tagline,
      kind: "url",
      target: "",
      cover: selected.cover,
      hero: selected.hero,
      colors: selected.colors,
      source: "store",
      addedAt: 0,
    });
  }, [active, selected, onFocusGame]);

  useEffect(() => {
    cardRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [idx]);

  const isInLibrary = (item: StoreItem) =>
    games.some(
      (g) =>
        g.id === item.id ||
        g.id === `store-${item.id}` ||
        g.title.toLowerCase() === item.title.toLowerCase(),
    );

  const missingProvider = (item: StoreItem): "steam" | "epic" | null => {
    if (item.storefront === "STEAM" && !hasSteam) return "steam";
    if (item.storefront === "EPIC" && !hasEpic) return "epic";
    return null;
  };

  const handleOpenOrInstall = async (item: StoreItem) => {
    const reqLink = missingProvider(item);
    if (reqLink) {
      sfx.open();
      onRequestLink?.(reqLink);
      return;
    }
    const { url, viaClient } = resolveStoreAction(item, clients);
    if (!url) return;
    sfx.launch();
    try {
      await api.openUrl(url);
      if (item.library && !isInLibrary(item)) {
        addGame({
          id: `store-${item.id}`,
          title: item.title,
          tagline: item.tagline,
          platformLabel: item.library.platformLabel ?? item.storefront,
          kind: item.library.kind,
          target: item.library.target,
          cover: item.library.cover ?? item.cover,
          hero: item.library.hero ?? item.hero,
          logo: item.library.logo,
          colors: item.colors,
          source: "store",
          addedAt: Date.now(),
        });
      }
      toast(
        viaClient
          ? `${item.title} doğrudan ${item.storefront} istemcisinde açıldı`
          : `${item.storefront} istemcisi bulunamadı; resmi indirme sayfası açıldı`,
        "success",
      );
    } catch (e) {
      sfx.error();
      toast(String(e).replace(/^Error:\s*/, ""), "error");
    }
  };

  useInputLayer(
    (a) => {
      if (a === "left" && idx > 0) return setIdx(idx - 1), sfx.move(), true;
      if (a === "right" && idx < items.length - 1) return setIdx(idx + 1), sfx.move(), true;
      if (a === "up" && idx >= COLS) return setIdx(idx - COLS), sfx.move(), true;
      if (a === "down" && idx + COLS < items.length) return setIdx(idx + COLS), sfx.move(), true;
      if (a === "confirm" && selected) return void handleOpenOrInstall(selected), true;
      return false;
    },
    { enabled: active, priority: 10 },
  );

  return (
    <div className="flex h-full flex-col px-10 pb-6 pt-3 xl:px-14">
      {/* Üst başlık + Steam/Epic filtreleri */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            {t.store.title}
          </h2>
          <p className="text-xs text-white/60">
            {t.store.clientStatus}{" "}
            <span className={clients.steam ? "text-emerald-400" : "text-white/45"}>
              Steam {clients.steam ? t.store.installed : t.store.notInstalled}
            </span>
            {" • "}
            <span className={clients.epic ? "text-emerald-400" : "text-white/45"}>
              Epic Games {clients.epic ? t.store.installed : t.store.notInstalled}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/5 p-1 backdrop-blur-md">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFilter(f.id);
                setIdx(0);
                sfx.move();
              }}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filter === f.id ? "bg-white text-black" : "text-white/70 hover:text-white"
              }`}
            >
              {f.id === "ALL"
                ? t.store.filters.all
                : f.id === "STEAM"
                  ? t.store.filters.steam
                  : f.id === "EPIC"
                    ? t.store.filters.epic
                    : t.store.filters.free}
            </button>
          ))}
        </div>
      </div>

      {/* Seçili oyun aksiyon şeridi */}
      {selected && (
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-3.5 backdrop-blur-md">
          <div className="min-w-0 pr-6">
            <div className="flex items-center gap-2.5">
              <span className={`rounded px-2 py-0.5 text-[10px] font-black tracking-wider ${BADGE_STYLE[selected.storefront]}`}>
                {selected.storefront}
              </span>
              <span className="text-xl font-extrabold text-white">{selected.title}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white/80">
                {selected.priceLabel}
              </span>
              <span className="text-xs text-white/50">{selected.publisher}</span>
            </div>
            <p className="mt-1 truncate text-xs text-white/70">{selected.tagline}</p>
          </div>
          <button
            onClick={() => void handleOpenOrInstall(selected)}
            className={`shrink-0 cursor-pointer rounded-full px-7 py-2.5 text-sm font-bold transition hover:scale-105 ${
              missingProvider(selected) === "steam"
                ? "bg-sky-400 text-[#070b14] shadow-[0_0_24px_rgba(56,189,248,0.4)]"
                : missingProvider(selected) === "epic"
                  ? "bg-purple-400 text-[#070b14] shadow-[0_0_24px_rgba(192,132,252,0.4)]"
                  : "bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.25)]"
            }`}
          >
            {missingProvider(selected) === "steam"
              ? "🔗 Steam Hesabını Bağla"
              : missingProvider(selected) === "epic"
                ? "🔗 Epic Games Hesabını Bağla"
                : resolveStoreAction(selected, clients).viaClient
                  ? t.store.openInClient
                  : t.store.openWebStore}
          </button>
        </div>
      )}

      {/* 2:3 Dikey Kapaklı Karma Kart Izgarası */}
      <div className="no-scrollbar grid flex-1 auto-rows-max content-start grid-cols-3 gap-5 overflow-y-auto px-1 pb-10 pt-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {items.map((item, i) => {
          const focused = i === idx;
          const owned = isInLibrary(item);
          return (
            <motion.button
              key={item.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              onClick={() => {
                if (i === idx) void handleOpenOrInstall(item);
                else {
                  setIdx(i);
                  sfx.move();
                }
              }}
              animate={{ scale: focused ? 1.04 : 1 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className={`group relative aspect-[2/3] w-full cursor-pointer overflow-hidden rounded-2xl bg-white/5 text-left outline-none ${
                focused
                  ? "ring-[3px] ring-white shadow-[0_0_28px_rgba(103,232,249,0.5)]"
                  : "ring-1 ring-white/15 hover:ring-white/40"
              }`}
            >
              <GameArt
                game={{
                  title: item.title,
                  colors: item.colors,
                  cover: item.cover,
                  hero: item.hero,
                }}
                variant="cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35" />

              {/* Üst platform etiketi [STEAM] / [EPIC] */}
              <div className="absolute left-2.5 right-2.5 top-2.5 flex items-center justify-between">
                <span className={`rounded-md px-2 py-0.5 text-[10px] font-black tracking-wider shadow ${BADGE_STYLE[item.storefront]}`}>
                  {item.storefront}
                </span>
                {owned && (
                  <span className="rounded-md bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {t.store.inLibrary}
                  </span>
                )}
              </div>

              <div className="absolute inset-x-0 bottom-0 p-3">
                <div className="line-clamp-1 text-sm font-extrabold text-white">{item.title}</div>
                <div className="mt-0.5 flex items-center justify-between text-[11px] text-white/70">
                  <span>{item.genre}</span>
                  <span className="font-semibold text-sky-300">{item.priceLabel}</span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
