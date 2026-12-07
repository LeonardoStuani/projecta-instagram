import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("C:/Users/Leo Stuani/Downloads/PLANO/ferramentas/node/node_modules/playwright-core");
const b = await chromium.launch({ channel: "msedge", headless: true });
const p = await b.newPage({ viewport: { width: +(process.argv[3]||1440), height: +(process.argv[4]||900) }, deviceScaleFactor: +(process.argv[5]||1) });
await p.goto("https://eixosul.com", { waitUntil: "networkidle" });
await p.waitForTimeout(2500);
await p.screenshot({ path: process.argv[2] });
await b.close();
