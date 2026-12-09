// Recaptura os protótipos e roda o axe (WCAG A e AA) em cada um.
// Uso, com as dependências fora do repo:
//   mkdir -p /tmp/cap && echo '{"private":true}' > /tmp/cap/package.json
//   yarn --cwd /tmp/cap add playwright @axe-core/playwright
//   NODE_PATH=/tmp/cap/node_modules node design/capturar.cjs
const { chromium } = require("playwright");
const { default: AxeBuilder } = require("@axe-core/playwright");
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");

const dir = path.join(__dirname, "prototypes");
const out = path.join(__dirname, "screenshots");

(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  let failures = 0;
  for (const [label, width] of [
    ["desktop", 1280],
    ["390", 390],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    for (const file of fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".html"))
      .sort()) {
      await page.goto(pathToFileURL(path.join(dir, file)).href, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const font = await page.evaluate(() =>
        [...document.fonts].some((f) => f.family.includes("Geist") && f.status === "loaded"),
      );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      if (!font || overflow > 0 || violations.length) {
        failures++;
        console.log(label, file, {
          font,
          overflow,
          violations: violations.map(
            (v) =>
              `${v.id}: ${v.nodes
                .map((n) => n.target.join(" "))
                .slice(0, 4)
                .join(" | ")}`,
          ),
        });
      }
      await page.screenshot({
        path: path.join(out, `${file.replace(".html", "")}-${label}.png`),
        fullPage: true,
      });
    }
    await context.close();
  }
  await browser.close();
  console.log(failures ? `${failures} problema(s)` : "ok: fonte, largura e axe");
  process.exitCode = failures ? 1 : 0;
})();
