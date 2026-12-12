import type { ControllerType, Hint, InputAction } from "../types";

type GlyphKey = InputAction | "nav";

const PS: Partial<Record<GlyphKey, { t: string; c: string }>> = {
  confirm: { t: "✕", c: "#6ea8ff" },
  back: { t: "○", c: "#ff6b6b" },
  add: { t: "△", c: "#4ade80" },
  option: { t: "□", c: "#f472b6" },
  tabPrev: { t: "L1", c: "#e5e7eb" },
  tabNext: { t: "R1", c: "#e5e7eb" },
  menu: { t: "≡", c: "#e5e7eb" },
};
const XBOX: Partial<Record<GlyphKey, { t: string; c: string }>> = {
  confirm: { t: "A", c: "#4ade80" },
  back: { t: "B", c: "#f87171" },
  add: { t: "Y", c: "#facc15" },
  option: { t: "X", c: "#60a5fa" },
  tabPrev: { t: "LB", c: "#e5e7eb" },
  tabNext: { t: "RB", c: "#e5e7eb" },
  menu: { t: "☰", c: "#e5e7eb" },
};
const KEYS: Partial<Record<GlyphKey, { t: string; c: string }>> = {
  confirm: { t: "Enter", c: "#e5e7eb" },
  back: { t: "Esc", c: "#e5e7eb" },
  add: { t: "Y", c: "#e5e7eb" },
  option: { t: "O", c: "#e5e7eb" },
  tabPrev: { t: "Q", c: "#e5e7eb" },
  tabNext: { t: "E", c: "#e5e7eb" },
  menu: { t: "M", c: "#e5e7eb" },
};

export function Glyph({ action, controller, size = "md" }: { action: GlyphKey; controller: ControllerType; size?: "sm" | "md" }) {
  if (action === "nav") {
    return (
      <span className="inline-flex h-7 items-center justify-center rounded-md bg-white/10 px-2 text-xs font-bold text-white/90 ring-1 ring-white/20">
        {controller === "keyboard" ? "← → ↑ ↓" : "✥"}
      </span>
    );
  }
  const map = controller === "playstation" ? PS : controller === "keyboard" ? KEYS : XBOX;
  const g = map[action] ?? { t: action, c: "#fff" };
  const isShoulder = ["tabPrev", "tabNext"].includes(action);
  const round = controller !== "keyboard" && !isShoulder;
  const dims = size === "sm" ? "h-6 min-w-6 text-[11px]" : "h-7 min-w-7 text-xs";
  return (
    <span
      className={`inline-flex ${dims} items-center justify-center px-1.5 font-black ring-1 ring-white/25 ${
        round ? "rounded-full" : "rounded-md"
      } bg-black/40`}
      style={{ color: g.c }}
    >
      {g.t}
    </span>
  );
}

export function ButtonGuide({ hints, controller }: { hints: Hint[]; controller: ControllerType }) {
  return (
    <div className="flex items-center justify-end gap-6 text-sm text-white/80">
      {hints.map((h) => (
        <div key={h.action + h.label} className="flex items-center gap-2">
          <Glyph action={h.action} controller={controller} />
          <span className="font-medium">{h.label}</span>
        </div>
      ))}
    </div>
  );
}
