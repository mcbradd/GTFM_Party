import { expect, test } from "@playwright/test";

test("H02 a browser without peer data channels keeps solo play and never starts a room", async ({
  page,
}) => {
  await page.addInitScript(() => {
    for (const key of ["RTCPeerConnection", "webkitRTCPeerConnection", "mozRTCPeerConnection"])
      Object.defineProperty(window, key, { value: undefined });
  });
  const errors: string[] = [];
  let attempts = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("websocket", () => attempts++);
  page.on("request", (request) => {
    if (new URL(request.url()).hostname.endsWith(".peerjs.com")) attempts++;
  });
  const home = page.locator("#raceRoom[open]");
  const reason = page.getByText(/WebRTC/);
  const network = page.getByRole("button", {
    name: /^(Host a match|Host|Join|Watch|Sandbox)$/,
  });
  const code = page.getByLabel("Room code", { exact: true });
  const unavailable = async (value?: string) => {
    await expect(reason).toBeVisible();
    const note = page.locator(".roomNotice");
    expect(await note.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await expect(network).toHaveCount(0);
    await expect(page.getByRole("link", { name: "The Long Estuary" })).toHaveCount(0);
    if (value) {
      await expect(code).toHaveValue(value);
      await expect(code).not.toBeEditable();
      await code.focus();
      expect(
        await code.evaluate((el: HTMLInputElement) =>
          el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0),
        ),
      ).toEqual(value);
    }
  };
  await page.goto("./?online&action=host");
  await expect(home).toBeVisible();
  await unavailable();
  await home.getByRole("button", { name: "Demo", exact: true }).click();
  await expect(home).toBeHidden();

  await page.goto("./?online&action=join&code=0012");
  await unavailable("0012");
  await home.getByRole("button", { name: "Solo", exact: true }).click();
  await expect(home).toBeHidden();

  await page.goto("./?estuary=ABCDEF");
  await unavailable("ABCDEF");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(home).toBeVisible();
  await unavailable("ABCDEF");
  await page.goto("./?quick=ABCDEF&watch=1");
  await unavailable("ABCDEF");
  await page.getByRole("button", { name: "Solo with five CPUs" }).click();
  await expect(page.locator(".ferryMake")).toBeVisible({ timeout: 18000 });
  expect(attempts).toBe(0);
  expect(errors).toEqual([]);
});
