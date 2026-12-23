/* Estúdio 3D dos Reels da Projecta (22/12/2026): celular em 3D, fundo infinito, luz de softbox e "câmera de verdade".
   Cada quadro soma N amostras com luz, lente e tempo levemente deslocados: sombra macia, foco e borrão de movimento reais.
   O reel define cena(t) (posições), tela(ctx, t) (o que aparece no celular) e chama estudio.quadro(t). Tudo é função de t. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TTFLoader } from "three/addons/loaders/TTFLoader.js";
import { Font } from "three/addons/loaders/FontLoader.js";
export { THREE, RoundedBoxGeometry };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  linear: (x) => x, in: (x) => x * x * x, out: (x) => 1 - (1 - x) ** 4, io: (x) => (x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2),
  volta: (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2,
};
export const passo = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
/* trilho([[t0,v0],[t1,v1,"io"],...]): valor no tempo, com a curva de cada chegada */
export const trilho = (ks) => (t) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], (E[ks[i][2]] || E.io)((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
};

export const FONE = { L: 7.15, A: 14.9, P: 0.8, borda: 0.27 };
export const TELA = { L: 1080, A: 2347, S: 2 };

export const forma = (l, a, r) => {
  const s = new THREE.Shape(), x = -l / 2, y = -a / 2;
  s.moveTo(x + r, y); s.lineTo(x + l - r, y); s.absarc(x + l - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + l, y + a - r); s.absarc(x + l - r, y + a - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + a); s.absarc(x + r, y + a - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
};

export function criar({ canvas, amostras = 16, abertura = 0.16, fone = true, brilho = 0, luzSuave = 5.5 }) {
  const W = 1080, H = 1920;
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.toneMapping = THREE.NeutralToneMapping;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, W / H, 1, 300);

  // ambiente: softboxes de estúdio (só refletem e preenchem; não aparecem)
  const amb = new THREE.Scene(); amb.background = new THREE.Color(0.32, 0.31, 0.3);
  const caixa = (x, y, z, l, a, i, cor = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(i), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); amb.add(m);
  };
  caixa(-9, 4, 5, 3, 12, 9); caixa(10, 3, 2, 1.4, 13, 7); caixa(0, 11, 2, 12, 4, 5); caixa(2, 3, -11, 10, 5, 1.6); caixa(0, -9, 3, 14, 14, 0.5, 0xffd9c4);
  const pm = new THREE.PMREMGenerator(r); cena.environment = pm.fromScene(amb, 0.02).texture; cena.environmentIntensity = 0.62;

  const luz = new THREE.DirectionalLight(0xfff6ea, 2.0), LUZ = new THREE.Vector3(-17, 33, 30);
  luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048);
  Object.assign(luz.shadow.camera, { left: -24, right: 24, top: 26, bottom: -20, near: 5, far: 110 });
  luz.shadow.normalBias = 0.04; luz.shadow.bias = -0.0004; luz.target.position.set(0, 5, 0); cena.add(luz, luz.target);

  // fundo infinito
  const perfil = new THREE.Shape(), Z = -17, R = 9; perfil.moveTo(70, 0); perfil.lineTo(Z + R, 0);
  const pts = [[70, 0]]; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI / 2; pts.push([Z + R - Math.sin(a) * R, R - Math.cos(a) * R]); } pts.push([Z, 90]);
  const pos = [], idx = [], nor = [];
  pts.forEach(([z, y], i) => { const a = clamp((i - 1) / 40) * Math.PI / 2; for (const x of [-90, 90]) { pos.push(x, y, z); nor.push(0, Math.cos(a), Math.sin(a)); } if (i) { const b = i * 2; idx.push(b - 2, b - 1, b, b, b - 1, b + 1); } });
  const gf = new THREE.BufferGeometry(); gf.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gf.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); gf.setIndex(idx);
  const fundo = new THREE.Mesh(gf, new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 1, side: THREE.DoubleSide })); fundo.receiveShadow = true; cena.add(fundo);

  // celular: raiz (lugar) > tomba (queda, na quina de baixo) > gira (centro)
  const raiz = new THREE.Group(), tomba = new THREE.Group(), gira = new THREE.Group(); raiz.add(tomba); tomba.add(gira); gira.position.y = FONE.A / 2; if (fone) cena.add(raiz);
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2b2e, metalness: 1, roughness: 0.28 });
  const { L, A, P, borda } = FONE, bis = 0.12;
  const g = new THREE.ExtrudeGeometry(forma(L - bis * 2, A - bis * 2, 1.08), { depth: P - bis * 2, bevelThickness: bis, bevelSize: bis, bevelSegments: 8, curveSegments: 40 });
  g.translate(0, 0, -(P - bis * 2) / 2); const corpo = new THREE.Mesh(g, metal); corpo.castShadow = true; gira.add(corpo);
  const chapa = (l, a, raio, z, mat, y180) => { const m = new THREE.Mesh(new THREE.ShapeGeometry(forma(l, a, raio), 40), mat); m.position.z = z; if (y180) m.rotation.y = Math.PI; gira.add(m); return m; };
  chapa(L - 0.2, A - 0.2, 1.1, P / 2 + 0.004, new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.2 }));
  chapa(L - 0.2, A - 0.2, 1.1, -P / 2 - 0.004, new THREE.MeshPhysicalMaterial({ color: 0x303035, roughness: 0.42, metalness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.35 }), true);
  const cv = document.createElement("canvas"); cv.width = TELA.L * TELA.S; cv.height = TELA.A * TELA.S; const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const sl = L - borda * 2, sa = A - borda * 2, gt = new THREE.ShapeGeometry(forma(sl, sa, 0.88), 40), p = gt.attributes.position, uv = gt.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / sl + 0.5, p.getY(i) / sa + 0.5);
  const matTela = new THREE.MeshBasicMaterial({ map: tex }); const mt = new THREE.Mesh(gt, matTela); mt.position.z = P / 2 + 0.012; gira.add(mt);
  chapa(L - 0.2, A - 0.2, 1.1, P / 2 + 0.02, new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.08, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.55 }));
  // traseira: módulo de câmeras e o "P" da Projecta
  const mod = new THREE.Mesh(new RoundedBoxGeometry(3.1, 3.1, 0.24, 6, 0.1), new THREE.MeshPhysicalMaterial({ color: 0x3a3a40, roughness: 0.3, metalness: 0.3, clearcoat: 1 })); mod.position.set(1.65, A / 2 - 2.05, -P / 2 - 0.08); mod.castShadow = true; gira.add(mod);
  for (const [x, y] of [[0.95, 0.7], [0.95, -0.7], [-0.6, 0]]) {
    const an = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x77777c, metalness: 1, roughness: 0.22 })); an.rotation.x = Math.PI / 2; an.position.set(1.65 + x * 0.95, A / 2 - 2.05 + y, -P / 2 - 0.25);
    const le = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.32, 48), new THREE.MeshPhysicalMaterial({ color: 0x05070c, roughness: 0.04, clearcoat: 1 })); le.rotation.x = Math.PI / 2; le.position.copy(an.position); le.position.z -= 0.01; gira.add(an, le);
  }
  const cl = document.createElement("canvas"); cl.width = 400; cl.height = 480; const c2 = cl.getContext("2d"); c2.scale(10, 10);
  c2.fillStyle = "#cfcbc2"; c2.fill(new Path2D("M2 14 L20 2 L38 14 V26 L14 40 V46 H2 Z M14 20 V31 L26 23 V18 L20 14 Z"), "evenodd"); c2.fillStyle = "#F04E12"; c2.fill(new Path2D("M16 36 L38 24 V36 L27 46 Z"));
  const tl = new THREE.CanvasTexture(cl); tl.colorSpace = THREE.SRGBColorSpace; tl.anisotropy = 16;
  const lo = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.8), new THREE.MeshStandardMaterial({ map: tl, transparent: true, roughness: 0.4 })); lo.rotation.y = Math.PI; lo.position.set(0, 0, -P / 2 - 0.012); gira.add(lo);

  /* letreiro em pé, com espessura: devolve um grupo com a base em y=0 */
  const letreiro = (txt, alt, cor = "#111110") => {
    const c = document.createElement("canvas"), k = c.getContext("2d"), F = `800 1000px "Bricolage Grotesque"`; k.font = F; const m = k.measureText(txt);
    const cima = m.actualBoundingBoxAscent, baixo = m.actualBoundingBoxDescent, l = m.actualBoundingBoxRight + m.actualBoundingBoxLeft; c.width = l + 20; c.height = cima + baixo + 20;
    k.font = F; k.fillStyle = "#fff"; k.fillText(txt, m.actualBoundingBoxLeft + 10, cima + 10);
    const tx = new THREE.CanvasTexture(c); tx.anisotropy = 16; const gr = new THREE.Group(); const larg = (alt * c.width) / c.height, ge = new THREE.PlaneGeometry(larg, alt); gr.userData = { mats: [], larg };
    for (let i = 0; i < 14; i++) { const ma = new THREE.MeshStandardMaterial({ color: cor, alphaMap: tx, alphaTest: 0.5, roughness: 0.75, side: THREE.DoubleSide }); const q = new THREE.Mesh(ge, ma); q.position.set(0, alt / 2, -i * 0.09); q.castShadow = i === 0 || i === 13; q.receiveShadow = i === 0;
      if (q.castShadow) q.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaMap: tx, alphaTest: 0.5 }); gr.add(q); gr.userData.mats.push(ma); }
    cena.add(gr); return gr;
  };

  /* letra 3D de verdade (Bricolage 800, com chanfro). Centro na origem; alt = altura das maiúsculas */
  let fonte = null;
  const carregarFonte = async (url) => { fonte = new Font(await new TTFLoader().loadAsync(url)); };
  const texto3d = (txt, alt, { prof = 1.2, chanfro = 0.12, mat, aperto = -0.02, esquerda = false } = {}) => {
    const gr = new THREE.Group(), tam = alt / 0.7; let x = 0;
    for (const ch of txt) {
      if (ch === " ") { x += tam * 0.22; continue; }
      const ge = new THREE.ExtrudeGeometry(fonte.generateShapes(ch, tam), { depth: prof, curveSegments: 24, bevelEnabled: chanfro > 0, bevelThickness: chanfro, bevelSize: chanfro * 0.7, bevelSegments: 6 });
      ge.computeBoundingBox(); const b = ge.boundingBox, l = b.max.x - b.min.x; ge.translate(-b.min.x, 0, -prof / 2);
      const m = new THREE.Mesh(ge, mat); m.castShadow = m.receiveShadow = true; m.position.x = x; gr.add(m); x += l + tam * (0.055 + aperto);
    }
    const larg = x - tam * (0.055 + aperto); gr.children.forEach((m) => { m.position.x -= esquerda ? 0 : larg / 2; m.position.y = -alt / 2; }); gr.userData.larg = larg; return gr;
  };

  // soma das amostras
  r.getContext().getExtension("EXT_float_blend");
  const rs = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 }), ra = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const q2 = new THREE.PlaneGeometry(2, 2), co = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), vs = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }";
  const mSoma = new THREE.ShaderMaterial({ uniforms: { m: { value: rs.texture }, k: { value: 1 } }, vertexShader: vs, fragmentShader: "uniform sampler2D m; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(min(texture2D(m, v).rgb, vec3(6.)) * k, 1.); }", blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
  const mFim = new THREE.ShaderMaterial({ uniforms: { m: { value: ra.texture }, b: { value: null }, bk: { value: brilho }, s: { value: 0 } }, vertexShader: vs, depthTest: false,
    fragmentShader: `uniform sampler2D m, b; uniform float s, bk; varying vec2 v;
    float h(vec2 p){ vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
    void main(){ vec2 d = v - .5; vec3 c = texture2D(m, v).rgb; if (bk > 0.) c += texture2D(b, v).rgb * bk; c *= 1. - .22 * dot(d, d); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (h(gl_FragCoord.xy + s * 61.7) - .5) * .014; }` });
  const cs = new THREE.Scene(), cf = new THREE.Scene(); cs.add(new THREE.Mesh(q2, mSoma)); cf.add(new THREE.Mesh(q2, mFim)); cs.children[0].frustumCulled = cf.children[0].frustumCulled = false;
  // brilho: só as partes claras, em 1/6 do tamanho, borradas em 3 passadas
  const bl = [0, 1].map(() => new THREE.WebGLRenderTarget(W / 6, H / 6, { type: THREE.HalfFloatType, depthBuffer: false }));
  const mBl = new THREE.ShaderMaterial({ uniforms: { m: { value: null }, d: { value: new THREE.Vector2() }, corte: { value: 0 } }, vertexShader: vs, depthTest: false, toneMapped: false, fragmentShader: "uniform sampler2D m; uniform vec2 d; uniform float corte; varying vec2 v; void main(){ vec3 c = vec3(0.); float w = 0.; for (float i = -8.; i <= 8.; i++) { float g = exp(-i * i / 22.); c += max(texture2D(m, v + d * i).rgb - corte, 0.) * g; w += g; } gl_FragColor = vec4(c / w, 1.); }" });
  const cb = new THREE.Scene(); cb.add(new THREE.Mesh(q2, mBl)); cb.children[0].frustumCulled = false;
  const borrar = () => { let de = ra.texture, k = 0; [1, 2.6, 6].forEach((e, j) => [[e / W * 3, 0], [0, e / H * 3]].forEach(([x, y], i) => { mBl.uniforms.m.value = de; mBl.uniforms.d.value.set(x, y); mBl.uniforms.corte.value = j + i ? 0 : 0.55; r.setRenderTarget(bl[k]); r.render(cb, co); de = bl[k].texture; k ^= 1; })); mFim.uniforms.b.value = de; };
  const halton = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b); } return x; };

  const api = { r, cena, cam, luz, fundo, raiz, tomba, gira, matTela, logo: lo, letreiro, texto3d, carregarFonte, amostras, luzPos: LUZ, amb: cena,
    /* mundo de um ponto (x,y) do desenho da tela, com o celular parado de frente */
    ponto: (x, y) => [(x / TELA.L - 0.5) * sl, A / 2 + (0.5 - y / TELA.A) * sa],
    camera: { alvo: [0, 6, 0], dist: 73, alto: 5, lado: 0, giro: 0 },
    quadro(t, cenaFn, telaFn) {
      if (telaFn) { ctx.setTransform(TELA.S, 0, 0, TELA.S, 0, 0); telaFn(ctx, t); tex.needsUpdate = true; }
      const n = api.amostras, al = new THREE.Vector3(), dir = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3();
      r.setRenderTarget(ra); r.setClearColor(0, 0); r.clear();
      for (let i = 0; i < n; i++) {
        cenaFn(t + (n > 1 ? ((i + 0.5) / n - 0.5) / 60 : 0), api);
        const c = api.camera, el = (c.alto * Math.PI) / 180, az = (c.lado * Math.PI) / 180;
        al.fromArray(c.alvo); dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); cam.position.copy(al).addScaledVector(dir, c.dist);
        const ra1 = Math.sqrt(halton(i + 1, 2)) * abertura * (n > 1), an = halton(i + 1, 3) * 6.2832;
        cam.up.set(Math.sin(c.giro), Math.cos(c.giro), 0); cam.lookAt(al); cam.updateMatrixWorld(); u.setFromMatrixColumn(cam.matrixWorld, 0); v.setFromMatrixColumn(cam.matrixWorld, 1);
        cam.position.addScaledVector(u, Math.cos(an) * ra1 * c.dist / 73).addScaledVector(v, Math.sin(an) * ra1 * c.dist / 73); cam.lookAt(al);
        cam.setViewOffset(W, H, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, W, H);
        const rl = Math.sqrt(halton(i + 1, 5)) * luzSuave, a2 = halton(i + 1, 2) * 6.2832; luz.position.copy(LUZ); luz.position.x += Math.cos(a2) * rl; luz.position.y += Math.sin(a2) * rl;
        r.setRenderTarget(rs); r.setClearColor(0, 1); r.clear(); r.render(cena, cam);
        mSoma.uniforms.k.value = 1 / n; r.autoClear = false; r.setRenderTarget(ra); r.render(cs, co); r.autoClear = true;
      }
      if (brilho) borrar();
      mFim.uniforms.s.value = (t * 30) % 97; r.setRenderTarget(null); r.render(cf, co);
    } };
  return api;
}
