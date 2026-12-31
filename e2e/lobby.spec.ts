import { expect, test, type BrowserContext, type Page } from "@playwright/test";

async function createHost(page: Page) {
  await page.goto("/host");
  await page.getByRole("button", { name: "Crear sala" }).click();
  await expect(page.locator(".lobby-room-code")).toHaveText(/[A-Z2-9]{6}/);
  await expect(page.getByRole("img", { name: /código QR/i })).toBeVisible();
  return (await page.locator(".lobby-room-code").innerText()).trim();
}

async function joinPlayer(
  context: BrowserContext,
  code: string,
  nickname: string,
  destination = `/join?code=${code}`,
) {
  const page = await context.newPage();
  await page.goto(destination);
  await page.getByLabel("Tu apodo").fill(nickname);
  await page.getByRole("button", { name: /unirme/i }).click();
  await expect(page.getByRole("heading", { name: /ya estás en la fiesta/i })).toBeVisible();
  return page;
}

async function finishSlotAnimations(page: Page) {
  await page.locator(".player-slot.is-occupied").evaluateAll(async (slots) => {
    await Promise.all(
      slots.flatMap((slot) =>
        slot.getAnimations().map((animation) =>
          animation.finished.catch(() => undefined),
        ),
      ),
    );
  });
}

async function resetScroll(page: Page) {
  await page.evaluate(() => window.scrollTo(0, 0));
}

async function expectNoHorizontalOverflow(page: Page) {
  const dimensions = await page.evaluate(() => ({
    client: document.documentElement.clientWidth,
    scroll: document.documentElement.scrollWidth,
  }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
}

test("real lobby supports admission, avatar sync, recovery, leave and closure", async ({
  browser,
  page,
}) => {
  test.setTimeout(120_000);
  const code = await createHost(page);
  const extraContexts: BrowserContext[] = [];
  const destination = await page.locator(".lobby-join-url").innerText();
  expect(new URL(destination).pathname + new URL(destination).search).toBe(
    `/join?code=${code}`,
  );
  await resetScroll(page);
  await page.screenshot({ path: "test-results/lobby-empty.png", fullPage: true });
  expect(await page.locator(".player-slot").count()).toBe(16);

  const playerContext = await browser.newContext();
  const secondContext = await browser.newContext();
  try {
    const player = await joinPlayer(playerContext, code, "Luna", destination);
    const secondPlayer = await joinPlayer(secondContext, code, "Sol", destination);
    await expect(page.getByRole("img", { name: "Luna, conectado" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Sol, conectado" })).toBeVisible();
    await expect(page.locator(".lobby-count")).toHaveText("2 de 16 jugadores");
    await finishSlotAnimations(page);
    await resetScroll(page);
    await page.screenshot({ path: "test-results/lobby-partial.png", fullPage: true });

    await player.getByRole("button", { name: "Personalizar personaje" }).click();
    await player.getByRole("button", { name: "Amarillo" }).click();
    await player.getByRole("button", { name: "Aplicar personaje" }).click();
    await expect(page.locator(".player-slot.is-occupied .avatar-yellow")).toBeVisible();
    await player.reload();
    await expect(player.getByRole("heading", { name: /ya estás en la fiesta/i })).toBeVisible();
    await expect(player.locator(".waiting-avatar.avatar-yellow")).toBeVisible();
    await expect(page.locator(".lobby-count")).toHaveText("2 de 16 jugadores");
    await expect(page.getByRole("img", { name: "Luna, conectado" })).toHaveCount(1);

    await page.reload();
    await expect(page.locator(".lobby-room-code")).toHaveText(code);
    await expect(page.getByRole("img", { name: "Luna, conectado" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Sol, conectado" })).toBeVisible();

    await playerContext.setOffline(true);
    await expect(page.getByRole("img", { name: "Luna, desconectado" })).toBeVisible({
      timeout: 15_000,
    });
    await playerContext.setOffline(false);
    await expect(page.getByRole("img", { name: "Luna, conectado" })).toBeVisible({
      timeout: 20_000,
    });

    await secondPlayer.getByRole("button", { name: "Salir de la sala" }).click();
    await expect(page.getByRole("img", { name: "Sol, conectado" })).toHaveCount(0);
    await expect(page.locator(".lobby-count")).toHaveText("1 de 16 jugadores");

    const extraPlayers: Array<{ context: BrowserContext; page: Page }> = [];
    for (let index = 0; index < 15; index += 1) {
      const context = await browser.newContext();
      extraContexts.push(context);
      extraPlayers.push({
        context,
        page: await joinPlayer(context, code, `P${index + 1}`, destination),
      });
    }
    await expect(page.locator(".lobby-count")).toHaveText("16 de 16 jugadores");
    await finishSlotAnimations(page);
    await resetScroll(page);
    await page.screenshot({ path: "test-results/lobby-full.png", fullPage: true });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect
      .poll(() =>
        page
          .locator(".player-slot.is-occupied")
          .first()
          .evaluate((slot) => getComputedStyle(slot).animationName),
      )
      .toBe("none");

    await player.getByRole("button", { name: "Personalizar personaje" }).click();
    await player.setViewportSize({ width: 360, height: 800 });
    await player.screenshot({ path: "test-results/mobile-avatar-editor.png", fullPage: true });
    for (const viewport of [{ width: 360, height: 800 }, { width: 800, height: 360 }]) {
      await player.setViewportSize(viewport);
      await expectNoHorizontalOverflow(player);
      await expect(player.getByRole("button", { name: "Aplicar personaje" })).toBeVisible();
      await expect(player.getByRole("button", { name: "Salir de la sala" })).toBeVisible();
      const touchTargets = await player
        .locator(".avatar-customize-toggle, .avatar-choice-row button, .avatar-apply, .join-submit")
        .evaluateAll((targets) => targets.map((target) => target.getBoundingClientRect().height));
      expect(touchTargets.every((height) => height >= 48)).toBe(true);
    }
    await player.screenshot({ path: "test-results/mobile-avatar-editor-landscape.png", fullPage: true });

    await page.getByRole("button", { name: "Cerrar sala" }).click();
    await expect(player.getByRole("heading", { name: /la sala se cerró/i })).toBeVisible();
    await expect(page.getByRole("status")).toContainText("cerró correctamente");
    await Promise.all(
      extraPlayers.map((extraPlayer) =>
        expect(
          extraPlayer.page.getByRole("heading", { name: /la sala se cerró/i }),
        ).toBeVisible(),
      ),
    );
  } finally {
    for (const context of extraContexts) await context.close();
    await playerContext.close();
    await secondContext.close();
  }
});

test("invalid room code is explained and an expired session cannot be restored", async ({
  browser,
  page,
}) => {
  test.setTimeout(45_000);
  await page.goto("/join?code=ZZZZZZ");
  await page.getByLabel("Tu apodo").fill("Invitado");
  await page.getByRole("button", { name: /unirme/i }).click();
  await expect(page.getByRole("alert")).toContainText(/no encontramos esa sala/i);

  const host = await browser.newPage();
  const code = await createHost(host);
  const playerContext = await browser.newContext();
  try {
    const player = await joinPlayer(playerContext, code, "Breve");
    await host.context().setOffline(true);
    await expect(host.getByRole("status")).toBeVisible();
    await host.context().setOffline(false);
    await expect(host.locator(".lobby-room-code")).toHaveText(code);
    await playerContext.setOffline(true);
    await expect(host.getByRole("img", { name: "Breve, desconectado" })).toBeVisible();
    await expect(host.getByRole("img", { name: /lugar 1, disponible/i })).toBeVisible({ timeout: 15_000 });
    expect(
      await player.evaluate(() =>
        Object.keys(sessionStorage).some((key) =>
          key.startsWith("party:recovery:player:"),
        ),
      ),
    ).toBe(true);
    await playerContext.setOffline(false);
    await player.goto(`/join?code=${code}`);
    await expect
      .poll(() => player.locator("#entry-title").innerText(), {
        timeout: 5_000,
      })
      .toMatch(/reconectando|se perdió la conexión/i);
    await expect(player.getByRole("heading", { name: /ya estás en la fiesta/i })).toHaveCount(0);
    await expect(host.locator(".lobby-count")).toHaveText("0 de 16 jugadores");
  } finally {
    await host.getByRole("button", { name: "Cerrar sala" }).click().catch(() => undefined);
    await host.context().close();
    await playerContext.close().catch(() => undefined);
  }
});

test("host and mobile layouts fit all required viewport sizes", async ({ page }) => {
  await createHost(page);
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport);
    await expectNoHorizontalOverflow(page);
    await expect(page.locator(".lobby-room-code")).toBeVisible();
    await expect(page.getByRole("button", { name: "Cerrar sala" })).toBeVisible();
    await expect(page.locator(".player-slot")).toHaveCount(16);
  }
  await page.getByRole("button", { name: "Cerrar sala" }).click();
});
