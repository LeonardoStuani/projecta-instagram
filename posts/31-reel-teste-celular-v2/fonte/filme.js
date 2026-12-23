/* Reel 31 v2: um celular só, um plano contínuo. Os segundos contados na tela são segundos de verdade (o toque é em 4,9 s). */
import { criar, trilho, passo, lerp, clamp, E, TELA, THREE } from "../../../scripts/video/estudio3d.js";
const DUR = 25.13, TOQUE = 4.9, $ = (i) => document.getElementById(i), exp = new URLSearchParams(location.search).has("export");
await Promise.all(['800 100px "Bricolage Grotesque"', '700 60px "Bricolage Grotesque"', '400 30px "Instrument Sans"', '600 30px "Instrument Sans"', '700 30px "Instrument Sans"', 'italic 400 60px "Instrument Serif"'].map((f) => document.fonts.load(f)));
await document.fonts.ready;
const est = criar({ canvas: $("c"), amostras: exp ? 24 : 1 });

/* ---------- telas do celular (1080 x 2347) ---------- */
const { L, A } = TELA, D = (p) => `${p} "Bricolage Grotesque"`, S = (p) => `${p} "Instrument Sans"`;
const cx = (c, x, y, l, a, r, f) => { c.beginPath(); c.roundRect(x, y, l, a, r); c.fillStyle = f; c.fill(); };
const tx = (c, s, x, y, f, cor, al = "left") => { c.font = f; c.fillStyle = cor; c.textAlign = al; c.fillText(s, x, y); };
const barra = (c, url, prog, cursor) => {
  c.fillStyle = "#fff"; c.fillRect(0, 0, L, 330); tx(c, "19:00", 96, 96, S("600 46px"), "#111"); cx(c, 400, 38, 280, 78, 39, "#000");
  for (let i = 0; i < 4; i++) cx(c, 830 + i * 17, 92 - 12 - i * 9, 11, 12 + i * 9, 3, "#111"); cx(c, 922, 58, 72, 36, 10, "#111");
  cx(c, 48, 178, 984, 112, 56, "#EDEBE5"); tx(c, url, 120, 250, S("500 46px"), "#222"); if (cursor) { c.font = S("500 46px"); c.fillStyle = "#F04E12"; c.fillRect(124 + c.measureText(url).width, 204, 5, 60); }
  if (prog > 0 && prog < 1) { c.fillStyle = "#F04E12"; c.fillRect(0, 322, L * prog, 10); }
};
const roda = (c, t, y = 1180) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; c.save(); c.translate(540, y); c.rotate(a); c.globalAlpha = 0.12 + 0.88 * (((i - Math.floor(t * 12)) % 12 + 12) % 12) / 12; cx(c, -9, -92, 18, 48, 9, "#55514A"); c.restore(); } };
const dedo = (c, x, y, k, ap = 0) => { if (k <= 0) return; c.save(); c.globalAlpha = k; c.beginPath(); c.arc(x, y, 62 - ap * 12, 0, 7); c.fillStyle = "rgba(20,18,15,.34)"; c.fill(); c.lineWidth = 6; c.strokeStyle = "rgba(255,255,255,.92)"; c.stroke(); if (ap > 0 && ap < 1) { c.globalAlpha = k * (1 - ap); c.beginPath(); c.arc(x, y, 60 + ap * 110, 0, 7); c.lineWidth = 10; c.strokeStyle = "#F04E12"; c.stroke(); } c.restore(); };
const carregando = (c, t, p) => { c.fillStyle = "#fff"; c.fillRect(0, 0, L, A); roda(c, t); barra(c, "suaempresa.com.br", p); };

const TECLAS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function digitando(c, t) {
  c.fillStyle = "#fff"; c.fillRect(0, 0, L, A); const alvo = "suaempresa.com.br", n = Math.floor(clamp((t - 2.75) / 1.55) * alvo.length), s = alvo.slice(0, n);
  barra(c, s, 0, Math.floor(t * 2.5) % 2 === 0 || n < alvo.length);
  if (n > 3) { cx(c, 48, 380, 984, 150, 34, "#F6F4EF"); cx(c, 84, 415, 80, 80, 22, "#111110"); tx(c, "Sua Empresa", 196, 450, S("600 40px"), "#111"); tx(c, "suaempresa.com.br", 196, 500, S("400 34px"), "#777"); }
  c.fillStyle = "#D9D6CE"; c.fillRect(0, 1560, L, A - 1560); const ult = n < alvo.length && n > 0 ? alvo[n - 1] : "";
  TECLAS.forEach((l, j) => { const larg = 94, gap = 12, x0 = (L - l.length * (larg + gap) + gap) / 2; [...l].forEach((k, i) => { const on = k === ult; cx(c, x0 + i * (larg + gap), 1600 + j * 158, larg, 134, 16, on ? "#111110" : "#fff"); tx(c, k, x0 + i * (larg + gap) + larg / 2, 1684 + j * 158, S("500 52px"), on ? "#fff" : "#111", "center"); }); });
  cx(c, 230, 2074, 560, 134, 16, "#fff"); const ap = passo(t, TOQUE - 0.1, TOQUE, E.linear); cx(c, 806, 2074, 250, 134, 16, ap > 0 ? "#C53C08" : "#F04E12"); tx(c, "Abrir", 931, 2158, S("700 48px"), "#fff", "center");
  dedo(c, lerp(980, 931, passo(t, 4.35, 4.8, E.out)), lerp(2320, 2140, passo(t, 4.35, 4.8, E.out)), passo(t, 4.35, 4.6), passo(t, TOQUE - 0.06, TOQUE + 0.35, E.out));
}

function fechaAba(c, t) {
  c.fillStyle = "#CFCBC1"; c.fillRect(0, 0, L, A); const vazio = passo(t, 11.62, 11.95);
  c.globalAlpha = vazio; tx(c, "Nenhuma aba", 540, 1120, D("800 104px"), "#111110", "center"); tx(c, "aberta", 540, 1226, D("800 104px"), "#111110", "center"); c.globalAlpha = 1;
  const k = passo(t, 10.72, 11.12), f = passo(t, 11.36, 11.66, E.in), e = lerp(1, 0.7, k);
  c.save(); c.translate(540, A / 2 - f * 2500); c.rotate(-f * 0.1); c.scale(e, e); c.translate(-540, -A / 2); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 90 * k; c.beginPath(); c.roundRect(0, 0, L, A, 90 * k); c.fillStyle = "#fff"; c.fill(); c.shadowColor = "transparent"; c.clip(); carregando(c, t, 0.44); c.restore();
  dedo(c, 600, 1500 - f * 1500, passo(t, 11.05, 11.25) * (1 - passo(t, 11.6, 11.75)), 0);
}

/* site ruim: página de computador espremida no celular. O WhatsApp está em ZAPRUIM. */
const ZAPRUIM = [780, 1808];
const linhas = (c, arr, x, y, tam, alt, cor) => arr.forEach((s, i) => tx(c, s, x, y + i * alt, S(`400 ${tam}px`), cor));
const T1 = ["Bem-vindo ao site da nossa empresa.", "Há muitos anos no mercado, sempre", "buscando a satisfação dos clientes", "e a qualidade em todos os serviços.", "Navegue pelo menu acima e conheça", "um pouco mais da nossa história,", "nossa missão, visão e valores."];
function ruim(c, t) {
  c.fillStyle = "#E3E6EA"; c.fillRect(0, 0, L, A); const g = c.createLinearGradient(0, 330, 0, 520); g.addColorStop(0, "#3A5F93"); g.addColorStop(1, "#1D355A"); c.fillStyle = g; c.fillRect(0, 330, L, 190);
  tx(c, "SUA EMPRESA", 40, 425, "italic 700 54px Georgia", "#fff"); tx(c, "Qualidade e confiança", 42, 470, "italic 400 24px Georgia", "#C9D8EE");
  c.fillStyle = "#12233E"; c.fillRect(0, 520, L, 46); ["Home", "Empresa", "Missão", "Serviços", "Produtos", "Galeria", "Notícias", "Parceiros", "Fale conosco"].forEach((s, i) => tx(c, s, 28 + i * 118, 550, "400 18px Arial", "#fff"));
  cx(c, 28, 596, 1024, 330, 0, "#AEB9C7"); const g2 = c.createLinearGradient(28, 0, 1052, 0); g2.addColorStop(0, "#5E7FA8"); g2.addColorStop(1, "#93A9C2"); c.fillStyle = g2; c.fillRect(28, 596, 1024, 330);
  tx(c, "BEM-VINDO AO NOSSO SITE!", 540, 775, "700 46px Georgia", "#fff", "center"); tx(c, "Clique nas opções do menu para navegar", 540, 818, "400 22px Arial", "#fff", "center");
  for (let k = 0; k < 3; k++) { const x = 28 + k * 348; cx(c, x, 956, 328, 520, 0, "#fff"); c.fillStyle = "#1D355A"; c.fillRect(x, 956, 328, 38); tx(c, ["A EMPRESA", "SERVIÇOS", "NOTÍCIAS"][k], x + 12, 983, "700 18px Arial", "#fff"); linhas(c, T1, x + 12, 1024, 16.5, 25, "#444"); cx(c, x + 12, 1212, 304, 150, 0, ["#C7CFD8", "#B9C6D4", "#CDD3DA"][k]); linhas(c, T1.slice(1, 4), x + 12, 1392, 16.5, 25, "#444"); }
  for (let k = 0; k < 4; k++) cx(c, 28 + k * 261, 1506, 241, 160, 0, ["#B8C3CF", "#C6CCD3", "#AEBBC9", "#C2CAD3"][k]);
  c.fillStyle = "#12233E"; c.fillRect(0, 1700, L, A - 1700); ["Mapa do site", "Política", "Links úteis", "Trabalhe conosco"].forEach((s, i) => tx(c, s, 40, 1752 + i * 28, "400 16px Arial", "#8FA3C0"));
  ["Endereço: consulte", "Horário: consulte", "Webmail"].forEach((s, i) => tx(c, s, 300, 1752 + i * 28, "400 16px Arial", "#8FA3C0"));
  tx(c, "Contatos:", 620, 1780, "400 16px Arial", "#8FA3C0"); tx(c, "e-mail, fone, fax, whatsapp", 620, 1808, "400 16px Arial", "#8FA3C0"); tx(c, "© Todos os direitos reservados", 540, 2010, "400 16px Arial", "#6D82A3", "center");
  barra(c, "suaempresa.com.br", 0);
}
function bom(c, t) {
  c.fillStyle = "#F7F5EF"; c.fillRect(0, 0, L, A); cx(c, 64, 394, 62, 62, 18, "#1F4D3A"); tx(c, "Sua Empresa", 146, 441, D("700 46px"), "#111110"); cx(c, 760, 386, 256, 78, 39, "#DDEFE2"); tx(c, "Aberto agora", 888, 437, S("600 34px"), "#1F6A43", "center");
  tx(c, "Atendimento", 60, 640, D("800 138px"), "#111110"); tx(c, "no Centro", 60, 778, D("800 138px"), "#111110"); tx(c, "de Lages.", 60, 916, D("800 138px"), "#111110");
  const ap = passo(t, 16.62, 16.74, E.linear) - passo(t, 16.85, 17.05), k = 1 - 0.035 * ap; c.save(); c.translate(540, 1092); c.scale(k, k); cx(c, -480, -92, 960, 184, 92, ap > 0.3 ? "#128C4A" : "#1FAF5E"); tx(c, "Chamar no WhatsApp", 0, 22, S("700 64px"), "#fff", "center"); c.restore();
  cx(c, 60, 1256, 960, 500, 48, "#DFE8DC"); c.save(); c.beginPath(); c.roundRect(60, 1256, 960, 500, 48); c.clip(); c.lineCap = "round"; c.strokeStyle = "#fff"; [[28, 0, 1450, 1100, 1330], [28, 200, 1800, 640, 1200], [18, 620, 1800, 900, 1230], [18, 0, 1640, 1100, 1560]].forEach(([w, a, b, d, e]) => { c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }); cx(c, 700, 1590, 230, 120, 20, "#C3D8BE"); c.restore();
  c.beginPath(); c.arc(510, 1402, 44, Math.PI, 0); c.quadraticCurveTo(554, 1446, 510, 1500); c.quadraticCurveTo(466, 1446, 466, 1402); c.fillStyle = "#F04E12"; c.fill(); c.beginPath(); c.arc(510, 1404, 16, 0, 7); c.fillStyle = "#fff"; c.fill();
  tx(c, "Endereço", 60, 1846, S("600 40px"), "#7A766C"); tx(c, "Centro, Lages, SC", 1020, 1846, S("600 44px"), "#111110", "right"); c.fillStyle = "#DEDACF"; c.fillRect(60, 1886, 960, 3); tx(c, "Horário", 60, 1956, S("600 40px"), "#7A766C"); tx(c, "Seg a sex, 8h às 18h", 1020, 1956, S("600 44px"), "#111110", "right");
  barra(c, "suaempresa.com.br", 0);
  dedo(c, lerp(900, 640, passo(t, 16.15, 16.55, E.out)), lerp(1500, 1110, passo(t, 16.15, 16.55, E.out)), passo(t, 16.15, 16.35) * (1 - passo(t, 17.05, 17.25)), passo(t, 16.68, 17.1, E.out));
}
const GIRO1 = [2.0, 2.75], GIRO2 = [15.35, 16.05], GIRO3 = [17.3, 18.0], meio = (g) => (g[0] + g[1]) / 2;
function tela(c, t) {
  c.clearRect(0, 0, L, A);
  if (t < meio(GIRO1)) return carregando(c, t, 0.31 + 0.02 * t);
  if (t < TOQUE + 0.12) return digitando(c, t);
  if (t < 10.72) return carregando(c, t, 0.08 + 0.36 * (1 - Math.exp(-(t - TOQUE) * 0.8)));
  if (t < 12.35) return fechaAba(c, t);
  if (t < meio(GIRO2) || t >= meio(GIRO3)) {
    ruim(c, t); const e = passo(t, 12.35, 12.6); if (e < 1) { c.globalAlpha = 1 - e; c.fillStyle = "#fff"; c.fillRect(0, 332, L, A); c.globalAlpha = 1; }
    if (t < 15.4) { // o dedo procura e só depois acha a letrinha
      const x = trilho([[12.9, 820], [13.35, 260], [13.8, 760], [14.3, 480], [14.75, ZAPRUIM[0] + 40]])(t), y = trilho([[12.9, 1250], [13.35, 1130], [13.8, 1590], [14.3, 1790], [14.75, ZAPRUIM[1] + 62]])(t); dedo(c, x, y, passo(t, 12.85, 13.05) * (1 - passo(t, 14.55, 14.8)));
      const m = passo(t, 14.72, 15.02); if (m > 0) { c.beginPath(); c.ellipse(785, 1803, 45, 18, -0.06, -2.4, -2.4 + 6.7 * m); c.lineWidth = 4; c.lineCap = "round"; c.strokeStyle = "#FF6A2B"; c.stroke(); }
    } else if (t > 17.9 && t < 19.4) { [[18.0, 300, 780], [18.35, 760, 1300], [18.7, 420, 1590]].forEach(([a, x, y]) => dedo(c, x, y, passo(t, a, a + 0.1) * (1 - passo(t, a + 0.3, a + 0.5)), passo(t, a + 0.05, a + 0.45, E.out))); }
    const ap = passo(t, 19.0, 19.7); if (ap > 0) { c.fillStyle = `rgba(0,0,0,${0.94 * ap})`; c.fillRect(0, 0, L, A); }
    return;
  }
  bom(c, t);
}

/* ---------- cena ---------- */
const num = ["1", "2", "3", "4", "5", "6"].map((n) => { const g = est.letreiro(n, 13.6); g.position.z = -7.5; return g; });
const PAPEL = new THREE.Color(0xf3f1ea), LARANJA = new THREE.Color(0xf04e12), VERDE = new THREE.Color(0xcfe3d2), cor = new THREE.Color();
const [zx, zy] = est.ponto(...ZAPRUIM);
const FLUT = 0.55, BATE = 20.28;
const px = trilho([[2, 0], [2.75, 0], [5.25, 0], [5.95, 2.9], [10.6, 2.9], [11.25, 0]]);
const ry = trilho([[0, -0.36], [2.0, -0.2], [2.75, 6.283], [5.25, 6.283], [5.95, 5.93], [10.6, 6.03], [11.25, 6.283], [15.35, 6.283], [16.05, 12.566], [17.3, 12.62], [18.0, 18.85]]);
const cAlvoX = trilho([[12.75, 0], [13.6, 0], [14.75, zx], [15.3, zx], [15.95, 0]]);
const cAlvoY = trilho([[0, 12.7], [2.0, 12.4], [2.75, 6], [4.0, 6], [4.75, 5.8], [5.95, 6.3], [10.6, 6.3], [11.25, 6], [12.5, 6], [13.6, 7], [14.75, zy + FLUT - 0.25], [15.3, zy + FLUT - 0.25], [15.95, 6], [19.4, 6], [21.3, 6.2, "io"]]);
const cAlvoZ = trilho([[19.4, 0], [21.3, 3.2]]);
const cDist = trilho([[0, 51], [2.0, 48.5], [2.75, 78], [4.0, 77], [4.75, 73], [5.95, 78], [10.6, 75], [11.25, 77], [12.5, 76], [13.6, 44], [14.75, 12.5], [15.3, 12], [15.95, 78], [17.3, 75], [18.0, 77], [19.4, 75], [21.3, 84], [25.2, 81]]);
const cAlto = trilho([[0, 3], [2.75, 6], [12.5, 6], [13.6, 2], [15.3, 1], [15.95, 6], [19.2, 7], [21.3, 40], [25.2, 41]]);
const cLado = trilho([[0, 7], [2.0, 3], [2.75, -5], [4.75, 0], [5.95, 0], [10.6, 4], [12.5, -3], [13.6, 0], [15.95, 5], [17.3, 1], [19.4, -4], [21.3, -14], [25.2, -9]]);
function queda(t) { // tomba para a frente acelerando, bate e quica
  if (t < 19.55) return 0; if (t < BATE) return ((t - 19.55) / (BATE - 19.55)) ** 2.6 * Math.PI / 2;
  const u = t - BATE; return Math.PI / 2 - Math.abs(Math.sin(u * 11)) * 0.13 * Math.exp(-u * 8);
}
function cena(t, a) {
  const q = queda(t), solta = passo(t, 19.0, 19.5);
  a.raiz.position.set(px(t), lerp(FLUT + Math.sin(t * 1.7) * 0.13, 0.02, solta) + Math.sin(q) * 0.42, 0.42 * (1 - Math.cos(q)));
  const est1 = Math.exp(-clamp(t - 11.5, 0, 9) * 7) * (t > 11.5) * Math.sin((t - 11.5) * 26), sac = t > 18.65 && t < 19.5 ? Math.sin((t - 18.65) * 34) * 0.018 * passo(t, 18.65, 19.3) : 0;
  a.tomba.rotation.set(q - est1 * 0.05, 0, sac); a.gira.rotation.y = ry(t); a.gira.rotation.z = lerp(-0.045, 0, passo(t, 1.9, 2.75));
  a.logo.rotation.z = t > 19.7 ? Math.PI : 0;
  num.forEach((g, i) => { const n0 = TOQUE + 1 + i, sai = i === 5 ? 11.42 : n0 + 0.86, e = passo(t, n0 - 0.1, n0 + 0.2, E.volta), s = passo(t, sai, sai + 0.2, E.in); g.visible = t > n0 - 0.1 && s < 1; g.position.x = -7.5 + g.userData.larg / 2; g.rotation.x = -(1 - e) * 1.5 - s * 1.55; });
  const la = passo(t, 8.88, 9.02, E.linear) - passo(t, 12.15, 12.5), ve = passo(t, 15.65, 16.0) - passo(t, 17.45, 17.85);
  a.fundo.material.color.copy(cor.copy(PAPEL).lerp(LARANJA, clamp(la)).lerp(VERDE, clamp(ve)));
  const tr = (h, f) => (t > h ? Math.exp(-(t - h) * 9) * Math.sin((t - h) * 60) * f : 0), tre = tr(8.9, 0.22) + tr(BATE, 0.45);
  Object.assign(a.camera, { alvo: [cAlvoX(t), cAlvoY(t) + tre, cAlvoZ(t)], dist: cDist(t), alto: cAlto(t), lado: cLado(t), giro: tre * 0.01 });
}

/* ---------- textos por cima ---------- */
const grupos = []; { let g = []; const LEG = window.LEG; LEG.forEach((w, i) => { g.push(w); const p = LEG[i + 1]; if (!p || p.fala !== w.fala || /[.?!,]$/.test(w.w) || g.length === 3 || (g.length === 2 && g.map((x) => x.w).join(" ").length > 13)) { grupos.push({ p: g, s: g[0].s, e: g[g.length - 1].e }); g = []; } }); grupos.forEach((x, i) => { const n = grupos[i + 1]; x.ate = n ? Math.min(n.s, x.e + 0.45) : x.e + 0.12; }); }
let ult = "";
function textos(t) {
  const s = passo(t, 1.95, 2.25, E.in); $("gancho").style.cssText = `transform:translateY(${-s * 760}px);filter:blur(${s * (1 - s) * 40}px);visibility:${s < 1 ? "visible" : "hidden"}`;
  const macro = passo(t, 12.6, 12.8) - passo(t, 15.7, 15.95); $("topo").style.opacity = (1 - macro) * (1 - passo(t, 19.9, 20.2));
  const g = t < 21 ? grupos.find((x) => t >= x.s - 0.04 && t < x.ate) : null, h = g ? `<div>${g.p.map((w) => `<i class="${t >= w.s - 0.04 ? (t < w.e + 0.03 ? "ag" : "on") : ""}">${w.w.replace(/,$/, "")}</i>`).join("")}</div>` : "";
  if (h !== ult) $("leg").innerHTML = ult = h; if (g) $("leg").firstChild.style.transform = `scale(${lerp(0.9, 1, passo(t, g.s - 0.04, g.s + 0.12, E.out))})`;
  const en = (id, a, d = 60) => { const k = passo(t, a, a + 0.55, E.out); $(id).style.opacity = clamp(k * 1.6); $(id).style.transform = `translateY(${(1 - k) * d}px)`; $(id).style.visibility = k > 0 ? "visible" : "hidden"; };
  en("logo", 20.75); en("fim", 20.9, 90); en("com", 21.35, 90);
  const msg = "TESTE, 5 segundos", n = Math.floor(clamp((t - 21.95) / 1.15) * msg.length), k = passo(t, 23.45, 23.55) - passo(t, 23.65, 23.85);
  $("com").querySelector("b").innerHTML = (n ? `<u>${msg.slice(0, Math.min(5, n))}</u>${msg.slice(5, n)}` : `<span style="color:#8C877C">Comenta aqui</span>`) + (Math.floor(t * 2.5) % 2 ? "" : "<s></s>"); $("env").style.transform = `scale(${1 - 0.16 * k})`;
}
window.DUR = DUR; window.EST = est;
window.render = (t) => { est.quadro(t, cena, tela); textos(t); };
if (!exp) { let z = performance.now(); addEventListener("keydown", (e) => { if (e.key === "r") z = performance.now(); }); const f = () => { render(((performance.now() - z) / 1000) % DUR); requestAnimationFrame(f); }; f(); }
window.READY = true;
