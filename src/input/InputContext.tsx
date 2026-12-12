import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useGamepad } from "../hooks/useGamepad";
import { sfx } from "../lib/sound";
import type { ControllerType, Hint, InputAction } from "../types";

/**
 * Katmanlı girdi sistemi: her ekran / modal bir "katman" kaydeder.
 * Eylemler en üstteki katmandan aşağı doğru iletilir; `true` döndüren katman eylemi tüketir.
 * `modal: true` katmanlar alttakilere hiçbir eylem geçirmez.
 */
type Handler = (a: InputAction) => boolean | void;
interface Layer {
  id: number;
  handler: { current: Handler };
  hints: Hint[];
  modal: boolean;
  /** 0 = global, 10 = ekran, 100 = modal */
  priority: number;
}

interface InputCtx {
  register(layer: Omit<Layer, "id">): { id: number; update(h: Hint[]): void; remove(): void };
  dispatch(a: InputAction): void;
  controller: ControllerType;
  padConnected: boolean;
  padName: string | null;
  hints: Hint[];
}

const Ctx = createContext<InputCtx | null>(null);

const KEYMAP: Record<string, InputAction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  Enter: "confirm",
  " ": "confirm",
  Escape: "back",
  Backspace: "back",
  y: "add",
  o: "option",
  q: "tabPrev",
  e: "tabNext",
  PageUp: "tabPrev",
  PageDown: "tabNext",
  m: "menu",
};

export function InputProvider({ children }: { children: ReactNode }) {
  const layers = useRef<Layer[]>([]);
  const seq = useRef(0);
  const [version, setVersion] = useState(0);
  const [lastDevice, setLastDevice] = useState<"pad" | "keyboard">("keyboard");

  const dispatch = useCallback((a: InputAction) => {
    const stack = layers.current;
    for (let i = stack.length - 1; i >= 0; i--) {
      const l = stack[i];
      if (l.handler.current(a) === true || l.modal) return;
    }
  }, []);

  const pad = useGamepad((a) => {
    setLastDevice("pad");
    sfx.unlock();
    dispatch(a);
  });

  useEffect(() => {
    if (pad.connected) setLastDevice("pad");
  }, [pad.connected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      if (typing) {
        if (e.key === "Escape" || e.key === "Enter" || e.key === "ArrowDown" || e.key === "ArrowUp") {
          (el as HTMLElement).blur();
          if (e.key === "Escape") e.preventDefault();
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        } else return;
      }
      const action = KEYMAP[e.key] ?? KEYMAP[e.key.toLowerCase()];
      if (!action) return;
      e.preventDefault();
      setLastDevice("keyboard");
      sfx.unlock();
      dispatch(action);
    };
    const unlock = () => sfx.unlock();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", unlock);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", unlock);
    };
  }, [dispatch]);

  const register = useCallback<InputCtx["register"]>((layer) => {
    const id = ++seq.current;
    layers.current = [...layers.current, { ...layer, id }].sort(
      (a, b) => a.priority - b.priority || a.id - b.id,
    );
    setVersion((v) => v + 1);
    return {
      id,
      update(h: Hint[]) {
        const l = layers.current.find((x) => x.id === id);
        if (l) {
          l.hints = h;
          setVersion((v) => v + 1);
        }
      },
      remove() {
        layers.current = layers.current.filter((x) => x.id !== id);
        setVersion((v) => v + 1);
      },
    };
  }, []);

  const hints = useMemo(() => {
    for (let i = layers.current.length - 1; i >= 0; i--) {
      if (layers.current[i].hints.length) return layers.current[i].hints;
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  const controller: ControllerType = lastDevice === "pad" && pad.connected ? pad.type : "keyboard";

  const value = useMemo<InputCtx>(
    () => ({ register, dispatch, controller, padConnected: pad.connected, padName: pad.name, hints }),
    [register, dispatch, controller, pad.connected, pad.name, hints],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInput() {
  const c = useContext(Ctx);
  if (!c) throw new Error("InputProvider eksik");
  return c;
}

/**
 * Bir girdi katmanı kaydeder. `enabled` false iken katman kaldırılır.
 */
export function useInputLayer(
  handler: Handler,
  opts: { hints?: Hint[]; modal?: boolean; enabled?: boolean; priority?: number } = {},
) {
  const { register } = useInput();
  const ref = useRef(handler);
  ref.current = handler;
  const enabled = opts.enabled ?? true;
  const modal = opts.modal ?? false;
  const priority = opts.priority ?? (modal ? 100 : 10);
  const hintsKey = JSON.stringify(opts.hints ?? []);
  const handle = useRef<ReturnType<InputCtx["register"]> | null>(null);

  useEffect(() => {
    if (!enabled) return;
    handle.current = register({ handler: ref, hints: JSON.parse(hintsKey), modal, priority });
    return () => {
      handle.current?.remove();
      handle.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, modal, priority, register]);

  useEffect(() => {
    handle.current?.update(JSON.parse(hintsKey));
  }, [hintsKey]);
}
