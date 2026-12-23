import type * as maplibregl from "maplibre-gl";
import type { Theme } from "../theme";

/** The house-number symbol layer added over both vector basemaps (Liberty and dark-soft);
 *  the OFM tiles carry the `housenumber` source-layer, but neither upstream style draws it. */
export const HOUSE_NUMBER_LAYER_ID = "housenumber";

export function houseNumberLayer(theme: Theme): maplibregl.SymbolLayerSpecification {
  const dark = theme === "dark";
  return {
    id: HOUSE_NUMBER_LAYER_ID,
    type: "symbol",
    source: "openmaptiles",
    "source-layer": "housenumber",
    minzoom: 16,
    layout: {
      "text-field": ["get", "housenumber"],
      "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 16, 10, 19, 12],
      "text-max-width": 6,
    },
    paint: {
      "text-color": dark ? "#9aa2b1" : "#666666",
      "text-halo-color": dark ? "#1b1e24" : "#ffffff",
      "text-halo-width": 1,
      "text-halo-blur": 0.5,
    },
  } as unknown as maplibregl.SymbolLayerSpecification;
}
