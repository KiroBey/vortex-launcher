import { AnimatePresence, motion } from "framer-motion";
import { GameArt } from "./GameArt";
import type { Game } from "../types";

export function LaunchOverlay({ game }: { game: Game | null }) {
  return (
    <AnimatePresence>
      {game && (
        <motion.div
          key={game.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#05060a]/95 backdrop-blur-xl"
        >
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            className="flex flex-col items-center"
          >
            <div className="h-64 w-48 overflow-hidden rounded-2xl shadow-[0_0_80px_rgba(255,255,255,.25)] ring-2 ring-white/50">
              <GameArt game={game} variant="cover" />
            </div>
            <div className="mt-7 text-3xl font-black tracking-tight">{game.title}</div>
            <div className="mt-3 flex items-center gap-3 text-sm tracking-[0.2em] text-white/70 uppercase">
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-sky-400" />
              Başlatılıyor
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
