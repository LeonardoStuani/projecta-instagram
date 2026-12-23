/* Reel 60 v2: o celular na mesa, a luz da janela andando. Três horas passam pela sombra; depois a cena volta no tempo com a resposta automática. */
import { criar, trilho, passo, lerp, clamp, E, TELA, THREE } from "../../../scripts/video/estudio3d.js";
import { LOGO, usa, fontes, ligar, amostras } from "../../../scripts/video/estudio3d-textos.js";
await fontes(); const est = criar({ canvas: document.getElementById("c"), amostras, luzSuave: 0.9 }); document.getElementById("logo").innerHTML = LOGO();
// janela com persiana: só a sombra aparece
const jan = new THREE.Group(), mj = new THREE.MeshBasicMaterial(), barra = (x, y, l, a) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, a, 0.3), mj); m.position.set(x, y, 0); m.castShadow = true; m.material.colorWrite = false; m.material.depthWrite = false; jan.add(m); };
for (let i = -6; i <= 6; i++) barra(0, i * 3.4, 46, 1.05); barra(0, 0, 1.6, 48); barra(-15, 0, 9, 48); barra(15, 0, 9, 48); est.cena.add(jan);
Object.assign(est.luz.shadow.camera, { left: -30, right: 30, top: 32, bottom: -32, near: 1, far: 130 }); est.luz.shadow.camera.updateProjectionMatrix(); est.luz.target.position.set(0, 0, 6);
const S = (p) => `${p} "Instrument Sans"`, { L, A } = TELA, VOLTA = 8.3, M2 = 3.0, M3 = 5.15, RESP = 9.9;
const quebra = (c, s, w) => { const o = []; let l = ""; for (const p of s.split(" ")) { if (l && c.measureText(l + " " + p).width > w) { o.push(l); l = p; } else l = l ? l + " " + p : p; } o.push(l); return o; };
const caixa = (c, x, y, l, a, r, f) => { c.beginPath(); c.roundRect(x, y, l, a, r); c.fillStyle = f; c.fill(); };
function balao(c, t, em, y, texto, hora, meu) {
  if (t < em) return y; const k = passo(t, em, em + 0.28, E.volta); c.font = S("500 58px"); const ls = quebra(c, texto, 700), l = Math.max(...ls.map((s) => c.measureText(s).width), 330) + 84, a = ls.length * 74 + 104, x = meu ? L - 44 - l : 44;
  c.save(); c.translate(meu ? L - 44 : 44, y + a); c.scale(k, k); c.translate(-(meu ? L - 44 : 44), -(y + a)); c.shadowColor = "rgba(20,50,30,.12)"; c.shadowBlur = 24; c.shadowOffsetY = 6; caixa(c, x, y, l, a, 44, meu ? "#CDEFC8" : "#fff"); c.shadowColor = "transparent"; c.fillStyle = "#15211A"; c.textAlign = "left"; ls.forEach((s, i) => c.fillText(s, x + 42, y + 82 + i * 74)); c.font = S("500 36px"); c.fillStyle = "#6F7B72"; c.textAlign = "right"; c.fillText(hora, x + l - 36, y + a - 28); c.restore(); return y + a + 32;
}
const min = trilho([[2.3, 0], [M2, 38], [3.3, 40], [M3, 183, "io"], [VOLTA - 0.1, 183], [VOLTA + 0.75, 0]]), rel = (t) => { const m = Math.round(722 + min(t)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };
function tela(c, t) {
  c.fillStyle = "#EEF1EA"; c.fillRect(0, 0, L, A); caixa(c, 0, 0, L, 330, 0, "#14532F"); c.font = S("600 46px"); c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(rel(t), 96, 96); caixa(c, 400, 38, 280, 78, 39, "#000"); caixa(c, 922, 58, 72, 36, 10, "#fff");
  c.beginPath(); c.arc(132, 234, 58, 0, 7); c.fillStyle = "#CFE3D2"; c.fill(); c.font = S("700 54px"); c.fillStyle = "#14532F"; c.textAlign = "center"; c.fillText("C", 132, 253); c.textAlign = "left"; c.fillStyle = "#fff"; c.font = S("700 52px"); c.fillText("Cliente novo", 222, 230); c.font = S("400 38px"); c.fillStyle = "#BFD8C6"; c.fillText(t > 7 && t < VOLTA + 0.2 ? "visto por último 15:05" : "online", 222, 282);
  let y = balao(c, 9, 0.0, 420, "Oi, vocês atendem hoje?", "12:02", false);
  if (t < VOLTA + 0.3) { const some = 1 - passo(t, VOLTA, VOLTA + 0.25); c.globalAlpha = some; y = balao(c, t, M2, y, "Alguém aí?", "12:40", false); balao(c, t, M3, y, "Obrigado, já resolvi com outra empresa.", "15:05", false); c.globalAlpha = 1; }
  else { if (t > RESP - 0.75 && t < RESP) { caixa(c, L - 44 - 230, y, 230, 120, 44, "#CDEFC8"); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(L - 214 + i * 56, y + 60 - 12 * Math.max(0, Math.sin(t * 12 - i * 0.9)), 14, 0, 7); c.fillStyle = "#4F7D5C"; c.fill(); } } y = balao(c, t, RESP, y, "Oi! Atendemos de segunda a sexta, das 8h às 18h, no Centro de Lages. Já te respondo por aqui.", "12:02 · automática", true); balao(c, t, RESP + 1.25, y, "Perfeito, eu espero!", "12:03", false); }
  caixa(c, 40, 2130, 850, 130, 65, "#fff"); c.font = S("400 50px"); c.fillStyle = "#8B948C"; c.textAlign = "left"; c.fillText("Mensagem", 96, 2212); c.beginPath(); c.arc(974, 2195, 65, 0, 7); c.fillStyle = "#1F8A4C"; c.fill(); c.beginPath(); c.moveTo(950, 2165); c.lineTo(1008, 2195); c.lineTo(950, 2225); c.lineTo(960, 2195); c.closePath(); c.fillStyle = "#fff"; c.fill();
}
const DIA = new THREE.Color(0xfff4e2), TARDE = new THREE.Color(0xffa35c), VERDE = new THREE.Color(0xa9cfae), corL = new THREE.Color();
const cz = trilho([[0, 3.6], [2.4, 3.5], [3.2, 2.9], [8, 2.9], [9.2, 3.1], [12.3, 3.1], [13.1, 4.2]]), cd = trilho([[0, 66], [2.4, 63], [3.2, 71], [8, 66], [9.2, 71], [12.3, 67], [13.1, 78], [15.8, 76]]), cl = trilho([[0, -10], [2.4, -7], [8, 5], [9.2, -6], [12.3, 3], [13.1, -6], [15.8, -2]]);
const dia = trilho([[0, 0], [2.3, 0.03], [M3 + 0.1, 1, "io"], [VOLTA - 0.1, 1.05], [VOLTA + 0.75, 0], [15.8, 0.05]]);
const vib = (t) => [0.05, M2, M3, RESP + 1.25].reduce((s, h) => s + (t > h && t < h + 0.42 ? Math.sin((t - h) * 150) * (1 - (t - h) / 0.42) : 0), 0);
function cena(t, a) {
  const k = dia(t), v = vib(t), an = lerp(-0.62, 0.78, k); // o sol anda da esquerda para a direita e desce
  a.luzPos.set(Math.sin(an) * 44, lerp(38, 24, k), lerp(16, 12, k)); jan.position.copy(a.luzPos).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, 3)); jan.lookAt(a.luzPos); a.luz.color.copy(corL.copy(DIA).lerp(TARDE, k * 0.85)); a.luz.intensity = lerp(3.6, 4.6, k); a.cena.environmentIntensity = lerp(0.42, 0.26, k);
  a.fundo.material.color.copy(VERDE); a.tomba.rotation.x = -Math.PI / 2; a.raiz.position.set(v * 0.05, 0.42, 12.2); a.raiz.rotation.y = 0.07 + v * 0.007;
  Object.assign(a.camera, { alvo: [0, 0, cz(t)], dist: cd(t), alto: 66, lado: cl(t) });
}
const tx = [usa("topo", 0), usa("gancho", 0, 2.35), usa("tres", M3 + 0.15, VOLTA - 0.15), usa("auto", VOLTA + 0.75, 12.35), usa("fim", 12.7), usa("logo", 13.2)], hora = document.getElementById("hora");
ligar(15.8, (t) => { est.quadro(t, cena, tela); tx.forEach((f) => f(t)); hora.textContent = rel(t); document.getElementById("topo").style.color = t > 4 && t < VOLTA + 0.4 ? "#F3F1EA" : "#111110"; });
