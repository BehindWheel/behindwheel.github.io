"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import type { GeolocateControl, Map } from "maplibre-gl";

// The app keeps zoom and geo together: hidden while drive follows the driver,
// then revealed for five seconds after a gesture or zoom press. A new action
// restarts the window; the geo button itself does not.
const CONTROLS_VISIBLE_MS = 5_000;

type DriveControlsDeps = {
  mapRef: RefObject<Map | null>;
  geolocateRef: RefObject<GeolocateControl | null>;
  active: boolean;
  onInteract: (durationMs: number) => void;
};

export function useDriveControls({
  mapRef,
  geolocateRef,
  active,
  onInteract,
}: DriveControlsDeps) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reveal = useCallback(() => {
    if (!active) {
      return;
    }
    onInteract(CONTROLS_VISIBLE_MS);
    setVisible(true);
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setVisible(false);
    }, CONTROLS_VISIBLE_MS);
  }, [active, clearTimer, onInteract]);

  useEffect(() => {
    const map = mapRef.current;
    const geolocate = geolocateRef.current;
    if (!map) {
      return;
    }
    map.getContainer().classList.toggle("drive-controls-hidden", active && !visible);
    if (!geolocate) {
      return;
    }
    // removeControl also clears a previous one-shot dot/watch. The drive arrow
    // owns the position display until the driver asks for these controls.
    if (active && !visible) {
      if (map.hasControl(geolocate)) {
        map.removeControl(geolocate);
      }
    } else if (!map.hasControl(geolocate)) {
      map.addControl(geolocate, "bottom-right");
    }
  }, [active, geolocateRef, mapRef, visible]);

  useEffect(() => {
    if (!active) {
      return;
    }
    const map = mapRef.current;
    if (!map) {
      return;
    }
    const navigation = map
      .getContainer()
      .querySelector(".drive-zoom-controls");
    map.on("mousedown", reveal);
    map.on("touchstart", reveal);
    map.on("wheel", reveal);
    navigation?.addEventListener("click", reveal);
    return () => {
      map.off("mousedown", reveal);
      map.off("touchstart", reveal);
      map.off("wheel", reveal);
      navigation?.removeEventListener("click", reveal);
    };
  }, [active, mapRef, reveal]);

  useEffect(() => clearTimer, [clearTimer]);
}
