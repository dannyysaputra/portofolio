import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { test, expect, expectNoHorizontalScroll } from "./fixtures";

const demo = '#projects [data-demo="arabicara"]';
const status = (page: Page) => page.locator(`${demo} [data-status]`);
const library = (page: Page) => page.locator(`${demo} [data-library]`);
const playAgain = (page: Page) => page.locator(`${demo} [data-go]`);
const note = (page: Page) => page.locator(`${demo} [data-note]`);
const word = (page: Page, index: number) => page.locator(`${demo} [data-words] button`).nth(index);
const wave = (page: Page) => page.locator(`${demo} [data-wave]`);
const lines = (page: Page) => page.locator(`${demo} [data-step] p`);
const states = (page: Page) =>
  page.locator(`${demo} [data-step]`).evaluateAll((els) => els.map((el) => el.getAttribute("data-state")));
const pressed = (page: Page) =>
  page.locator(`${demo} [data-words] button`).evaluateAll((els) => els.map((el) => el.getAttribute("aria-pressed")));
const bars = (page: Page) =>
  page.locator(`${demo} [data-wave] span`).evaluateAll((els) => els.map((el) => (el as HTMLElement).style.height));

const SILENT = "No Arabic voice on this device, so this preview is silent.";
const SAVE_MS = 600;
const TTS_MS = 900;
const STORE_MS = 600;
const PLAY_MS = 1700;

/** The prototype's bar heights for a word, worked out here on their own, not taken from the code under test. */
const expectedBars = (index: number) =>
  Array.from({ length: 26 }, (_, k) => `${10 + Math.round(Math.abs(Math.sin((k + 1) * (index + 2) * 1.7)) * 42)}px`);
const FLAT = Array.from({ length: 26 }, () => "4px");

/** Opens the home page and waits until its script has taken over the tabs. */
async function home(page: Page, path = "/") {
  await page.goto(path);
  await page.waitForFunction(() => {
    const first = document.querySelector('#projects [role="tab"]');
    return !!first && Object.keys(first).some((key) => key.startsWith("__reactProps"));
  });
}

/** Opens the Arabicara tab and waits until its demo (loaded on demand) is on screen. */
async function openArabicara(page: Page) {
  const tab = page.locator("#projects").getByRole("tab", { name: /^Arabicara/ });
  await expect(async () => {
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
  }).toPass();
  await expect(page.locator(`${demo} [data-words] button`)).toHaveCount(6);
}

/** Stops the page's timers before it loads; only `page.clock.runFor` moves them. Call before `home()`. */
async function stopClock(page: Page) {
  await page.clock.install();
  await page.clock.pauseAt(Date.now() + 60_000);
}

/**
 * Replaces the browser's speech engine with a recorder. `voices` is what it
 * says it has; `throws` makes `speak` fail. Every call lands in
 * `window.__speech`.
 */
async function fakeSpeech(page: Page, opts: { voices: { lang: string; name: string }[]; throws?: boolean }) {
  await page.addInitScript(({ voices, throws }) => {
    const calls: unknown[] = [];
    (window as unknown as { __speech: unknown[] }).__speech = calls;
    class Utterance {
      text: string;
      voice: { name: string } | null = null;
      lang = "";
      rate = 1;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance, configurable: true });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => {
          calls.push("getVoices");
          return voices;
        },
        speak: (u: Utterance) => {
          if (throws) throw new Error("speech engine failed");
          calls.push({ speak: u.text, voice: u.voice?.name, lang: u.lang, rate: u.rate });
        },
        cancel: () => calls.push("cancel"),
      },
    });
  }, opts);
}
const speech = (page: Page) => page.evaluate(() => (window as unknown as { __speech: unknown[] }).__speech);
const spoken = async (page: Page) => (await speech(page)).filter((call) => typeof call === "object");

// The plan's test.

test("Arabicara makes the audio for a word by itself and plays it on request", async ({ page }) => {
  await home(page, "/#projects");
  await openArabicara(page);
  await expect(page.locator(`${demo} [data-step][data-state="done"]`)).toHaveCount(3, { timeout: 6000 });
  await expect(page.locator(`${demo} [data-device]`)).toContainText("Words with audio in this sample: 1 of 6");
  await word(page, 1).click();
  await expect(page.locator(`${demo} [data-device]`)).toContainText("Words with audio in this sample: 2 of 6", { timeout: 6000 });
  await expect(page.getByRole("button", { name: "Play again" })).toBeEnabled({ timeout: 6000 });
  await page.getByRole("button", { name: "Play again" }).click();
  // Headless Chromium has no Arabic voice.
  await expect(page.getByText(SILENT)).toBeVisible();
  const arabic = page.locator(`${demo} [lang="ar"]`);
  // Six on the word buttons, one on the lesson screen.
  await expect(arabic).toHaveCount(7);
  for (const el of await arabic.all()) await expect(el).toHaveAttribute("dir", "rtl");
});

// Beyond the plan.

test("the pipeline walks its three steps at 600, 900 and 600ms, then plays for 1.7s", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  // Nothing has run yet.
  expect(await states(page)).toEqual(["idle", "idle", "idle"]);
  await expect(lines(page)).toHaveText(["Waiting for a word.", "No audio yet.", "Nothing to send yet."]);
  await expect(library(page)).toHaveText("No audio yet.");
  await expect(status(page)).toHaveText("Lesson");
  await expect(playAgain(page)).toBeDisabled();
  expect(await bars(page)).toEqual(FLAT);

  // The first run starts on the next tick after the demo appears: its zero
  // delay timer fires at the start of this millisecond, so the run is already
  // 1ms old when the step below is read.
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle"]);
  await expect(lines(page).nth(0)).toHaveText('Saving "kitab"...');
  await expect(status(page)).toHaveText("New word");
  expect(await pressed(page)).toEqual(["true", "false", "false", "false", "false", "false"]);
  await expect(page.locator(`${demo} .arabicara-lesson [lang="ar"]`)).toHaveText("كتاب");
  await expect(page.locator(`${demo} [data-latin]`)).toHaveText("kitab");
  await expect(page.locator(`${demo} [data-meaning]`)).toHaveText("book");

  await page.clock.runFor(SAVE_MS - 2);
  expect(await states(page)).toEqual(["on", "idle", "idle"]);
  expect(await bars(page)).toEqual(FLAT);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await expect(lines(page)).toHaveText(["Saved: kitab (book).", "Generating the audio...", "Nothing to send yet."]);
  await expect(wave(page)).toHaveAttribute("data-wave", "ready");
  expect(await bars(page)).toEqual(expectedBars(0));

  await page.clock.runFor(TTS_MS - 1);
  expect(await states(page)).toEqual(["done", "on", "idle"]);
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "done", "on"]);
  await expect(lines(page).nth(1)).toHaveText("Audio ready. Nobody had to record it.");
  await expect(lines(page).nth(2)).toHaveText("Storing the file...");

  await page.clock.runFor(STORE_MS - 1);
  await expect(library(page)).toHaveText("No audio yet.");
  await page.clock.runFor(1);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done"]);
  await expect(lines(page).nth(2)).toHaveText("Stored. The app can play it now.");
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
  await expect(status(page)).toHaveText("Playing");
  await expect(wave(page)).toHaveAttribute("data-wave", "playing");
  await expect(playAgain(page)).toBeDisabled();

  await page.clock.runFor(PLAY_MS - 1);
  await expect(status(page)).toHaveText("Playing");
  await page.clock.runFor(1);
  await expect(status(page)).toHaveText("Lesson");
  await expect(wave(page)).toHaveAttribute("data-wave", "ready");
  await expect(playAgain(page)).toBeEnabled();
  // The automatic run never speaks, so it never says it is silent either.
  await expect(note(page)).toHaveText("");
});

test("each word gets its own wave, drawn only once its audio exists", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  expect(await bars(page)).toEqual(expectedBars(0));
  await word(page, 3).click();
  await expect(page.locator(`${demo} [data-latin]`)).toHaveText("madrasa");
  await expect(wave(page)).toHaveAttribute("data-wave", "flat");
  expect(await bars(page)).toEqual(FLAT);
  await page.clock.runFor(SAVE_MS);
  await expect(wave(page)).toHaveAttribute("data-wave", "ready");
  expect(await bars(page)).toEqual(expectedBars(3));
  expect(expectedBars(3)).not.toEqual(expectedBars(0));
});

test("picking another word mid-run ends the old run for good", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  // The first run started at 0 and saved its word at 600; it is 1ms into making the audio.
  await page.clock.runFor(1 + SAVE_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await word(page, 2).click();
  await expect.poll(() => states(page)).toEqual(["on", "idle", "idle"]);
  await expect(lines(page).nth(0)).toHaveText('Saving "bayt"...');
  expect(await pressed(page)).toEqual(["false", "false", "true", "false", "false", "false"]);
  // At 1500 the old run's audio would be ready. By then the new run has saved
  // "bayt" (at 1201) and is making its audio until 2101.
  await page.clock.runFor(TTS_MS - 1);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await expect(lines(page)).toHaveText(["Saved: bayt (house).", "Generating the audio...", "Nothing to send yet."]);
  // At 2100 the old run would have stored its word; it must not count.
  await page.clock.runFor(STORE_MS);
  await expect.poll(() => states(page)).toEqual(["done", "on", "idle"]);
  await expect(lines(page).nth(1)).toHaveText("Generating the audio...");
  await expect(library(page)).toHaveText("No audio yet.");
  await expect(status(page)).toHaveText("New word");
  // Only the new word is ever stored.
  await page.clock.runFor(5000);
  await expect.poll(() => states(page)).toEqual(["done", "done", "done"]);
  await expect(lines(page).nth(0)).toHaveText("Saved: bayt (house).");
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
  await expect(page.locator(`${demo} [data-latin]`)).toHaveText("bayt");
  await expect(status(page)).toHaveText("Lesson");
});

test("a new word at any point of a run leaves nothing of the old one", async ({ page }) => {
  // A cancelled wait ends at once, so a run that forgot to check would write
  // straight after the click; this reads the screen right after each click.
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  const fresh = async (latin: string, count: string) => {
    await page.waitForTimeout(150);
    expect(await states(page)).toEqual(["on", "idle", "idle"]);
    await expect(lines(page)).toHaveText([`Saving "${latin}"...`, "No audio yet.", "Nothing to send yet."]);
    await expect(status(page)).toHaveText("New word");
    await expect(wave(page)).toHaveAttribute("data-wave", "flat");
    await expect(library(page)).toHaveText(count);
    await expect(playAgain(page)).toBeDisabled();
  };

  // While the first word is being saved.
  await page.clock.runFor(1 + SAVE_MS / 2);
  await word(page, 1).click();
  await fresh("ma'", "No audio yet.");

  // While the second word is being stored.
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS / 2);
  await expect.poll(() => states(page)).toEqual(["done", "done", "on"]);
  await word(page, 2).click();
  await fresh("bayt", "No audio yet.");

  // While the third word plays: it has audio, and the next word starts over.
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS + PLAY_MS / 2);
  await expect(status(page)).toHaveText("Playing");
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
  await word(page, 4).click();
  await fresh("shams", "No audio yet.");

  // Only the third and fifth words were ever stored.
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  await expect(library(page)).toHaveText("Words with audio in this sample: 2 of 6");
  await expect(status(page)).toHaveText("Lesson");
  await expect(lines(page).nth(0)).toHaveText("Saved: shams (sun).");
});

test("the story teaser glints once each word is stored, not before", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  const glint = page.locator(`${demo} [data-glint]`);
  await expect(glint).toHaveCount(0);
  // The first run starts at 0 (its zero-delay timer), so its word is stored at 2100.
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS - 1);
  await expect(glint).toHaveCount(0);
  await page.clock.runFor(1);
  await expect(glint).toHaveCount(1);
  await expect(page.locator(`${demo} [data-pinged]`)).toHaveCount(1);
});

test("a word that already has audio is not counted twice", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  await word(page, 0).click();
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS);
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
  await word(page, 5).click();
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS);
  await expect(library(page)).toHaveText("Words with audio in this sample: 2 of 6");
});

test("Play again does nothing while a word is being made", async ({ page }) => {
  await fakeSpeech(page, { voices: [{ lang: "ar-SA", name: "Arabic" }] });
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS);
  await playAgain(page).click({ force: true });
  await expect(status(page)).toHaveText("New word");
  await page.clock.runFor(TTS_MS);
  await expect.poll(() => states(page)).toEqual(["done", "done", "on"]);
  expect(await spoken(page)).toEqual([]);
  await expect(note(page)).toHaveText("");
});

test("with an Arabic voice, a visitor's click speaks the word; the automatic run never does", async ({ page }) => {
  await fakeSpeech(page, {
    voices: [
      { lang: "en-US", name: "English" },
      { lang: "ar-SA", name: "Arabic" },
      { lang: "ar-EG", name: "Arabic two" },
    ],
  });
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
  expect(await spoken(page)).toEqual([]);

  await playAgain(page).click();
  await expect(status(page)).toHaveText("Playing");
  expect(await spoken(page)).toEqual([{ speak: "كتاب", voice: "Arabic", lang: "ar-SA", rate: 0.8 }]);
  await expect(note(page)).toHaveText("");
  await expect(playAgain(page)).toBeDisabled();
  await page.clock.runFor(PLAY_MS);
  await expect(status(page)).toHaveText("Lesson");

  // A picked word speaks once its audio is stored, not before.
  await word(page, 4).click();
  await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS - 1);
  expect(await spoken(page)).toHaveLength(1);
  await page.clock.runFor(1);
  await expect.poll(() => spoken(page)).toHaveLength(2);
  expect((await spoken(page))[1]).toEqual({ speak: "شمس", voice: "Arabic", lang: "ar-SA", rate: 0.8 });
  // The previous sound is stopped before a new one starts.
  const calls = await speech(page);
  expect(calls[calls.length - 2]).toBe("cancel");
});

test("without speech at all, or when speech fails, the preview says it is silent and nothing breaks", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
  });
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  await expect(note(page)).toHaveText("");
  await playAgain(page).click();
  await expect(note(page)).toHaveText(SILENT);
  await expect(note(page)).toHaveAttribute("aria-live", "polite");
});

test("a speech engine that throws reads as silent", async ({ page }) => {
  await fakeSpeech(page, { voices: [{ lang: "ar", name: "Arabic" }], throws: true });
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
  await playAgain(page).click();
  await expect(note(page)).toHaveText(SILENT);
  await expect(status(page)).toHaveText("Playing");
});

test("a picked word reports a demo run; the automatic run and Play again do not", async ({ page }) => {
  const sent: unknown[] = [];
  await page.route("**/api/track", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 204, body: "" });
  });
  await home(page);
  await openArabicara(page);
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6", { timeout: 6000 });
  await expect(playAgain(page)).toBeEnabled({ timeout: 6000 });
  await playAgain(page).click();
  for (let i = 0; i < 6; i++) {
    await expect(word(page, i)).toHaveAttribute("data-track", "demo_run");
    await expect(word(page, i)).toHaveAttribute("data-track-location", "arabicara");
  }
  await expect(playAgain(page)).not.toHaveAttribute("data-track");
  expect(sent).toEqual([]);
  await word(page, 1).click();
  await expect.poll(() => sent).toEqual([{ event: "demo_run", location: "arabicara", path: "/" }]);
});

test("the word buttons show the word, its sound and its meaning, and work from the keyboard", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  const labels = await page.locator(`${demo} [data-words] button`).evaluateAll((els) =>
    els.map((el) => [el.querySelector('[lang="ar"]')?.textContent, el.querySelector("small")?.textContent]),
  );
  expect(labels).toEqual([
    ["كتاب", "kitab · book"],
    ["ماء", "ma' · water"],
    ["بيت", "bayt · house"],
    ["مدرسة", "madrasa · school"],
    ["شمس", "shams · sun"],
    ["قلم", "qalam · pen"],
  ]);
  await word(page, 4).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(`${demo} [data-latin]`)).toHaveText("shams");
  await expect(word(page, 4)).toHaveAttribute("aria-pressed", "true");
  await expect(word(page, 4)).toBeFocused();
});

test.describe("under reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the whole sequence is done at once and the wave does not move", async ({ page }) => {
    await home(page);
    await openArabicara(page);
    await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
    await expect(status(page)).toHaveText("Lesson");
    await expect(playAgain(page)).toBeEnabled();
    await word(page, 2).click();
    await expect(library(page)).toHaveText("Words with audio in this sample: 2 of 6");
    await expect(status(page)).toHaveText("Lesson");
    const look = await page.locator(`${demo} [data-wave]`).evaluate((el) => {
      el.setAttribute("data-wave", "playing");
      const bar = getComputedStyle(el.firstElementChild as Element);
      return { animation: bar.animationName, transition: bar.transitionDuration };
    });
    expect(look).toEqual({ animation: "none", transition: "0s" });
  });
});

test("the bars beat while the word plays, and settle when it ends", async ({ page }) => {
  await stopClock(page);
  await home(page);
  await openArabicara(page);
  await page.clock.runFor(1 + SAVE_MS + TTS_MS + STORE_MS);
  await expect(wave(page)).toHaveAttribute("data-wave", "playing");
  const animations = await page.locator(`${demo} [data-wave] span`).evaluateAll((els) =>
    els.slice(0, 2).map((el) => {
      const style = getComputedStyle(el);
      return [style.animationName, style.animationDelay];
    }),
  );
  expect(animations).toEqual([
    ["arabicara-beat", "0.2s"],
    ["arabicara-beat", "0s"],
  ]);
  await page.clock.runFor(PLAY_MS);
  await expect(wave(page)).toHaveAttribute("data-wave", "ready");
  await expect(page.locator(`${demo} [data-wave] span`).first()).toHaveCSS("animation-name", "none");
  // Ready bars are green (the colour fades in, so this waits for the end of it).
  await expect(page.locator(`${demo} [data-wave] span`).first()).toHaveCSS("background-color", "rgb(123, 214, 160)");
});

for (const width of [390, 768, 1180, 1440]) {
  test(`fits at ${width}px: no sideways scroll, the word and the button stay on the screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await stopClock(page);
    await home(page);
    await openArabicara(page);
    // The longest word, so the screen is tested at its widest content. The
    // click comes before the automatic run, which then does not start.
    await word(page, 3).click();
    await page.clock.runFor(SAVE_MS + TTS_MS + STORE_MS + PLAY_MS);
    await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6");
    await expect(page.locator(`${demo} [data-latin]`)).toHaveText("madrasa");
    await expectNoHorizontalScroll(page);
    const fit = await page.locator(`${demo} .device-screen`).evaluate((screen) => {
      const box = screen.getBoundingClientRect();
      const inside = (el: Element | null) => {
        const r = el!.getBoundingClientRect();
        return r.left >= box.left - 0.5 && r.right <= box.right + 0.5 && r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
      };
      const lesson = screen.querySelector(".arabicara-lesson") as HTMLElement;
      return {
        word: inside(lesson.querySelector('[lang="ar"]')),
        wave: inside(screen.querySelector("[data-wave]")),
        library: inside(screen.querySelector("[data-library]")),
        button: inside(screen.querySelector("[data-go]")),
        // The button sits at the foot of the screen, under a lesson that fills the rest.
        buttonAtFoot: box.bottom - screen.querySelector("[data-go]")!.getBoundingClientRect().bottom < 16,
        lessonOverflows: lesson.scrollWidth > lesson.clientWidth || lesson.scrollHeight > lesson.clientHeight,
      };
    });
    expect(fit).toEqual({ word: true, wave: true, library: true, button: true, buttonAtFoot: true, lessonOverflows: false });
    // Each word button is a full tap target.
    const heights = await page.locator(`${demo} [data-words] button`).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(44);
    // Two rows of three, as in the prototype. The mouse leaves first: a
    // hovered word lifts by 2px.
    await page.mouse.move(0, 0);
    // The lift eases back over 0.15s, so this waits for the rows to settle.
    const rows = () =>
      page.locator(`${demo} [data-words] button`).evaluateAll((els) => {
        const tops = els.map((el) => Math.round(el.getBoundingClientRect().top));
        return [new Set(tops.slice(0, 3)).size, new Set(tops.slice(3)).size, tops[3] > tops[0]];
      });
    await expect.poll(rows).toEqual([1, 1, true]);
  });
}

test("the demo passes the accessibility check before and after a run", async ({ page }) => {
  await home(page);
  await openArabicara(page);
  await expect(status(page)).toHaveAttribute("role", "status");
  const first = await new AxeBuilder({ page }).include(demo).analyze();
  expect(first.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.target).join(" ")}`)).toEqual([]);
  await expect(library(page)).toHaveText("Words with audio in this sample: 1 of 6", { timeout: 6000 });
  await expect(playAgain(page)).toBeEnabled({ timeout: 6000 });
  const after = await new AxeBuilder({ page }).include(demo).analyze();
  expect(after.violations.map((v) => `${v.id}: ${v.nodes.map((node) => node.target).join(" ")}`)).toEqual([]);
});
