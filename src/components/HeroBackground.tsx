import { AnimatePresence, motion } from "framer-motion";
import { GameArt } from "./GameArt";
import { colorsFor } from "../lib/format";
import type { Game } from "../types";

/**
 * Seçili oyuna göre tüm ekranı kaplayan, yumuşak geçişli "hero" arka plan.
 */
export function HeroBackground({ game, reduceMotion }: { game: Game | null; reduceMotion?: boolean }) {
  const [accent] = game ? colorsFor(game) : ["#1d4ed8"];
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#05060a]">
      <AnimatePresence initial={false}>
        {game && (
          <motion.div
            key={game.id}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.9, ease: "easeInOut" },
              scale: { duration: 8, ease: "easeOut" },
            }}
          >
            <GameArt game={game} variant="hero" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dinamik vurgu parıltısı */}
      <motion.div
        className="absolute -left-1/4 bottom-[-30%] h-[80vh] w-[80vw] rounded-full blur-[120px]"
        animate={{ backgroundColor: accent, opacity: 0.28 }}
        transition={{ duration: 1.2 }}
      />

      {/* Karartma gradyanları */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#05060a] via-[#05060a]/70 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#05060a]/85 via-[#05060a]/30 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/70 to-transparent" />
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,.55) 100%)" }}
      />
    </div>
  );
}
