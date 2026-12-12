/** 12 hazır PS5 tarzı konsol/oyun vektör avatarı + 8 gradyan paleti + özel fotoğraf desteği. */

export const AVATAR_GRADIENTS: [string, string][] = [
  ["#38bdf8", "#6366f1"],
  ["#ec4899", "#8b5cf6"],
  ["#10b981", "#0f766e"],
  ["#f59e0b", "#dc2626"],
  ["#06b6d4", "#1d4ed8"],
  ["#a855f7", "#3b0764"],
  ["#f43f5e", "#f97316"],
  ["#94a3b8", "#1e293b"],
];

export interface AvatarPreset {
  id: string;
  label: string;
  svg: JSX.Element;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "vortex-core",
    label: "Vortex Core",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M10 14L32 52L54 14H42L32 33L22 14H10Z" fill="#fff" />
        <path d="M25 14L32 26L39 14H25Z" fill="#bae6fd" />
      </svg>
    ),
  },
  {
    id: "cyber-knight",
    label: "Cyber Knight",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M16 24L32 10L48 24V44L32 54L16 44V24Z" stroke="#fff" strokeWidth="4" fill="rgba(255,255,255,.15)" />
        <path d="M22 30H42L38 36H26L22 30Z" fill="#38bdf8" />
        <path d="M32 14V24" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "neon-ghost",
    label: "Neon Ghost",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M16 50V30C16 19 23 12 32 12C41 12 48 19 48 30V50L42 45L36 50L32 45L28 50L22 45L16 50Z" fill="#fff" />
        <circle cx="26" cy="30" r="3.5" fill="#0f172a" />
        <circle cx="38" cy="30" r="3.5" fill="#0f172a" />
      </svg>
    ),
  },
  {
    id: "mecha-visor",
    label: "Mecha Visor",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <rect x="12" y="16" width="40" height="32" rx="10" stroke="#fff" strokeWidth="4" fill="rgba(255,255,255,.12)" />
        <rect x="18" y="25" width="28" height="10" rx="5" fill="#fff" />
        <circle cx="26" cy="30" r="2.5" fill="#0284c7" />
        <circle cx="38" cy="30" r="2.5" fill="#0284c7" />
      </svg>
    ),
  },
  {
    id: "pixel-crown",
    label: "Pixel Crown",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M12 44L16 20L26 30L32 16L38 30L48 20L52 44H12Z" fill="#fff" />
        <rect x="14" y="47" width="36" height="5" rx="2.5" fill="#fde047" />
      </svg>
    ),
  },
  {
    id: "stealth-ninja",
    label: "Stealth Ninja",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <circle cx="32" cy="32" r="20" fill="#0f172a" stroke="#fff" strokeWidth="3.5" />
        <rect x="15" y="25" width="34" height="11" rx="5.5" fill="#fff" />
        <path d="M23 30L28 32M41 30L36 32" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "astro-pilot",
    label: "Astro Pilot",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <circle cx="32" cy="32" r="20" fill="#fff" />
        <ellipse cx="32" cy="32" rx="14" ry="10" fill="#0f172a" />
        <path d="M23 28C26 25 32 25 36 27" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "arcade-dragon",
    label: "Arcade Flame",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M33 10C42 20 48 28 48 38C48 47 41 54 32 54C23 54 16 47 16 38C16 31 20 26 24 22C23 28 26 30 28 28C27 21 29 15 33 10Z" fill="#fff" />
        <circle cx="32" cy="42" r="6" fill="#f97316" />
      </svg>
    ),
  },
  {
    id: "void-samurai",
    label: "Void Samurai",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M12 24L32 14L52 24L44 29H20L12 24Z" fill="#fff" />
        <path d="M20 33H44L40 48L32 52L24 48L20 33Z" fill="rgba(255,255,255,.85)" />
        <path d="M26 38H38" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "tactical-wolf",
    label: "Tactical Wolf",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M14 14L25 22H39L50 14L48 38L32 52L16 38L14 14Z" fill="#fff" />
        <path d="M24 32L29 34M40 32L35 34" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M29 42H35L32 45L29 42Z" fill="#0f172a" />
      </svg>
    ),
  },
  {
    id: "synth-cat",
    label: "Synth Cat",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M16 14L26 24H38L48 14V40C48 48 41 52 32 52C23 52 16 48 16 40V14Z" fill="#fff" />
        <circle cx="26" cy="34" r="3" fill="#0f172a" />
        <circle cx="38" cy="34" r="3" fill="#0f172a" />
        <path d="M28 41Q32 45 36 41" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "retro-pad",
    label: "Console Pad",
    svg: (
      <svg viewBox="0 0 64 64" fill="none" className="h-3/5 w-3/5">
        <path d="M18 22H46C51 22 54 27 53 33L51 43C50 47 45 48 42 45L38 40H26L22 45C19 48 14 47 13 43L11 33C10 27 13 22 18 22Z" fill="#fff" />
        <path d="M20 29V37M16 33H24" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="42" cy="31" r="2.3" fill="#38bdf8" />
        <circle cx="46" cy="35" r="2.3" fill="#ec4899" />
      </svg>
    ),
  },
];

export function parsePresetAvatar(val: string): { presetId: string; c1: string; c2: string } {
  const [presetId, colors] = (val || "vortex-core:#38bdf8,#6366f1").split(":");
  const [c1, c2] = (colors || "#38bdf8,#6366f1").split(",");
  return { presetId: presetId || "vortex-core", c1: c1 || "#38bdf8", c2: c2 || "#6366f1" };
}

export function ProfileAvatar({
  avatarType,
  avatarValue,
  username,
  className = "h-10 w-10",
}: {
  avatarType: "preset" | "custom";
  avatarValue: string;
  username?: string;
  className?: string;
}) {
  if (avatarType === "custom" && avatarValue) {
    return (
      <img
        src={avatarValue}
        alt={username || "Avatar"}
        className={`rounded-full object-cover ring-2 ring-white/25 ${className}`}
      />
    );
  }
  const { presetId, c1, c2 } = parsePresetAvatar(avatarValue);
  const preset = AVATAR_PRESETS.find((p) => p.id === presetId) ?? AVATAR_PRESETS[0];
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full shadow-lg ring-2 ring-white/20 ${className}`}
      style={{ background: `linear-gradient(135deg, ${c1} 0%, ${c2} 100%)` }}
    >
      {preset.svg}
    </div>
  );
}
