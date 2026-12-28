import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = new URL(process.env.SITE ?? "http://127.0.0.1:4181/GTFM_Party/");
const { sha } = await (await fetch(new URL("build.json", site), { cache: "no-store" })).json();
if (process.env.RELEASE_SHA) assert.equal(sha, process.env.RELEASE_SHA);
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [1280, 800],
    [1024, 600],
    [521, 501],
    [560, 595],
    [375, 520],
    [320, 501],
    [320, 568],
    [360, 601],
    [390, 610],
    [520, 320],
    [521, 320],
    [568, 320],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 800,
      isMobile: width < 800,
    });
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const bundle = page.waitForResponse((response) =>
      /\/assets\/party-[\w-]+\.js$/.test(response.url()),
    );
    await page.goto(site.href);
    assert.ok((await (await bundle).text()).includes(sha));
    await page.locator("#raceRoom").waitFor();
    assert.match(
      await page.locator("#quickHelp").innerText(),
      /take turns.*all six.*jump.*turn left/i,
    );
    assert.match(await page.locator("#quickHelp").innerText(), /once per match/i);
    assert.match(
      await page.locator(".raceChoices").innerText(),
      /your own.*once per match.*all six/i,
    );
    assert.equal(await page.locator("#rotateDevice[open]").count(), 0, "Menu must work upright");
    const room = page.locator("#raceRoom");
    assert.match(await room.innerText(), /Explore/);
    assert.equal(await room.evaluate((el) => el.scrollTop), 0, "Initial focus hid the title");
    const quickBrief = room.locator(".homeQuick");
    const brief = await quickBrief.innerText();
    for (const rule of [/6 turns/i, /36 s/i, /40 s/i, /CPUs fill/i, /highest score wins/i])
      assert.match(brief, rule, "Explain Make & Race before opening it");
    assert.match(await room.locator(".homeJoin").innerText(), /Make & Race.*Join/i);
    assert(
      await room.locator("form").evaluate((form) => {
        const modes = [...form.querySelectorAll(".homeQuick, .raceChoices, .homeJoin")];
        return (
          modes[0].matches(".homeQuick") &&
          modes[1].matches(".raceChoices") &&
          modes[2].matches(".homeJoin")
        );
      }),
      "Both modes must precede the code field",
    );
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await room.evaluate((el) => el.scrollTop), 0, "Font loading scrolled the menu");
    const bottom = await room.evaluate((el) => el.getBoundingClientRect().bottom);
    const frame = await room.evaluate((el) => {
      const style = getComputedStyle(el);
      // The scrollport starts inside the border. A negative outline can draw
      // over any text or control as it passes the top and bottom edges.
      const border = Math.min(el.clientTop, el.offsetHeight - el.clientHeight - el.clientTop);
      return el.scrollHeight > el.clientHeight && parseFloat(style.outlineWidth)
        ? border + parseFloat(style.outlineOffset)
        : 0;
    });
    assert.ok(
      frame >= 0,
      `Menu frame overlaps the scrollport by ${-frame}px at ${width}x${height}`,
    );
    const instructions = await room.locator(".raceChoices").innerText();
    assert.match(instructions, /land before jumping again.*walls/i);
    assert.match(instructions, /hold Use.*release.*ends/i);
    assert.doesNotMatch(instructions, /hold Fly/i);
    for (const selector of ["#homeSettings", "#devPanel summary", ".homeQuick a", "#soloRace"]) {
      const box = await room.locator(selector).boundingBox();
      assert(
        box && box.y >= 0 && box.y + box.height <= Math.min(height, bottom) && box.height >= 44,
        `${selector} must be available before scrolling at ${width}x${height}`,
      );
    }
    for (const name of ["Host a match", "Solo", "Demo", "Sandbox", "Join", "Watch", "Settings"]) {
      const control = room.getByRole("button", { name, exact: true });
      await control.click({ trial: true });
      assert.ok((await control.boundingBox()).height >= 44, name);
    }
    for (const link of ["Studio", "Classic"])
      await room.getByRole("link", { name: link, exact: true }).click({ trial: true });
    await page.locator("#homeSettings").click();
    await page.getByRole("dialog", { name: "Settings", exact: true }).waitFor();
    assert.equal(await page.evaluate(() => !!document.fullscreenElement), false);
    await page.keyboard.press("Escape");
    await page.locator("#homeSettings:focus").waitFor();
    await page.locator("#devPanel summary").filter({ hasText: "Dev panel" }).click();
    await page.locator("#devPanel input[type=number]").waitFor();
    for (const name of ["#raceRoom", "#devPanel"])
      assert.ok(
        await page.locator(name).evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        `${name} overflow at ${width}`,
      );
    await page.goBack();
    await page.locator("#devPanel:not([open]) summary:focus").waitFor();
    await page.waitForFunction(
      () => {
        const dialog = document.querySelector("#raceRoom").getBoundingClientRect();
        const rect = document.querySelector("#devPanel summary").getBoundingClientRect();
        return rect.top >= dialog.top && rect.bottom <= dialog.bottom;
      },
      undefined,
      { timeout: 1500 },
    );
    const quick = room.getByRole("link", { name: "Make & Race", exact: true });
    assert.equal(await quick.count(), 1, "Missing Quick entry");
    assert.match(await room.innerText(), /spring/i);
    assert((await quick.boundingBox()).height >= 44);
    await quick.click();
    await page.locator(".makerEntry").waitFor();
    assert.equal(new URL(page.url()).searchParams.get("quick"), "1");
    for (const name of ["Host", "Solo with five CPUs", "Join", "Watch"]) {
      await page.getByRole("button", { name, exact: true }).click({ trial: true });
    }
    await page.locator(".makerBack").click();
    await room.waitFor();
    assert(!new URL(page.url()).searchParams.has("quick"));
    {
      const start = Date.now();
      await page.locator("#soloRace").click();
      await page.locator("time").filter({ hasText: /^↑/ }).waitFor({ timeout: 5000 });
      assert.ok(Date.now() - start < 5000);
      assert.equal(
        await page.locator("#rotateDevice[open]").count(),
        0,
        "Race started behind rotation gate",
      );
      if (height > width) {
        for (const key of "bri") await page.locator(`[data-letter="${key}"]`).tap();
        assert.equal(await page.getByLabel("Your crossing").inputValue(), "bri");
      }
    }
    assert.deepEqual(errors, []);
    console.log("H02", sha, width, height, "pass");
    await page.close();
  }
  for (const [width, height] of [
    [320, 501],
    [360, 640],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    await page.goto(site.href);
    await page.locator("#homeSettings").click();
    await page.getByLabel("Menu text size").selectOption("150");
    await page.getByRole("button", { name: "Apply", exact: true }).click();
    await page.reload();
    const room = page.locator("#raceRoom");
    await room.waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await room.evaluate((el) => getComputedStyle(el).fontSize), "24px");
    assert.equal(
      await room.evaluate((el) => el.scrollTop),
      0,
      "Saved text size hid the first mode",
    );
    assert.ok(
      await room.evaluate((el) => {
        const area = el.getBoundingClientRect();
        return [document.activeElement, el.querySelector(".homeQuick a")].every((node) => {
          const box = node.getBoundingClientRect();
          return box.top >= area.top && box.bottom <= area.bottom;
        });
      }),
      "Initial focus and Make & Race must stay on screen at 150%",
    );
    await room.locator("#soloRace").click({ trial: true });
    console.log("H02 enlarged", sha, width, height, "pass");
    await page.close();
  }
} finally {
  await browser.close();
}
