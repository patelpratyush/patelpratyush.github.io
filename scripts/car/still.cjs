// Photographs the running site's car for the fallback picture. Needs Playwright and sharp:
//   npm run dev, then node scripts/car/still.cjs http://localhost:3000
const { chromium } = require("playwright");
const sharp = require(require.resolve("sharp", { paths: [process.cwd()] }));

(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 760, height: 500 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => (localStorage.theme = "light"));
  await page.goto(`${process.argv[2]}/projects/f1-insight-hub`);
  await page.addStyleTag({
    content: `html, body { background: none !important } body * { visibility: hidden }
      .race-car { position: fixed; inset: 0 auto auto 40px; width: 645px; max-width: none } .race-car canvas { visibility: visible }`,
  });
  await page.waitForSelector('.race-car[data-state="live"]', { timeout: 60000, state: "attached" });
  await page.waitForTimeout(500);
  const shot = await page.screenshot({ omitBackground: true, clip: { x: 7.75, y: 0, width: 709.5, height: 352.5 } });
  const { size } = await sharp(shot).resize(1419, 705).webp({ quality: 84, alphaQuality: 90 }).toFile("public/car/still.webp");
  console.log("still.webp", size);
  await browser.close();
})();
