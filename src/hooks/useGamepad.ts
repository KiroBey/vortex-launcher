import { useEffect, useRef, useState } from "react";
import type { ControllerType, InputAction } from "../types";

/**
 * HTML5 Gamepad API ile DualSense / DualShock 4 / Xbox (ve genel "standard" eşlemeli)
 * kontrolcüleri tak-çalıştır algılayan hook.
 *
 * Standart eşleme (W3C):
 *  0: ✕ / A     1: ○ / B     2: □ / X     3: △ / Y
 *  4: L1 / LB   5: R1 / RB   8: Share/View 9: Options/Menu
 * 12-15: D-Pad ↑ ↓ ← →       axes[0], axes[1]: sol analog
 */

const BUTTON_MAP: Record<number, InputAction> = {
  0: "confirm",
  1: "back",
  2: "option",
  3: "add",
  4: "tabPrev",
  5: "tabNext",
  9: "menu",
  12: "up",
  13: "down",
  14: "left",
  15: "right",
};

const DIRECTIONS: InputAction[] = ["up", "down", "left", "right"];
const REPEAT_DELAY = 380;
const REPEAT_RATE = 110;
const AXIS_PRESS = 0.55;
const AXIS_RELEASE = 0.35;

export function detectControllerType(id: string): ControllerType {
  const s = id.toLowerCase();
  if (/054c|dualsense|dualshock|playstation|wireless controller|ps4|ps5/.test(s)) return "playstation";
  if (/xbox|045e|xinput|x-box/.test(s)) return "xbox";
  return "generic";
}

export interface GamepadState {
  connected: boolean;
  type: ControllerType;
  name: string | null;
}

let activeIndex: number | null = null;

/** Destekleyen tarayıcılarda (Chromium/WebView2) kısa titreşim. */
export function rumble(strong = 0.6, weak = 0.4, duration = 180) {
  if (activeIndex === null) return;
  const gp = navigator.getGamepads?.()[activeIndex] as
    | (Gamepad & { vibrationActuator?: { playEffect?: (t: string, p: object) => Promise<unknown> } })
    | null;
  gp?.vibrationActuator?.playEffect?.("dual-rumble", {
    startDelay: 0,
    duration,
    weakMagnitude: weak,
    strongMagnitude: strong,
  }).catch(() => {});
}

export function useGamepad(onAction: (action: InputAction) => void): GamepadState {
  const cb = useRef(onAction);
  cb.current = onAction;
  const [state, setState] = useState<GamepadState>({ connected: false, type: "generic", name: null });

  useEffect(() => {
    let raf = 0;
    const prev = new Map<string, boolean>();
    const nextRepeat = new Map<string, number>();
    const axisHeld = { x: 0, y: 0 };
    let lastId: string | null = null;

    const fire = (key: string, action: InputAction, pressed: boolean, now: number, repeat: boolean) => {
      const was = prev.get(key) ?? false;
      if (pressed && !was) {
        cb.current(action);
        nextRepeat.set(key, now + REPEAT_DELAY);
      } else if (pressed && was && repeat && now >= (nextRepeat.get(key) ?? Infinity)) {
        cb.current(action);
        nextRepeat.set(key, now + REPEAT_RATE);
      }
      prev.set(key, pressed);
    };

    const loop = () => {
      const now = performance.now();
      const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
      const gp = pads.find((p): p is Gamepad => !!p && p.connected) ?? null;

      if (gp) {
        activeIndex = gp.index;
        if (gp.id !== lastId) {
          lastId = gp.id;
          setState({ connected: true, type: detectControllerType(gp.id), name: gp.id });
        }

        // Butonlar
        for (const [idxStr, action] of Object.entries(BUTTON_MAP)) {
          const idx = Number(idxStr);
          const b = gp.buttons[idx];
          const pressed = !!b && (b.pressed || b.value > 0.5);
          fire(`b${idx}`, action, pressed, now, DIRECTIONS.includes(action));
        }

        // Sol analog (histerezisli)
        const ax = gp.axes[0] ?? 0;
        const ay = gp.axes[1] ?? 0;
        axisHeld.x = Math.abs(ax) > AXIS_PRESS ? Math.sign(ax) : Math.abs(ax) < AXIS_RELEASE ? 0 : axisHeld.x;
        axisHeld.y = Math.abs(ay) > AXIS_PRESS ? Math.sign(ay) : Math.abs(ay) < AXIS_RELEASE ? 0 : axisHeld.y;
        fire("axL", "left", axisHeld.x < 0, now, true);
        fire("axR", "right", axisHeld.x > 0, now, true);
        fire("axU", "up", axisHeld.y < 0, now, true);
        fire("axD", "down", axisHeld.y > 0, now, true);
      } else if (lastId !== null) {
        lastId = null;
        activeIndex = null;
        prev.clear();
        setState({ connected: false, type: "generic", name: null });
      }
      raf = requestAnimationFrame(loop);
    };

    const onConnect = (e: GamepadEvent) => {
      activeIndex = e.gamepad.index;
    };
    window.addEventListener("gamepadconnected", onConnect);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("gamepadconnected", onConnect);
    };
  }, []);

  return state;
}
