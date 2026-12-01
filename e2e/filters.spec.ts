import { expect, test } from "@playwright/test";
import { ensureMapReady } from "./support/page";

test("turning repairs off hides their markers as well as the line", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await ensureMapReady(page);

  const repairs = page.locator('.sign-marker[data-kind="repairs"]');
  const firstRepair = repairs.first();
  const repairDot = firstRepair.locator(".marker-dot");
  await expect(firstRepair).toBeVisible();
  await expect(repairDot).toBeVisible();

  await page.getByRole("button", { name: "Показать фильтры" }).click();
  const toggle = page.getByRole("checkbox", { name: /Ремонты дорог/ });
  await toggle.uncheck();

  await expect(firstRepair).toHaveClass(/is-hidden/);
  await expect(firstRepair).toHaveCSS("opacity", "0");

  await toggle.check();
  await expect(firstRepair).toBeVisible();
  await expect(firstRepair).toHaveCSS("opacity", "1");
  await expect(repairDot).toBeVisible();
});
