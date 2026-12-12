import { useEffect, useState } from "react";
import { getBattery } from "../lib/api";
import type { BatteryStatus } from "../types";

export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function useBattery(): BatteryStatus {
  const [b, setB] = useState<BatteryStatus>({ present: false, level: 1, charging: false });
  useEffect(() => {
    let alive = true;
    const tick = () => getBattery().then((s) => alive && setB(s)).catch(() => {});
    tick();
    const t = setInterval(tick, 30_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return b;
}
