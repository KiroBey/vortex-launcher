import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Upload,
  User,
} from "lucide-react";
import { useRef, useState } from "react";
import { useI18n } from "../i18n";
import { useInputLayer } from "../input/InputContext";
import * as backend from "../lib/backend";
import type { PublicProfile } from "../lib/backend";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import { useAuth } from "../state/AuthContext";
import { AVATAR_GRADIENTS, AVATAR_PRESETS, ProfileAvatar } from "./Avatar";

const LABELS = {
  tr: {
    heading: "Kim Oynuyor?",
    sub: "Vortex konsol profilini seç ya da saniyeler içinde yeni bir hesap oluştur.",
    newAccount: "Yeni Hesap Aç",
    step1: "1. Hesap & Güvenlik",
    step2: "2. Avatar & Stil",
    createTitle: "Vortex Profilini Oluştur",
    createSub1: "Konsol hesabın yerel olarak Argon2id ile güvence altına alınır.",
    createSub2: "Profil kartında görünecek PS5 tarzı avatarını veya fotoğrafını seç.",
    username: "Kullanıcı Adı",
    usernamePh: "Örn: VortexPro",
    password: "Şifre",
    passwordPh: "Güçlü bir şifre belirle",
    pin: "4 Haneli Konsol PIN (İsteğe Bağlı)",
    pinHelp: "Hızlı konsol girişi için 4 rakam belirleyebilir veya boş bırakabilirsin.",
    nextStep: "Avatar Seçimine Geç",
    avatarTitle: "PS5 Vektör Avatarları",
    colorTitle: "Renk Teması",
    uploadPhoto: "Bilgisayardan Fotoğraf Yükle (.png / .jpg)",
    backToVector: "Vektör avatarlara dön",
    createBtn: "Profili Oluştur ve Başla",
    enterPin: "4 Haneli Konsol PIN'ini Gir",
    enterPass: "Hesap Şifreni Gir",
    usePass: "Şifre ile giriş yap",
    usePin: "PIN ile giriş yap",
    signIn: "Giriş Yap",
    suspended: "Askıya Alındı",
    back: "Geri",
    offline: "Merkezi sunucu (localhost:4000) çevrimdışı. Başlatıp yenileyin.",
    refresh: "Yenile",
    strength: ["Çok Zayıf", "Zayıf", "Orta", "Güçlü", "Çok Güçlü"],
    cardPreview: "KİM OYNUYOR? KART ÖNİZLEMESİ",
  },
  en: {
    heading: "Who's Playing?",
    sub: "Select your Vortex console profile or create a new account in seconds.",
    newAccount: "Create Account",
    step1: "1. Account & Security",
    step2: "2. Avatar & Style",
    createTitle: "Create Your Vortex Profile",
    createSub1: "Your console credentials are protected locally with Argon2id.",
    createSub2: "Pick a PS5-style vector avatar or upload your own photo.",
    username: "Username",
    usernamePh: "e.g. VortexPro",
    password: "Password",
    passwordPh: "Choose a strong password",
    pin: "4-Digit Console PIN (Optional)",
    pinHelp: "Set 4 digits for instant console unlock, or leave blank.",
    nextStep: "Continue to Avatar",
    avatarTitle: "PS5 Vector Avatars",
    colorTitle: "Color Theme",
    uploadPhoto: "Upload Photo from PC (.png / .jpg)",
    backToVector: "Switch back to vector avatars",
    createBtn: "Create Profile & Start",
    enterPin: "Enter 4-Digit Console PIN",
    enterPass: "Enter Account Password",
    usePass: "Sign in with password",
    usePin: "Sign in with PIN",
    signIn: "Sign In",
    suspended: "Suspended",
    back: "Back",
    offline: "Central backend (localhost:4000) is offline.",
    refresh: "Refresh",
    strength: ["Too Short", "Weak", "Fair", "Strong", "Very Strong"],
    cardPreview: "PROFILE CARD PREVIEW",
  },
  fr: {
    heading: "Qui joue ?",
    sub: "Sélectionnez votre profil Vortex ou créez un nouveau compte en quelques secondes.",
    newAccount: "Nouveau compte",
    step1: "1. Compte & Sécurité",
    step2: "2. Avatar & Style",
    createTitle: "Créer votre profil Vortex",
    createSub1: "Vos identifiants sont protégés localement par Argon2id.",
    createSub2: "Choisissez un avatar style PS5 ou importez votre photo.",
    username: "Nom d'utilisateur",
    usernamePh: "ex. VortexPro",
    password: "Mot de passe",
    passwordPh: "Choisissez un mot de passe solide",
    pin: "PIN Console à 4 chiffres (Optionnel)",
    pinHelp: "Définissez 4 chiffres pour un déverrouillage rapide ou laissez vide.",
    nextStep: "Choisir l'avatar",
    avatarTitle: "Avatars Vectoriels PS5",
    colorTitle: "Thème de couleur",
    uploadPhoto: "Importer une photo (.png / .jpg)",
    backToVector: "Revenir aux avatars vectoriels",
    createBtn: "Créer le profil et démarrer",
    enterPin: "Entrez le code PIN à 4 chiffres",
    enterPass: "Entrez votre mot de passe",
    usePass: "Se connecter par mot de passe",
    usePin: "Se connecter par PIN",
    signIn: "Se connecter",
    suspended: "Suspendu",
    back: "Retour",
    offline: "Serveur central (localhost:4000) hors ligne.",
    refresh: "Actualiser",
    strength: ["Trop court", "Faible", "Moyen", "Fort", "Très fort"],
    cardPreview: "APERÇU DE LA CARTE PROFIL",
  },
  de: {
    heading: "Wer spielt?",
    sub: "Wähle dein Vortex-Konsolenprofil oder erstelle in Sekunden ein neues Konto.",
    newAccount: "Neues Konto",
    step1: "1. Konto & Sicherheit",
    step2: "2. Avatar & Stil",
    createTitle: "Vortex-Profil erstellen",
    createSub1: "Deine Zugangsdaten werden lokal mit Argon2id gesichert.",
    createSub2: "Wähle einen PS5-Avatar oder lade dein eigenes Foto hoch.",
    username: "Benutzername",
    usernamePh: "z.B. VortexPro",
    password: "Passwort",
    passwordPh: "Starkes Passwort wählen",
    pin: "4-stellige Konsolen-PIN (Optional)",
    pinHelp: "Für schnellen Konsolen-Login 4 Ziffern festlegen oder leer lassen.",
    nextStep: "Weiter zum Avatar",
    avatarTitle: "PS5-Vektor-Avatare",
    colorTitle: "Farbschema",
    uploadPhoto: "Foto vom PC hochladen (.png / .jpg)",
    backToVector: "Zurück zu Vektor-Avataren",
    createBtn: "Profil erstellen & starten",
    enterPin: "4-stellige Konsolen-PIN eingeben",
    enterPass: "Kontopasswort eingeben",
    usePass: "Mit Passwort anmelden",
    usePin: "Mit PIN anmelden",
    signIn: "Anmelden",
    suspended: "Gesperrt",
    back: "Zurück",
    offline: "Zentraler Server (localhost:4000) ist offline.",
    refresh: "Aktualisieren",
    strength: ["Zu kurz", "Schwach", "Okay", "Stark", "Sehr stark"],
    cardPreview: "PROFILKARTEN-VORSCHAU",
  },
  es: {
    heading: "¿Quién juega?",
    sub: "Elige tu perfil de consola Vortex o crea una cuenta nueva en segundos.",
    newAccount: "Crear cuenta",
    step1: "1. Cuenta y Seguridad",
    step2: "2. Avatar y Estilo",
    createTitle: "Crea tu perfil Vortex",
    createSub1: "Tus credenciales se protegen localmente con Argon2id.",
    createSub2: "Elige un avatar estilo PS5 o sube tu propia foto.",
    username: "Usuario",
    usernamePh: "ej. VortexPro",
    password: "Contraseña",
    passwordPh: "Elige una contraseña segura",
    pin: "PIN de consola de 4 dígitos (Opcional)",
    pinHelp: "Define 4 dígitos para inicio rápido o déjalo vacío.",
    nextStep: "Elegir avatar",
    avatarTitle: "Avatares Vectoriales PS5",
    colorTitle: "Tema de color",
    uploadPhoto: "Subir foto desde tu PC (.png / .jpg)",
    backToVector: "Volver a avatares vectoriales",
    createBtn: "Crear perfil y empezar",
    enterPin: "Introduce el PIN de 4 dígitos",
    enterPass: "Introduce tu contraseña",
    usePass: "Iniciar con contraseña",
    usePin: "Iniciar con PIN",
    signIn: "Iniciar sesión",
    suspended: "Suspendido",
    back: "Atrás",
    offline: "Servidor central (localhost:4000) desconectado.",
    refresh: "Actualizar",
    strength: ["Muy corta", "Débil", "Media", "Fuerte", "Muy fuerte"],
    cardPreview: "VISTA PREVIA DEL PERFIL",
  },
};

function calcStrength(pw: string): number {
  if (pw.length < 4) return 0;
  let score = 1;
  if (pw.length >= 6) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(4, score);
}

const STRENGTH_COLORS = ["bg-red-500", "bg-orange-400", "bg-yellow-400", "bg-sky-400", "bg-emerald-400"];

export function WhoIsPlaying() {
  const { profiles, backendOnline, login, register, user, closeLoginScreen, refreshProfiles } = useAuth();
  const { toast } = useApp();
  const { lang } = useI18n();
  const L = LABELS[lang] ?? LABELS.en;

  const [mode, setMode] = useState<"select" | "auth" | "create">("select");
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [selectedProfile, setSelectedProfile] = useState<PublicProfile | null>(null);
  const [authMethod, setAuthMethod] = useState<"pin" | "password">("password");
  const [pinInput, setPinInput] = useState("");
  const [passInput, setPassInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Yeni Hesap Sihirbazı alanları
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [presetId, setPresetId] = useState(AVATAR_PRESETS[0].id);
  const [gradIdx, setGradIdx] = useState(0);
  const [customAvatarUrl, setCustomAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useInputLayer(
    (a) => {
      if (a === "back") {
        if (mode === "create" && wizardStep === 2) {
          setWizardStep(1);
          sfx.back();
          return true;
        }
        if (mode !== "select") {
          setMode("select");
          setError(null);
          sfx.back();
          return true;
        }
        if (user) {
          closeLoginScreen();
          sfx.back();
          return true;
        }
      }
      return true;
    },
    { modal: true, priority: 200 },
  );

  const openProfileAuth = (p: PublicProfile) => {
    if (p.status === "suspended") {
      sfx.error();
      toast("Bu hesap yönetici tarafından askıya alınmıştır.", "error");
      return;
    }
    sfx.confirm();
    setSelectedProfile(p);
    setAuthMethod(p.hasPin ? "pin" : "password");
    setPinInput("");
    setPassInput("");
    setError(null);
    setMode("auth");
  };

  const submitLogin = async (overridePin?: string) => {
    if (!selectedProfile || busy) return;
    setBusy(true);
    setError(null);
    try {
      const payload =
        authMethod === "pin"
          ? { userId: selectedProfile.id, pin: overridePin ?? pinInput }
          : { userId: selectedProfile.id, password: passInput };
      await login(payload);
      sfx.launch();
      toast(`Hoş geldin, ${selectedProfile.username}!`, "success");
    } catch (e) {
      sfx.error();
      setPinInput("");
      setError(String(e).replace(/^Error:\s*/, ""));
    } finally {
      setBusy(false);
    }
  };

  const handlePinDigit = (d: string) => {
    if (pinInput.length >= 4) return;
    sfx.move();
    const next = pinInput + d;
    setPinInput(next);
    if (next.length === 4) {
      void submitLogin(next);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Yalnızca .png, .jpg veya .webp görseller yüklenebilir.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const { url } = await backend.uploadAvatar(dataUrl);
      setCustomAvatarUrl(url);
      sfx.confirm();
    } catch (e) {
      setError(String(e).replace(/^Error:\s*/, ""));
    } finally {
      setUploading(false);
    }
  };

  const goToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newUsername.trim().length < 2) {
      setError("Kullanıcı adı en az 2 karakter olmalıdır.");
      sfx.error();
      return;
    }
    if (newPassword.length < 4) {
      setError("Şifre en az 4 karakter olmalıdır.");
      sfx.error();
      return;
    }
    if (newPin && newPin.length !== 4) {
      setError("Konsol PIN kilidi 4 rakamdan oluşmalı veya boş bırakılmalıdır.");
      sfx.error();
      return;
    }
    sfx.confirm();
    setWizardStep(2);
  };

  const submitRegister = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const [c1, c2] = AVATAR_GRADIENTS[gradIdx];
      await register({
        username: newUsername.trim(),
        password: newPassword,
        pin: newPin.trim() || undefined,
        avatarType: customAvatarUrl ? "custom" : "preset",
        avatarValue: customAvatarUrl || `${presetId}:${c1},${c2}`,
      });
      sfx.launch();
      toast(`Hoş geldin, ${newUsername.trim()}! Profilin oluşturuldu.`, "success");
    } catch (err) {
      sfx.error();
      setError(String(err).replace(/^Error:\s*/, ""));
      setWizardStep(1);
    } finally {
      setBusy(false);
    }
  };

  const [gc1, gc2] = AVATAR_GRADIENTS[gradIdx];
  const previewValue = customAvatarUrl || `${presetId}:${gc1},${gc2}`;
  const strength = calcStrength(newPassword);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#060913]/96 px-8 text-white backdrop-blur-2xl"
    >
      {/* PS5 sinematik aurora parlaması */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55vw 55vw at 22% 18%, rgba(56,189,248,0.18), transparent 62%), radial-gradient(50vw 50vw at 78% 82%, rgba(168,85,247,0.18), transparent 64%)",
        }}
      />

      {/* Üst Vortex marka */}
      <div className="absolute left-12 top-8 z-20 flex items-center gap-3">
        <svg width="28" height="24" viewBox="0 0 32 28" fill="none">
          <defs>
            <linearGradient id="vwg" x1="2" y1="2" x2="30" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#6366f1" />
              <stop offset="100%" stopColor="#a855f7" />
            </linearGradient>
          </defs>
          <path d="M3 4L15.2 25.5C15.55 26.12 16.45 26.12 16.8 25.5L29 4H23.2L16 17.2L8.8 4H3Z" fill="url(#vwg)" />
          <path d="M12.2 4L16 11.2L19.8 4H12.2Z" fill="#7dd3fc" fillOpacity="0.9" />
        </svg>
        <span className="text-lg font-extrabold tracking-[0.2em]">VORTEX</span>
      </div>

      {user && mode === "select" && (
        <button
          onClick={closeLoginScreen}
          className="absolute right-12 top-8 z-20 cursor-pointer rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-semibold text-white/80 hover:bg-white/15"
        >
          ← {L.back} ({user.username})
        </button>
      )}

      <AnimatePresence mode="wait">
        {mode === "select" && (
          <motion.div
            key="select"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="relative z-10 flex w-full max-w-5xl flex-col items-center text-center"
          >
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-400/10 px-4 py-1 text-xs font-bold tracking-wider text-sky-300 uppercase">
              <ShieldCheck className="h-3.5 w-3.5" /> Vortex Console OS
            </div>
            <h1 className="text-5xl font-black tracking-tight">{L.heading}</h1>
            <p className="mt-2 text-base text-white/60">{L.sub}</p>

            {!backendOnline && (
              <div className="mt-4 flex items-center gap-3 rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
                <span>{L.offline}</span>
                <button
                  onClick={() => void refreshProfiles()}
                  className="cursor-pointer rounded bg-amber-400/20 px-2.5 py-1 font-bold hover:bg-amber-400/30"
                >
                  {L.refresh}
                </button>
              </div>
            )}

            {/* Yatay Profil Kartları + Yeni Hesap Aç */}
            <div className="no-scrollbar mt-12 flex max-w-full items-center gap-6 overflow-x-auto px-4 py-4">
              {profiles.map((p) => (
                <motion.button
                  key={p.id}
                  whileHover={{ scale: 1.06, y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => openProfileAuth(p)}
                  className={`group relative flex h-64 w-52 flex-shrink-0 cursor-pointer flex-col items-center justify-center rounded-3xl border bg-white/[0.045] p-6 backdrop-blur-xl transition-all ${
                    p.status === "suspended"
                      ? "border-red-500/40 opacity-55"
                      : "border-white/15 hover:border-white hover:shadow-[0_0_40px_rgba(103,232,249,0.35)]"
                  }`}
                >
                  <ProfileAvatar
                    avatarType={p.avatarType}
                    avatarValue={p.avatarValue}
                    username={p.username}
                    className="h-24 w-24 shadow-2xl"
                  />
                  <div className="mt-5 text-lg font-extrabold text-white">{p.username}</div>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                    {p.hasPin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80">
                        <Lock className="h-2.5 w-2.5" /> PIN
                      </span>
                    )}
                    {p.linkedProviders.includes("steam") && (
                      <span className="rounded-full bg-sky-500/25 px-2 py-0.5 text-[10px] font-bold text-sky-300">
                        STEAM
                      </span>
                    )}
                    {p.linkedProviders.includes("epic") && (
                      <span className="rounded-full bg-purple-500/25 px-2 py-0.5 text-[10px] font-bold text-purple-300">
                        EPIC
                      </span>
                    )}
                    {p.status === "suspended" && (
                      <span className="rounded-full bg-red-500/30 px-2 py-0.5 text-[10px] font-bold text-red-200">
                        {L.suspended}
                      </span>
                    )}
                  </div>
                </motion.button>
              ))}

              {/* + Yeni Hesap Aç Kartı */}
              <motion.button
                whileHover={{ scale: 1.06, y: -4 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  sfx.open();
                  setError(null);
                  setWizardStep(1);
                  setMode("create");
                }}
                className="flex h-64 w-56 flex-shrink-0 cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-cyan-300/35 bg-gradient-to-b from-cyan-400/[0.08] to-white/[0.02] p-6 text-white/85 backdrop-blur-xl transition-all hover:border-white hover:shadow-[0_0_45px_rgba(56,189,248,0.3)]"
              >
                <div className="grid h-20 w-20 place-items-center rounded-full bg-white/12 ring-1 ring-white/25">
                  <Plus className="h-9 w-9 text-cyan-300" />
                </div>
                <span className="text-base font-extrabold">{L.newAccount}</span>
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* MEVCUT PROFİLE GİRİŞ (PIN / PAROLA) */}
        {mode === "auth" && selectedProfile && (
          <motion.div
            key="auth"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="glass relative z-10 flex w-full max-w-md flex-col items-center rounded-3xl p-8 shadow-2xl"
          >
            <button
              onClick={() => {
                setMode("select");
                sfx.back();
              }}
              className="absolute left-6 top-6 cursor-pointer rounded-full bg-white/10 p-2 text-white/70 hover:bg-white/20 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <ProfileAvatar
              avatarType={selectedProfile.avatarType}
              avatarValue={selectedProfile.avatarValue}
              username={selectedProfile.username}
              className="h-24 w-24"
            />
            <h2 className="mt-4 text-2xl font-black">{selectedProfile.username}</h2>
            <p className="mt-1 text-xs text-white/60">
              {authMethod === "pin" ? L.enterPin : L.enterPass}
            </p>

            {error && (
              <div className="mt-4 w-full rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-center text-xs font-semibold text-red-200">
                {error}
              </div>
            )}

            {authMethod === "pin" ? (
              <div className="mt-6 flex w-full flex-col items-center">
                <div className="mb-6 flex gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`grid h-12 w-12 place-items-center rounded-2xl border text-2xl font-black ${
                        pinInput[i]
                          ? "border-cyan-300 bg-cyan-400/20 text-white"
                          : "border-white/20 bg-white/5 text-white/25"
                      }`}
                    >
                      {pinInput[i] ? "•" : ""}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (k === "C") setPinInput("");
                        else if (k === "⌫") setPinInput((p) => p.slice(0, -1));
                        else handlePinDigit(k);
                      }}
                      className="h-12 w-20 cursor-pointer rounded-xl border border-white/12 bg-white/5 text-lg font-bold hover:bg-white/15"
                    >
                      {k}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setAuthMethod("password")}
                  className="mt-5 cursor-pointer text-xs font-semibold text-sky-300 hover:underline"
                >
                  {L.usePass}
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void submitLogin();
                }}
                className="mt-6 flex w-full flex-col gap-4"
              >
                <input
                  type="password"
                  autoFocus
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="••••••••"
                  className="input text-center text-base"
                />
                <button
                  type="submit"
                  disabled={busy || !passInput}
                  className="cursor-pointer rounded-full bg-white py-3 text-sm font-black text-black shadow-lg shadow-white/20 hover:bg-white/90 disabled:opacity-50"
                >
                  {busy ? "..." : L.signIn}
                </button>
                {selectedProfile.hasPin && (
                  <button
                    type="button"
                    onClick={() => setAuthMethod("pin")}
                    className="cursor-pointer text-xs font-semibold text-sky-300 hover:underline"
                  >
                    {L.usePin}
                  </button>
                )}
              </form>
            )}
          </motion.div>
        )}

        {/* YENİ PS5 2 ADIMLI HESAP OLUŞTURMA SİHİRBAZI */}
        {mode === "create" && (
          <motion.div
            key="create"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="glass relative z-10 w-full max-w-4xl overflow-hidden rounded-3xl shadow-2xl"
          >
            {/* Üst Adım Çubuğu */}
            <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.025] px-8 py-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (wizardStep === 2) {
                      setWizardStep(1);
                      sfx.back();
                    } else {
                      setMode("select");
                      sfx.back();
                    }
                  }}
                  className="cursor-pointer rounded-full bg-white/10 p-2 text-white/75 transition hover:bg-white/20 hover:text-white"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div>
                  <h2 className="text-xl font-black tracking-tight">{L.createTitle}</h2>
                  <p className="text-xs text-white/55">
                    {wizardStep === 1 ? L.createSub1 : L.createSub2}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setWizardStep(1)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 transition ${
                    wizardStep === 1
                      ? "bg-white text-[#070b14]"
                      : "bg-emerald-500/20 text-emerald-300"
                  }`}
                >
                  {wizardStep === 2 && <Check className="h-3.5 w-3.5" />}
                  {L.step1}
                </button>
                <div className="h-[1px] w-5 bg-white/20" />
                <span
                  className={`rounded-full px-3.5 py-1.5 transition ${
                    wizardStep === 2
                      ? "bg-white text-[#070b14]"
                      : "bg-white/8 text-white/45"
                  }`}
                >
                  {L.step2}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-[270px_1fr] gap-8 p-8">
              {/* Sol Canlı PS5 Profil Kartı Önizlemesi */}
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-transparent p-6 text-center">
                <span className="mb-4 text-[10px] font-bold tracking-[0.18em] text-cyan-300/80 uppercase">
                  {L.cardPreview}
                </span>
                <div className="ps5-focus-ring flex w-48 flex-col items-center rounded-3xl border border-white/20 bg-[#0b1224]/90 px-5 py-6">
                  <ProfileAvatar
                    avatarType={customAvatarUrl ? "custom" : "preset"}
                    avatarValue={previewValue}
                    username={newUsername || "Vortex"}
                    className="h-24 w-24 shadow-2xl"
                  />
                  <div className="mt-4 max-w-full truncate text-lg font-black text-white">
                    {newUsername.trim() || "Oyuncu"}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    {newPin.length === 4 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-cyan-400/20 px-2.5 py-0.5 text-[10px] font-bold text-cyan-200">
                        <Lock className="h-2.5 w-2.5" /> PIN Korumalı
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        <Sparkles className="h-2.5 w-2.5" /> Vortex Üyesi
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Sağ Adım İçeriği */}
              <AnimatePresence mode="wait">
                {wizardStep === 1 ? (
                  <motion.form
                    key="step1"
                    onSubmit={goToStep2}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col justify-between gap-5"
                  >
                    <div className="flex flex-col gap-4">
                      {error && (
                        <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-200">
                          {error}
                        </div>
                      )}

                      {/* Kullanıcı Adı */}
                      <label className="flex flex-col gap-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-white/80">
                          <User className="h-3.5 w-3.5 text-sky-300" /> {L.username}
                        </span>
                        <input
                          required
                          autoFocus
                          maxLength={24}
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                          placeholder={L.usernamePh}
                          className="input py-3 text-base"
                        />
                      </label>

                      {/* Şifre + Güç Göstergesi */}
                      <label className="flex flex-col gap-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-white/80">
                          <Lock className="h-3.5 w-3.5 text-sky-300" /> {L.password}
                        </span>
                        <div className="relative">
                          <input
                            required
                            type={showPass ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder={L.passwordPh}
                            className="input py-3 pr-11 text-base"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-white/50 hover:text-white"
                          >
                            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {newPassword.length > 0 && (
                          <div className="mt-1 flex items-center gap-3">
                            <div className="flex flex-1 gap-1.5">
                              {[1, 2, 3, 4].map((lvl) => (
                                <div
                                  key={lvl}
                                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                                    strength >= lvl ? STRENGTH_COLORS[strength] : "bg-white/10"
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-bold text-white/75">
                              {L.strength[strength]}
                            </span>
                          </div>
                        )}
                      </label>

                      {/* 4 Haneli Görsel Konsol PIN */}
                      <div className="flex flex-col gap-1.5">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-white/80">
                          <KeyRound className="h-3.5 w-3.5 text-sky-300" /> {L.pin}
                        </span>
                        <div className="flex items-center gap-4">
                          <input
                            maxLength={4}
                            inputMode="numeric"
                            value={newPin}
                            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                            placeholder="••••"
                            className="input w-40 py-2.5 text-center text-lg font-black tracking-[0.55em]"
                          />
                          <span className="text-xs text-white/50">{L.pinHelp}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        className="flex cursor-pointer items-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-black text-black shadow-[0_0_28px_rgba(103,232,249,0.35)] transition hover:scale-[1.03]"
                      >
                        <span>{L.nextStep}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col justify-between gap-5"
                  >
                    <div className="flex flex-col gap-4">
                      {error && (
                        <div className="rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2 text-xs font-semibold text-red-200">
                          {error}
                        </div>
                      )}

                      {/* 12 Hazır PS5 Avatarı */}
                      <div>
                        <div className="mb-2 text-xs font-bold text-white/75">{L.avatarTitle}</div>
                        <div className="grid grid-cols-6 gap-2.5">
                          {AVATAR_PRESETS.map((av) => {
                            const active = !customAvatarUrl && presetId === av.id;
                            return (
                              <button
                                type="button"
                                key={av.id}
                                title={av.label}
                                onClick={() => {
                                  setCustomAvatarUrl(null);
                                  setPresetId(av.id);
                                  sfx.move();
                                }}
                                className={`flex cursor-pointer flex-col items-center rounded-2xl p-2 transition ${
                                  active
                                    ? "scale-105 bg-white/15 ring-2 ring-cyan-300 shadow-[0_0_18px_rgba(103,232,249,0.4)]"
                                    : "bg-white/[0.03] hover:bg-white/10"
                                }`}
                              >
                                <ProfileAvatar
                                  avatarType="preset"
                                  avatarValue={`${av.id}:${gc1},${gc2}`}
                                  className="h-12 w-12"
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Renk Teması + Özel Fotoğraf Yükleme */}
                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
                        <div>
                          <div className="mb-2 text-[11px] font-bold text-white/65">{L.colorTitle}</div>
                          <div className="flex items-center gap-2">
                            {AVATAR_GRADIENTS.map(([a, b], i) => (
                              <button
                                type="button"
                                key={a + b}
                                onClick={() => {
                                  setCustomAvatarUrl(null);
                                  setGradIdx(i);
                                  sfx.move();
                                }}
                                className={`h-7 w-7 cursor-pointer rounded-full transition ${
                                  gradIdx === i && !customAvatarUrl
                                    ? "scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#0b1020]"
                                    : "opacity-75 hover:opacity-100"
                                }`}
                                style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}
                              />
                            ))}
                          </div>
                        </div>

                        <div>
                          <input
                            ref={fileRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handlePhotoUpload(f);
                            }}
                          />
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() => fileRef.current?.click()}
                            className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold hover:bg-white/20"
                          >
                            <Upload className="h-3.5 w-3.5 text-cyan-300" />
                            {uploading ? "..." : L.uploadPhoto}
                          </button>
                          {customAvatarUrl && (
                            <button
                              type="button"
                              onClick={() => setCustomAvatarUrl(null)}
                              className="mt-1 block cursor-pointer text-[11px] text-sky-300 hover:underline"
                            >
                              {L.backToVector}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWizardStep(1);
                          sfx.back();
                        }}
                        className="cursor-pointer rounded-full bg-white/10 px-6 py-3 text-xs font-bold text-white/80 hover:bg-white/20"
                      >
                        ← {L.back}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void submitRegister()}
                        className="flex cursor-pointer items-center gap-2 rounded-full bg-white px-9 py-3.5 text-sm font-black text-black shadow-[0_0_32px_rgba(103,232,249,0.45)] transition hover:scale-[1.03] disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" />
                        <span>{busy ? "..." : L.createBtn}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
