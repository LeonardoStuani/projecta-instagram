// Camada de emoções animadas (corações, patinhas, balão de pensamento, zzz, susto, risada, confete...) dos Reels
// de montagem. Para cada clipe com "emocoes" no montagem.json, captura os quadros transparentes (30 fps) em
// fonte/emocoes/cNN/0001.png... O montagem.py põe essa camada entre o vídeo e o texto da marca.
// Uso: node scripts/video/emocoes.mjs clientes/<slug>/posts/<pasta> [--previa 3]  (normalmente chamado pelo montagem.py)
// Exemplo de clipe:
//   {"arq": "acervo/x.mp4", "ini": 1, "dur": 3, "texto": "...",
//    "emocoes": [{"tipo": "balao", "x": 50, "y": 30, "cabeca": [55, 52], "texto": "Isso é *meu*?"},
//                {"tipo": "coracoes", "x": 50, "y": 70, "ini": 1.2}]}
// Tipos e campos: ver scripts/video/emocoes.html.
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require(join(AQUI, "../../../../ferramentas/node/node_modules/playwright-core"));

const BASE = resolve(process.argv[2] || "");
const M = JSON.parse(readFileSync(join(BASE, "fonte", "montagem.json"), "utf-8"));
const iPrev = process.argv.indexOf("--previa");
const PREVIA = iPrev > -1 ? Number(process.argv[iPrev + 1]) : null; // só 1 quadro por clipe, no segundo pedido
const OUT = join(BASE, "fonte", "emocoes");
if (!PREVIA) rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const clipes = M.clipes.map((c, k) => [k + 1, c]).filter(([, c]) => (c.emocoes ?? (c.emocao ? [c.emocao] : [])).length);
if (!clipes.length) { console.log("sem emoções"); process.exit(0); }

const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(pathToFileURL(join(AQUI, "emocoes.html")).href);
await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
for (const [k, c] of clipes) {
  const efeitos = c.emocoes ?? [c.emocao];
  const pasta = join(OUT, `c${String(k).padStart(2, "0")}`);
  mkdirSync(pasta, { recursive: true });
  const n = PREVIA != null ? 1 : Math.round(Number(c.dur) * 30);
  for (let f = 0; f < n; f++) {
    const t = PREVIA != null ? PREVIA : f / 30;
    await page.evaluate(([t, e]) => window.quadro(t, e), [t, efeitos]);
    await page.screenshot({ path: join(pasta, PREVIA != null ? "previa.png" : `${String(f + 1).padStart(4, "0")}.png`), omitBackground: true });
  }
  console.log(`c${k}: ${n} quadros`);
}
await browser.close();
