import { AnimatePresence, motion } from "framer-motion";
import {
  ExternalLink,
  Film,
  MonitorPlay,
  Music2,
  Play,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Tv,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "../i18n";
import { useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";

type MediaCategory = "all" | "cinema" | "video" | "audio";

export interface MediaApp {
  id: string;
  name: string;
  url: string;
  altUrl?: string;
  altLabel?: string;
  category: Exclude<MediaCategory, "all">;
  tagline: string;
  gradient: [string, string];
  accent: string;
  badge: string;
  custom?: boolean;
}

const LS_CUSTOM_MEDIA = "vortex-custom-media-v1";
const LS_APP_MODE = "vortex-media-app-mode";

const BUILTIN_MEDIA: MediaApp[] = [
  {
    id: "youtube",
    name: "YouTube",
    url: "https://www.youtube.com",
    altUrl: "https://www.youtube.com/tv",
    altLabel: "YouTube TV",
    category: "video",
    tagline: "4K videolar, oyun yayınları, müzikler ve aboneliklerin tek ekranda.",
    gradient: ["#ef4444", "#7f1d1d"],
    accent: "#ff2e2e",
    badge: "4K Video",
  },
  {
    id: "netflix",
    name: "Netflix",
    url: "https://www.netflix.com",
    category: "cinema",
    tagline: "Ödüllü diziler, sinema filmleri, animeler ve belgeselleri izle.",
    gradient: ["#dc2626", "#18181b"],
    accent: "#e50914",
    badge: "Dizi & Film",
  },
  {
    id: "disney",
    name: "Disney+",
    url: "https://www.disneyplus.com",
    category: "cinema",
    tagline: "Disney, Pixar, Marvel, Star Wars ve National Geographic arşivi.",
    gradient: ["#1d4ed8", "#0a1638"],
    accent: "#38bdf8",
    badge: "Dizi & Film",
  },
  {
    id: "prime",
    name: "Prime Video",
    url: "https://www.primevideo.com",
    category: "cinema",
    tagline: "Amazon Originals dizileri, gişe filmleri ve canlı spor yayınları.",
    gradient: ["#0284c7", "#0c1f3a"],
    accent: "#00a8e1",
    badge: "Dizi & Film",
  },
  {
    id: "twitch",
    name: "Twitch",
    url: "https://www.twitch.tv",
    category: "video",
    tagline: "Canlı oyun yayınları, e-spor turnuvaları ve favori yayıncıların.",
    gradient: ["#9333ea", "#2e1065"],
    accent: "#a855f7",
    badge: "Canlı Yayın",
  },
  {
    id: "spotify",
    name: "Spotify",
    url: "https://open.spotify.com",
    category: "audio",
    tagline: "Oyun oynarken arka planda çalma listelerin ve podcast'lerin hazır.",
    gradient: ["#16a34a", "#052e16"],
    accent: "#1db954",
    badge: "Müzik",
  },
  {
    id: "kick",
    name: "Kick",
    url: "https://kick.com",
    category: "video",
    tagline: "Yüksek bit hızlı canlı yayınlar ve oyun toplulukları.",
    gradient: ["#22c55e", "#0a1910"],
    accent: "#53fc18",
    badge: "Canlı Yayın",
  },
  {
    id: "crunchyroll",
    name: "Crunchyroll",
    url: "https://www.crunchyroll.com",
    category: "cinema",
    tagline: "Dünyanın en büyük resmi anime kütüphanesi ve eş zamanlı bölümler.",
    gradient: ["#f97316", "#431407"],
    accent: "#f47521",
    badge: "Anime",
  },
  {
    id: "appletv",
    name: "Apple TV+",
    url: "https://tv.apple.com",
    category: "cinema",
    tagline: "Sinematik Apple Originals yapımları ve yüksek kaliteli 4K HDR içerik.",
    gradient: ["#475569", "#0f172a"],
    accent: "#e2e8f0",
    badge: "Dizi & Film",
  },
  {
    id: "max",
    name: "Max",
    url: "https://www.max.com",
    category: "cinema",
    tagline: "HBO dizileri, Warner Bros. filmleri ve özel yapımlar.",
    gradient: ["#2563eb", "#0b1120"],
    accent: "#60a5fa",
    badge: "Dizi & Film",
  },
  {
    id: "discord",
    name: "Discord",
    url: "https://discord.com/app",
    category: "audio",
    tagline: "Arkadaşlarınla sesli sohbet et, ekran paylaş ve topluluklarına katıl.",
    gradient: ["#6366f1", "#1e1b4b"],
    accent: "#818cf8",
    badge: "Sesli Sohbet",
  },
];

const UI_TEXT = {
  tr: {
    heading: "Medya & Eğlence Merkezi",
    sub: "YouTube, Netflix, Disney+, Twitch, Spotify ve daha fazlasını konsol modunda tek tıkla aç.",
    appMode: "TV Uygulama Modu",
    appModeHint: "Tarayıcı çubuğu olmadan tam ekran uygulama penceresinde açar",
    openBtn: "Uygulamayı Başlat",
    addCustom: "Özel Site Ekle",
    all: "Tümü",
    cinema: "Dizi & Film",
    video: "Video & Yayın",
    audio: "Müzik & Sohbet",
    modalTitle: "Medya Uygulaması / Site Ekle",
    nameLabel: "Uygulama Adı",
    namePh: "Örn: Exxen, Gain, MUBI, TOD",
    urlLabel: "Web Adresi (URL)",
    urlPh: "https://www.exxen.com",
    save: "Medya Merkezine Ekle",
    launched: (name: string) => `${name} konsol modunda başlatılıyor…`,
  },
  en: {
    heading: "Media & Entertainment Hub",
    sub: "Launch YouTube, Netflix, Disney+, Twitch, Spotify and more in fullscreen console mode.",
    appMode: "TV App Mode",
    appModeHint: "Opens in a frameless maximized app window without browser clutter",
    openBtn: "Launch App",
    addCustom: "Add Custom App",
    all: "All",
    cinema: "Movies & TV",
    video: "Video & Live",
    audio: "Music & Chat",
    modalTitle: "Add Media App / Website",
    nameLabel: "App Name",
    namePh: "e.g. Hulu, MUBI, Plex",
    urlLabel: "Website URL",
    urlPh: "https://app.plex.tv",
    save: "Add to Media Hub",
    launched: (name: string) => `Launching ${name} in console mode…`,
  },
  fr: {
    heading: "Centre Médias & Divertissement",
    sub: "Lancez YouTube, Netflix, Disney+, Twitch, Spotify et plus encore en mode console.",
    appMode: "Mode Application TV",
    appModeHint: "Ouvre une fenêtre sans barre d'adresse pour une vraie expérience console",
    openBtn: "Lancer l'application",
    addCustom: "Ajouter un site",
    all: "Tout",
    cinema: "Films & Séries",
    video: "Vidéo & Live",
    audio: "Musique & Chat",
    modalTitle: "Ajouter une application média",
    nameLabel: "Nom",
    namePh: "ex. Canal+, Molotov, Plex",
    urlLabel: "Adresse Web (URL)",
    urlPh: "https://www.canalplus.com",
    save: "Ajouter aux Médias",
    launched: (name: string) => `Lancement de ${name}…`,
  },
  de: {
    heading: "Medien & Entertainment",
    sub: "Starte YouTube, Netflix, Disney+, Twitch, Spotify und mehr im Vollbild-Konsolenmodus.",
    appMode: "TV-App-Modus",
    appModeHint: "Öffnet im rahmenlosen App-Fenster ohne Browser-Leiste",
    openBtn: "App starten",
    addCustom: "Eigene App",
    all: "Alle",
    cinema: "Filme & Serien",
    video: "Video & Live",
    audio: "Musik & Chat",
    modalTitle: "Medien-App / Website hinzufügen",
    nameLabel: "App-Name",
    namePh: "z.B. Plex, WOW, Joyn",
    urlLabel: "Web-URL",
    urlPh: "https://app.plex.tv",
    save: "Hinzufügen",
    launched: (name: string) => `${name} wird gestartet…`,
  },
  es: {
    heading: "Centro de Medios",
    sub: "Abre YouTube, Netflix, Disney+, Twitch, Spotify y más en modo consola.",
    appMode: "Modo App TV",
    appModeHint: "Abre en una ventana de aplicación limpia sin barra del navegador",
    openBtn: "Abrir aplicación",
    addCustom: "Añadir sitio",
    all: "Todo",
    cinema: "Cine y Series",
    video: "Vídeo y Directo",
    audio: "Música y Chat",
    modalTitle: "Añadir app de medios",
    nameLabel: "Nombre",
    namePh: "ej. Plex, Filmin, Movistar+",
    urlLabel: "URL del sitio",
    urlPh: "https://app.plex.tv",
    save: "Añadir a Medios",
    launched: (name: string) => `Abriendo ${name}…`,
  },
};

function BrandLogo({ app, large = false }: { app: MediaApp; large?: boolean }) {
  const cls = large ? "h-12 w-12" : "h-9 w-9";
  switch (app.id) {
    case "youtube":
      return (
        <svg viewBox="0 0 48 34" className={large ? "h-11 w-14" : "h-8 w-11"} fill="none">
          <rect width="48" height="34" rx="10" fill="#FF0000" />
          <path d="M19.5 10.5L32 17L19.5 23.5V10.5Z" fill="#FFFFFF" />
        </svg>
      );
    case "netflix":
      return (
        <svg viewBox="0 0 36 44" className={cls} fill="none">
          <path d="M7 4H14.5L22.5 26.5V4H29V40H21.8L13.5 17V40H7V4Z" fill="#E50914" />
        </svg>
      );
    case "disney":
      return (
        <div className={`flex items-center font-black tracking-tight text-white ${large ? "text-3xl" : "text-xl"}`}>
          <span>Disney</span>
          <span className="ml-0.5 text-sky-300">+</span>
        </div>
      );
    case "prime":
      return (
        <div className="flex flex-col items-start leading-none">
          <span className={`font-black tracking-tight text-white ${large ? "text-2xl" : "text-lg"}`}>prime</span>
          <span className="mt-0.5 h-1 w-12 rounded-full bg-sky-400" />
        </div>
      );
    case "twitch":
      return (
        <svg viewBox="0 0 36 38" className={cls} fill="none">
          <path d="M5 2L2 8V31H10V36L16 31H22L34 20V2H5ZM30 18L24 24H15L10 28V24H6V6H30V18Z" fill="#FFFFFF" />
          <rect x="21" y="10" width="3.2" height="9" rx="1" fill="#FFFFFF" />
          <rect x="14" y="10" width="3.2" height="9" rx="1" fill="#FFFFFF" />
        </svg>
      );
    case "spotify":
      return (
        <svg viewBox="0 0 40 40" className={cls} fill="none">
          <circle cx="20" cy="20" r="19" fill="#1DB954" />
          <path d="M11 15.5C16.8 13.8 24.4 14.2 29.4 17.1" stroke="#081C0E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M12.6 21.2C17.4 19.9 23.6 20.3 27.6 22.6" stroke="#081C0E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M14.2 26.5C18 25.6 22.6 25.9 25.8 27.7" stroke="#081C0E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "kick":
      return (
        <span className={`font-black tracking-tighter text-[#53FC18] ${large ? "text-4xl" : "text-2xl"}`}>KICK</span>
      );
    case "crunchyroll":
      return (
        <svg viewBox="0 0 40 40" className={cls} fill="none">
          <circle cx="20" cy="20" r="17" fill="#F47521" />
          <circle cx="22" cy="20" r="10.5" fill="#18181B" />
          <circle cx="25.5" cy="17.5" r="4" fill="#FFFFFF" />
        </svg>
      );
    case "appletv":
      return (
        <div className={`flex items-center font-bold tracking-tight text-white ${large ? "text-3xl" : "text-xl"}`}>
          <span>tv</span>
          <span className="ml-0.5 text-white/70">+</span>
        </div>
      );
    case "max":
      return (
        <span className={`font-black tracking-tight text-white ${large ? "text-4xl" : "text-2xl"}`}>max</span>
      );
    case "discord":
      return (
        <svg viewBox="0 0 40 32" className={cls} fill="none">
          <path
            d="M33.2 4.5A32 32 0 0 0 25.2 2l-1 2a29.7 29.7 0 0 0-8.4 0l-1-2a32 32 0 0 0-8 2.5C1.7 12.2.3 19.7 1 27.1A32.4 32.4 0 0 0 10.9 32l2.1-3.4a20.6 20.6 0 0 1-3.3-1.6l.8-.6a22.8 22.8 0 0 0 19 0l.8.6a20.6 20.6 0 0 1-3.3 1.6L29.1 32A32.3 32.3 0 0 0 39 27.1c.8-8.6-1.4-16-5.8-22.6ZM13.7 22.5c-1.9 0-3.5-1.8-3.5-4s1.5-4 3.5-4 3.5 1.8 3.5 4-1.6 4-3.5 4Zm12.6 0c-1.9 0-3.5-1.8-3.5-4s1.5-4 3.5-4 3.5 1.8 3.5 4-1.6 4-3.5 4Z"
            fill="#FFFFFF"
          />
        </svg>
      );
    default:
      return (
        <div
          className={`grid place-items-center rounded-2xl bg-white/15 font-black text-white ${
            large ? "h-12 w-12 text-xl" : "h-10 w-10 text-base"
          }`}
        >
          {app.name.slice(0, 2).toUpperCase()}
        </div>
      );
  }
}

export function MediaView({ active }: { active: boolean }) {
  const { lang } = useI18n();
  const { toast } = useApp();
  const L = UI_TEXT[lang] ?? UI_TEXT.en;

  const [category, setCategory] = useState<MediaCategory>("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [appMode, setAppMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(LS_APP_MODE);
      return saved === null ? true : saved === "1";
    } catch {
      return true;
    }
  });
  const [customApps, setCustomApps] = useState<MediaApp[]>(() => {
    try {
      const raw = localStorage.getItem(LS_CUSTOM_MEDIA);
      return raw ? (JSON.parse(raw) as MediaApp[]) : [];
    } catch {
      return [];
    }
  });
  const [addOpen, setAddOpen] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customUrl, setCustomUrl] = useState("");
  const [launchingId, setLaunchingId] = useState<string | null>(null);

  const allApps = useMemo(() => [...BUILTIN_MEDIA, ...customApps], [customApps]);
  const filteredApps = useMemo(
    () => (category === "all" ? allApps : allApps.filter((a) => a.category === category)),
    [allApps, category],
  );

  useEffect(() => {
    setSelectedIndex((i) => Math.min(i, Math.max(0, filteredApps.length - 1)));
  }, [filteredApps.length]);

  const focusedApp = filteredApps[selectedIndex] ?? filteredApps[0];

  const toggleAppMode = () => {
    sfx.move();
    setAppMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(LS_APP_MODE, next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const openMedia = useCallback(
    async (app: MediaApp, overrideUrl?: string) => {
      const targetUrl = overrideUrl || app.url;
      sfx.launch();
      setLaunchingId(app.id);
      toast(L.launched(overrideUrl ? app.altLabel || app.name : app.name), "info");
      try {
        await api.launchMediaApp(targetUrl, appMode);
      } catch (err) {
        sfx.error();
        toast(String(err).replace(/^Error:\s*/, ""), "error");
      } finally {
        setTimeout(() => setLaunchingId(null), 900);
      }
    },
    [appMode, toast, L],
  );

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customName.trim();
    let url = customUrl.trim();
    if (!name || !url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const item: MediaApp = {
      id: `custom-${Date.now()}`,
      name,
      url,
      category: "cinema",
      tagline: url.replace(/^https?:\/\//, ""),
      gradient: ["#0ea5e9", "#1e1b4b"],
      accent: "#38bdf8",
      badge: "Özel",
      custom: true,
    };
    const next = [...customApps, item];
    setCustomApps(next);
    try {
      localStorage.setItem(LS_CUSTOM_MEDIA, JSON.stringify(next));
    } catch {}
    setCustomName("");
    setCustomUrl("");
    setAddOpen(false);
    sfx.confirm();
    toast(`${name} Medya Merkezine eklendi!`, "success");
  };

  const removeCustom = (id: string) => {
    const next = customApps.filter((a) => a.id !== id);
    setCustomApps(next);
    try {
      localStorage.setItem(LS_CUSTOM_MEDIA, JSON.stringify(next));
    } catch {}
    sfx.back();
  };

  useInputLayer(
    (a) => {
      if (addOpen) {
        if (a === "back") {
          sfx.back();
          setAddOpen(false);
          return true;
        }
        return true;
      }
      if (!filteredApps.length) return false;
      if (a === "right") {
        setSelectedIndex((i) => (i + 1) % filteredApps.length);
        sfx.move();
        return true;
      }
      if (a === "left") {
        setSelectedIndex((i) => (i - 1 + filteredApps.length) % filteredApps.length);
        sfx.move();
        return true;
      }
      if (a === "down") {
        setSelectedIndex((i) => Math.min(filteredApps.length - 1, i + 4));
        sfx.move();
        return true;
      }
      if (a === "up") {
        setSelectedIndex((i) => Math.max(0, i - 4));
        sfx.move();
        return true;
      }
      if (a === "confirm" && focusedApp) {
        void openMedia(focusedApp);
        return true;
      }
      return false;
    },
    { enabled: active, priority: 15 },
  );

  return (
    <div className="flex h-full flex-col overflow-y-auto px-10 pb-8 pt-2 xl:px-14">
      {/* Üst Başlık + Filtreler + TV Uygulama Modu */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">{L.heading}</h2>
          <p className="mt-0.5 text-sm text-white/55">{L.sub}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Kategori Filtreleri */}
          <div className="ps5-acrylic flex items-center gap-1 rounded-full p-1 text-xs font-semibold">
            {(
              [
                { id: "all", label: L.all, Icon: Sparkles },
                { id: "cinema", label: L.cinema, Icon: Film },
                { id: "video", label: L.video, Icon: Radio },
                { id: "audio", label: L.audio, Icon: Music2 },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => {
                  sfx.move();
                  setCategory(id);
                  setSelectedIndex(0);
                }}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                  category === id
                    ? "bg-white text-[#070b14] font-bold shadow"
                    : "text-white/65 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* TV / Uygulama Penceresi Modu */}
          <button
            type="button"
            onClick={toggleAppMode}
            title={L.appModeHint}
            className={`flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${
              appMode
                ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.2)]"
                : "border-white/15 bg-white/5 text-white/65 hover:text-white"
            }`}
          >
            <MonitorPlay className="h-4 w-4" />
            <span>{L.appMode}: {appMode ? "ON" : "OFF"}</span>
          </button>
        </div>
      </div>

      {/* Seçili Medya Uygulaması — PS5 Hero Spotlight Banner */}
      {focusedApp && (
        <motion.div
          key={focusedApp.id}
          initial={{ opacity: 0.65, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="relative mt-5 overflow-hidden rounded-3xl border border-white/15 p-7 shadow-2xl"
          style={{
            background: `linear-gradient(125deg, ${focusedApp.gradient[0]}dd 0%, ${focusedApp.gradient[1]}ee 55%, rgba(7,11,20,0.96) 100%)`,
          }}
        >
          <div
            className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: focusedApp.accent }}
          />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-white/20 bg-black/35 backdrop-blur-md">
                <BrandLogo app={focusedApp} large />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-3 py-0.5 text-[11px] font-bold text-white/85">
                  <Tv className="h-3 w-3" />
                  <span>{focusedApp.badge}</span>
                </div>
                <h3 className="mt-1.5 text-3xl font-black tracking-tight text-white">{focusedApp.name}</h3>
                <p className="mt-1 max-w-xl text-sm text-white/80">{focusedApp.tagline}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => void openMedia(focusedApp)}
                className="flex cursor-pointer items-center gap-2.5 rounded-full bg-white px-8 py-3.5 text-sm font-black text-black shadow-[0_0_28px_rgba(255,255,255,0.35)] transition hover:scale-105 active:scale-95"
              >
                <Play className="h-4 w-4 fill-black" />
                <span>{launchingId === focusedApp.id ? "..." : L.openBtn}</span>
              </button>

              {focusedApp.altUrl && (
                <button
                  onClick={() => void openMedia(focusedApp, focusedApp.altUrl)}
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-black/35 px-5 py-3.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-black/55"
                >
                  <Tv className="h-4 w-4" />
                  <span>{focusedApp.altLabel}</span>
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* PS5 Medya Uygulama Kartları Grid */}
      <div className="mt-6 grid auto-rows-max grid-cols-2 content-start gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {filteredApps.map((app, index) => {
          const isSelected = index === selectedIndex;
          return (
            <motion.div
              key={app.id}
              whileHover={{ scale: 1.03, y: -2 }}
              onClick={() => {
                if (isSelected) {
                  void openMedia(app);
                } else {
                  setSelectedIndex(index);
                  sfx.move();
                }
              }}
              onDoubleClick={() => void openMedia(app)}
              className={`group relative flex h-36 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-4 transition-all ${
                isSelected
                  ? "ps5-focus-ring z-10 scale-[1.02]"
                  : "ring-1 ring-white/15 hover:ring-white/40"
              }`}
              style={{
                background: `linear-gradient(145deg, ${app.gradient[0]}cc 0%, ${app.gradient[1]}ee 100%)`,
              }}
            >
              <div className="flex items-start justify-between">
                <BrandLogo app={app} />
                <div className="flex items-center gap-1">
                  {app.custom && (
                    <button
                      type="button"
                      title="Kaldır"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeCustom(app.id);
                      }}
                      className="rounded-full bg-black/45 p-1.5 text-white/70 opacity-0 transition hover:bg-red-500 hover:text-white group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <span className="rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-bold text-white/85">
                    {app.badge}
                  </span>
                </div>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <div className="text-base font-extrabold text-white drop-shadow">{app.name}</div>
                </div>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-white transition group-hover:bg-white group-hover:text-black">
                  <ExternalLink className="h-3.5 w-3.5" />
                </span>
              </div>
            </motion.div>
          );
        })}

        {/* + Özel Uygulama / Site Ekle Kartı */}
        <button
          type="button"
          onClick={() => {
            sfx.open();
            setAddOpen(true);
          }}
          className="flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-white/25 bg-white/[0.03] text-white/65 transition hover:border-cyan-300/60 hover:bg-white/[0.07] hover:text-white"
        >
          <Plus className="h-7 w-7" />
          <span className="text-xs font-bold">{L.addCustom}</span>
        </button>
      </div>

      {/* Özel Site Ekle Modal */}
      <AnimatePresence>
        {addOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setAddOpen(false);
            }}
            className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-6 backdrop-blur-md"
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onSubmit={handleAddCustom}
              className="glass relative w-full max-w-md rounded-3xl p-7 text-white shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="absolute right-5 top-5 cursor-pointer rounded-full bg-white/10 p-2 text-white/70 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="text-xl font-black">{L.modalTitle}</h3>
              <div className="mt-5 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-white/75">
                  {L.nameLabel}
                  <input
                    required
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={L.namePh}
                    className="input"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-white/75">
                  {L.urlLabel}
                  <input
                    required
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    placeholder={L.urlPh}
                    className="input"
                  />
                </label>
                <button
                  type="submit"
                  className="mt-2 cursor-pointer rounded-full bg-white py-3 text-sm font-black text-black transition hover:bg-white/90"
                >
                  {L.save}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
