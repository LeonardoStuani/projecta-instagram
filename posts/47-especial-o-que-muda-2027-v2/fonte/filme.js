/* Reel 47 v2: um painel de controle de 2027. Quatro teclas, quatro metas; no fim, as teclas M E T A digitam o comentário. */
import { criar, trilho, passo, lerp, clamp, E, THREE, RoundedBoxGeometry } from "../../../scripts/video/estudio3d.js";
import { LOGO, usa, fontes, ligar, amostras, FONTE } from "../../../scripts/video/estudio3d-textos.js";
await fontes(); const est = criar({ canvas: document.getElementById("c"), amostras, fone: false, brilho: 0.35 }); await est.carregarFonte(FONTE);
document.getElementById("logo").innerHTML = LOGO();
est.fundo.material.color.set(0xf04e12);
const std = (o) => new THREE.MeshStandardMaterial(o), CREME = new THREE.Color(0xf3efe4), LAR = new THREE.Color(0xf04e12);
const mesa = new THREE.Group(); est.cena.add(mesa);
const placa = new THREE.Mesh(new RoundedBoxGeometry(15.6, 1.5, 25.6, 8, 0.7), std({ color: 0x1a1918, roughness: 0.55, metalness: 0.2 })); placa.position.set(0, 0.75, 4.9); placa.castShadow = placa.receiveShadow = true; mesa.add(placa);
function tecla(l, x, z, tam, corLetra = 0x111110) {
  const g = new THREE.Group(), ge = new RoundedBoxGeometry(tam, 1.9, tam, 8, 0.5), p = ge.attributes.position; // topo mais estreito, como tecla de verdade
  for (let i = 0; i < p.count; i++) { const k = 1 - 0.17 * clamp((p.getY(i) + 0.95) / 1.9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } ge.computeVertexNormals();
  const mat = std({ color: CREME.clone(), roughness: 0.42, emissive: 0xf04e12, emissiveIntensity: 0 }), c = new THREE.Mesh(ge, mat); c.castShadow = c.receiveShadow = true;
  const ml = std({ color: corLetra, roughness: 0.6 }), t = est.texto3d(l, tam * 0.36, { prof: 0.05, chanfro: 0, mat: ml }); t.rotation.x = -Math.PI / 2; t.position.set(0, 0.98, tam * 0.06); g.add(c, t);
  const cava = new THREE.Mesh(new RoundedBoxGeometry(tam + 0.5, 0.3, tam + 0.5, 4, 0.12), std({ color: 0x0b0b0b, roughness: 0.8 })); cava.position.set(x, 1.42, z); cava.receiveShadow = true; mesa.add(cava);
  g.position.set(x, 2.55, z); mesa.add(g); return { g, mat, ml, y0: 2.55 };
}
const METAS = [["Ser achado", "no Google"], ["Sair da", "planilha"], ["Atender", "24 horas"], ["Responder", "no mesmo dia"]], BATE = [2.3, 4.2, 6.1, 8.0], Zs = [-4.9, -0.4, 4.1, 8.6];
const linhas = METAS.map((m, i) => { const k = tecla(String(i + 1), -5.05, Zs[i], 3.7), ma = std({ color: 0x6a665e, roughness: 0.7, emissive: 0xfff1e0, emissiveIntensity: 0 });
  m.forEach((s, j) => { const t = est.texto3d(s, 0.77, { prof: 0.04, chanfro: 0, mat: ma, esquerda: true }); t.traverse((o) => { o.castShadow = false; }); t.rotation.x = -Math.PI / 2; t.position.set(-2.35, 1.54, Zs[i] - 0.72 + j * 1.46); mesa.add(t); }); return { ...k, ma }; });
const LET = [..."META"].map((l, i) => tecla(l, -5.05 + i * 3.37, 14.4, 2.85)), DIG = [12.0, 12.25, 12.5, 12.75], NUM = 13.15;
const aperto = (t, a) => passo(t, a - 0.1, a, E.in) - passo(t, a + 0.09, a + 0.34, E.out);
const foco = (i) => Zs[i] * 0.72 + 1.6;
const cz = trilho([[0, 0.5], [1.5, 0.5], [2.2, foco(0)], [3.5, foco(0) + 0.3], [4.1, foco(1)], [5.4, foco(1) + 0.3], [6.0, foco(2)], [7.3, foco(2) + 0.3], [7.9, foco(3)], [9.3, foco(3) + 0.3], [10.1, 1.6], [11.1, 1.6], [11.9, 1.9], [15, 1.9]]);
const cd = trilho([[0, 86], [1.5, 83], [2.2, 68], [3.5, 66], [4.1, 68], [5.4, 66], [6.0, 68], [7.3, 66], [7.9, 68], [9.3, 66], [10.1, 90], [11.1, 88], [11.9, 90], [15, 87]]);
const cl = trilho([[0, -10], [1.5, -8], [2.2, -9], [3.5, -5], [4.1, 7], [5.4, 4], [6.0, -8], [7.3, -4], [7.9, 7], [9.3, 4], [10.1, -8], [11.9, -4], [15, 1]]);
const ce = trilho([[0, 48], [1.5, 50], [2.2, 56], [9.3, 56], [10.1, 52], [11.9, 52], [15, 53]]), cy = trilho([[0, 7.2], [1.5, 7.2], [2.2, 1.6], [9.3, 1.6], [10.1, 6.4], [11.1, 6.4], [11.9, 6.0]]);
function cena(t, a) {
  linhas.forEach((k, i) => { let p = aperto(t, BATE[i]), luz = passo(t, BATE[i] - 0.02, BATE[i] + 0.1); if (i === 1) p = Math.max(p, aperto(t, NUM));
    const so = passo(t, 10.0, 10.5), vivo = i === 1 ? lerp(1, passo(t, NUM - 0.02, NUM + 0.1), so) : 1 - so; luz *= vivo;
    if (t > 0.9 && t < 1.5) p = Math.max(p, 0.55 * Math.sin(clamp((t - 0.9 - i * 0.09) / 0.26) * Math.PI)); // ondinha no gancho
    k.g.position.y = k.y0 - p * 0.72; k.mat.color.copy(CREME).lerp(LAR, luz); k.mat.emissiveIntensity = luz * 0.35; k.ma.color.setHex(0x6a665e).lerp(CREME, luz); k.ma.emissiveIntensity = luz * 0.4; });
  LET.forEach((k, i) => { const p = aperto(t, DIG[i]), l = passo(t, DIG[i] - 0.02, DIG[i] + 0.1); k.g.position.y = k.y0 - p * 0.65; k.mat.color.copy(CREME).lerp(LAR, l); k.mat.emissiveIntensity = l * 0.35; });
  const tr = BATE.concat(NUM).reduce((s, h) => s + (t > h ? Math.exp(-(t - h) * 14) * Math.sin((t - h) * 70) * 0.07 : 0), 0);
  Object.assign(a.camera, { alvo: [0, cy(t) + tr, cz(t)], dist: cd(t), alto: ce(t), lado: cl(t) });
}
const tx = [usa("gancho", 0, 1.6), usa("uma", 9.9, 11.5), usa("fim", 11.75), usa("sub", 12.1), usa("logo", 12.4)];
ligar(15, (t) => { est.quadro(t, cena); tx.forEach((f) => f(t)); });
