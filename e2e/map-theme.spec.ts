import { expect, test } from "@playwright/test";
import { pickStationary } from "./support/cdn";
import { ensureMapReady, mapStyleLayerIds } from "./support/page";

test("zoom and geolocation controls sit at the right mid-height", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const controlsLocator = page.locator(".maplibregl-ctrl-bottom-right");
  const zoomLocator = page.locator(".drive-zoom-controls");
  const geolocateLocator = page.locator(".maplibregl-ctrl-geolocate");
  await expect(controlsLocator).toBeVisible();
  await expect(geolocateLocator).toHaveCSS("border-radius", "8px");
  await expect(geolocateLocator).toHaveCSS("overflow", "hidden");
  for (const [selector, asset] of [
    [".maplibregl-ctrl-zoom-in .maplibregl-ctrl-icon", "/icons/add.svg"],
    [".maplibregl-ctrl-zoom-out .maplibregl-ctrl-icon", "/icons/remove.svg"],
    [".maplibregl-ctrl-geolocate .maplibregl-ctrl-icon", "/icons/geo.svg"],
  ] as const) {
    const mask = await page
      .locator(selector)
      .evaluate((element) => getComputedStyle(element).maskImage);
    expect(mask).toContain(asset);
  }

  const map = await page.locator(".maplibregl-map").boundingBox();
  const controls = await controlsLocator.boundingBox();
  const zoom = await zoomLocator.boundingBox();
  const geolocate = await geolocateLocator.boundingBox();
  expect(map).not.toBeNull();
  expect(controls).not.toBeNull();
  expect(zoom).not.toBeNull();
  expect(geolocate).not.toBeNull();
  expect(zoom!.y + zoom!.height).toBeLessThanOrEqual(geolocate!.y);
  expect(geolocate!.y - (zoom!.y + zoom!.height)).toBeCloseTo(10, 0);
  expect(
    Math.abs(
      controls!.y + controls!.height / 2 - (map!.y + map!.height / 2),
    ),
  ).toBeLessThan(2);
  expect(map!.x + map!.width - (geolocate!.x + geolocate!.width)).toBeCloseTo(12, 0);
});

test("a dark-theme boot creates camera markers and basemap POIs", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const cam = await pickStationary();
  await page.goto(`/?marker=${cam.id}`);
  await ensureMapReady(page);
  await page.getByRole("button", { name: "Закрыть" }).click();
  await expect(page.locator(".sign-marker").first()).toBeAttached();

  const layerIds = await mapStyleLayerIds(page);
  expect(layerIds).toEqual(
    expect.arrayContaining(["poi_r1", "poi_r7", "poi_r20", "poi_transit"]),
  );

  // Start at the shared-link zoom (9), then reach the POI tier around 17.
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: "Zoom in" }).click();
  }
  await page.waitForTimeout(1_000);
  const sign = page
    .locator('.sign-marker[data-kind="stationary"]:not(.dot-mode)')
    .first();
  await expect(sign.locator(".marker-body")).toHaveCSS("visibility", "visible");
  await expect(sign.locator(".marker-body")).toHaveCSS("opacity", "1");
  await expect
    .poll(() =>
      sign.locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

  expect(errors.filter((error) => error.includes('Image "parking"'))).toEqual([]);
  expect(
    errors.filter((error) =>
      ["circle-11", "oneway", "wood-pattern"].some((name) =>
        error.includes(`Image "${name}"`),
      ),
    ),
  ).toEqual([]);
});

test("stationary camera dots keep their original theme colors", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await ensureMapReady(page);

  const markers = page.locator('.sign-marker[data-kind="stationary"].dot-mode');
  const dot = markers.first().locator(".marker-dot");
  await expect(dot).toBeVisible();
  await expect(dot).toHaveCSS("background-color", "rgb(24, 24, 27)");

  const markerCount = await markers.count();
  await page.getByRole("button", { name: "Показать фильтры" }).click();
  await page.locator(".panel-theme-row").click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(markers).toHaveCount(markerCount);
  await expect(dot).toHaveCSS("background-color", "rgb(35, 47, 52)");
  await expect(dot).toHaveCSS("border-top-color", "rgba(255, 255, 255, 0.4)");
});
