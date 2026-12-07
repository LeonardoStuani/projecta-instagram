// Painel de 3 posts fixados: renderiza painel.html (3104x1350) e corta em 3 posts 1080x1350.
// Uso: node posts/39-painel-fixado/fonte/renderizar.mjs
// Saída na pasta do post: post-1.png (esquerda), post-2.png (meio), post-3.png (direita) e previa-perfil.png (como fica no perfil, recorte 3:4).
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const AQUI = dirname(fileURLToPath(import.meta.url));
const POST = join(AQUI, "..");
const require = createRequire(import.meta.url);
const { chromium } = require(join(AQUI, "../../../../../ferramentas/node/node_modules/playwright-core"));

const b = await chromium.launch({ channel: "msedge", headless: true });
const p = await b.newPage({ viewport: { width: 3104, height: 1350 } });
await p.goto(pathToFileURL(join(AQUI, "painel.html")).href);
await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
await p.waitForTimeout(500);
const recortes = [];
for (let i = 0; i < 3; i++) {
  const buf = await p.screenshot({ path: join(POST, `post-${i + 1}.png`), clip: { x: i * 1012, y: 0, width: 1080, height: 1350 } });
  recortes.push("data:image/png;base64," + buf.toString("base64"));
  console.log(`post-${i + 1}.png`);
}
// prévia do perfil: cada post mostrado no miolo 3:4 (1012x1350), com 3 px de vão, como no app
const pv = await b.newPage({ viewport: { width: 1012 * 3 + 6, height: 1350 } });
await pv.setContent(`<body style="margin:0;background:#000;display:flex;gap:3px">${recortes.map(s =>
  `<div style="width:1012px;height:1350px;overflow:hidden"><img src="${s}" style="margin-left:-34px"></div>`).join("")}</body>`);
await pv.screenshot({ path: join(POST, "previa-perfil.png") });
await b.close();
console.log("previa-perfil.png");
