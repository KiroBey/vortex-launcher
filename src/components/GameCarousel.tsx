import { motion } from "framer-motion";
import { GameArt } from "./GameArt";
import { colorsFor } from "../lib/format";
import type { Game } from "../types";

const BASE_W = 168;
const BASE_H = 224;
const SEL_W = 232;
const SEL_H = 310;
const GAP = 22;

/**
 * PS5 tarzı yatay oyun karuseli. Seçili kart sol tarafa sabitlenir, büyür ve
 * etrafında parlak bir odak halkası oluşur.
 */
export function GameCarousel({
  games,
  index,
  focused,
  running,
  onSelect,
  onActivate,
}: {
  games: Game[];
  index: number;
  focused: boolean;
  running: Set<string>;
  onSelect: (i: number) => void;
  onActivate: (i: number) => void;
}) {
  return (
    <div className="relative h-[330px] w-full overflow-visible">
      <motion.div
        className="absolute bottom-0 left-12 flex items-end"
        style={{ gap: GAP }}
        animate={{ x: -index * (BASE_W + GAP) }}
        transition={{ type: "spring", stiffness: 260, damping: 32, mass: 0.8 }}
      >
        {games.map((g, i) => {
          const sel = i === index;
          const [accent] = colorsFor(g);
          const isRunning = running.has(g.id);
          return (
            <motion.button
              key={g.id}
              onClick={() => (sel ? onActivate(i) : onSelect(i))}
              className="relative shrink-0 overflow-hidden rounded-2xl bg-white/5 outline-none"
              initial={false}
              animate={{
                width: sel ? SEL_W : BASE_W,
                height: sel ? SEL_H : BASE_H,
                opacity: i < index ? 0.35 : sel ? 1 : 0.85,
                boxShadow:
                  sel && focused
                    ? `0 0 0 3px rgba(255,255,255,0.95), 0 0 0 7px ${accent}55, 0 20px 60px -10px ${accent}aa`
                    : sel
                      ? `0 0 0 2px rgba(255,255,255,0.35), 0 20px 50px -15px rgba(0,0,0,.8)`
                      : `0 0 0 1px rgba(255,255,255,0.08), 0 10px 30px -10px rgba(0,0,0,.8)`,
              }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              whileHover={{ y: sel ? 0 : -4 }}
            >
              <GameArt game={g} variant="cover" />
              {/* Parlama süpürmesi */}
              {sel && focused && (
                <motion.div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(115deg, transparent 30%, rgba(255,255,255,.28) 48%, transparent 66%)",
                  }}
                  initial={{ x: "-120%" }}
                  animate={{ x: "120%" }}
                  transition={{ duration: 1.1, ease: "easeInOut", repeat: Infinity, repeatDelay: 3.5 }}
                />
              )}
              {g.favorite && (
                <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-yellow-300">
                  ★
                </span>
              )}
              {isRunning && (
                <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold uppercase">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Açık
                </span>
              )}
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}
