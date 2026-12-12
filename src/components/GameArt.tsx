import { useEffect, useState } from "react";
import { mediaSrc } from "../lib/api";
import { colorsFor } from "../lib/format";
import type { Game } from "../types";

type ArtGame = Pick<Game, "title" | "colors" | "cover" | "hero" | "tagline">;

/**
 * Oyun görseli; görsel yoksa ya da yüklenemezse şık bir gradyan "kapak" üretir.
 */
export function GameArt({
  game,
  variant,
  className = "",
}: {
  game: ArtGame;
  variant: "cover" | "hero";
  className?: string;
}) {
  const src = mediaSrc(variant === "hero" ? game.hero ?? game.cover : game.cover);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={game.title}
        draggable={false}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  return <GeneratedArt game={game} variant={variant} className={className} />;
}

function GeneratedArt({ game, variant, className }: { game: ArtGame; variant: "cover" | "hero"; className: string }) {
  const [a, b] = colorsFor(game);
  const initials = game.title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className}`}
      style={{ background: `linear-gradient(140deg, ${a} 0%, ${b} 100%)` }}
    >
      {/* dekoratif ışık küreleri */}
      <div
        className="absolute -right-1/4 -top-1/4 h-3/4 w-3/4 rounded-full opacity-50 blur-3xl"
        style={{ background: a }}
      />
      <div className="absolute -bottom-1/3 -left-1/4 h-2/3 w-2/3 rounded-full bg-white/10 blur-3xl" />
      <div
        className="absolute inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, rgba(255,255,255,.6) 0 1px, transparent 1px 14px)",
        }}
      />
      {variant === "cover" ? (
        <div className="absolute inset-0 flex flex-col justify-end p-4">
          <span className="text-5xl font-black tracking-tighter text-white/25">{initials}</span>
          <span className="mt-1 line-clamp-2 text-lg font-extrabold leading-tight text-white drop-shadow">
            {game.title}
          </span>
        </div>
      ) : (
        <div className="absolute right-[6%] top-[18%] select-none text-[18vw] font-black leading-none tracking-tighter text-white/[0.07]">
          {initials}
        </div>
      )}
    </div>
  );
}
