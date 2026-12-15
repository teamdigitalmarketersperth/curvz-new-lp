const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const url = pathToFileURL(path.join(root, "dist/index.html")).href;
const captures = path.join(__dirname, "captures");
fs.mkdirSync(captures, { recursive: true });
const sections = {
  header: "header",
  hero: ".hero",
  about: "#approach",
  treatments: "#treatments",
  technology: "#treatments figure",
  team: ".team",
  journey: ".journey",
  faq: "#faq",
  form: "#enquiry",
  locations: "#locations",
  closing: ".close",
  footer: "footer",
};
async function run() {
  const browser = await chromium.launch({
    channel: "chrome",
    chromiumSandbox: true,
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.route(/^https?:/, (r) => r.abort());
    for (const width of [
      1440, 390, 320, 360, 375, 414, 430, 768, 1024, 1280, 1366, 1536, 1920,
      2560,
    ]) {
      await page.setViewportSize({ width, height: width < 760 ? 844 : 960 });
      await page.goto(url);
      if ([390, 1440].includes(width)) {
        await page.evaluate(
          async (href) => {
            const link = document.querySelector("link[rel=stylesheet]");
            await new Promise((resolve, reject) => {
              link.onload = resolve;
              link.onerror = reject;
              link.href = href;
            });
          },
          pathToFileURL(path.join(__dirname, "before.css")).href,
        );
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(
            [...document.images].map((img) => {
              img.loading = "eager";
              return img.decode();
            }),
          );
        });
        await page.screenshot({
          path: path.join(captures, width + "-before.jpg"),
          fullPage: true,
          quality: 90,
        });
        await page.goto(url);
      }
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        );
      });
      await page.screenshot({
        path: path.join(captures, width + ".jpg"),
        fullPage: true,
        quality: 90,
      });
      const issues = await page.evaluate(() => {
        const failures = [];
        if (document.documentElement.scrollWidth > innerWidth)
          failures.push("overflow");
        if (
          getComputedStyle(document.documentElement).scrollBehavior !== "auto"
        )
          failures.push("motion");
        for (const el of document.querySelectorAll(".pill,button")) {
          if (el.hidden) continue;
          const style = getComputedStyle(el);
          if (style.borderRadius !== "9999px" || el.offsetHeight < 44)
            failures.push(el.outerHTML);
        }
        for (const field of document.querySelectorAll(
          "input:not([tabindex]),select,textarea",
        )) {
          if (field.getBoundingClientRect().right > innerWidth)
            failures.push(field.name);
        }
        for (const a of document.links) {
          if (a.hash && !document.querySelector(a.hash)) failures.push(a.href);
          if (
            a.matches("a.pill") &&
            a.href !== "https://curvz.com.au/book-appointment/"
          )
            failures.push(a.href);
        }
        return failures;
      });
      errors.push(...issues.map((i) => width + " " + i));
      if (width === 390 || width === 1440) {
        const capture = (name, el) =>
          el.screenshot({
            path: path.join(captures, width + "-" + name + ".png"),
          });
        for (const [name, selector] of Object.entries(sections)) {
          const el = page.locator(selector);
          await el.evaluate((node) => node.scrollIntoView({ block: "start" }));
          await capture(name, el);
        }
        if (width === 390) {
          await page.evaluate(() => window.scrollTo(0, 900));
          if (
            await page
              .locator("header")
              .evaluate((el) => Math.abs(el.getBoundingClientRect().top) > 1)
          )
            errors.push("sticky header");
          await capture("sticky-cta", page.locator("header"));
          await page.click("#menu");
          await capture("mobile-navigation", page);
          await page.keyboard.press("Escape");
        }
        for (const [i, button] of (
          await page.locator(".pill,button:visible").all()
        ).entries()) {
          await button.hover();
          await capture(i + "-hover", button);
          if (await button.isDisabled()) continue;
          await page.mouse.move(0, 0);
          await button.focus();
          await page.keyboard.press("Shift+Tab");
          await page.keyboard.press("Tab");
          if (
            !(await button.evaluate(
              (el) =>
                el === document.activeElement &&
                getComputedStyle(el).borderRadius === "9999px",
            ))
          )
            errors.push(width + " control " + i);
          await capture(i + "-focus", button);
        }
        await page.goto(url);
        await page.addScriptTag({
          path: require.resolve("axe-core/axe.min.js"),
        });
        const results = await page.evaluate(
          async () => (await axe.run()).violations,
        );
        fs.writeFileSync(
          "qa/axe-" + width + ".json",
          JSON.stringify(results, null, 2),
        );
        errors.push(...results.map((r) => r.id));
      }
    }
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(url);
      if (width === 390) {
        await page.click("#menu");
        await page.keyboard.press("Escape");
        assert(
          await page
            .locator("#menu")
            .evaluate((e) => document.activeElement === e),
        );
      }
      for (const id of ["treatments", "approach", "locations", "faq"]) {
        if (width === 390) await page.click("#menu");
        await page.click('nav a[href="#' + id + '"]');
        assert(page.url().endsWith("#" + id));
      }
      for (const item of await page.locator("details").all()) {
        const before = await item.evaluate((e) => e.open);
        await item.locator("summary").press("Enter");
        assert.notEqual(before, await item.evaluate((e) => e.open));
      }
    }
    // Load an isolated copy. Network requests are blocked even if the mock is removed.
    await page.addInitScript(() => {
      window.fetch = async () => ({
        ok: window.mockOK,
        json: async () => ({ received: true }),
      });
      const observer = new MutationObserver(() => {
        const form = document.querySelector("form");
        if (form) {
          form.dataset.endpoint = "/mock";
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true, subtree: true });
    });
    await page.goto(url);
    const submit = page.locator("form button");
    await page.fill("[name=name]", "Example Person");
    await page.fill("[name=email]", "bad");
    await page.fill("[name=phone]", "123");
    await page.selectOption("[name=interest]", "General Consultation");
    await page.selectOption("[name=clinic]", "Pimpama");
    assert.equal(await page.locator("form :invalid").count(), 2);
    await page.fill("[name=email]", "test@example.invalid");
    await page.fill("[name=phone]", "0400 000 000");
    await submit.click();
    await page.getByText(/couldn’t confirm/).waitFor();
    await page.evaluate(() => (window.mockOK = true));
    await submit.click();
    await page.getByText(/No appointment has been booked/).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run();
