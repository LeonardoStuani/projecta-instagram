// Base dos especiais animados. Tudo sai de t (window.render), para cada quadro ficar igual em toda renderização.
// Uso no reel.html:  const E = Especial(12);  ...  E.quadro((t) => { ... });  (no fim: E.pronto())
window.Especial = function (DUR) {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const back = (x) => { x = clamp(x); const c = 1.4; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  let sem = 7;
  const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const $ = (id) => document.getElementById(id);
  const fns = [];

  // neve de pixels (pode trocar a cor e a quantidade)
  function neve(el, n = 60, cor) {
    const fl = [];
    for (let i = 0; i < n; i++) {
      const f = document.createElement("i");
      if (cor) f.style.background = cor;
      el.appendChild(f);
      fl.push({ f, x: rnd() * 1080, v: 40 + rnd() * 70, fase: rnd() * 1920, s: 0.5 + rnd(), o: 0.12 + rnd() * 0.45 });
    }
    fns.push((t) => {
      const nv = ease(seg(t, 0, 1.2));
      fl.forEach((p) => {
        p.f.style.transform = `translate(${p.x + Math.sin(t * 0.8 + p.fase) * 14}px,${(p.fase + t * p.v) % 1980 - 30}px) scale(${p.s})`;
        p.f.style.opacity = p.o * nv;
      });
    });
  }
  // janela de navegador: {x, y, w, h, cor: ""|"lar"|"claro", titulo, linhas: n}
  function janela(pai, o) {
    const el = document.createElement("div");
    el.className = "jan " + (o.cor || "");
    let h = `<b>${o.titulo || ""}</b>`;
    for (let i = 0; i < (o.linhas ?? 2); i++) h += `<i class="lin" style="top:${52 + i * 22}px;width:${40 + ((i * 37 + (o.x || 0)) % 45)}%"></i>`;
    el.innerHTML = h + (o.html || "");
    Object.assign(el.style, { left: o.x + "px", top: o.y + "px", width: o.w + "px", height: o.h + "px" });
    pai.appendChild(el);
    return el;
  }
  // entra subindo (texto) entre a e a+d
  function sobe(el, t, a, d = 0.7, dist = 60) {
    const p = back(seg(t, a, a + d));
    el.style.opacity = clamp(seg(t, a, a + d * 0.45));
    el.style.transform = `translateY(${(1 - p) * dist}px)`;
  }
  function quadro(fn) { fns.push(fn); }
  function pronto() {
    window.DUR = DUR;
    window.render = (t) => {
      fns.forEach((f) => f(t));
      const m = $("marca"), r = $("rodape"), g = $("tag");
      if (m) m.style.opacity = ease(seg(t, 0.2, 0.9));
      if (g) g.style.opacity = ease(seg(t, 0.4, 1.1));
      document.querySelector(".palco").style.opacity = 1 - ease(seg(t, DUR - 0.6, DUR));
    };
    document.fonts.ready.then(() => { window.render(0); window.READY = true; });
  }
  return { clamp, ease, back, seg, rnd, $, neve, janela, sobe, quadro, pronto, DUR };
};
