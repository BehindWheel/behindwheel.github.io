// The user's navigation arrow on the map, the web counterpart of the app's
// NavigationMarker: a DOM marker that turns to the bearing and glides between
// fixes. Like MarkerTiers, a plain class owning imperative map state.

import * as maplibregl from "maplibre-gl";
import { distanceBetween, type LatLng } from "./geo";

// The app's NavigationMarker animation: positions glide over 1400 ms, a jump
// past 300 m (a cold GPS fix, tunnel exit) snaps instead of flying. The camera
// shares this duration so the map never arrives before the arrow.
export const NAVIGATION_ANIMATION_MS = 1400;
const SNAP_DISTANCE = 300;

// The app's navigation marker is multi-colour artwork, not a theme icon, so
// it ships as its own SVG and keeps the original grey shadow, white edge and
// dark arrow. The inner wrapper carries the bearing rotation so the anchor
// stays on the point.
const ARROW_ARTWORK = "/icons/navigation-arrow.svg";

export class UserArrow {
  private marker: maplibregl.Marker | null = null;
  private arrow: HTMLElement | null = null;
  private verticalOffset = 0;
  // The glide: rAF interpolation between the previous fix and the new one,
  // restarted from the interpolated position when a fix lands mid-glide.
  private animation: { start: LatLng; end: LatLng; startedAt: number; frame: number } | null =
    null;

  constructor(private readonly map: maplibregl.Map) {}

  // Screen-space offset keeps the driver on the app's two-thirds line without
  // moving the map camera or changing padding for every other marker.
  setVerticalOffset(pixels: number): void {
    this.verticalOffset = pixels;
    if (this.marker) {
      this.marker.getElement().style.translate = `0 ${pixels}px`;
    }
  }

  // Puts the arrow on a fix: created by the first one, then turned to the
  // bearing and glided to the point — snapped instead when the driver stands
  // still (nothing to glide) or the jump is far.
  update(latLng: LatLng, bearing: number, moving: boolean): void {
    this.ensureMarker(latLng);
    if (this.arrow) {
      this.arrow.style.transform = `rotate(${Math.round(bearing)}deg)`;
    }
    const current = this.animation
      ? lerp(this.animation.start, this.animation.end, this.progress())
      : latLng;
    this.stopAnimation();
    if (distanceBetween(current, latLng) > SNAP_DISTANCE || !moving) {
      this.marker?.setLngLat([latLng.lng, latLng.lat]);
      return;
    }
    this.animation = {
      start: current,
      end: latLng,
      startedAt: performance.now(),
      frame: requestAnimationFrame(this.tick),
    };
  }

  remove(): void {
    this.stopAnimation();
    this.marker?.remove();
    this.marker = null;
    this.arrow = null;
  }

  private ensureMarker(at: LatLng): void {
    if (this.marker) {
      return;
    }
    const element = document.createElement("div");
    element.className = "drive-marker";
    element.style.translate = `0 ${this.verticalOffset}px`;
    const arrow = document.createElement("span");
    arrow.className = "drive-arrow";
    const artwork = document.createElement("img");
    artwork.src = ARROW_ARTWORK;
    artwork.alt = "";
    artwork.draggable = false;
    arrow.appendChild(artwork);
    element.appendChild(arrow);
    this.arrow = arrow;
    this.marker = new maplibregl.Marker({ element, anchor: "center" })
      .setLngLat([at.lng, at.lat])
      .addTo(this.map);
  }

  private progress(): number {
    return this.animation
      ? Math.min((performance.now() - this.animation.startedAt) / NAVIGATION_ANIMATION_MS, 1)
      : 1;
  }

  private tick = (): void => {
    if (!this.animation || !this.marker) {
      return;
    }
    const t = this.progress();
    const at = lerp(this.animation.start, this.animation.end, t);
    this.marker.setLngLat([at.lng, at.lat]);
    if (t < 1) {
      this.animation.frame = requestAnimationFrame(this.tick);
    } else {
      this.animation = null;
    }
  };

  private stopAnimation(): void {
    if (this.animation) {
      cancelAnimationFrame(this.animation.frame);
      this.animation = null;
    }
  }
}

function lerp(from: LatLng, to: LatLng, t: number): LatLng {
  return {
    lat: from.lat + (to.lat - from.lat) * t,
    lng: from.lng + (to.lng - from.lng) * t,
  };
}
