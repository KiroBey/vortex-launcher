import { AnimatePresence, motion } from "framer-motion";
import {
  Battery,
  BatteryCharging,
  Gamepad2,
  Link2,
  LogOut,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Star,
  Users,
  Wifi,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddGameModal } from "./components/AddGameModal";
import { ProfileAvatar } from "./components/Avatar";
import { LaunchOverlay } from "./components/LaunchOverlay";
import { LinkAccountModal } from "./components/LinkAccountModal";
import { Toasts } from "./components/Toasts";
import { WhoIsPlaying } from "./components/WhoIsPlaying";
import { useBattery, useClock } from "./hooks/useSystem";
import {
  formatPlaytimeI18n,
  formatTimeAgoI18n,
  I18nProvider,
  SWITCHER_LANGS,
  useI18n,
} from "./i18n";
import { InputProvider, useInput, useInputLayer } from "./input/InputContext";
import { mediaSrc } from "./lib/api";
import { colorsFor, KIND_LABEL, SOURCE_LABEL } from "./lib/format";
import { sfx } from "./lib/sound";
import { AppProvider, useApp } from "./state/AppContext";
import { AuthProvider, useAuth } from "./state/AuthContext";
import type { Game, LaunchKind, Tab } from "./types";
import { DiscoverView } from "./views/DiscoverView";
import { MediaView } from "./views/MediaView";
import { SettingsView } from "./views/SettingsView";
import { StoreView } from "./views/StoreView";

const TABS: Tab[] = ["library", "media", "store", "discover", "settings"];

/** Minimalist geometric cyan-to-violet V logo. */
function VortexLogo() {
  return (
    <svg width="28" height="24" viewBox="0 0 32 28" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="vortexGrad" x1="2" y1="2" x2="30" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <path
        d="M3 4L15.2 25.5C15.55 26.12 16.45 26.12 16.8 25.5L29 4H23.2L16 17.2L8.8 4H3Z"
        fill="url(#vortexGrad)"
      />
      <path d="M12.2 4L16 11.2L19.8 4H12.2Z" fill="#7dd3fc" fillOpacity="0.9" />
    </svg>
  );
}

/** Kapak veya arka plan görseli yüklenemezse kırık ikon yerine modern yedek (Roblox için eğik gümüş/beyaz SVG) gösterir. */
function SafeArt({
  game,
  variant,
  className = "",
}: {
  game: Game;
  variant: "cover" | "hero";
  className?: string;
}) {
  const raw = variant === "hero" ? game.hero ?? game.cover : game.cover;
  const src = mediaSrc(raw);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        key={src}
        src={src}
        alt={game.title}
        draggable={false}
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  // Roblox için güncel ikonik gümüş/beyaz eğik kare (tilted square) SVG yedeği
  if (game.id === "roblox" || game.title.toLowerCase().includes("roblox")) {
    return (
      <img
        src={variant === "hero" ? "/art/roblox-hero.svg" : "/art/roblox-cover.svg"}
        alt="Roblox"
        draggable={false}
        className={className}
      />
    );
  }

  const [c1, c2] = colorsFor(game);
  const initials = game.title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ background: `linear-gradient(155deg, ${c1} 0%, ${c2} 100%)` }}
    >
      <div
        className="absolute -right-1/4 -top-1/4 h-2/3 w-2/3 rounded-full opacity-45 blur-3xl"
        style={{ background: c1 }}
      />
      {variant === "cover" ? (
        <div className="absolute inset-0 flex flex-col justify-between p-4 text-left">
          <span className="text-4xl font-black tracking-tighter text-white/25">{initials}</span>
          <span className="line-clamp-2 text-base font-extrabold leading-tight text-white drop-shadow">
            {game.title}
          </span>
        </div>
      ) : (
        <div className="absolute left-[10%] top-[14%] select-none text-[14vw] font-black leading-none tracking-tighter text-white/[0.06]">
          {initials}
        </div>
      )}
    </div>
  );
}

function requiredProvider(g: Game | null): "steam" | "epic" | null {
  if (!g) return null;
  const target = g.target.toLowerCase();
  const label = (g.platformLabel || "").toLowerCase();
  if (g.source === "steam" || target.startsWith("steam://") || label.includes("steam")) return "steam";
  if (g.source === "epic" || target.startsWith("com.epicgames.launcher://") || label.includes("epic")) return "epic";
  return null;
}

function VortexShell() {
  const { games, launching, running, toasts, launch, updateGame } = useApp();
  const {
    user,
    showLoginScreen,
    hasSteam,
    hasEpic,
    openSwitchProfile,
    logout,
    syncNow,
  } = useAuth();
  const { controller, padConnected } = useInput();
  const { lang, setLang, t, timeZone } = useI18n();
  const now = useClock();
  const battery = useBattery();

  const [activeTab, setActiveTab] = useState<Tab>("library");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewGame, setPreviewGame] = useState<Game | null>(null);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [linkModal, setLinkModal] = useState<"steam" | "epic" | null>(null);
  const [modal, setModal] = useState<
    null | { editing?: Game; preset?: { kind?: LaunchKind; emulator?: string } }
  >(null);

  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setSelectedIndex((i) => Math.min(i, Math.max(0, games.length - 1)));
  }, [games.length]);

  const selectedGame = games[selectedIndex] ?? games[0] ?? null;
  const heroGame = activeTab === "library" ? selectedGame : previewGame ?? selectedGame;

  const missingLinkFor = useCallback(
    (g: Game | null): "steam" | "epic" | null => {
      const req = requiredProvider(g);
      if (req === "steam" && !hasSteam) return "steam";
      if (req === "epic" && !hasEpic) return "epic";
      return null;
    },
    [hasSteam, hasEpic],
  );

  const launchOrLink = useCallback(
    (g: Game) => {
      const missing = missingLinkFor(g);
      if (missing) {
        sfx.open();
        setLinkModal(missing);
        return;
      }
      void launch(g);
    },
    [missingLinkFor, launch],
  );

  useEffect(() => {
    if (activeTab === "library") {
      cardRefs.current[selectedIndex]?.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }, [selectedIndex, activeTab]);

  const switchTab = useCallback((tab: Tab) => {
    setActiveTab((cur) => {
      if (cur !== tab) sfx.tab();
      return tab;
    });
  }, []);

  useInputLayer(
    (a) => {
      if (a === "tabPrev" || a === "tabNext") {
        const i = TABS.indexOf(activeTab);
        const next = TABS[(i + (a === "tabNext" ? 1 : -1) + TABS.length) % TABS.length];
        switchTab(next);
        return true;
      }
      if (a === "add") {
        sfx.open();
        setModal({});
        return true;
      }
      return false;
    },
    { priority: 0, enabled: !modal && !linkModal && !showLoginScreen },
  );

  useInputLayer(
    (a) => {
      if (!games.length) return false;
      if (a === "right") {
        setSelectedIndex((prev) => (prev + 1) % games.length);
        sfx.move();
        return true;
      }
      if (a === "left") {
        setSelectedIndex((prev) => (prev - 1 + games.length) % games.length);
        sfx.move();
        return true;
      }
      if (a === "confirm" && selectedGame) {
        launchOrLink(selectedGame);
        return true;
      }
      if (a === "option" && selectedGame) {
        sfx.confirm();
        updateGame(selectedGame.id, { favorite: !selectedGame.favorite });
        return true;
      }
      return false;
    },
    { enabled: activeTab === "library" && !modal && !linkModal && !showLoginScreen, priority: 10 },
  );

  // Kullanıcının gerçek yerel saat dilimine göre canlı saat
  const time = new Date(now).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });

  const padText = padConnected
    ? t.padConnected(controller === "xbox" ? "xbox" : controller === "playstation" ? "playstation" : "generic")
    : t.padIdle;

  const platformBadge = selectedGame
    ? selectedGame.platformLabel ?? SOURCE_LABEL[selectedGame.source] ?? KIND_LABEL[selectedGame.kind]
    : "";
  const isRunning = selectedGame ? running.has(selectedGame.id) : false;
  const localizedTagline = selectedGame
    ? t.seedTaglines[selectedGame.id] ?? selectedGame.tagline ?? t.readyToLaunch(platformBadge)
    : "";

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#070b14] font-sans text-white select-none">
      {/* 1. SOL-ÜST SİNEMATİK ARKA PLAN SPOTU + PS5 DİNAMİK IŞIK PARLAMASI */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {heroGame && (
            <motion.div
              key={heroGame.id}
              initial={{ opacity: 0, scale: 1.07, filter: "blur(10px)" }}
              animate={{ opacity: 0.74, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(6px)" }}
              transition={{ duration: 0.65, ease: "easeOut" }}
              className="absolute left-0 top-0 h-[74%] w-[64%]"
            >
              <SafeArt
                game={heroGame}
                variant="hero"
                className="h-full w-full object-cover object-center"
              />
            </motion.div>
          )}
        </AnimatePresence>
        {/* Dinamik PS5 ortam ışık parlaması */}
        <motion.div
          key={`glow-${heroGame?.id ?? "none"}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.28 }}
          transition={{ duration: 0.8 }}
          className="absolute -left-24 top-16 h-[520px] w-[520px] rounded-full blur-[130px]"
          style={{ backgroundColor: heroGame ? colorsFor(heroGame)[0] : "#38bdf8" }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(7,11,20,0.22) 0%, rgba(7,11,20,0.45) 34%, #070b14 58%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,11,20,0.42) 0%, rgba(7,11,20,0.12) 24%, rgba(7,11,20,0.88) 64%, #070b14 84%)",
          }}
        />
      </div>

      {/* 2. SADE VE SIKI ÜST BAR + DİL SEÇİCİ + GERÇEK YEREL SAAT */}
      <header className="relative z-40 flex h-20 shrink-0 items-center justify-between px-10 xl:px-14">
        <div className="flex items-center gap-6">
          <button
            onClick={() => switchTab("library")}
            className="flex cursor-pointer items-center gap-2.5"
          >
            <VortexLogo />
            <span className="text-[19px] font-extrabold tracking-[0.14em] text-white">VORTEX</span>
          </button>

          <div className="h-6 w-[1px] bg-white/15" />

          <nav className="flex items-center gap-6 text-[15px] font-medium xl:gap-7">
            {TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => switchTab(tab)}
                  className={`relative cursor-pointer whitespace-nowrap py-2 transition-colors ${
                    active ? "font-semibold text-white" : "text-white/55 hover:text-white/85"
                  }`}
                >
                  {t.tabs[tab]}
                  {active && (
                    <motion.span
                      layoutId="vortex-tab-underline"
                      className="absolute inset-x-0 -bottom-0.5 h-[2.5px] rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-sky-300 shadow-[0_0_12px_rgba(125,211,252,0.85)]"
                      transition={{ type: "spring", stiffness: 460, damping: 36 }}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sağ üst: Dil Seçici (TR | EN | FR | DE) + DualSense + Wi-Fi + Pil + Gerçek Yerel Saat */}
        <div className="flex items-center gap-4 text-[13px] font-medium text-white/85 xl:gap-5">
          <div
            aria-label="Language switcher"
            className="flex items-center rounded-full border border-white/12 bg-white/[0.04] p-0.5 text-[11px] font-bold backdrop-blur-md"
          >
            {SWITCHER_LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => {
                  sfx.move();
                  setLang(l.code);
                }}
                className={`cursor-pointer rounded-full px-2 py-0.5 transition ${
                  lang === l.code
                    ? "bg-white text-[#070b14]"
                    : "text-white/55 hover:text-white"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 whitespace-nowrap">
            <Gamepad2 className={`h-4 w-4 ${padConnected ? "text-cyan-300" : "text-white/80"}`} />
            <span className={padConnected ? "text-cyan-200" : "text-white/75"}>{padText}</span>
          </div>
          <Wifi className="h-4 w-4 text-white/80" />
          <div
            className="flex items-center gap-1 text-white/80"
            title={battery.present ? `${Math.round(battery.level * 100)}%` : "AC"}
          >
            {battery.charging ? (
              <BatteryCharging className="h-4 w-4 text-emerald-300" />
            ) : (
              <Battery className="h-4 w-4 text-white/80" />
            )}
          </div>
          <span
            title={timeZone}
            className="text-[15px] font-semibold tracking-wide tabular-nums text-white"
          >
            {time}
          </span>

          {/* Aktif Kullanıcı Profili & Menü */}
          {user && (
            <div className="relative">
              <button
                onClick={() => {
                  sfx.move();
                  setProfileMenuOpen((v) => !v);
                }}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] py-1 pl-1 pr-3 transition hover:border-cyan-300/60 hover:bg-white/12"
              >
                <ProfileAvatar
                  avatarType={user.avatarType}
                  avatarValue={user.avatarValue}
                  username={user.username}
                  className="h-7 w-7"
                />
                <span className="max-w-[96px] truncate text-xs font-bold text-white">
                  {user.username}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="glass absolute right-0 top-12 z-40 w-64 rounded-2xl p-2 shadow-2xl">
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <div className="text-sm font-extrabold text-white">{user.username}</div>
                    <div className="mt-1 flex gap-1.5 text-[10px] font-bold">
                      <span className={hasSteam ? "text-emerald-400" : "text-white/45"}>
                        Steam: {hasSteam ? "Bağlı" : "Bağlı Değil"}
                      </span>
                      <span>•</span>
                      <span className={hasEpic ? "text-emerald-400" : "text-white/45"}>
                        Epic: {hasEpic ? "Bağlı" : "Bağlı Değil"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLinkModal("steam");
                    }}
                    className="mt-1 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white/85 hover:bg-white/10"
                  >
                    <Link2 className="h-3.5 w-3.5 text-sky-400" />
                    {hasSteam ? "Steam Bağlantısını Yönet" : "Steam Hesabını Bağla"}
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      setLinkModal("epic");
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white/85 hover:bg-white/10"
                  >
                    <Link2 className="h-3.5 w-3.5 text-purple-400" />
                    {hasEpic ? "Epic Games Bağlantısını Yönet" : "Epic Games Hesabını Bağla"}
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void syncNow();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white/85 hover:bg-white/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-emerald-400" />
                    Kütüphaneyi Senkronize Et
                  </button>
                  <div className="my-1 h-[1px] bg-white/10" />
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      openSwitchProfile();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-white/85 hover:bg-white/10"
                  >
                    <Users className="h-3.5 w-3.5 text-white/70" />
                    Kullanıcı Değiştir
                  </button>
                  <button
                    onClick={() => {
                      setProfileMenuOpen(false);
                      void logout();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-300 hover:bg-red-500/15"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Çıkış Yap
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* ANA İÇERİK */}
      {activeTab === "library" ? (
        <div className="relative z-20 flex min-h-0 flex-1 flex-col justify-center pb-16">
          {/* 3. YATAY 2:3 DİKEY OYUN KARTLARI ŞERİDİ */}
          <section className="px-10 xl:px-14">
            <div className="no-scrollbar flex items-center gap-4 overflow-x-auto px-2 py-5 xl:gap-5">
              {games.map((game, index) => {
                const isSelected = index === selectedIndex;
                return (
                  <motion.button
                    key={game.id}
                    ref={(el) => {
                      cardRefs.current[index] = el;
                    }}
                    onClick={() => {
                      if (isSelected) {
                        launchOrLink(game);
                      } else {
                        setSelectedIndex(index);
                        sfx.move();
                      }
                    }}
                    animate={{ scale: isSelected ? 1.05 : 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className={`group relative aspect-[2/3] w-[166px] flex-shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[#0e1526] outline-none transition-opacity xl:w-[192px] ${
                      isSelected
                        ? "ps5-focus-ring z-10"
                        : "opacity-82 ring-1 ring-white/15 hover:opacity-100 hover:ring-white/40"
                    }`}
                  >
                    <SafeArt
                      game={game}
                      variant="cover"
                      className="h-full w-full object-cover object-center"
                    />
                    {game.favorite && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-black/65 p-1 text-yellow-300 backdrop-blur">
                        <Star className="h-3 w-3 fill-yellow-300" />
                      </span>
                    )}
                    {running.has(game.id) && (
                      <span className="absolute right-2.5 top-2.5 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white shadow">
                        {t.running}
                      </span>
                    )}
                  </motion.button>
                );
              })}

              {/* + Oyun Ekle Dashed 2:3 Kart */}
              <button
                onClick={() => {
                  sfx.open();
                  setModal({});
                }}
                className="flex aspect-[2/3] w-[166px] flex-shrink-0 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-white/25 bg-white/[0.025] text-white/60 transition-all hover:border-cyan-300/60 hover:bg-white/[0.06] hover:text-white xl:w-[192px]"
              >
                <Plus className="h-8 w-8 stroke-[1.5]" />
                <span className="text-sm font-medium">{t.addGame}</span>
              </button>
            </div>
          </section>

          {/* 4. ALT BİLGİ ALANI & OYNA BUTONU */}
          <main className="mt-4 max-w-4xl px-10 xl:mt-6 xl:px-14">
            {selectedGame && (
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedGame.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-xs font-medium text-white/85 backdrop-blur-md">
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                    <span>{platformBadge}</span>
                  </div>

                  <h1 className="text-4xl font-extrabold tracking-tight text-white xl:text-[44px] xl:leading-tight">
                    {selectedGame.title}
                  </h1>

                  <p className="mt-2 max-w-2xl text-[15px] text-white/65">{localizedTagline}</p>

                  <div className="mt-5 flex flex-wrap items-center gap-4">
                    {(() => {
                      const missing = missingLinkFor(selectedGame);
                      return (
                        <button
                          onClick={() => launchOrLink(selectedGame)}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-full px-9 py-3.5 text-base font-extrabold tracking-wide transition hover:scale-105 active:scale-95 ${
                            missing === "steam"
                              ? "bg-sky-400 text-[#070b14] shadow-[0_0_28px_rgba(56,189,248,0.45)]"
                              : missing === "epic"
                                ? "bg-purple-400 text-[#070b14] shadow-[0_0_28px_rgba(192,132,252,0.45)]"
                                : "bg-white text-black shadow-[0_0_28px_rgba(255,255,255,0.28)] hover:bg-white/90"
                          }`}
                        >
                          {missing ? (
                            <>
                              <Link2 className="h-4 w-4" />
                              <span>
                                {missing === "steam"
                                  ? "Steam Hesabını Bağla"
                                  : "Epic Games Hesabını Bağla"}
                              </span>
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 fill-black" />
                              <span>{isRunning ? t.running : t.play}</span>
                            </>
                          )}
                        </button>
                      );
                    })()}

                    <div className="ps5-acrylic flex items-center gap-6 rounded-2xl px-5 py-2.5">
                      <div>
                        <div className="text-[11px] text-white/50">{t.playtime}</div>
                        <div className="text-sm font-bold text-white">
                          {formatPlaytimeI18n(selectedGame.playtime, t)}
                        </div>
                      </div>
                      <div className="h-8 w-[1px] bg-white/12" />
                      <div>
                        <div className="text-[11px] text-white/50">{t.lastPlayed}</div>
                        <div className="text-sm font-bold text-white">
                          {formatTimeAgoI18n(selectedGame.lastPlayed, t, lang)}
                        </div>
                      </div>
                    </div>

                    <button
                      title={t.favorite}
                      onClick={() => {
                        sfx.confirm();
                        updateGame(selectedGame.id, { favorite: !selectedGame.favorite });
                      }}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition hover:bg-white/12 hover:text-white"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          selectedGame.favorite ? "fill-yellow-300 text-yellow-300" : ""
                        }`}
                      />
                    </button>

                    <button
                      title={t.editGame}
                      onClick={() => {
                        sfx.open();
                        setModal({ editing: selectedGame });
                      }}
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/70 transition hover:bg-white/12 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </div>
      ) : (
        <div className="relative z-20 min-h-0 flex-1 pb-16">
          {activeTab === "media" && (
            <MediaView active={activeTab === "media" && !modal && !linkModal && !showLoginScreen} />
          )}
          {activeTab === "store" && (
            <StoreView
              active={activeTab === "store" && !modal && !linkModal && !showLoginScreen}
              onFocusGame={setPreviewGame}
              onRequestLink={(p) => setLinkModal(p)}
            />
          )}
          {activeTab === "discover" && (
            <DiscoverView
              active={activeTab === "discover" && !modal}
              onFocusGame={setPreviewGame}
              onAddRom={(preset) => setModal({ preset })}
            />
          )}
          {activeTab === "settings" && (
            <SettingsView active={activeTab === "settings" && !modal} onFocusGame={setPreviewGame} />
          )}
        </div>
      )}

      {/* 5. EN ALT KONSOL TUŞ REHBERİ */}
      <footer className="absolute bottom-5 left-10 right-10 z-20 flex flex-col gap-1 xl:left-14 xl:right-14">
        <div className="flex flex-wrap items-center gap-5 text-xs text-white/70">
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 items-center rounded-full bg-white/15 px-2 text-[11px] font-bold text-white">
              ✕ / A
            </kbd>
            <span>{t.guide.launch}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 items-center rounded bg-white/12 px-1.5 text-[11px] font-bold text-white">
              ◀ ▶
            </kbd>
            <span>{t.guide.select}</span>
          </span>
          <span className="text-white/20">|</span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 items-center rounded-full bg-white/15 px-2 text-[11px] font-bold text-white">
              △ / Y
            </kbd>
            <span>{t.guide.addGame}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <kbd className="inline-flex h-5 items-center rounded bg-white/12 px-2 text-[11px] font-bold text-white">
              L1 / R1
            </kbd>
            <span>{t.guide.switchTab}</span>
          </span>
        </div>
        <div className="text-[11px] text-white/35">Vortex Console OS v1.0.2</div>
      </footer>

      <AnimatePresence>
        {modal && (
          <AddGameModal
            editing={modal.editing}
            preset={modal.preset}
            onClose={() => setModal(null)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {linkModal && (
          <LinkAccountModal provider={linkModal} onClose={() => setLinkModal(null)} />
        )}
      </AnimatePresence>

      <AnimatePresence>{(showLoginScreen || !user) && <WhoIsPlaying />}</AnimatePresence>

      <LaunchOverlay game={launching} />
      <Toasts toasts={toasts} />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AppProvider>
        <AuthProvider>
          <InputProvider>
            <VortexShell />
          </InputProvider>
        </AuthProvider>
      </AppProvider>
    </I18nProvider>
  );
}
