// Photographs the model from above for the small car beside the strands.
// Needs Playwright: node scripts/car/small.cjs, from the repository's root.
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require(require.resolve("sharp", { paths: [process.cwd()] }));

const [WIDTH, HEIGHT] = [900, 640];
const PAGE = `<!doctype html><style>*{margin:0}canvas{width:${WIDTH}px;height:${HEIGHT}px}</style><canvas></canvas>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script>
<script type="module">
  import { createCarScene } from "/lib/car-scene.js";
  const scene = await createCarScene(document.querySelector("canvas"), { signal: new AbortController().signal });
  scene.resize(${WIDTH}, ${HEIGHT});
  scene.shade(0); // the page casts its shadow, like the strands'
  scene.draw(-Math.PI, 0.92); // nose to the strands
  document.title = "ready";
</script>`;

(async () => {
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 2 });
  page.on("pageerror", (error) => console.error(error.message));
  await page.route("http://car.local/**", (route) => {
    const url = new URL(route.request().url()).pathname;
    if (url === "/") return route.fulfill({ contentType: "text/html", body: PAGE });
    const file = [`.${url}`, `.${url}.js`, `./public${url}`].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) return route.fulfill({ status: 404 });
    const contentType = { ".js": "text/javascript", ".webp": "image/webp" }[path.extname(file)] ?? "application/octet-stream";
    return route.fulfill({ contentType, body: fs.readFileSync(file) });
  });
  await page.goto("http://car.local/");
  await page.waitForFunction(() => document.title === "ready", null, { timeout: 50000 });
  const shot = await page.screenshot({ omitBackground: true });
  const car = await sharp(shot).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 24 }).toBuffer();
  // Four times the size it is shown at.
  const { size } = await sharp(car).resize(416, 192, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 88, alphaQuality: 92 }).toFile("public/car/small.webp");
  console.log("small.webp", size);
  await browser.close();
})();
