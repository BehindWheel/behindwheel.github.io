import { expect, test } from "@playwright/test";
import { pickStationary } from "./support/cdn";
import { ensureMapReady, mapStyleLayerIds } from "./support/page";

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
  await page.getByRole("button", { name: "Тёмная тема" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(markers).toHaveCount(markerCount);
  await expect(dot).toHaveCSS("background-color", "rgb(35, 47, 52)");
  await expect(dot).toHaveCSS("border-top-color", "rgba(255, 255, 255, 0.4)");
});
