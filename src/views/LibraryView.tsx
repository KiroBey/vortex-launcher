import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { GameCarousel } from "../components/GameCarousel";
import { Glyph } from "../components/ButtonGuide";
import { useApp } from "../state/AppContext";
import { useInput, useInputLayer } from "../input/InputContext";
import { sfx } from "../lib/sound";
import { mediaSrc } from "../lib/api";
import { formatPlaytime, KIND_LABEL, SOURCE_LABEL, timeAgo } from "../lib/format";
import type { CompatChoice, Game } from "../types";

type ActionId = "play" | "fav" | "compat" | "edit" | "remove";

export function LibraryView({
  active,
  onFocusGame,
  onEdit,
}: {
  active: boolean;
  onFocusGame: (g: Game | null) => void;
  onEdit: (g?: Game) => void;
}) {
  const { games, launch, running, updateGame, removeGame, platform, compatLayers, toast } = useApp();
  const { controller } = useInput();

  const sorted = useMemo(
    () =>
      [...games].sort(
        (a, b) =>
          Number(!!b.favorite) - Number(!!a.favorite) ||
          (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0) ||
          b.addedAt - a.addedAt,
      ),
    [games],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<"carousel" | "actions">("carousel");
  const [actionIdx, setActionIdx] = useState(0);
  const [confirmRemove, setConfirmRemove] = useState(false);

  const index = Math.max(0, sorted.findIndex((g) => g.id === selectedId));
  const game = sorted[index] ?? null;

  useEffect(() => {
    if (!selectedId && sorted[0]) setSelectedId(sorted[0].id);
    if (selectedId && !sorted.some((g) => g.id === selectedId)) setSelectedId(sorted[0]?.id ?? null);
  }, [sorted, selectedId]);

  useEffect(() => {
    if (active) onFocusGame(game);
  }, [active, game, onFocusGame]);

  const isMacExe = platform === "macos" && game?.kind === "exe";
  const actions: { id: ActionId; label: string }[] = useMemo(() => {
    if (!game) return [];
    const list: { id: ActionId; label: string }[] = [
      { id: "play", label: running.has(game.id) ? "AÇIK" : "OYNA" },
      { id: "fav", label: game.favorite ? "★ Favoriden Çıkar" : "☆ Favori" },
    ];
    if (isMacExe) {
      const c = game.compat ?? "auto";
      list.push({ id: "compat", label: `Katman: ${c === "auto" ? "Otomatik" : c === "whisky" ? "Whisky" : "CrossOver"}` });
    }
    list.push({ id: "edit", label: "Düzenle" });
    list.push({ id: "remove", label: confirmRemove ? "Emin misin? Tekrar bas" : "Kaldır" });
    return list;
  }, [game, running, isMacExe, confirmRemove]);

  useEffect(() => {
    setConfirmRemove(false);
  }, [game?.id, actionIdx, focus]);

  const doAction = (id: ActionId) => {
    if (!game) return;
    switch (id) {
      case "play":
        void launch(game);
        break;
      case "fav":
        sfx.confirm();
        updateGame(game.id, { favorite: !game.favorite });
        break;
      case "compat": {
        const opts: CompatChoice[] = ["auto", ...compatLayers.map((l) => l.id)];
        if (opts.length === 1) {
          sfx.error();
          toast("Whisky veya CrossOver bulunamadı. Kurulumdan sonra Ayarlar → Yeniden Tara.", "error");
          return;
        }
        const next = opts[(opts.indexOf(game.compat ?? "auto") + 1) % opts.length];
        sfx.move();
        updateGame(game.id, { compat: next });
        break;
      }
      case "edit":
        sfx.open();
        onEdit(game);
        break;
      case "remove":
        if (!confirmRemove) {
          sfx.error();
          setConfirmRemove(true);
          return;
        }
        sfx.back();
        removeGame(game.id);
        setFocus("carousel");
        toast(`${game.title} kütüphaneden kaldırıldı`);
        break;
    }
  };

  const select = (i: number) => {
    const g = sorted[Math.max(0, Math.min(sorted.length - 1, i))];
    if (g && g.id !== selectedId) {
      sfx.move();
      setSelectedId(g.id);
    }
  };

  useInputLayer(
    (a) => {
      if (focus === "carousel") {
        if (a === "left") return select(index - 1), true;
        if (a === "right") return select(index + 1), true;
        if (a === "down" && game) {
          sfx.move();
          setFocus("actions");
          setActionIdx(0);
          return true;
        }
        if (a === "confirm" && game) return void launch(game), true;
        if (a === "add") return sfx.open(), onEdit(), true;
        if (a === "option" && game) return doAction("fav"), true;
      } else {
        if (a === "left") return setActionIdx((i) => Math.max(0, i - 1)), sfx.move(), true;
        if (a === "right") return setActionIdx((i) => Math.min(actions.length - 1, i + 1)), sfx.move(), true;
        if (a === "up" || a === "back") return setFocus("carousel"), sfx.back(), true;
        if (a === "confirm") return doAction(actions[actionIdx]?.id ?? "play"), true;
        if (a === "add") return sfx.open(), onEdit(), true;
      }
      return false;
    },
    {
      enabled: active,
      hints:
        focus === "carousel"
          ? [
              { action: "nav", label: "Gezin" },
              { action: "confirm", label: "Başlat" },
              { action: "option", label: "Favori" },
              { action: "add", label: "Oyun Ekle" },
              { action: "tabNext", label: "Sekme Değiştir" },
            ]
          : [
              { action: "nav", label: "Gezin" },
              { action: "confirm", label: "Seç" },
              { action: "back", label: "Geri" },
              { action: "add", label: "Oyun Ekle" },
            ],
    },
  );

  if (!game) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
        <div className="text-3xl font-bold">Kütüphanen boş</div>
        <p className="max-w-md text-white/60">Kurulu oyunlarını taramak için Ayarlar'a git ya da manuel olarak bir oyun ekle.</p>
        <button onClick={() => onEdit()} className="mt-2 flex items-center gap-3 rounded-full bg-white px-8 py-3 font-bold text-black">
          <Glyph action="add" controller={controller} /> Oyun Ekle
        </button>
      </div>
    );
  }

  const logo = mediaSrc(game.logo);
  return (
    <div className="flex h-full flex-col justify-end pb-4">
      <div className="mb-3 flex items-baseline gap-4 px-12 text-sm text-white/60">
        <span className="font-semibold uppercase tracking-[0.25em] text-white/80">Oyunlar</span>
        <span>{sorted.length} başlık</span>
      </div>

      <GameCarousel
        games={sorted}
        index={index}
        focused={focus === "carousel"}
        running={running}
        onSelect={(i) => {
          setFocus("carousel");
          select(i);
        }}
        onActivate={(i) => void launch(sorted[i])}
      />

      {/* Seçili oyun bilgisi */}
      <div className="mt-6 min-h-[210px] px-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={game.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <TitleLogo title={game.title} logo={logo} />
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] text-white/70">
              {game.tagline && <span className="text-white/85">{game.tagline}</span>}
              <span>Son oynama: <b className="font-semibold text-white">{timeAgo(game.lastPlayed)}</b></span>
              <span>Oynama süresi: <b className="font-semibold text-white">{formatPlaytime(game.playtime)}</b></span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
                {SOURCE_LABEL[game.source] ?? game.source}
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider">
                {KIND_LABEL[game.kind]}
              </span>
            </div>

            <div className="mt-5 flex items-center gap-3">
              {actions.map((a, i) => {
                const focused = focus === "actions" && i === actionIdx;
                const primary = a.id === "play";
                return (
                  <motion.button
                    key={a.id}
                    onClick={() => {
                      setFocus("actions");
                      setActionIdx(i);
                      doAction(a.id);
                    }}
                    animate={{ scale: focused ? 1.06 : 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className={
                      primary
                        ? `flex items-center gap-3 rounded-full px-12 py-3.5 text-lg font-black tracking-widest transition-colors ${
                            focused || focus === "carousel"
                              ? "bg-white text-black shadow-[0_0_40px_rgba(255,255,255,.35)]"
                              : "bg-white/85 text-black"
                          } ${focused ? "ring-4 ring-white/40 ring-offset-2 ring-offset-transparent" : ""}`
                        : `glass rounded-full px-6 py-3.5 text-[15px] font-semibold transition-colors ${
                            focused ? "!bg-white/90 !text-black ring-4 ring-white/30" : "text-white/85 hover:bg-white/15"
                          } ${a.id === "remove" && confirmRemove ? "!bg-red-500 !text-white" : ""}`
                    }
                  >
                    {primary && focus === "carousel" && <Glyph action="confirm" controller={controller} />}
                    {primary && <span>▶</span>}
                    {a.label}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function TitleLogo({ title, logo }: { title: string; logo?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [logo]);
  if (logo && !failed) {
    return (
      <img
        src={logo}
        alt={title}
        onError={() => setFailed(true)}
        className="max-h-24 max-w-[460px] object-contain object-left drop-shadow-[0_6px_20px_rgba(0,0,0,.6)]"
      />
    );
  }
  return <h1 className="text-6xl font-black tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,.6)]">{title}</h1>;
}
