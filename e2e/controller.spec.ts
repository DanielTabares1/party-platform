import { expect, test } from "@playwright/test";

test("controller supports mouse, touch, concurrent contacts and lifecycle cleanup", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/__dev");
  await page.evaluate(() => {
    (window as typeof window & { controllerKeys?: string[] }).controllerKeys = [];
    document.addEventListener("keydown", (event) => (window as typeof window & { controllerKeys: string[] }).controllerKeys.push(`down:${event.key}:${event.code}`), true);
    document.addEventListener("keyup", (event) => (window as typeof window & { controllerKeys: string[] }).controllerKeys.push(`up:${event.key}:${event.code}`), true);
  });
  const a = page.getByRole("button", { name: "Botón A" });
  const b = page.getByRole("button", { name: "Botón B" });
  await expect(a).toHaveAttribute("data-pressed", "false");
  await a.hover();
  await page.mouse.down();
  await expect(a).toHaveAttribute("data-pressed", "true");
  await page.mouse.up();
  await expect(a).toHaveAttribute("data-pressed", "false");

  await page.context().grantPermissions(["clipboard-read"]);
  await page.setViewportSize({ width: 360, height: 800 });
  const boxA = await a.boundingBox();
  const boxB = await b.boundingBox();
  if (!boxA || !boxB) throw new Error("Controller buttons are not visible");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
    { id: 10, x: boxA.x + boxA.width / 2, y: boxA.y + boxA.height / 2 },
  ] });
  await expect(a).toHaveAttribute("data-pressed", "true");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(a).toHaveAttribute("data-pressed", "false");

  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [
    { id: 11, x: boxA.x + boxA.width / 2, y: boxA.y + boxA.height / 2 },
    { id: 22, x: boxB.x + boxB.width / 2, y: boxB.y + boxB.height / 2 },
  ] });
  await expect(a).toHaveAttribute("data-pressed", "true");
  await expect(b).toHaveAttribute("data-pressed", "true");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [
    { id: 22, x: boxB.x + boxB.width / 2, y: boxB.y + boxB.height / 2 },
  ] });
  await expect(a).toHaveAttribute("data-pressed", "true");
  await expect(b).toHaveAttribute("data-pressed", "false");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(a).toHaveAttribute("data-pressed", "false");
  await page.screenshot({ path: "test-results/controller-portrait.png", fullPage: true });

  await page.setViewportSize({ width: 800, height: 360 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/controller-landscape.png", fullPage: true });
  await a.focus();
  await expect(a).toBeFocused();
  await page.keyboard.down("Space");
  await expect(a).toHaveAttribute("data-pressed", "true");
  await page.keyboard.up("Space");
  await expect(a).toHaveAttribute("data-pressed", "false");
  await page.keyboard.press("Enter");
  await expect(a).toHaveAttribute("data-pressed", "false");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  expect(pageErrors).toEqual([]);
});
