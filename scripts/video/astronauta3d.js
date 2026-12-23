/* Astronauta da Projecta em 3D, articulado (22/12/2026). Altura ~9 unidades, frente = +z.
   Pés presos no chão (IK de quadril, joelho e tornozelo), calcanhar bate, sola assenta, ponta empurra; bacia sobe e desce,
   tronco e braços giram ao contrário das pernas e a cabeça se estabiliza. Tudo é função do tempo. */
import { THREE, RoundedBoxGeometry, clamp, lerp, passo, E } from "./estudio3d.js";
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const COXA = 0.98, CANELA = 0.95, TORNO = 0.74, QUADRIL = 2.5, PASSO = 1.62, LADO = 0.74;

export function astronauta(cena) {
  const g = new THREE.Group(); cena.add(g);
  const P = (o) => new THREE.MeshPhysicalMaterial(o), casco = P({ color: 0xe9e6e0, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 }), laranja = P({ color: 0xe9650f, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), escuro = P({ color: 0x1b1b1d, roughness: 0.38, clearcoat: 0.6 }), junta = P({ color: 0x8f8b86, roughness: 0.7 }), sola = P({ color: 0xf4f1ea, roughness: 0.6 }), vidro = P({ color: 0x030304, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.5, specularIntensity: 0.5 });
  const luz = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff9a2e).multiplyScalar(1.9) });
  const m = (geo, mat, pai, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; pai.add(q); return q; };
  const anel = (r, t, mat, pai, y, sx = 1, sz = 1) => { const q = m(new THREE.TorusGeometry(r, t, 14, 48), mat, pai, 0, y, 0); q.rotation.x = Math.PI / 2; q.scale.set(sx, sz, 1); return q; };
  const torno = (pts, mat, pai, o = {}) => { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); const c = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))); return m(new THREE.LatheGeometry(c.getPoints(48), 56, o.ini || 0, o.arco || 6.28319), mat, pai); };

  // tronco (origem na bacia)
  const tronco = new THREE.Group(); g.add(tronco); const PF = [[0.02, -0.42], [0.62, -0.36], [1.05, 0.05], [1.3, 0.65], [1.32, 1.25], [1.18, 1.85], [0.92, 2.3], [0.7, 2.52]];
  torno(PF, casco, tronco).scale.z = 0.88; anel(0.74, 0.13, escuro, tronco, 2.5); anel(1.31, 0.022, junta, tronco, 0.72, 1, 0.88);
  { // placa preta do peito com o P
    const c = document.createElement("canvas"); c.width = 760; c.height = 640; const k = c.getContext("2d"); k.fillStyle = "#1a1a1c"; k.beginPath(); k.moveTo(70, 40); k.lineTo(690, 40); k.quadraticCurveTo(735, 45, 728, 95); k.lineTo(668, 420); k.quadraticCurveTo(655, 480, 600, 512); k.lineTo(500, 575); k.quadraticCurveTo(470, 600, 430, 600); k.lineTo(330, 600); k.quadraticCurveTo(290, 600, 260, 575); k.lineTo(160, 512); k.quadraticCurveTo(105, 480, 92, 420); k.lineTo(32, 95); k.quadraticCurveTo(25, 45, 70, 40); k.fill();
    const mk = document.createElement("canvas"); mk.width = 760; mk.height = 640; const kk = mk.getContext("2d"); kk.drawImage(c, 0, 0); kk.globalCompositeOperation = "source-in"; kk.fillStyle = "#fff"; kk.fillRect(0, 0, 760, 640); kk.globalCompositeOperation = "destination-over"; kk.fillStyle = "#000"; kk.fillRect(0, 0, 760, 640);
    k.save(); k.translate(262, 130); k.scale(6.2, 6.2); k.fillStyle = "#f4f1ea"; k.fill(new Path2D("M2 14 L20 2 L38 14 V26 L14 40 V46 H2 Z M14 20 V31 L26 23 V18 L20 14 Z"), "evenodd"); k.fillStyle = "#F04E12"; k.fill(new Path2D("M16 36 L38 24 V36 L27 46 Z")); k.restore();
    const tx = new THREE.CanvasTexture(c), ta = new THREE.CanvasTexture(mk); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = ta.anisotropy = 16;
    for (const e of [0.035, 0.05, 0.065, 0.08]) { const q = torno([[1.22 + e, 0.42], [1.31 + e, 0.8], [1.32 + e, 1.25], [1.18 + e, 1.85], [0.98 + e, 2.2]], P({ map: tx, alphaMap: ta, alphaTest: 0.5, roughness: 0.32, clearcoat: 0.7 }), tronco, { ini: -0.86, arco: 1.72 }); q.scale.z = 0.88; q.castShadow = false; } }
  { const mo = new THREE.Group(); mo.position.set(0, 1.35, -1.42); tronco.add(mo); m(new RoundedBoxGeometry(1.75, 1.95, 0.85, 8, 0.34), casco, mo); m(new RoundedBoxGeometry(1.3, 0.9, 0.2, 6, 0.09), junta, mo, 0, 0.25, -0.42); for (const x of [-0.42, 0.42]) m(new RoundedBoxGeometry(0.42, 0.34, 0.14, 5, 0.06), laranja, mo, x, -0.55, -0.42);
    for (const x of [-0.78, 0.78]) { const c = new THREE.CatmullRomCurve3([V3(x, 2.05, -1.05), V3(x * 1.02, 2.34, -0.45), V3(x * 1.06, 2.1, 0.5), V3(x * 1.24, 1.5, 0.74), V3(x * 1.42, 0.85, 0.3), V3(x * 1.2, 0.7, -0.9)]); const q = m(new THREE.TubeGeometry(c, 60, 0.085, 10), laranja, tronco); q.scale.z = 1; } }

  // cabeça (origem no pescoço)
  const cab = new THREE.Group(); g.add(cab); const HY = 1.78, A = 2.12, B = 1.9, C = 1.98, cr = new THREE.Group(); cr.position.y = HY; cab.add(cr);
  const cas = m(new THREE.SphereGeometry(1, 96, 64), casco, cr); cas.scale.set(A, B, C);
  const noCasco = (az, el, d = 0) => V3(Math.sin(az) * Math.cos(el) * (A + d), Math.sin(el) * (B + d), Math.cos(az) * Math.cos(el) * (C + d));
  const remendo = (faz, faz2, ef, el0, d, bojo, mat, n = 2.6, nr = 24, na = 96) => { // superelipse sobre o casco
    const pos = [], ix = []; for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const r = i / nr, a = (j / na) * 6.28319, ca = Math.cos(a), sa = Math.sin(a), p = noCasco(faz + r * faz2 * Math.sign(ca) * Math.abs(ca) ** (2 / n), el0 + r * ef * Math.sign(sa) * Math.abs(sa) ** (2 / n), d + bojo * (1 - r ** 4)); pos.push(p.x, p.y, p.z); if (i && j) { const q = i * (na + 1) + j, u = q - na - 1; ix.push(u - 1, q - 1, u, u, q - 1, q); } }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(ix); ge.computeVertexNormals(); return ge; };
  m(remendo(0, 0.93, 0.62, -0.05, 0.015, 0.07, vidro), vidro, cr);
  { const pts = []; for (let j = 0; j < 90; j++) { const a = (j / 90) * 6.28319, ca = Math.cos(a), sa = Math.sin(a); pts.push(noCasco(0.95 * Math.sign(ca) * Math.abs(ca) ** (2 / 2.6), -0.05 + 0.64 * Math.sign(sa) * Math.abs(sa) ** (2 / 2.6), 0.01)); } m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 180, 0.1, 12, true), casco, cr); }
  const olhos = new THREE.Group(); cr.add(olhos); const ol = [-0.33, 0.33].map((az) => { const c = noCasco(az, 0.0, 0.1), h = new THREE.Group(); h.position.copy(c); h.lookAt(c.clone().multiply(V3(1.6, 0.6, 1.6)).add(c)); olhos.add(h); const no = m(new THREE.CapsuleGeometry(0.15, 0.2, 10, 28), luz, h); no.scale.z = 0.22; const arc = m(new THREE.TorusGeometry(0.21, 0.07, 12, 32, Math.PI), luz, h, 0, -0.08, 0); arc.scale.z = 0.35; no.castShadow = arc.castShadow = false; return { no, arc }; });
  for (const s of [-1, 1]) { const o = new THREE.Group(); o.position.set(s * 2.06, -0.12, -0.08); o.rotation.z = -s * Math.PI / 2; cr.add(o); m(new THREE.CylinderGeometry(0.72, 0.78, 0.34, 56), casco, o); anel(0.66, 0.1, casco, o, 0.17); const c = m(new THREE.CylinderGeometry(0.5, 0.56, 0.3, 48), laranja, o, 0, 0.16, 0); anel(0.44, 0.07, laranja, o, 0.31); }
  { const an = new THREE.Group(); an.position.set(1.62, 1.12, -0.3); an.rotation.z = -0.55; cr.add(an); m(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 28), laranja, an, 0, 0.12, 0); m(new THREE.CylinderGeometry(0.07, 0.08, 0.5, 16), casco, an, 0, 0.45, 0); m(new THREE.SphereGeometry(0.13, 24, 16), laranja, an, 0, 0.74, 0); }
  { const pts = []; for (let i = 0; i <= 40; i++) { const e = lerp(0.62, 2.5, i / 40); pts.push(V3(0, Math.sin(e) * (B + 0.002), Math.cos(e) * (C + 0.002))); } m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.017, 6), junta, cr).castShadow = false; }

  // membros: cada peça nasce na junta e desce por -y
  const membro = (r0, r1, L, dobra) => { const h = new THREE.Group(); g.add(h); torno([[0.02, 0.36], [r0 * 0.8, 0.22], [r0, -0.12], [lerp(r0, r1, 0.5) * 1.02, -L * 0.5], [r1, -L + 0.1], [r1 * 0.9, -L - 0.12], [0.02, -L - 0.2]], casco, h); for (const y of dobra) anel(lerp(r0, r1, -y / L) * 1.0, 0.026, junta, h, y); return h; };
  const mao = (s) => { const h = new THREE.Group(); g.add(h); anel(0.4, 0.13, laranja, h, 0.02); const pa = m(new THREE.SphereGeometry(0.46, 36, 24), laranja, h, 0, -0.42, 0); pa.scale.set(0.98, 1.05, 0.66); const dedos = [-0.3, -0.1, 0.1, 0.3].map((x, i) => { const d = new THREE.Group(); d.position.set(x, -0.74 + Math.abs(x) * 0.28, 0.02); d.rotation.z = x * 0.9; h.add(d); const c1 = new THREE.CapsuleGeometry(0.135, 0.2, 8, 18); m(c1, laranja, d, 0, -0.13, 0); const p = new THREE.Group(); p.position.y = -0.28; d.add(p); m(new THREE.CapsuleGeometry(0.125, 0.15, 8, 18), laranja, p, 0, -0.1, 0); return { d, p }; });
    const po = new THREE.Group(); po.position.set(-s * 0.36, -0.3, 0.12); po.rotation.set(-0.35, 0, -s * 0.85); h.add(po); m(new THREE.CapsuleGeometry(0.15, 0.26, 8, 18), laranja, po, 0, -0.2, 0); return { h, dedos, po }; };
  const pe = () => { const h = new THREE.Group(); g.add(h); const cano = torno([[0.44, 0.34], [0.6, 0.3], [0.62, 0.05], [0.6, -0.3], [0.62, -0.5]], laranja, h); anel(0.56, 0.1, laranja, h, 0.3); const bi = new THREE.SphereGeometry(1, 48, 32), p = bi.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0); bi.computeVertexNormals(); const b = m(bi, laranja, h, 0, -0.56, 0.34); b.scale.set(0.66, 0.68, 0.98);
    const s = new THREE.Shape(); s.absellipse(0, 0.55, 0.66, 0.78, 0, Math.PI); s.absellipse(0, -0.25, 0.6, 0.44, Math.PI, 2 * Math.PI); const ex = (d, mat, y, e) => { const ge = new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 4, curveSegments: 40 }); ge.rotateX(Math.PI / 2); const q = m(ge, mat, h, 0, y, 0.02); q.scale.set(e, 1, e); return q; }; ex(0.12, sola, -0.53, 1.03); ex(0.03, escuro, -0.67, 1.0); return h; };
  const L = [-1, 1].map((s) => ({ s, coxa: membro(0.56, 0.47, COXA, [-0.5]), canela: membro(0.47, 0.44, CANELA, [-0.25]), pe: pe(), umero: membro(0.44, 0.38, 0.98, [-0.55]), ante: membro(0.38, 0.42, 0.92, [-0.3]), mao: mao(s) }));

  // orienta a peça da junta a para b; f = para onde fica a frente
  const M = new THREE.Matrix4(), X = V3(), Y = V3(), Z = V3(); const liga = (o, a, b, f) => { Y.copy(a).sub(b).normalize(); Z.copy(f).addScaledVector(Y, -f.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); o.quaternion.setFromRotationMatrix(M); o.position.copy(a); };
  const dobra = (a, b, l1, l2, polo) => { const d = b.clone().sub(a), n = Math.min(d.length(), l1 + l2 - 0.004); d.normalize(); const h = (l1 * l1 - l2 * l2 + n * n) / (2 * n), r = Math.sqrt(Math.max(0, l1 * l1 - h * h)), p = polo.clone().addScaledVector(d, -polo.dot(d)).normalize(); return [a.clone().addScaledVector(d, h).addScaledVector(p, r), a.clone().addScaledVector(d, n)]; };

  /* estado: corpo {x,z,yaw,y,lat,rolo,pitch,giro}, pes [{x,z,yaw,alt,ang}], cabeca {yaw,pitch,rolo}, bracos [{u,f,palma,curva}], olho {pisca,feliz,x,y} */
  const pose = (e) => { const c = e.corpo, ya = c.yaw, fr = V3(Math.sin(ya), 0, Math.cos(ya)), di = V3(Math.cos(ya), 0, -Math.sin(ya)), y0 = QUADRIL + (c.y || 0);
    const bacia = V3(c.x, y0, c.z).addScaledVector(di, c.lat || 0), qB = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ya + (c.giroB || 0), -(c.roloB || 0), "YXZ"));
    const tornozelo = (p) => { const fy = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), ld = V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), qP = new THREE.Quaternion().setFromAxisAngle(ld, -(p.ang || 0)), pivo = V3(p.x, p.alt || 0, p.z).addScaledVector(fy, (p.ang || 0) > 0 ? -0.62 : 0.72); return V3(p.x, (p.alt || 0) + TORNO, p.z).sub(pivo).applyQuaternion(qP).add(pivo); };
    for (let k = 0; k < 3; k++) { let ex = 0; L.forEach((l, i) => { ex = Math.max(ex, V3(l.s * LADO, -0.12, 0).applyQuaternion(qB).add(bacia).distanceTo(tornozelo(e.pes[i])) - (COXA + CANELA - 0.02)); }); bacia.y -= ex * 1.15; } // passo longo: a bacia desce em vez de a perna esticar
    const qT = new THREE.Quaternion().setFromEuler(new THREE.Euler(c.pitch || 0, ya + (c.giro || 0), -(c.rolo || 0), "YXZ")); tronco.position.copy(bacia); tronco.quaternion.copy(qT); const rs = c.resp || 0; tronco.scale.set(1 + rs * 0.6, 1 + rs, 1 + rs * 0.8);
    cab.position.copy(V3(0, 2.5 * (1 + rs), 0).applyQuaternion(qT).add(bacia)); const h = e.cabeca || {}; cab.quaternion.setFromEuler(new THREE.Euler(h.pitch || 0, ya + (h.yaw || 0), -(h.rolo || 0), "YXZ"));
    const o = e.olho || {}; olhos.rotation.set(-(o.y || 0), o.x || 0, 0); const pi = 1 - 0.93 * (o.pisca || 0), fe = o.feliz || 0; ol.forEach(({ no, arc }) => { no.visible = fe < 0.5; arc.visible = !no.visible; no.scale.y = pi * (1 - fe * 1.2 * (fe < 0.5)); arc.scale.y = clamp(fe * 2 - 1, 0.1, 1); });
    L.forEach((l, i) => { const p = e.pes[i], fy = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), ld = V3(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), qP = new THREE.Quaternion().setFromAxisAngle(ld, -(p.ang || 0)); // ang > 0: ponta para cima, apoia no calcanhar
      const pivo = V3(p.x, p.alt || 0, p.z).addScaledVector(fy, (p.ang || 0) > 0 ? -0.62 : 0.72), tor = V3(p.x, (p.alt || 0) + TORNO, p.z).sub(pivo).applyQuaternion(qP).add(pivo), qd = V3(l.s * LADO, -0.12, 0).applyQuaternion(qB).add(bacia), [jo, tt] = dobra(qd, tor, COXA, CANELA, fr.clone().lerp(fy, 0.5).addScaledVector(di, l.s * 0.12));
      liga(l.coxa, qd, jo, fr); liga(l.canela, jo, tt, fr); l.pe.position.copy(tt); l.pe.quaternion.copy(qP).multiply(new THREE.Quaternion().setFromAxisAngle(UP, p.yaw));
      const b = e.bracos[i], om = V3(l.s * 1.22, 1.98, 0).applyQuaternion(qT).add(bacia), u = b.u.clone().normalize().applyQuaternion(qT), f = b.f.clone().normalize().applyQuaternion(qT), co = om.clone().addScaledVector(u, 0.98), pu = co.clone().addScaledVector(f, 0.92), pf = (b.palma || V3(-l.s, 0, 0.3)).clone().applyQuaternion(qT);
      liga(l.umero, om, co, f); liga(l.ante, co, pu, f.clone().addScaledVector(u, -1).add(fr)); liga(l.mao.h, pu, pu.clone().add(f), pf); const cv = b.curva ?? 0.55; l.mao.dedos.forEach(({ d, p }, j) => { d.rotation.x = -cv * 0.9; d.rotation.z = (j - 1.5) * lerp(0.17, 0.02, clamp(cv)); p.rotation.x = -cv * 1.25; }); l.mao.po.rotation.x = -0.25 - cv * 0.5; }); };
  return { g, pose, materiais: { casco, laranja, vidro } };
}

/* Caminhada: trechos [{t0,t1,n,de,para}] => corpo e pés. fase p vai de 0 a n+1; o passo k (1..n+1) balança em [k-1+DUP, k] */
const DUP = 0.24;
export const caminho = (trechos) => { // cada trecho: {t0,t1,x0,x1, yaw0,yaw1 (virada final), entra (velocidade já em curso), z}
  const T = trechos.map((r) => { const d = Math.abs(r.x1 - r.x0), n = r.n || Math.max(1, Math.round(d / PASSO)); return { ...r, n, s: (r.x1 - r.x0) / n }; });
  return (t) => { let r = T[0]; for (const q of T) if (t >= q.t0) r = q; const k = clamp((t - r.t0) / (r.t1 - r.t0)), a = r.embalo ? 0 : 0.16, b = r.segue ? 0 : 0.2; // acelera e freia curto; no meio, ritmo constante
    const A = (x) => { const v = 1 / (1 - a / 2 - b / 2); let y; if (x < a) y = (v * x * x) / (2 * a); else if (x < 1 - b) y = v * (x - a / 2); else y = 1 - (b ? (v * (1 - x) ** 2) / (2 * b) : 0); return y; }; const fim = r.n + 1, p = A(k) * fim, fz = r.pe0 || 0;
    const plano = (j) => clamp(j, 0, r.n), lugar = (j) => r.x0 + r.s * plano(j), vira = (j) => { const u = smooth(plano(j) / Math.min(2, r.n)), w = smooth((plano(j) - (r.n - 2)) / 2); return lerp(lerp(r.yaw0, r.yaw, u), r.yaw1, r.n > 1 ? w : u); };
    const forca = smooth(Math.min(p, 1)) * (1 - smooth(p - r.n)), dir = Math.sign(r.s) || 1; const suave = (q) => { const c = q - 0.5, w = 0.5; const sm = (z) => (z <= -w ? 0 : z >= w ? z : ((z + w) ** 2) / (4 * w)); return sm(c) - sm(c - r.n); }; const corpoX = r.x0 + r.s * suave(p);
    const yaw = [-1, 0, 1].reduce((v, o) => v + [0.25, 0.5, 0.25][o + 1] * (() => { const q = p - 0.5 + o * 0.5, f0 = Math.floor(q); return lerp(vira(f0), vira(f0 + 1), q - f0); })(), 0);
    const pes = [0, 1].map((i) => { // passo k mexe o pé (k + fz) % 2
      let u = Math.floor(p) + 1; while ((u + fz) % 2 !== i) u--; const bal = clamp((p - (u - 1 + DUP)) / (1 - DUP)), de = Math.max(0, u - 2), ate = u; const v = p >= u ? 1 : bal, xx = lerp(lugar(de), lugar(ate), smooth(v) * 0.55 + v * 0.45), y = lerp(vira(de), vira(ate), smooth(v)), curto = Math.abs(plano(ate) - plano(de)) / 2, rel = ((xx - corpoX) * dir) / PASSO; let ang = 0, alt = 0;
      if (v > 0 && v < 1) { ang = lerp(-0.62, 0.34, smooth(v * 1.15)) * curto; alt = Math.sin(Math.PI * v) ** 0.8 * 0.36 * (0.55 + 0.45 * curto) + 0; } else { const des = p - u; if (des >= 0 && des < 0.2) ang = 0.34 * (1 - smooth(des / 0.2)) * curto; const prox = p - (u + 1); if (prox > -0.35) ang = -0.62 * smooth((prox + 0.35) / (0.35 + DUP)) * (Math.abs(plano(u + 2) - plano(u)) / 2); }
      const s = i ? 1 : -1, lat = LADO * 0.96; return { x: xx + Math.cos(y) * s * lat, z: (r.z || 0) - Math.sin(y) * s * lat, yaw: y + s * 0.1, ang, alt, rel }; });
    const fa = (p - DUP / 2) * Math.PI, onda = Math.cos(fa * 2), lado = (Math.floor(1e-9 + 0) , Math.sin((p - DUP / 2) * Math.PI) * ((1 + fz) % 2 ? 1 : -1)); // lado: +1 quando o pé esquerdo... apoia
    return { p, forca, onda, lado, corpo: { x: corpoX, z: r.z || 0, yaw }, pes, dir, parado: p >= fim }; }; };

/* pose completa a partir da caminhada + repouso. extra ajusta cabeça, braços e olhos */
export function montar(w, t, x = {}) {
  const f = w.forca, r = 1 - f, resp = 0.012 * Math.sin(t * 2.1), bal = Math.sin(t * 1.05);
  const c = { ...w.corpo, y: -0.1 - 0.055 * r + f * (-0.075 * w.onda - 0.05) + r * resp * 1.5 + (x.y || 0), lat: f * -0.15 * w.lado + r * 0.09 * bal, rolo: f * 0.045 * w.lado - r * 0.025 * bal + (x.rolo || 0), roloB: f * -0.07 * w.lado + r * 0.03 * bal, pitch: f * 0.085 + (x.pitch || 0), resp: resp * r };
  const fr = [0, 1].map((i) => clamp(w.pes[i].rel * 1.25, -1, 1)); // perna i à frente (+) ou atrás (-)
  c.giroB = f * 0.13 * (fr[0] - fr[1]) * 0.5; c.giro = -f * 0.2 * (fr[0] - fr[1]) * 0.5 + (x.giro || 0);
  const bracos = [0, 1].map((i) => { const s = i ? 1 : -1, b = -fr[i] * f, rep = V3(s * (0.36 + 0.02 * bal), -1, 0.1 + 0.02 * Math.sin(t * 1.3 + i)), repF = V3(s * 0.12, -1, 0.42), an = V3(s * 0.34, -1, 0.05 + 0.72 * b), anF = V3(-s * 0.12, -1 + 0.35 * Math.max(0, b), 0.5 + 0.95 * Math.max(-0.25, b)); let o = { u: rep.lerp(an, f), f: repF.lerp(anF, f), palma: V3(-s, 0, 0.35), curva: 0.6 };
    const e = x.bracos && x.bracos[i]; if (e && e.k > 0) { const k = e.k, n = (v) => v.clone().normalize(); o = { u: n(o.u).lerp(n(e.u), k), f: n(o.f).lerp(n(e.f), k), palma: n(o.palma).lerp(n(e.palma || o.palma), k), curva: lerp(o.curva, e.curva ?? 0.3, k) }; } return o; });
  const cy = x.cabYaw || 0, ciclo = t % 3.7, pisca = Math.max(ciclo > 3.45 ? Math.sin(((ciclo - 3.45) / 0.18) * Math.PI) * (ciclo < 3.63) : 0, 0);
  return { corpo: c, pes: w.pes, bracos, cabeca: { yaw: cy + c.giro * 0.25, pitch: (x.cabPitch || 0) + f * (0.03 + 0.022 * w.onda) + r * 0.02 * Math.sin(t * 1.7), rolo: (x.cabRolo || 0) - f * 0.03 * w.lado }, olho: { pisca, feliz: x.feliz || 0, x: x.olhoX || 0, y: x.olhoY || 0 } };
}
