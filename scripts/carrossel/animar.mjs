// Carrossel animado: cada slide do slides.json vira um MP4 curto (1080x1350, 30 fps) com o texto entrando em camadas.
// Uso (na raiz do projeto):  node scripts/carrossel/animar.mjs posts/<pasta> [--dur 5] [--so 1,3]
// Saída: slide-01.mp4, slide-02.mp4… na pasta do post (os PNGs continuam). O preparar monta o carrossel com os vídeos.
// Mesmo modelo visual do carrossel estático (scripts/carrossel/modelo.html): só acrescenta o movimento.
import { createRequire } from "node:module";
import { readFileSync, existsSync, mkdirSync, rmSync, mkdtempSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const AQUI = dirname(fileURLToPath(import.meta.url));
const FERR = resolve(AQUI, "../../../../ferramentas");
const require = createRequire(import.meta.url);
const { chromium } = require(join(FERR, "node/node_modules/playwright-core"));
const opt = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : null; };
const pasta = process.argv[2];
if (!pasta) { console.error("Informe a pasta do post, ex.: posts/42-site-nao-vende"); process.exit(1); }
const BASE = resolve(pasta);
const { slides } = JSON.parse(readFileSync(join(BASE, "slides.json"), "utf-8"));
const DUR = Number(opt("--dur") || 5), FPS = 30;
const SO = opt("--so") ? opt("--so").split(",").map(Number) : null;
const ffmpeg = execFileSync(join(FERR, "python/python.exe"), ["-c", "import imageio_ffmpeg as f; print(f.get_ffmpeg_exe())"]).toString().trim();

const browser = await chromium.launch({ channel: "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
const MARCA = resolve(BASE, "../../marca/modelo.html");
const MODELO = /[\\/]clientes[\\/][^\\/]+[\\/]posts[\\/]/.test(BASE) && existsSync(MARCA) ? MARCA : join(AQUI, "modelo.html");
await page.goto(pathToFileURL(MODELO).href);
await page.waitForFunction(() => window.READY === true, null, { timeout: 60000 });

// Movimento: função pura do tempo (mesmo quadro sempre dá a mesma imagem).
await page.addStyleTag({ content: `
  .w{display:inline-block;will-change:transform,opacity}
  h1 em,.palavra em{background:linear-gradient(transparent 62%,rgba(240,78,18,.28) 62%) no-repeat 0 0/var(--hl,0%) 100%}
  .laranja h1 em,.laranja .palavra em{background-image:linear-gradient(transparent 62%,rgba(17,17,16,.22) 62%)}` });
await page.evaluate(() => {
  const ease = (p) => 1 - Math.pow(1 - p, 3);
  const back = (p) => { const c = 1.7; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
  const cl = (x) => Math.max(0, Math.min(1, x));
  window.prepararAnim = (ultimo) => {
    const s = document.getElementById("s");
    // título e palavra-conceito: palavra por palavra (mantém o itálico)
    s.querySelectorAll("h1,.palavra,.gancho").forEach((el) => {
      const parte = (n) => n.nodeType === 3
        ? n.textContent.split(/(\s+)/).map((w) => (/^\s+$/.test(w) || !w ? w : `<span class="w">${w}</span>`)).join("")
        : `<${n.nodeName.toLowerCase()}${n.className ? ` class="${n.className}"` : ""}>${[...n.childNodes].map(parte).join("")}</${n.nodeName.toLowerCase()}>`;
      el.innerHTML = [...el.childNodes].map(parte).join("");
    });
    const camadas = [];
    const add = (el, tipo) => el && camadas.push({ el, tipo });
    add(s.querySelector(".top"), "fade");
    add(s.querySelector(".kick"), "sobe");
    s.querySelectorAll(".num").forEach((e) => add(e, "pop"));
    const ws = [...s.querySelectorAll(".w")];
    s.querySelectorAll(".texto,.lista > div,.numeros > div,.foto,.caixa,.nota").forEach((e) => add(e, e.classList.contains("foto") ? "foto" : "sobe"));
    add(s.querySelector(".rod"), "fade");
    window._anim = { camadas, ws, ems: [...s.querySelectorAll("h1 em,.palavra em")], img: s.querySelector(".foto img"), pill: s.querySelector(".pill"), ultimo };
  };
  window.animar = (t) => {
    const A = window._anim;
    // palavras do título: entram primeiro (0,25 s), uma a cada 0,06 s
    const t0w = .25;
    A.ws.forEach((w, i) => {
      const p = cl((t - t0w - i * .06) / .45);
      w.style.opacity = cl(p * 1.6);
      w.style.transform = `translateY(${(1 - back(p)) * 50}px)`;
    });
    const fimW = t0w + A.ws.length * .06 + .3;
    // marca-texto sob o itálico, depois do título
    A.ems.forEach((em) => em.style.setProperty("--hl", cl((t - fimW) / .5) * 100 + "%"));
    let k = 0;
    A.camadas.forEach((c) => {
      const base = c.tipo === "fade" ? .05 : c.tipo === "pop" ? .15 : fimW + k++ * .16;
      const p = cl((t - base) / .5);
      if (c.tipo === "fade") { c.el.style.opacity = ease(p); return; }
      if (c.tipo === "pop") { c.el.style.opacity = cl(p * 2); c.el.style.transform = `scale(${.6 + .4 * back(p)})`; c.el.style.transformOrigin = "0 60%"; return; }
      c.el.style.opacity = ease(p);
      c.el.style.transform = `translateY(${(1 - ease(p)) * (c.tipo === "foto" ? 80 : 36)}px)`;
    });
    if (A.img) A.img.style.transform = `scale(${1 + .05 * cl(t / 5)})`;  // zoom lento na foto
    if (A.pill && A.ultimo) { const ph = Math.max(0, t - (fimW + k * .16 + .3)); A.pill.style.transform = `scale(${1 + .06 * Math.max(0, Math.sin(ph * 4.2)) * Math.exp(-ph * .5)})`; }
  };
});

for (let i = 0; i < slides.length; i++) {
  if (SO && !SO.includes(i + 1)) continue;
  const t = { ...slides[i] };
  if (t.foto && existsSync(join(BASE, t.foto))) t.foto = pathToFileURL(join(BASE, t.foto)).href;
  await page.evaluate(([t, n, tot]) => window.montar(t, n, tot), [t, i + 1, slides.length]);
  await page.evaluate((ult) => window.prepararAnim(ult), i + 1 === slides.length);
  const FR = mkdtempSync(join(tmpdir(), "carr-"));
  const N = Math.round(DUR * FPS);
  for (let f = 0; f < N; f++) {
    await page.evaluate((tt) => window.animar(tt), f / FPS);
    await page.screenshot({ path: join(FR, String(f).padStart(4, "0") + ".jpg"), type: "jpeg", quality: 92 });
  }
  const nome = `slide-${String(i + 1).padStart(2, "0")}.mp4`;
  // trilha muda (o Instagram aceita vídeo sem som no carrossel; a faixa silenciosa evita recusa de alguns players)
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(FR, "%04d.jpg"),
    "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "64k",
    "-movflags", "+faststart", join(BASE, nome)]);
  rmSync(FR, { recursive: true, force: true });
  console.log(nome, `(${DUR}s)`);
}
await browser.close();
