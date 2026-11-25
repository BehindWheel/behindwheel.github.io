import { useCallback, useRef, useState, type RefObject } from "react";
import type { Map } from "maplibre-gl";
import type { CdnData } from "@/lib/cdn";
import { DriveSession, type DriveState } from "@/lib/alerts/driveSession";

type DriveModeDeps = {
  mapRef: RefObject<Map | null>;
  dataRef: RefObject<CdnData | null>;
};

// The drive mode's React face: the session owns the GPS watch, the user
// arrow and the voice imperatively (like the marker tiers own the signs);
// React only mirrors its snapshot for the cards and the sign. The session
// ref survives re-renders, the state drives them.
export function useDriveMode({ mapRef, dataRef }: DriveModeDeps) {
  const [active, setActive] = useState(false);
  const [state, setState] = useState<DriveState | null>(null);
  const sessionRef = useRef<DriveSession | null>(null);

  // Ends the session without touching the map's controls: the teardown path,
  // where the map is about to die anyway. The session holds a marker on that
  // map, so it must stop before the map is removed — or its next GPS fix
  // touches a dead container. Returns whether a session was running.
  const stop = useCallback((restoreCamera = true): boolean => {
    const session = sessionRef.current;
    if (!session) {
      return false;
    }
    session.stop(restoreCamera);
    sessionRef.current = null;
    setActive(false);
    setState(null);
    return true;
  }, []);

  const pauseCamera = useCallback((durationMs: number) => {
    sessionRef.current?.pauseCamera(durationMs);
  }, []);

  // The toggle needs both the map and the data — without either there is
  // nothing to navigate against, so the tap stays a no-op. A session lives
  // until stopped or until the map's teardown stops it.
  const toggle = useCallback(() => {
    const map = mapRef.current;
    if (stop()) {
      return;
    }
    const data = dataRef.current;
    if (!map || !data) {
      return;
    }
    const session = new DriveSession(map, data, setState);
    sessionRef.current = session;
    session.start();
    setActive(true);
  }, [mapRef, dataRef, stop]);

  return { active, state, toggle, stop, pauseCamera };
}
