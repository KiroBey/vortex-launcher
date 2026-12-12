import { AnimatePresence, motion } from "framer-motion";
import type { Toast } from "../state/AppContext";

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed right-8 top-24 z-50 flex flex-col gap-2.5">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, x: 40, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40 }}
            className={`glass flex items-center gap-3 rounded-2xl px-5 py-3 text-sm font-semibold shadow-2xl ${
              t.kind === "error"
                ? "!border-red-400/40 text-red-200"
                : t.kind === "success"
                  ? "!border-emerald-400/40 text-emerald-200"
                  : "text-white"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                t.kind === "error"
                  ? "bg-red-400"
                  : t.kind === "success"
                    ? "bg-emerald-400"
                    : "bg-sky-400"
              }`}
            />
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
