/* Reel 49 v2: 2026 em letras gigantes; o 7 chega, derruba o 6 e estoura papel picado. Depois um aviãozinho de papel. */
import { criar, trilho, passo, lerp, clamp, E, THREE } from "../../../scripts/video/estudio3d.js";
import { LOGO, usa, fontes, ligar, amostras, FONTE } from "../../../scripts/video/estudio3d-textos.js";
await fontes(); const est = criar({ canvas: document.getElementById("c"), amostras, fone: false, brilho: 0.45 }); await est.carregarFonte(FONTE);
document.getElementById("logo").innerHTML = LOGO("#F3F1EA");
const FUNDO0 = new THREE.Color(0x16181f), FUNDO1 = new THREE.Color(0x2a2030); est.cena.environmentIntensity = 0.8;
const mat = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
const op = { prof: 2.2, chanfro: 0.32 }, d = (s, c) => { const g = est.texto3d(s, 8.2, { ...op, mat: mat(c) }); est.cena.add(g); return g; };
const n2 = d("2", 0xf3f1ea), n0 = d("0", 0xf3f1ea), n2b = d("2", 0xf04e12), n6 = d("6", 0xf04e12), n7 = d("7", 0xf04e12), HIT = 1.7;
const LUG = { n2: [-3.95, 17.0], n0: [3.95, 17.0], n2b: [-3.95, 6.6], n6: [3.95, 6.6] };
// papel picado: posição exata em qualquer instante (arrasto do ar + queda)
const N = 620, geo = new THREE.PlaneGeometry(0.42, 0.62), papel = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), N); papel.castShadow = true; papel.frustumCulled = false; est.cena.add(papel);
let sm = 20270101; const rnd = () => { sm |= 0; sm = (sm + 0x6d2b79f5) | 0; let x = Math.imul(sm ^ (sm >>> 15), 1 | sm); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const COR = [0xf04e12, 0xf3f1ea, 0xffb547, 0xff8a5c, 0xe7e4da].map((c) => new THREE.Color(c)), pp = [...Array(N)].map((_, i) => { const a = rnd() * 6.2832, v = 16 + rnd() * 52, on = i < 470; papel.setColorAt(i, COR[Math.floor(rnd() * 5)]); return { on, t0: on ? HIT : 2.2 + rnd() * 9.5, x: on ? 3 : (rnd() - 0.5) * 24, y: on ? 7 : 27, z: on ? 2 : (rnd() - 0.4) * 14, vx: on ? Math.cos(a) * v * 0.75 : 0, vy: on ? Math.sin(a) * v * 0.7 + 26 : 0, vz: on ? (rnd() - 0.25) * 34 : 0, q: 1.6 + rnd() * 1.9, k: 2.1 + rnd(), ax: rnd() * 6, ay: rnd() * 6, wx: (rnd() - 0.5) * 9, wy: (rnd() - 0.5) * 7, f: rnd() * 6 }; });
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V = new THREE.Vector3(), UM = new THREE.Vector3();
// aviãozinho de papel
const av = new THREE.BufferGeometry(); av.setAttribute("position", new THREE.Float32BufferAttribute([0,0,2.6, -1.7,0.35,-1.6, -0.18,0,-1.6,  0,0,2.6, 0.18,0,-1.6, 1.7,0.35,-1.6,  0,0,2.6, -0.18,0,-1.6, 0,-0.85,-1.6,  0,0,2.6, 0,-0.85,-1.6, 0.18,0,-1.6], 3)); av.computeVertexNormals();
const aviao = new THREE.Mesh(av, new THREE.MeshStandardMaterial({ color: 0xf7f4ec, roughness: 0.7, side: THREE.DoubleSide, flatShading: true })); aviao.castShadow = true; aviao.scale.setScalar(0.95); est.cena.add(aviao);
const rota = new THREE.CatmullRomCurve3([[-19, 6, 6], [-9, 10, 7], [0, 7.5, 8], [7, 11, 7], [2, 17.5, 6], [-6, 15, 6], [-3, 10, 8], [18, 20, 6]].map((p) => new THREE.Vector3(...p)));
const cy = trilho([[0, 11], [1.6, 11], [2.9, 6.5], [12.5, 6.5]]), cd = trilho([[0, 84], [1.5, 79], [1.72, 79], [2.9, 104], [12.5, 100]]), cl = trilho([[0, -13], [1.6, -6], [4.6, 9], [12.5, -5]]);
function cena(t, a) {
  const h = t - HIT, tremor = h > 0 ? Math.exp(-h * 6) * Math.sin(h * 46) : 0;
  [[n2, LUG.n2, 0.5], [n0, LUG.n0, 1.1], [n2b, LUG.n2b, -1.4]].forEach(([g, p, s], i) => { g.position.set(p[0] + tremor * s * 0.35, p[1] + Math.sin(t * 1.2 + i * 2) * 0.12, 0); g.rotation.set(tremor * 0.08 * s, Math.sin(t * 0.9 + i) * 0.07, tremor * 0.05 * s); });
  const u = clamp(h, 0, 2); n6.visible = u < 1.5; n6.position.set(LUG.n6[0] - 0 + u * 3, LUG.n6[1] + 10 * u - 30 * u * u, u * 26); n6.rotation.set(u * 5, -u * 2.2, -u * 3.4); if (h < 0) { n6.position.y += Math.sin(t * 1.2 + 5) * 0.12; const m = t > 1.1 ? Math.sin((t - 1.1) * 50) * 0.03 : 0; n6.rotation.z = m; }
  const e = passo(t, HIT - 0.42, HIT, E.in), as = h > 0 ? Math.exp(-h * 7) * Math.sin(h * 24) : 0; n7.visible = t > HIT - 0.45; n7.position.set(lerp(30, LUG.n6[0], e) - as * 0.9, LUG.n6[1] + Math.sin(t * 1.2 + 5) * 0.12, lerp(6, 0, e)); n7.rotation.set(0, lerp(-1.4, 0, e) + as * 0.25 + Math.sin(t * 0.9 + 3) * 0.07, lerp(-0.7, 0, e) + as * 0.1);
  pp.forEach((p, i) => { const s = t - p.t0; if (s <= 0) { M.makeScale(0, 0, 0); papel.setMatrixAt(i, M); return; } const ar = (1 - Math.exp(-p.k * s)) / p.k; V.set(p.x + p.vx * ar + Math.sin(s * 2 + p.f) * 0.5, p.y + p.vy * ar - p.q * Math.max(0, s - 0.25), p.z + p.vz * ar); const chao = V.y < 0.05; if (chao) V.y = 0.05; const sq = chao ? (p.y + p.vy / p.k) / p.q + 0.25 : s; EU.set(chao ? -Math.PI / 2 : p.ax + p.wx * sq, chao ? 0 : p.ay + p.wy * sq, chao ? p.ay : 0); M.compose(V, Q.setFromEuler(EU), UM.set(1, 1, 1)); papel.setMatrixAt(i, M); }); papel.instanceMatrix.needsUpdate = true;
  const k = clamp((t - 7.7) / 4.4); aviao.visible = k > 0 && k < 1; if (aviao.visible) { rota.getPointAt(k, aviao.position); aviao.lookAt(rota.getPointAt(Math.min(1, k + 0.01), new THREE.Vector3())); aviao.rotateZ(Math.sin(k * 14) * 0.5); }
  a.fundo.material.color.copy(FUNDO0).lerp(FUNDO1, passo(t, HIT, HIT + 0.5)); a.luz.intensity = 1.5 + (h > 0 ? 2.4 * Math.exp(-h * 5) + 0.7 : 0);
  Object.assign(a.camera, { alvo: [0, cy(t) + tremor * 0.4, 0], dist: cd(t), alto: 2, lado: cl(t), giro: tremor * 0.012 });
}
const som = document.getElementById("sombra"); const tx = [(t) => { som.style.opacity = passo(t, 2.2, 3); }, usa("feliz", 2.7, 7.0), usa("fim", 7.3), usa("sub", 7.7), usa("logo", 8.0)];
ligar(12.8, (t) => { est.quadro(t, cena); tx.forEach((f) => f(t)); });
