import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { GameArt } from "./GameArt";
import { useInputLayer } from "../input/InputContext";
import * as api from "../lib/api";
import { ROM_EXTENSIONS, uid } from "../lib/format";
import { sfx } from "../lib/sound";
import { useApp } from "../state/AppContext";
import type { CompatChoice, Game, LaunchKind } from "../types";

const KINDS: { id: LaunchKind; label: string }[] = [
  { id: "exe", label: "Windows (.exe)" },
  { id: "app", label: "macOS (.app)" },
  { id: "rom", label: "Emülatör ROM" },
  { id: "url", label: "URL Protokolü" },
];

export function AddGameModal({
  editing,
  preset,
  onClose,
}: {
  editing?: Game;
  preset?: { kind?: LaunchKind; emulator?: string };
  onClose: () => void;
}) {
  const { addGame, updateGame, emulators, compatLayers, platform, toast } = useApp();

  const defaultKind: LaunchKind =
    editing?.kind ?? preset?.kind ?? (platform === "macos" ? "app" : "exe");

  const [title, setTitle] = useState(editing?.title ?? "");
  const [tagline, setTagline] = useState(editing?.tagline ?? "");
  const [kind, setKind] = useState<LaunchKind>(defaultKind);
  const [target, setTarget] = useState(editing?.target ?? "");
  const [argsText, setArgsText] = useState((editing?.args ?? []).join(" "));
  const [emulator, setEmulator] = useState(editing?.emulator ?? preset?.emulator ?? emulators[0]?.path ?? "");
  const [compat, setCompat] = useState<CompatChoice>(editing?.compat ?? "auto");
  const [compatBottle, setCompatBottle] = useState(editing?.compatBottle ?? "");
  const [cover, setCover] = useState(editing?.cover ?? "");
  const [hero, setHero] = useState(editing?.hero ?? "");
  const [fetchingArt, setFetchingArt] = useState(false);

  const autoFetchArt = async (gameTitle: string) => {
    const q = gameTitle.trim();
    if (!q) return;
    setFetchingArt(true);
    try {
      const res = await api.fetchGameArtwork(q);
      if (res.cover || res.hero) {
        if (res.cover) setCover(res.cover);
        if (res.hero) setHero(res.hero);
        sfx.confirm();
        toast(`Güncel ${res.source === "epic" ? "Epic Games" : "Steam"} kapak görseli bulundu`, "success");
      } else {
        toast("Steam / Epic API üzerinde eşleşen kapak bulunamadı", "info");
      }
    } catch (e) {
      toast(String(e), "error");
    } finally {
      setFetchingArt(false);
    }
  };

  useEffect(() => {
    if (!emulator && emulators[0]) setEmulator(emulators[0].path);
  }, [emulators, emulator]);

  useInputLayer(
    (a) => {
      if (a === "back") {
        sfx.back();
        onClose();
        return true;
      }
      return true;
    },
    {
      modal: true,
      priority: 100,
      hints: [{ action: "back", label: "Kapat" }],
    },
  );

  const pickTarget = async () => {
    const filters =
      kind === "exe"
        ? [{ name: "Çalıştırılabilir", extensions: ["exe", "bat", "lnk"] }]
        : kind === "app"
          ? [{ name: "macOS Uygulaması", extensions: ["app"] }]
          : kind === "rom"
            ? [{ name: "ROM Dosyası", extensions: ROM_EXTENSIONS }]
            : [{ name: "Tüm Dosyalar", extensions: ["*"] }];

    const p = await api.pickFile(filters, "Oyun dosyası seç");
    if (!p) return;
    setTarget(p);
    if (!title.trim()) {
      const base = p.split(/[\\/]/).pop() ?? "";
      const clean = base.replace(/\.[^.]+$/, "");
      setTitle(clean);
      if (!cover && api.isTauri()) void autoFetchArt(clean);
    }
  };

  const pickEmulator = async () => {
    const p = await api.pickFile(
      [{ name: "Emülatör", extensions: platform === "macos" ? ["app"] : ["exe"] }],
      "Emülatör seç",
    );
    if (p) setEmulator(p);
  };

  const pickArt = async (which: "cover" | "hero") => {
    const p = await api.pickFile(
      [{ name: "Görsel", extensions: ["png", "jpg", "jpeg", "webp", "avif"] }],
      which === "cover" ? "Kapak görseli seç" : "Arka plan görseli seç",
    );
    if (!p) return;
    try {
      const stored = await api.importImage(p);
      if (which === "cover") setCover(stored);
      else setHero(stored);
    } catch (e) {
      toast(String(e), "error");
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !target.trim()) {
      sfx.error();
      toast("Oyun adı ve başlatma hedefi zorunludur.", "error");
      return;
    }
    const args = argsText.trim() ? argsText.trim().split(/\s+/) : undefined;
    const patch: Partial<Game> = {
      title: title.trim(),
      tagline: tagline.trim() || undefined,
      kind,
      target: target.trim(),
      args,
      emulator: kind === "rom" ? emulator.trim() || undefined : undefined,
      compat: kind === "exe" ? compat : undefined,
      compatBottle: kind === "exe" ? compatBottle.trim() || undefined : undefined,
      cover: cover.trim() || undefined,
      hero: hero.trim() || undefined,
    };

    if (editing) {
      updateGame(editing.id, patch);
      toast(`${title.trim()} güncellendi`, "success");
    } else {
      addGame({
        id: `manual-${uid()}`,
        title: title.trim(),
        kind,
        target: target.trim(),
        source: "manual",
        addedAt: Date.now(),
        ...patch,
      });
      toast(`${title.trim()} kütüphaneye eklendi`, "success");
    }
    sfx.confirm();
    onClose();
  };

  const selectedLayer = compatLayers.find((l) => l.id === compat) ?? compatLayers[0];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          sfx.back();
          onClose();
        }
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-8 backdrop-blur-md"
    >
      <motion.form
        onSubmit={submit}
        initial={{ scale: 0.94, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0 }}
        className="glass grid w-full max-w-4xl grid-cols-[240px_1fr] gap-8 rounded-3xl p-8 shadow-2xl"
      >
        {/* Önizleme sütunu */}
        <div className="flex flex-col gap-4">
          <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-white/5 ring-1 ring-white/15">
            <GameArt game={{ title: title || "Yeni Oyun", cover: cover || undefined }} variant="cover" />
          </div>
          <div className="aspect-video w-full overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/15">
            <GameArt
              game={{ title: title || "Yeni Oyun", hero: hero || cover || undefined }}
              variant="hero"
            />
          </div>
          <p className="text-xs text-white/50">
            Görsel seçmezsen oyun adına göre dinamik gradyan kapak otomatik oluşturulur.
          </p>
        </div>

        {/* Form sütunu */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black">{editing ? "Oyunu Düzenle" : "Yeni Oyun Ekle"}</h3>
            <button
              type="button"
              onClick={() => {
                sfx.back();
                onClose();
              }}
              className="rounded-full bg-white/10 px-3 py-1 text-sm text-white/75 hover:bg-white/20"
            >
              ✕
            </button>
          </div>

          {/* Başlatma türü */}
          <div className="grid grid-cols-4 gap-2">
            {KINDS.map((k) => (
              <button
                type="button"
                key={k.id}
                onClick={() => {
                  setKind(k.id);
                  sfx.move();
                }}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition ${
                  kind === k.id ? "bg-white text-black" : "bg-white/10 text-white/75 hover:bg-white/15"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Oyun Adı">
              <div className="flex gap-2">
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: Cyberpunk 2077"
                  className="input flex-1"
                />
                <button
                  type="button"
                  disabled={fetchingArt || !title.trim()}
                  onClick={() => void autoFetchArt(title)}
                  title="Steam Store & Epic Games API'den güncel kapak çek"
                  className="shrink-0 rounded-xl bg-sky-500/20 px-3 text-xs font-bold text-sky-300 ring-1 ring-sky-400/30 hover:bg-sky-500/30 disabled:opacity-40"
                >
                  {fetchingArt ? "..." : "Kapak Bul"}
                </button>
              </div>
            </Field>
            <Field label="Alt Başlık / Açıklama (Opsiyonel)">
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Örn: Night City • RPG"
                className="input"
              />
            </Field>
          </div>

          <Field
            label={
              kind === "url"
                ? "URL Protokolü (steam://, com.epicgames.launcher://, roblox-player:)"
                : "Dosya Yolu"
            }
          >
            <div className="flex gap-2">
              <input
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder={
                  kind === "url"
                    ? "steam://rungameid/730"
                    : kind === "app"
                      ? "/Applications/Roblox.app"
                      : kind === "rom"
                        ? "C:\\ROMs\\Mario.sfc"
                        : "C:\\Games\\GTA5\\GTA5.exe"
                }
                className="input flex-1"
              />
              {kind !== "url" && (
                <button
                  type="button"
                  onClick={() => void pickTarget()}
                  className="rounded-xl bg-white/15 px-4 text-xs font-bold hover:bg-white/25"
                >
                  Gözat
                </button>
              )}
            </div>
          </Field>

          {kind === "rom" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Emülatör">
                <div className="flex gap-2">
                  {emulators.length > 0 ? (
                    <select
                      value={emulator}
                      onChange={(e) => setEmulator(e.target.value)}
                      className="input flex-1"
                    >
                      {emulators.map((em) => (
                        <option key={em.id} value={em.path} className="bg-[#0b0e17]">
                          {em.name}
                        </option>
                      ))}
                      {emulator && !emulators.some((e) => e.path === emulator) && (
                        <option value={emulator} className="bg-[#0b0e17]">
                          {emulator}
                        </option>
                      )}
                    </select>
                  ) : (
                    <input
                      value={emulator}
                      onChange={(e) => setEmulator(e.target.value)}
                      placeholder="Emülatör yolu"
                      className="input flex-1"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void pickEmulator()}
                    className="rounded-xl bg-white/15 px-3 text-xs font-bold hover:bg-white/25"
                  >
                    Seç
                  </button>
                </div>
              </Field>
              <Field label="Ek Argümanlar (Örn: -L cores/snes9x.dll)">
                <input
                  value={argsText}
                  onChange={(e) => setArgsText(e.target.value)}
                  placeholder="Opsiyonel"
                  className="input"
                />
              </Field>
            </div>
          )}

          {kind === "exe" && platform === "macos" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Uyumluluk Katmanı (macOS)">
                <select
                  value={compat}
                  onChange={(e) => setCompat(e.target.value as CompatChoice)}
                  className="input"
                >
                  <option value="auto" className="bg-[#0b0e17]">Otomatik</option>
                  <option value="whisky" className="bg-[#0b0e17]">Whisky</option>
                  <option value="crossover" className="bg-[#0b0e17]">CrossOver</option>
                </select>
              </Field>
              <Field label="Şişe (Bottle) Adı">
                {selectedLayer && selectedLayer.bottles.length > 0 ? (
                  <select
                    value={compatBottle}
                    onChange={(e) => setCompatBottle(e.target.value)}
                    className="input"
                  >
                    <option value="" className="bg-[#0b0e17]">Varsayılan</option>
                    {selectedLayer.bottles.map((b) => (
                      <option key={b} value={b} className="bg-[#0b0e17]">
                        {b}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={compatBottle}
                    onChange={(e) => setCompatBottle(e.target.value)}
                    placeholder="Örn: Gaming"
                    className="input"
                  />
                )}
              </Field>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Kapak Görseli (URL veya Dosya)">
              <div className="flex gap-2">
                <input
                  value={cover}
                  onChange={(e) => setCover(e.target.value)}
                  placeholder="https://... veya yerel dosya"
                  className="input flex-1"
                />
                <button
                  type="button"
                  onClick={() => void pickArt("cover")}
                  className="rounded-xl bg-white/15 px-3 text-xs font-bold hover:bg-white/25"
                >
                  Seç
                </button>
              </div>
            </Field>
            <Field label="Arka Plan (Hero) Görseli">
              <div className="flex gap-2">
                <input
                  value={hero}
                  onChange={(e) => setHero(e.target.value)}
                  placeholder="https://... veya yerel dosya"
                  className="input flex-1"
                />
                <button
                  type="button"
                  onClick={() => void pickArt("hero")}
                  className="rounded-xl bg-white/15 px-3 text-xs font-bold hover:bg-white/25"
                >
                  Seç
                </button>
              </div>
            </Field>
          </div>

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                sfx.back();
                onClose();
              }}
              className="rounded-full bg-white/10 px-6 py-2.5 text-sm font-semibold hover:bg-white/20"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="rounded-full bg-white px-8 py-2.5 text-sm font-black text-black shadow-lg shadow-white/20 hover:bg-white/90"
            >
              {editing ? "Değişiklikleri Kaydet" : "Kütüphaneye Ekle"}
            </button>
          </div>
        </div>
      </motion.form>
    </motion.div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-white/70">{label}</span>
      {children}
    </label>
  );
}
