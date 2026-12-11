// Troca a voz dos Reels pela narração do Muse (voz Helio), em lote.
//   node scripts/video/trocar-voz.mjs [id ...] [--pasta C:/Users/<você>/Downloads]
// Procura na pasta Downloads o arquivo "Narração <id>.mp3" de cada Reel (sem id: todos os Reels da fila que tiverem mp3).
// Para cada um: guarda o MP4 antigo em fonte/original/, copia o mp3, encaixa a voz (voz_externa.py) e renderiza de novo.
//  - Reel do molde de cenas (fonte/cenas.json): as cenas acompanham o tempo da voz nova.
//  - Reel do molde antigo (só fonte/reel.html): a voz entra nos tempos atuais (--manter-tempos).
// A ficha de cada narração está em instagram/narracoes-muse.md.
import { existsSync, readdirSync, copyFileSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "../..");
const PY = resolve(RAIZ, "../../ferramentas/python/python.exe");
const i = process.argv.indexOf("--pasta");
const DOWN = i > -1 ? process.argv[i + 1] : join(homedir(), "Downloads");
const pedidos = process.argv.slice(2).filter((a, k, arr) => !a.startsWith("--") && arr[k - 1] !== "--pasta");
const env = { ...process.env, PYTHONUTF8: "1" };
const run = (cmd, args) => execFileSync(cmd, args, { cwd: RAIZ, stdio: "inherit", env });
const norm = (s) => s.normalize("NFC").toLowerCase();

const cal = JSON.parse(readFileSync(join(RAIZ, "calendario.json"), "utf8"));
const fila = cal.filter((e) => e.tipo === "reel" && e.status !== "publicado").map((e) => e.id);
const ids = pedidos.length ? pedidos : fila;
const arquivos = readdirSync(DOWN).filter((f) => f.toLowerCase().endsWith(".mp3"));

let feitos = 0;
for (const id of ids) {
  // aceita a cópia que o navegador numera ("Narração <id> (1).mp3") e usa a gravação mais nova
  const base = norm(`Narração ${id}`);
  const mp3 = arquivos.filter((f) => { const n = norm(f).replace(/\.mp3$/, ""); return n === base || /^ \(\d+\)$/.test(n.slice(base.length)) && n.startsWith(base); })
    .sort((a, b) => statSync(join(DOWN, b)).mtimeMs - statSync(join(DOWN, a)).mtimeMs)[0];
  if (!mp3) { if (pedidos.length) console.log(`${id}: falta "Narração ${id}.mp3" em ${DOWN}`); continue; }
  const pasta = join("posts", id);
  const fonte = join(RAIZ, pasta, "fonte");
  mkdirSync(join(fonte, "original"), { recursive: true });
  const atual = join(fonte, "original", "narracao-muse.mp3");
  if (!pedidos.length && existsSync(atual) && readFileSync(atual).equals(readFileSync(join(DOWN, mp3)))) continue; // já usa esta voz
  copyFileSync(join(DOWN, mp3), join(fonte, "original", "narracao-muse.mp3"));
  for (const f of readdirSync(join(RAIZ, pasta)).filter((f) => f.endsWith(".mp4"))) {
    const bk = join(fonte, "original", f.replace(/\.mp4$/, "-antonio.mp4"));
    if (!existsSync(bk)) copyFileSync(join(RAIZ, pasta, f), bk);
  }
  const rotArq = join(fonte, "roteiro.json");  // a voz do roteiro vai para o calendário no preparar
  const rot = JSON.parse(readFileSync(rotArq, "utf8"));
  if (rot.voz !== "Muse (Helio)") { rot.voz = "Muse (Helio)"; writeFileSync(rotArq, JSON.stringify(rot, null, 1) + "\n"); }
  const cenas = existsSync(join(fonte, "cenas.json"));
  console.log(`\n=== ${id} (${cenas ? "cenas" : "molde antigo"})`);
  run(PY, ["scripts/video/voz_externa.py", pasta, join(fonte, "original", "narracao-muse.mp3"), ...(cenas ? [] : ["--manter-tempos"])]);
  if (cenas) {
    run("node", ["scripts/video/reel-cenas.mjs", pasta, "--sem-voz"]);
  } else {
    const mp4 = readdirSync(join(RAIZ, pasta)).find((f) => f.endsWith(".mp4"));
    run(PY, ["scripts/video/trilha.py", pasta]);
    run("node", ["scripts/video/renderizar.mjs", join(pasta, "fonte", "reel.html"), join(pasta, mp4)]);
  }
  // o painel mostra a voz pelo calendário: marca a do Muse (antes ficava "Antonio" ou "falta a narração")
  const calAtual = JSON.parse(readFileSync(join(RAIZ, "calendario.json"), "utf8"));
  const e = calAtual.find((x) => x.id === id);
  const mp4 = readdirSync(join(RAIZ, pasta)).find((f) => f.endsWith(".mp4"));
  if (mp4 && existsSync(join(RAIZ, "media", id))) copyFileSync(join(RAIZ, pasta, mp4), join(RAIZ, "media", id, mp4));  // versão que o Instagram baixa
  if (e) {
    e.voz = "Muse (Helio)";
    writeFileSync(join(RAIZ, "calendario.json"), JSON.stringify(calAtual, null, 2));  // mesmo formato do ig.cal_save
  }
  feitos++;
}
console.log(`\n${feitos} Reel(s) com a voz do Muse.` + (feitos ? " Confira e envie ao GitHub." : ""));
