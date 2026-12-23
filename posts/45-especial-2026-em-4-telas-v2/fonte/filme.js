/* Reel 45 v2: quatro telas reais viram objetos num estúdio escuro. No fim elas se juntam e viram S I T E. */
import { criar, passo, lerp, E, THREE, forma } from "../../../scripts/video/estudio3d.js";
import { LOGO, usa, fontes, ligar, amostras, FONTE } from "../../../scripts/video/estudio3d-textos.js";
await fontes(); const est = criar({ canvas: document.getElementById("c"), amostras, fone: false, brilho: 0.3 }); await est.carregarFonte(FONTE);
document.getElementById("logo").innerHTML = LOGO("#F3F1EA");
est.fundo.material.color.set(0x201f1e); est.luz.intensity = 1.7; est.cena.environmentIntensity = 0.55;
const L = 15.2, A = 9.5, P = 0.55, ld = new THREE.TextureLoader();
const telas = await Promise.all(["projecta", "eixosul", "mesa", "gestao"].map(async (n, i) => {
  const tx = await ld.loadAsync(`telas/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
  const g = new THREE.Group(), b = 0.1, ge = new THREE.ExtrudeGeometry(forma(L - 2 * b, A - 2 * b, 0.55), { depth: P - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 6, curveSegments: 24 }); ge.translate(0, 0, -(P - 2 * b) / 2);
  const c = new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ color: 0x3a3a3e, metalness: 1, roughness: 0.3 })); c.castShadow = true; g.add(c);
  const f = (l, a, r, z, m, v) => { const s = new THREE.ShapeGeometry(forma(l, a, r), 24), p = s.attributes.position, u = s.attributes.uv; for (let k = 0; k < p.count; k++) u.setXY(k, p.getX(k) / l + 0.5, p.getY(k) / a + 0.5); const q = new THREE.Mesh(s, m); q.position.z = z; if (v) q.rotation.y = Math.PI; g.add(q); return q; };
  f(L - 0.16, A - 0.16, 0.5, P / 2 + 0.004, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.25 }));
  f(L - 0.5, A - 0.5, 0.36, P / 2 + 0.01, new THREE.MeshBasicMaterial({ map: tx }));
  f(L - 0.16, A - 0.16, 0.5, P / 2 + 0.02, new THREE.MeshStandardMaterial({ color: 0, roughness: 0.1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.4 }));
  f(L - 0.16, A - 0.16, 0.5, -P / 2 - 0.004, new THREE.MeshStandardMaterial({ color: 0xf04e12, roughness: 0.5 }), true);
  const le = est.texto3d("SITE"[i], 5.4, { prof: 0.5, chanfro: 0.1, mat: new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.4 }) }); le.rotation.y = Math.PI; le.position.z = -P / 2 - 0.3; g.add(le);
  est.cena.add(g); return g; }));
/* poses: [x, y, z, rx, ry, rz, escala] */
const leque = (i) => [-1.7 + i * 0.95, 8.7 - i * 2.75, -3 + i * 2.2, -0.1, -0.42, 0.06, 0.76], fora = (d) => [d * 26, 12, 6, 0.15, d * 1.7, d * -0.2, 1], centro = [0, 9.2, 1, 0, 0, 0, 0.94], espera = (i) => [0, 9.4 - i * 1.4, -30 - i * 3, 0, 0, 0, 0.6];
const GR = [[-1, 1], [1, 1], [-1, -1], [1, -1]], grade = (i) => [GR[i][0] * 3.72, 5.7 + GR[i][1] * 2.5, 0, 0, 0, 0, 0.465], T0 = 1.75, D = 2.6, FIM = T0 + 4 * D; // 12,15
const mix = (a, b, k) => a.map((v, j) => lerp(v, b[j], k));
function pose(i, t) {
  const ini = T0 + i * D, sai = ini + D, d = i % 2 ? -1 : 1;
  let p = mix(leque(i), fora(d), passo(t, 1.3 + i * 0.05, 1.75 + i * 0.05, E.in));
  if (i === 0) p = leque(0);
  p = mix(p, centro, i === 0 ? passo(t, 1.45, 2.15) : passo(t, ini - 0.38, ini + 0.4, E.out));
  const v = (t - ini) / D; if (t > ini - 0.4 && t < sai + 0.6) { const k = passo(t, ini - 0.38, ini + 0.4, E.out) * (1 - passo(t, sai - 0.3, sai + 0.3)); p = [...p]; p[4] += k * d * lerp(-0.3, 0.16, v); p[3] += k * lerp(0.06, -0.05, v); p[2] += k * v * 2.2; }
  if (i < 3) p = mix(p, fora(-d), passo(t, sai - 0.28, sai + 0.25, E.io));
  const g = grade(i), e = FIM + i * 0.07; if (t > e - 0.05) { p = mix(i < 3 ? [g[0] * 3.4, g[1] + GR[i][1] * 9, -8, 0, GR[i][0] * 1.2, 0, 0.5] : p, g, passo(t, e, e + 0.75, E.out)); }
  const fl = FIM + 1.35 + i * 0.16; p = [...p]; p[4] += passo(t, fl, fl + 0.6, E.volta) * Math.PI; p[1] += Math.sin(t * 1.3 + i) * 0.09; return p;
}
function cena(t, a) {
  telas.forEach((g, i) => { const p = pose(i, t); g.position.set(p[0], p[1], p[2]); g.rotation.set(p[3], p[4], p[5]); g.scale.setScalar(p[6]); });
  const w = t / 16.5; Object.assign(a.camera, { alvo: [0, 5.6, 0], dist: lerp(76, 72, w), alto: 4, lado: lerp(-3, 3, w) });
}
const tx = [usa("topo", 0, 14.4), usa("gancho", 0, 1.4), usa("fim", FIM + 0.3), usa("sub", FIM + 2.1), usa("logo", FIM + 2.3)];
for (let i = 1; i < 5; i++) { const a = T0 + (i - 1) * D + 0.12, b = T0 + i * D - 0.28; tx.push(usa("b" + i, a, b)); }
ligar(16.5, (t) => { est.quadro(t, cena); tx.forEach((f) => f(t)); });
