import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ExternalLink, HelpCircle, ShieldCheck, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import * as backend from "../lib/backend";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import { useAuth } from "../state/AuthContext";

export function LinkAccountModal({
  provider,
  onClose,
}: {
  provider: "steam" | "epic";
  onClose: () => void;
}) {
  const { token, user, refreshMe, setUserDirect } = useAuth();
  const { toast } = useApp();

  const [steamInput, setSteamInput] = useState("");
  const [epicName, setEpicName] = useState(user?.username || "");
  const [showHelp, setShowHelp] = useState(false);
  const [waitingOAuth, setWaitingOAuth] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useInputLayer(
    (a) => {
      if (a === "back") {
        sfx.back();
        onClose();
        return true;
      }
      return true;
    },
    { modal: true, priority: 120 },
  );

  useEffect(() => {
    if (!waitingOAuth) return;
    const t = setInterval(() => {
      void refreshMe().then((fresh) => {
        if (fresh?.linkedAccounts.some((a) => a.provider === provider && a.status === "active")) {
          setWaitingOAuth(false);
          sfx.launch();
          toast(
            `${provider === "steam" ? "Steam" : "Epic Games"} hesabın bağlandı ve oyun kütüphanen eklendi!`,
            "success",
          );
          onClose();
        }
      });
    }, 2000);
    return () => clearInterval(t);
  }, [waitingOAuth, provider, refreshMe, toast, onClose]);

  const startOfficialOAuth = async () => {
    if (!token) return;
    const url =
      provider === "steam" ? backend.steamOAuthStartUrl(token) : backend.epicOAuthStartUrl(token);
    sfx.confirm();
    setError(null);
    if (backend.isLocalToken(token)) {
      // Yerel konsol modunda resmi mağaza sayfasını aç ve profil linki / görünen ad ile tek tıkla bağlanmayı göster
      setShowHelp(true);
      if (api.isTauri()) {
        await api.openUrl(url).catch((e) => setError(String(e)));
      } else {
        window.open(url, "_blank", "noopener,noreferrer");
      }
      toast(
        provider === "steam"
          ? "Steam açıldı. Giriş yaptıktan sonra profil linkini aşağıya yapıştırıp bağlayabilirsin."
          : "Epic Games açıldı. Görünen adını aşağıya yazıp tek tıkla bağlayabilirsin.",
        "info",
      );
      return;
    }
    setWaitingOAuth(true);
    if (api.isTauri()) {
      await api.openUrl(url).catch((e) => setError(String(e)));
    } else {
      window.open(url, "vortex-oauth", "width=560,height=720");
    }
  };

  const handleQuickLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || busy) return;
    setBusy(true);
    setError(null);
    try {
      if (provider === "steam") {
        const res = await backend.linkSteamManual(token, steamInput);
        setUserDirect(res.user);
        sfx.launch();
        toast(`Steam hesabın bağlandı! ${res.syncResult.gamesFound} oyun kütüphanene eklendi.`, "success");
      } else {
        const res = await backend.linkEpicManual(token, epicName);
        setUserDirect(res.user);
        sfx.launch();
        toast(`Epic Games hesabın bağlandı! ${res.syncResult.gamesFound} oyun kütüphanene eklendi.`, "success");
      }
      onClose();
    } catch (err) {
      sfx.error();
      setError(String(err).replace(/^Error:\s*/, ""));
    } finally {
      setBusy(false);
    }
  };

  const isSteam = provider === "steam";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-6 backdrop-blur-md"
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 14 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="glass relative w-full max-w-lg rounded-3xl p-8 text-white shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute right-6 top-6 cursor-pointer rounded-full bg-white/10 p-2 text-white/70 hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Güven Rozeti */}
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            {isSteam
              ? "Resmi Steam Güvencesi • Şifreniz Asla Paylaşılmaz"
              : "Resmi Epic Games Güvencesi • Şifreniz Asla Paylaşılmaz"}
          </span>
        </div>

        <h3 className="text-2xl font-black">
          {isSteam ? "Steam Hesabını Bağla" : "Epic Games Hesabını Bağla"}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          {isSteam
            ? "Giriş işlemi doğrudan Steam'in kendi resmi sayfasında gerçekleşir. Vortex yalnızca oyun kütüphaneni listeler, hesabına erişemez."
            : "Giriş işlemi doğrudan Epic Games'in kendi resmi sayfasında gerçekleşir. Vortex yalnızca oyun kütüphaneni listeler, hesabına erişemez."}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-2.5 text-xs font-semibold text-red-200">
            {error}
          </div>
        )}

        {/* Tek Tıkla Kolay Giriş */}
        <button
          type="button"
          onClick={() => void startOfficialOAuth()}
          className={`mt-6 flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-full py-4 text-[15px] font-black transition hover:scale-[1.02] ${
            isSteam
              ? "bg-white text-[#070b14] shadow-[0_0_32px_rgba(103,232,249,0.4)]"
              : "bg-white text-[#070b14] shadow-[0_0_32px_rgba(192,132,252,0.4)]"
          }`}
        >
          <ExternalLink className="h-4 w-4" />
          {isSteam ? "Steam ile Güvenli Giriş Yap" : "Epic Games ile Güvenli Giriş Yap"}
        </button>

        {waitingOAuth && (
          <div className="mt-3 flex items-center justify-center gap-2 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 animate-ping rounded-full bg-emerald-400" />
            Giriş onayı bekleniyor… Tamamladığında oyunların otomatik eklenecek.
          </div>
        )}

        {/* Basitleştirilmiş Alternatif Yöntem */}
        <div className="my-6 flex items-center gap-3 text-xs text-white/45">
          <div className="h-[1px] flex-1 bg-white/10" />
          <span>{isSteam ? "Veya Steam Profil Linkini Yapıştır" : "Veya Epic Görünen Adınla Bağla"}</span>
          <div className="h-[1px] flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleQuickLink} className="flex flex-col gap-3">
          {isSteam ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/75">Steam Profil Linki</span>
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-300 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Profil linkimi nasıl bulurum?
                </button>
              </div>
              <AnimatePresence>
                {showHelp && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden rounded-xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-sky-100"
                  >
                    1. Steam'i aç ve üst menüden kendi kullanıcı adına tıkla.<br />
                    2. Profil sayfanda boş bir alana sağ tıkla ve <b>"Sayfa URL'sini Kopyala"</b> de.<br />
                    3. Kopyaladığın linki (ör. <code>steamcommunity.com/id/kullaniciadin</code>) aşağıya yapıştır — Vortex kimliğini otomatik tanır.
                  </motion.div>
                )}
              </AnimatePresence>
              <input
                required
                value={steamInput}
                onChange={(e) => setSteamInput(e.target.value)}
                placeholder="steamcommunity.com/id/kullaniciadin"
                className="input"
              />
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white/75">Epic Games Görünen Adın</span>
                <button
                  type="button"
                  onClick={() => setShowHelp((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-purple-300 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Nasıl bulurum?
                </button>
              </div>
              <AnimatePresence>
                {showHelp && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden rounded-xl border border-purple-400/25 bg-purple-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-purple-100"
                  >
                    Epic Games Launcher'da sağ üst köşedeki baş harf ikonuna tıkla; en üstte yazan kullanıcı adın Epic Görünen Adındır.
                  </motion.div>
                )}
              </AnimatePresence>
              <input
                required
                value={epicName}
                onChange={(e) => setEpicName(e.target.value)}
                placeholder="Örn: OyuncuAdin"
                className="input"
              />
            </>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {busy ? "Oyunların getiriliyor..." : "Bağla ve Kütüphanemi Getir"}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}
