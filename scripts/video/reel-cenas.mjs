// Reel por cenas, do roteiro ao MP4, num comando só.
//   node scripts/video/reel-cenas.mjs posts/<pasta> [--so-html] [--preview 1,5,12] [--sem-voz]
// Lê posts/<pasta>/fonte/roteiro.json (falas, sfx, fim) e fonte/cenas.json ({serie, ilustrativo, cenas}),
// escreve fonte/reel.html (cenas.js + legendas.js), gera a voz (voz.py), a trilha (trilha.py) e renderiza
// posts/<pasta>/reel-<nome>.mp4. --sem-voz reaproveita a voz já gerada (quando só as cenas mudaram).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve, basename, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, "../..");
const PY = resolve(RAIZ, "../../ferramentas/python/python.exe");
const pasta = resolve(process.argv[2] || "");
const tem = (k) => process.argv.includes(k);
const opt = (k) => { const i = process.argv.indexOf(k); return i > -1 ? process.argv[i + 1] : null; };
if (!existsSync(join(pasta, "fonte", "cenas.json"))) { console.error("Falta fonte/cenas.json em", pasta); process.exit(1); }

const rot = JSON.parse(readFileSync(join(pasta, "fonte", "roteiro.json"), "utf8"));
const cenas = JSON.parse(readFileSync(join(pasta, "fonte", "cenas.json"), "utf8"));
cenas.fim = rot.fim;
const nome = basename(pasta).replace(/^\d+-reel-/, "").replace(/^\d+-/, "");

writeFileSync(join(pasta, "fonte", "reel.html"), `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Reel · ${nome}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@1&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../../scripts/video/base.css">
<link rel="stylesheet" href="../../../scripts/video/cenas.css">
</head>
<body>
<div class="palco"></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<script src="legendas.js"></script>
<script>window.CENAS = ${JSON.stringify(cenas, null, 1)};</script>
<script src="../../../scripts/video/cenas.js"></script>
<script src="../../../scripts/video/kit.js"></script>
</body>
</html>
`);
console.log("reel.html escrito.");
if (tem("--so-html")) process.exit(0);

const env = { ...process.env, PYTHONUTF8: "1" };
const run = (cmd, args) => execFileSync(cmd, args, { cwd: RAIZ, stdio: "inherit", env });
if (!tem("--sem-voz")) run(PY, ["scripts/video/voz.py", pasta]);
run(PY, ["scripts/video/trilha.py", pasta]);
const saida = join(pasta, `reel-${nome}.mp4`);
const extra = opt("--preview") ? ["--preview", opt("--preview")] : [];
run("node", ["scripts/video/renderizar.mjs", join(pasta, "fonte", "reel.html"), saida, ...extra]);
console.log(extra.length ? "Prévias salvas ao lado de " + saida : "Pronto: " + saida);
