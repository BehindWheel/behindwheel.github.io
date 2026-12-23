import { describe, expect, it } from "vitest";
import { HOUSE_NUMBER_LAYER_ID, houseNumberLayer } from "./houseNumbers";

describe("houseNumberLayer", () => {
  it("reads the housenumber source-layer from the vector basemap", () => {
    const layer = houseNumberLayer("light");

    expect(layer.id).toBe(HOUSE_NUMBER_LAYER_ID);
    expect(layer.source).toBe("openmaptiles");
    expect(layer["source-layer"]).toBe("housenumber");
    expect(layer.minzoom).toBe(16);
  });

  it("uses theme-specific text and halo colors", () => {
    const light = houseNumberLayer("light").paint as Record<string, unknown>;
    const dark = houseNumberLayer("dark").paint as Record<string, unknown>;

    expect(light["text-color"]).toBe("#666666");
    expect(light["text-halo-color"]).toBe("#ffffff");
    expect(dark["text-color"]).toBe("#9aa2b1");
    expect(dark["text-halo-color"]).toBe("#1b1e24");
  });
});
