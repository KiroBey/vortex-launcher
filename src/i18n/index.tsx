import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "tr" | "en" | "fr" | "de" | "es";
export const SWITCHER_LANGS: { code: Lang; label: string }[] = [
  { code: "tr", label: "TR" },
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "de", label: "DE" },
];

const LS_LANG_KEY = "vortex-lang";

/** Tarayıcı/sistem dilini otomatik algılar; desteklenmiyorsa varsayılan İngilizce (en). */
export function detectSystemLang(): Lang {
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem(LS_LANG_KEY) as Lang | null;
    if (saved && ["tr", "en", "fr", "de", "es"].includes(saved)) return saved;
  }
  const candidates =
    typeof navigator !== "undefined"
      ? [...(navigator.languages ?? []), navigator.language].filter(Boolean)
      : [];
  for (const raw of candidates) {
    const base = raw.toLowerCase().split("-")[0];
    if (base === "tr") return "tr";
    if (base === "fr") return "fr";
    if (base === "de") return "de";
    if (base === "es") return "es";
    if (base === "en") return "en";
  }
  return "en";
}

export interface Dict {
  tabs: { library: string; media: string; store: string; discover: string; settings: string };
  addGame: string;
  play: string;
  running: string;
  playtime: string;
  lastPlayed: string;
  neverPlayed: string;
  justNow: string;
  minAgo: (n: number) => string;
  hourAgo: (n: number) => string;
  dayAgo: (n: number) => string;
  yesterday: string;
  hoursMin: (h: number, m: number) => string;
  minsOnly: (m: number) => string;
  padConnected: (type: "xbox" | "playstation" | "generic") => string;
  padIdle: string;
  guide: { launch: string; select: string; addGame: string; switchTab: string };
  favorite: string;
  editGame: string;
  readyToLaunch: (platform: string) => string;
  store: {
    title: string;
    clientStatus: string;
    installed: string;
    notInstalled: string;
    filters: { all: string; steam: string; epic: string; free: string };
    openInClient: string;
    openWebStore: string;
    inLibrary: string;
    free: string;
    bestSeller: string;
  };
  discover: {
    title: string;
    subtitle: string;
    scanEmulators: string;
    scanning: string;
    addRom: string;
    emulatorsHeading: string;
    emptyEmulators: string;
    directDownload: string;
    downloadPage: string;
    downloading: string;
    ready: string;
  };
  settings: {
    title: string;
    sound: string;
    soundDesc: string;
    volume: string;
    volumeDesc: string;
    autoScan: string;
    compat: string;
    motion: string;
    motionDesc: string;
    rescan: string;
    rescanDesc: string;
    fullscreen: string;
    fullscreenDesc: string;
    reset: string;
    resetDesc: string;
    quit: string;
    quitDesc: string;
    on: string;
    off: string;
    scan: string;
    toggle: string;
    resetBtn: string;
    confirmAgain: string;
    exit: string;
    system: string;
    platform: string;
    mode: string;
    desktopMode: string;
    browserMode: string;
    inputDevice: string;
    gamepad: string;
    notConnected: string;
    shortcuts: string;
  };
  seedTaglines: Record<string, string>;
}

const DICTS: Record<Lang, Dict> = {
  tr: {
    tabs: { library: "Kütüphane", media: "Medya", store: "Mağaza", discover: "Keşfet", settings: "Ayarlar" },
    addGame: "Oyun Ekle",
    play: "OYNA",
    running: "ÇALIŞIYOR",
    playtime: "Oynama Süresi:",
    lastPlayed: "Son Oynama:",
    neverPlayed: "Hiç oynanmadı",
    justNow: "Az önce",
    minAgo: (n) => `${n} dk önce`,
    hourAgo: (n) => `${n} saat önce`,
    dayAgo: (n) => `${n} gün önce`,
    yesterday: "Dün",
    hoursMin: (h, m) => `${h} sa ${m} dk`,
    minsOnly: (m) => `${m} dk`,
    padConnected: (t) => (t === "xbox" ? "Xbox Bağlı" : "DualSense Bağlı"),
    padIdle: "DualSense",
    guide: { launch: "Başlat", select: "Seç", addGame: "Oyun Ekle", switchTab: "Sekme" },
    favorite: "Favori",
    editGame: "Oyunu Düzenle",
    readyToLaunch: (p) => `${p} üzerinden gecikmesiz anında başlatmaya hazır.`,
    store: {
      title: "Steam & Epic Games Karma Mağaza",
      clientStatus: "İstemci durumu:",
      installed: "Kurulu",
      notInstalled: "Yok",
      filters: { all: "Karma Vitrin", steam: "Steam", epic: "Epic Games", free: "Ücretsiz" },
      openInClient: "Yükle / Mağazada Aç",
      openWebStore: "Resmi Mağazayı Aç",
      inLibrary: "Kütüphanede",
      free: "Ücretsiz",
      bestSeller: "Çok Satan",
    },
    discover: {
      title: "Keşfet • Açık Kaynak & Homebrew",
      subtitle: "Ücretsiz bağımsız yapımları tek tıkla indirip kütüphanene ekle",
      scanEmulators: "↻ Emülatörleri Tara",
      scanning: "Taranıyor...",
      addRom: "+ ROM Ekle",
      emulatorsHeading: "Emülatörler & Retro ROM'lar",
      emptyEmulators:
        "RetroArch, Dolphin, PCSX2, PPSSPP veya DuckStation kuruluysa otomatik algılanır. ROM dosyalarını + ROM Ekle ile ekleyip tek tuşla başlatabilirsin.",
      directDownload: "⬇ Doğrudan İndir",
      downloadPage: "↗ İndirme Sayfası",
      downloading: "İndiriliyor",
      ready: "Hazır",
    },
    settings: {
      title: "Ayarlar",
      sound: "Arayüz Ses Efektleri",
      soundDesc: "Menülerde gezinirken Web Audio API ile sentezlenmiş tıklama ve geçiş sesleri.",
      volume: "Ses Düzeyi",
      volumeDesc: "Arayüz ses efektlerinin şiddeti (← / → ile ayarla).",
      autoScan: "Açılışta Otomatik Oyun Taraması",
      compat: "Windows Oyunları Uyumluluk Katmanı (macOS)",
      motion: "Hareketi Azalt",
      motionDesc: "Arka plan yakınlaştırma ve geçiş animasyonlarını sadeleştirir.",
      rescan: "Kurulu Oyunları Şimdi Tara",
      rescanDesc: "Steam, Epic Games, uygulamalar ve emülatörleri yeniden tarar.",
      fullscreen: "Tam Ekran Modunu Değiştir",
      fullscreenDesc: "Konsol tam ekranı ile pencere modu arasında geçiş yapar.",
      reset: "Kütüphaneyi Varsayılana Sıfırla",
      resetDesc: "Örnek oyunları geri yükler ve gizlenen tarama kayıtlarını temizler.",
      quit: "Vortex Launcher'dan Çık",
      quitDesc: "Uygulamayı güvenli bir şekilde kapatır.",
      on: "Açık",
      off: "Kapalı",
      scan: "Tara",
      toggle: "Değiştir",
      resetBtn: "Sıfırla",
      confirmAgain: "Onaylamak için tekrar bas",
      exit: "Çıkış",
      system: "Sistem",
      platform: "Platform",
      mode: "Çalışma Modu",
      desktopMode: "Tauri v2 Masaüstü",
      browserMode: "Tarayıcı Önizleme",
      inputDevice: "Girdi Aygıtı",
      gamepad: "Oyun Kolu",
      notConnected: "Bağlı değil",
      shortcuts: "Klavye Kısayolları",
    },
    seedTaglines: {
      gtav: "Los Santos ve Blaine County'nin suç dünyasına geri dön.",
      fortnite: "Battle Royale, Zero Build ve Yaratıcı adalarda ekibinle mücadele et.",
      roblox: "Milyonlarca 3D deneyimi keşfet, inşa et ve arkadaşlarınla oyna.",
      cs2: "Efsanevi rekabetçi taktiksel FPS deneyimi, Source 2 motoruyla.",
      cyberpunk: "Night City'nin karanlık geleceğinde kendi efsaneni yaz.",
      rdr2: "1899 Amerika'sında Van der Linde çetesinin hayatta kalma hikayesi.",
    },
  },
  en: {
    tabs: { library: "Library", media: "Media", store: "Store", discover: "Discover", settings: "Settings" },
    addGame: "Add Game",
    play: "PLAY",
    running: "RUNNING",
    playtime: "Playtime:",
    lastPlayed: "Last Played:",
    neverPlayed: "Never played",
    justNow: "Just now",
    minAgo: (n) => `${n}m ago`,
    hourAgo: (n) => `${n}h ago`,
    dayAgo: (n) => `${n} days ago`,
    yesterday: "Yesterday",
    hoursMin: (h, m) => `${h}h ${m}m`,
    minsOnly: (m) => `${m}m`,
    padConnected: (t) => (t === "xbox" ? "Xbox Connected" : "DualSense Connected"),
    padIdle: "DualSense",
    guide: { launch: "Launch", select: "Select", addGame: "Add Game", switchTab: "Tab" },
    favorite: "Favorite",
    editGame: "Edit Game",
    readyToLaunch: (p) => `Ready for instant launch via ${p}.`,
    store: {
      title: "Steam & Epic Games Hybrid Store",
      clientStatus: "Client status:",
      installed: "Installed",
      notInstalled: "Not found",
      filters: { all: "All Featured", steam: "Steam", epic: "Epic Games", free: "Free to Play" },
      openInClient: "Install / Open in Store",
      openWebStore: "Open Official Store",
      inLibrary: "In Library",
      free: "Free",
      bestSeller: "Best Seller",
    },
    discover: {
      title: "Discover • Open Source & Homebrew",
      subtitle: "Download free indie & open-source games directly into your library",
      scanEmulators: "↻ Scan Emulators",
      scanning: "Scanning...",
      addRom: "+ Add ROM",
      emulatorsHeading: "Emulators & Retro ROMs",
      emptyEmulators:
        "RetroArch, Dolphin, PCSX2, PPSSPP, and DuckStation are auto-detected when installed. Add ROMs with + Add ROM to launch them instantly.",
      directDownload: "⬇ Direct Download",
      downloadPage: "↗ Download Page",
      downloading: "Downloading",
      ready: "Ready",
    },
    settings: {
      title: "Settings",
      sound: "UI Sound Effects",
      soundDesc: "Synthesized Web Audio navigation clicks and launch chimes.",
      volume: "Sound Volume",
      volumeDesc: "Adjust interface sound volume with ← / →.",
      autoScan: "Auto-Scan Installed Games on Startup",
      compat: "Windows Compatibility Layer (macOS)",
      motion: "Reduce Motion",
      motionDesc: "Simplifies background zoom and transition animations.",
      rescan: "Scan Installed Games Now",
      rescanDesc: "Re-scans Steam, Epic Games, apps, and emulators.",
      fullscreen: "Toggle Fullscreen Mode",
      fullscreenDesc: "Switch between console fullscreen and windowed mode.",
      reset: "Reset Library to Defaults",
      resetDesc: "Restores starter titles and clears hidden scan entries.",
      quit: "Quit Vortex Launcher",
      quitDesc: "Safely closes the application.",
      on: "On",
      off: "Off",
      scan: "Scan",
      toggle: "Toggle",
      resetBtn: "Reset",
      confirmAgain: "Press again to confirm",
      exit: "Quit",
      system: "System",
      platform: "Platform",
      mode: "Runtime Mode",
      desktopMode: "Tauri v2 Desktop",
      browserMode: "Browser Preview",
      inputDevice: "Input Device",
      gamepad: "Controller",
      notConnected: "Not connected",
      shortcuts: "Keyboard Shortcuts",
    },
    seedTaglines: {
      gtav: "Return to the criminal underworld of Los Santos and Blaine County.",
      fortnite: "Drop into Battle Royale, Zero Build, and Creative islands with your squad.",
      roblox: "Explore millions of immersive 3D experiences created by a global community.",
      cs2: "The legendary competitive tactical FPS powered by Source 2.",
      cyberpunk: "Forge your legend in the dark future of Night City.",
      rdr2: "An epic tale of survival with the Van der Linde gang in 1899 America.",
    },
  },
  fr: {
    tabs: { library: "Bibliothèque", media: "Médias", store: "Boutique", discover: "Explorer", settings: "Paramètres" },
    addGame: "Ajouter un jeu",
    play: "JOUER",
    running: "EN COURS",
    playtime: "Temps de jeu :",
    lastPlayed: "Dernière session :",
    neverPlayed: "Jamais joué",
    justNow: "À l'instant",
    minAgo: (n) => `Il y a ${n} min`,
    hourAgo: (n) => `Il y a ${n} h`,
    dayAgo: (n) => `Il y a ${n} j`,
    yesterday: "Hier",
    hoursMin: (h, m) => `${h} h ${m} min`,
    minsOnly: (m) => `${m} min`,
    padConnected: (t) => (t === "xbox" ? "Xbox Connectée" : "DualSense Connectée"),
    padIdle: "DualSense",
    guide: { launch: "Lancer", select: "Choisir", addGame: "Ajouter", switchTab: "Onglet" },
    favorite: "Favori",
    editGame: "Modifier le jeu",
    readyToLaunch: (p) => `Prêt pour un lancement instantané via ${p}.`,
    store: {
      title: "Boutique Hybride Steam & Epic Games",
      clientStatus: "Clients détectés :",
      installed: "Installé",
      notInstalled: "Absent",
      filters: { all: "Sélection", steam: "Steam", epic: "Epic Games", free: "Gratuits" },
      openInClient: "Installer / Ouvrir",
      openWebStore: "Ouvrir la boutique",
      inLibrary: "Dans la bibliothèque",
      free: "Gratuit",
      bestSeller: "Best-seller",
    },
    discover: {
      title: "Explorer • Open Source & Homebrew",
      subtitle: "Téléchargez des jeux gratuits indépendants directement dans votre bibliothèque",
      scanEmulators: "↻ Scanner les émulateurs",
      scanning: "Analyse...",
      addRom: "+ Ajouter une ROM",
      emulatorsHeading: "Émulateurs & ROMs Rétro",
      emptyEmulators:
        "RetroArch, Dolphin, PCSX2, PPSSPP et DuckStation sont détectés automatiquement. Ajoutez vos ROMs avec + Ajouter une ROM.",
      directDownload: "⬇ Téléchargement direct",
      downloadPage: "↗ Page de téléchargement",
      downloading: "Téléchargement",
      ready: "Prêt",
    },
    settings: {
      title: "Paramètres",
      sound: "Effets sonores de l'interface",
      soundDesc: "Sons synthétisés Web Audio lors de la navigation et du lancement.",
      volume: "Volume sonore",
      volumeDesc: "Réglez le volume avec ← / →.",
      autoScan: "Analyse automatique des jeux au démarrage",
      compat: "Couche de compatibilité Windows (macOS)",
      motion: "Réduire les animations",
      motionDesc: "Allège les effets de zoom et de transition.",
      rescan: "Scanner les jeux installés",
      rescanDesc: "Analyse Steam, Epic Games, applications et émulateurs.",
      fullscreen: "Basculer en plein écran",
      fullscreenDesc: "Passe du mode console plein écran au mode fenêtré.",
      reset: "Réinitialiser la bibliothèque",
      resetDesc: "Restaure les jeux d'exemple et efface les éléments masqués.",
      quit: "Quitter Vortex Launcher",
      quitDesc: "Ferme proprement l'application.",
      on: "Activé",
      off: "Désactivé",
      scan: "Scanner",
      toggle: "Basculer",
      resetBtn: "Réinitialiser",
      confirmAgain: "Appuyer à nouveau pour confirmer",
      exit: "Quitter",
      system: "Système",
      platform: "Plateforme",
      mode: "Mode d'exécution",
      desktopMode: "Tauri v2 Bureau",
      browserMode: "Aperçu Navigateur",
      inputDevice: "Périphérique",
      gamepad: "Manette",
      notConnected: "Non connectée",
      shortcuts: "Raccourcis clavier",
    },
    seedTaglines: {
      gtav: "Replongez dans le monde criminel de Los Santos et Blaine County.",
      fortnite: "Affrontez vos adversaires en Battle Royale, Zéro Construction et Créatif.",
      roblox: "Explorez des millions d'expériences 3D créées par la communauté.",
      cs2: "Le FPS tactique compétitif légendaire propulsé par Source 2.",
      cyberpunk: "Forgez votre légende dans le futur sombre de Night City.",
      rdr2: "L'épopée de survie de la bande de Van der Linde dans l'Amérique de 1899.",
    },
  },
  de: {
    tabs: { library: "Bibliothek", media: "Medien", store: "Shop", discover: "Entdecken", settings: "Einstellungen" },
    addGame: "Spiel hinzufügen",
    play: "SPIELEN",
    running: "LÄUFT",
    playtime: "Spielzeit:",
    lastPlayed: "Zuletzt gespielt:",
    neverPlayed: "Nie gespielt",
    justNow: "Gerade eben",
    minAgo: (n) => `Vor ${n} Min.`,
    hourAgo: (n) => `Vor ${n} Std.`,
    dayAgo: (n) => `Vor ${n} Tagen`,
    yesterday: "Gestern",
    hoursMin: (h, m) => `${h} Std. ${m} Min.`,
    minsOnly: (m) => `${m} Min.`,
    padConnected: (t) => (t === "xbox" ? "Xbox Verbunden" : "DualSense Verbunden"),
    padIdle: "DualSense",
    guide: { launch: "Starten", select: "Auswählen", addGame: "Hinzufügen", switchTab: "Tab" },
    favorite: "Favorit",
    editGame: "Spiel bearbeiten",
    readyToLaunch: (p) => `Bereit zum sofortigen Start über ${p}.`,
    store: {
      title: "Steam & Epic Games Hybrid-Shop",
      clientStatus: "Client-Status:",
      installed: "Installiert",
      notInstalled: "Nicht gefunden",
      filters: { all: "Alle Highlights", steam: "Steam", epic: "Epic Games", free: "Kostenlos" },
      openInClient: "Installieren / Im Shop öffnen",
      openWebStore: "Offiziellen Shop öffnen",
      inLibrary: "In Bibliothek",
      free: "Kostenlos",
      bestSeller: "Bestseller",
    },
    discover: {
      title: "Entdecken • Open Source & Homebrew",
      subtitle: "Lade kostenlose Indie- & Open-Source-Spiele direkt in deine Bibliothek",
      scanEmulators: "↻ Emulatoren scannen",
      scanning: "Scanne...",
      addRom: "+ ROM hinzufügen",
      emulatorsHeading: "Emulatoren & Retro-ROMs",
      emptyEmulators:
        "RetroArch, Dolphin, PCSX2, PPSSPP und DuckStation werden automatisch erkannt. Füge ROMs über + ROM hinzufügen hinzu.",
      directDownload: "⬇ Direkt-Download",
      downloadPage: "↗ Download-Seite",
      downloading: "Lädt herunter",
      ready: "Bereit",
    },
    settings: {
      title: "Einstellungen",
      sound: "UI-Soundeffekte",
      soundDesc: "Synthetisierte Web-Audio-Klicks und Startklänge.",
      volume: "Lautstärke",
      volumeDesc: "Mit ← / → anpassen.",
      autoScan: "Spiele beim Start automatisch scannen",
      compat: "Windows-Kompatibilitätsschicht (macOS)",
      motion: "Bewegung reduzieren",
      motionDesc: "Vereinfacht Hintergrund-Zoom und Übergänge.",
      rescan: "Installierte Spiele jetzt scannen",
      rescanDesc: "Durchsucht Steam, Epic Games, Apps und Emulatoren neu.",
      fullscreen: "Vollbildmodus umschalten",
      fullscreenDesc: "Wechselt zwischen Konsolen-Vollbild und Fenstermodus.",
      reset: "Bibliothek zurücksetzen",
      resetDesc: "Stellt Standardspiele wieder her.",
      quit: "Vortex Launcher beenden",
      quitDesc: "Beendet die Anwendung sicher.",
      on: "Ein",
      off: "Aus",
      scan: "Scannen",
      toggle: "Umschalten",
      resetBtn: "Zurücksetzen",
      confirmAgain: "Zur Bestätigung erneut drücken",
      exit: "Beenden",
      system: "System",
      platform: "Plattform",
      mode: "Laufzeitmodus",
      desktopMode: "Tauri v2 Desktop",
      browserMode: "Browser-Vorschau",
      inputDevice: "Eingabegerät",
      gamepad: "Controller",
      notConnected: "Nicht verbunden",
      shortcuts: "Tastenkürzel",
    },
    seedTaglines: {
      gtav: "Kehre zurück in die Unterwelt von Los Santos und Blaine County.",
      fortnite: "Kämpfe mit deinem Squad in Battle Royale, Null Bauen und Kreativ.",
      roblox: "Entdecke Millionen moderner 3D-Erlebnisse der globalen Community.",
      cs2: "Der legendäre taktische FPS mit der Source-2-Engine.",
      cyberpunk: "Schreibe deine eigene Legende in der düsteren Zukunft von Night City.",
      rdr2: "Überlebenskampf der Van-der-Linde-Bande im Amerika des Jahres 1899.",
    },
  },
  es: {
    tabs: { library: "Biblioteca", media: "Media", store: "Tienda", discover: "Explorar", settings: "Ajustes" },
    addGame: "Añadir juego",
    play: "JUGAR",
    running: "EN EJECUCIÓN",
    playtime: "Tiempo jugado:",
    lastPlayed: "Última vez:",
    neverPlayed: "Nunca jugado",
    justNow: "Ahora mismo",
    minAgo: (n) => `Hace ${n} min`,
    hourAgo: (n) => `Hace ${n} h`,
    dayAgo: (n) => `Hace ${n} días`,
    yesterday: "Ayer",
    hoursMin: (h, m) => `${h} h ${m} min`,
    minsOnly: (m) => `${m} min`,
    padConnected: (t) => (t === "xbox" ? "Xbox Conectado" : "DualSense Conectado"),
    padIdle: "DualSense",
    guide: { launch: "Iniciar", select: "Elegir", addGame: "Añadir", switchTab: "Pestaña" },
    favorite: "Favorito",
    editGame: "Editar juego",
    readyToLaunch: (p) => `Listo para inicio instantáneo vía ${p}.`,
    store: {
      title: "Tienda Híbrida Steam & Epic Games",
      clientStatus: "Clientes:",
      installed: "Instalado",
      notInstalled: "No encontrado",
      filters: { all: "Destacados", steam: "Steam", epic: "Epic Games", free: "Gratis" },
      openInClient: "Instalar / Abrir tienda",
      openWebStore: "Abrir tienda oficial",
      inLibrary: "En biblioteca",
      free: "Gratis",
      bestSeller: "Más vendido",
    },
    discover: {
      title: "Explorar • Código Abierto & Homebrew",
      subtitle: "Descarga juegos gratuitos independientes directamente a tu biblioteca",
      scanEmulators: "↻ Escanear emuladores",
      scanning: "Escaneando...",
      addRom: "+ Añadir ROM",
      emulatorsHeading: "Emuladores & ROMs Retro",
      emptyEmulators:
        "RetroArch, Dolphin, PCSX2, PPSSPP y DuckStation se detectan automáticamente. Añade ROMs con + Añadir ROM.",
      directDownload: "⬇ Descarga directa",
      downloadPage: "↗ Página de descarga",
      downloading: "Descargando",
      ready: "Listo",
    },
    settings: {
      title: "Ajustes",
      sound: "Efectos de sonido UI",
      soundDesc: "Sonidos sintetizados Web Audio al navegar y lanzar juegos.",
      volume: "Volumen",
      volumeDesc: "Ajusta con ← / →.",
      autoScan: "Escanear juegos automáticamente al iniciar",
      compat: "Capa de compatibilidad Windows (macOS)",
      motion: "Reducir animaciones",
      motionDesc: "Simplifica las animaciones de fondo.",
      rescan: "Escanear juegos ahora",
      rescanDesc: "Busca en Steam, Epic Games, apps y emuladores.",
      fullscreen: "Cambiar pantalla completa",
      fullscreenDesc: "Alterna entre pantalla completa y ventana.",
      reset: "Restablecer biblioteca",
      resetDesc: "Restaura los juegos iniciales.",
      quit: "Salir de Vortex Launcher",
      quitDesc: "Cierra la aplicación de forma segura.",
      on: "Activado",
      off: "Desactivado",
      scan: "Escanear",
      toggle: "Cambiar",
      resetBtn: "Restablecer",
      confirmAgain: "Pulsa de nuevo para confirmar",
      exit: "Salir",
      system: "Sistema",
      platform: "Plataforma",
      mode: "Modo",
      desktopMode: "Tauri v2 Escritorio",
      browserMode: "Vista Web",
      inputDevice: "Dispositivo",
      gamepad: "Mando",
      notConnected: "Desconectado",
      shortcuts: "Atajos de teclado",
    },
    seedTaglines: {
      gtav: "Regresa al mundo criminal de Los Santos y Blaine County.",
      fortnite: "Combate con tu escuadrón en Battle Royale, Cero Construcción y Creativo.",
      roblox: "Explora millones de experiencias 3D creadas por la comunidad.",
      cs2: "El legendario FPS táctico competitivo impulsado por Source 2.",
      cyberpunk: "Forja tu leyenda en el futuro oscuro de Night City.",
      rdr2: "Historia de supervivencia de la banda de Van der Linde en 1899.",
    },
  },
};

interface I18nCtx {
  lang: Lang;
  setLang(l: Lang): void;
  t: Dict;
  timeZone: string;
}

const Ctx = createContext<I18nCtx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detectSystemLang);
  const timeZone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    [],
  );

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LS_LANG_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo<I18nCtx>(
    () => ({ lang, setLang, t: DICTS[lang] ?? DICTS.en, timeZone }),
    [lang, setLang, timeZone],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error("I18nProvider eksik");
  return c;
}

export function formatTimeAgoI18n(ts: number | undefined, t: Dict, lang: Lang): string {
  if (!ts) return t.neverPlayed;
  const s = Math.max(0, (Date.now() - ts) / 1000);
  if (s < 60) return t.justNow;
  if (s < 3600) return t.minAgo(Math.floor(s / 60));
  if (s < 86400) return t.hourAgo(Math.floor(s / 3600));
  const days = Math.floor(s / 86400);
  if (days === 1) return t.yesterday;
  if (days < 30) return t.dayAgo(days);
  return new Intl.DateTimeFormat(lang).format(new Date(ts));
}

export function formatPlaytimeI18n(sec: number | undefined, t: Dict): string {
  if (!sec || sec < 60) return t.minsOnly(0);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? t.hoursMin(h, m) : t.minsOnly(m);
}
