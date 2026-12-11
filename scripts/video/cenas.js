/* Reel por cenas: o reel.html só declara window.CENAS e carrega legendas.js (gerado pelo trilha.py).
   Cada cena começa na 1ª palavra da fala `em` (1, 2, 3...) e vai até a próxima cena.
   As cenas ficam empilhadas num mundo só e a câmera desce de uma para a outra (bang-motion: nada de slides).

   window.CENAS = {
     look: "papel",                     // noite (padrão) · papel · azul · bloco: fundo, transição, legenda e zoom no ritmo
     transicao: "lateral",              // opcional: chicote · lateral · zoom · corte (troca só a transição do look)
     legenda: "karaoke",                // opcional: caixa · karaoke · palavra
     fim: 28.0,                         // mesmo "fim" do roteiro.json
     serie: "Em construção · ep. 1",    // selo fixo no topo (opcional)
     ilustrativo: "Telas ilustrativas", // aviso no topo (opcional)
     cenas: [
       {tipo:"frase",  em:1, fundo:"escuro", texto:"Isso aqui *ainda não existe.*", sub:"..."},
       {tipo:"numero", em:2, valor:"1 min", sub:"..."},
       {tipo:"tela",   em:3, moldura:"cel"|"pc", img:"assets/x.png", titulo:"...", rolar:[0,.6], zoom:1.3, foco:"50% 0%",
                       borrar:[[x,y,w,h], ...] (em % da imagem), desfocar:true, selo:"Em construção", selo_ilus:false},
       {tipo:"busca",  em:4, consulta:"barbearia em lages", voce:"Cadê você?", primeiro:"1º · Concorrente"},
       {tipo:"lista",  em:5, titulo:"...", itens:["a", ["b","palavra"]], riscar:false},
       {tipo:"chat",   em:6, nome:"Barbearia", sub:"online", msgs:[["Oi, tem horário?",0],["Tem sim!",1]]},
       {tipo:"fim",    em:7, titulo:"Seu site *no ar.*", sub:"...", wpp:"(49) 99959-2640"}
     ]
   }
   Item de lista/mensagem como ["texto", "palavra"] aparece quando a narração diz a palavra (na fala da cena). */
(() => {
  const C = window.CENAS, LEG = window.LEG;
  // Looks: identidade visual do reel (fundo, transição entre cenas, estilo da legenda, zoom no ritmo).
  // Sem "look" no cenas.json o reel sai igual ao padrão de sempre ("noite"). Escolha um por reel para variar o feed.
  const LOOKS = {
    noite: { trans: "chicote", leg: "caixa", fundo: "escuro", punch: false },
    papel: { trans: "lateral", leg: "karaoke", fundo: "papel", punch: true },
    azul: { trans: "zoom", leg: "caixa", fundo: "azul", punch: true },
    bloco: { trans: "corte", leg: "palavra", fundo: ["laranja", "escuro", "papel"], punch: true },
  };
  const LOOK = LOOKS[C.look] ? C.look : "noite";
  const L = { ...LOOKS[LOOK], ...(C.transicao ? { trans: C.transicao } : {}), ...(C.legenda ? { leg: C.legenda } : {}), ...(C.punch !== undefined ? { punch: C.punch } : {}) };
  const PONT = /[,.?!:…]+$/;
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(PONT, "");
  const ini = (f) => { const w = LEG.find((x) => x.fala === f); if (!w) throw new Error("fala sem palavras: " + f); return w.s; };
  const at = (f, p) => { const w = LEG.find((x) => x.fala === f && norm(x.w).startsWith(norm(p))); if (!w) throw new Error(`palavra "${p}" não está na fala ${f}`); return w.s; };
  const fmtTxt = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*([^*]+)\*/g, "<em>$1</em>");

  const palco = document.querySelector(".palco");
  palco.insertAdjacentHTML("beforeend", `<div class="mundo" id="mundo"></div>
    ${C.serie ? `<div class="selo-serie" id="serie"><i></i>${fmtTxt(C.serie)}</div>` : ""}
    ${C.ilustrativo ? `<div class="aviso-ilus" id="ilus">${fmtTxt(C.ilustrativo)}</div>` : ""}
    <div class="leg" id="leg"></div><div class="grao"></div><div class="flash" id="flash"></div>`);
  palco.classList.add("look-" + LOOK, "leg-" + L.leg);
  const mundo = document.getElementById("mundo");

  const LUPA = `<svg width="46" height="46" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#5f6368" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="#5f6368" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const ZAP = `<svg width="54" height="54" viewBox="0 0 24 24"><path fill="#fff" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.2-.7-2.7-1.1-4.4-3.8-4.6-4-.1-.2-1.1-1.4-1.1-2.7 0-1.3.7-1.9 1-2.2.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.1.1.3 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.8.9c.3.1.5.2.5.3.1.2.1.6-.1 1.2Z"/></svg>`;
  const LOGO = `<svg viewBox="0 0 40 48" width="58" height="70"><path d="M2 14 L20 2 L38 14 V26 L14 40 V46 H2 Z M14 20 V31 L26 23 V18 L20 14 Z" fill="#111110" fill-rule="evenodd"/><path d="M16 36 L38 24 V36 L27 46 Z" fill="#F04E12"/></svg>`;

  function html(c) {
    const t = c.titulo ? `<p class="ct">${fmtTxt(c.titulo)}</p>` : "";
    switch (c.tipo) {
      case "frase": return `<h1 class="fr ${c.tam || ""}">${fmtTxt(c.texto)}</h1>${c.sub ? `<p class="fr-sub">${fmtTxt(c.sub)}</p>` : ""}`;
      case "numero": return `${t}<div class="nb">${fmtTxt(c.valor)}</div>${c.sub ? `<p class="nb-sub">${fmtTxt(c.sub)}</p>` : ""}`;
      case "tela": {
        const mol = c.moldura || "cel";
        const borra = (c.borrar || []).map(([x, y, w, h]) => `<div class="borra" data-r="${x},${y},${w},${h}"></div>`).join("");
        const selo = c.selo ? `<span class="selo ${c.selo_ilus ? "ilus" : ""}" style="${mol === "pc" ? "right:40px;top:430px" : (c.grande ? "right:220px;top:445px" : "right:250px;top:405px")}">${fmtTxt(c.selo)}</span>` : "";
        return `${t}<div class="mold ${mol} ${c.alto ? "alto" : ""} ${c.grande ? "grande" : ""} ${c.desfocar ? "desfoca" : ""}"><img src="${c.img}" alt="">${borra}</div>${selo}`;
      }
      case "busca": return `${t}<div class="bx">${LUPA}<span class="q"></span><span class="cur"></span></div>
        ${[0, 1, 2].map((i) => `<div class="res r${i}" style="top:${650 + i * 140}px">${i === 0 && c.primeiro ? `<strong style="font-size:46px;color:#B42318">${fmtTxt(c.primeiro)}</strong>` : "<b></b><i></i>"}</div>`).join("")}
        ${c.voce ? `<div class="res voce" style="top:1070px;height:100px">${fmtTxt(c.voce)}</div>` : ""}`;
      case "lista": return `${t}<div class="ls ${c.riscar ? "x" : ""}" style="top:${c.titulo ? 520 : 420}px">${c.itens.map((it, i) => `<div><b>${c.riscar ? "✕" : i + 1}</b><span>${fmtTxt(Array.isArray(it) ? it[0] : it)}</span></div>`).join("")}</div>`;
      case "chat": return `<div class="chat"><div class="hd"><i></i><div>${fmtTxt(c.nome || "WhatsApp")}<small>${fmtTxt(c.sub || "online")}</small></div></div>
        <div class="corpo">${c.msgs.map((m) => `<div class="m ${m[1] ? "eu" : ""}">${fmtTxt(m[0])}</div>`).join("")}</div></div>`;
      case "fim": return `<div class="logo">${LOGO}<span>projecta<i>.</i>tech</span></div><h2>${fmtTxt(c.titulo)}</h2>
        ${c.sub ? `<p class="sub">${fmtTxt(c.sub)}</p>` : ""}${c.wpp === false ? "" : `<div class="wpp">${ZAP}${fmtTxt(c.wpp || "(49) 99959-2640")}</div>`}
        <p class="arroba">${fmtTxt(c.arroba || "@projectatech · Lages-SC")}</p>`;
    }
    throw new Error("tipo de cena desconhecido: " + c.tipo);
  }

  // monta as cenas empilhadas
  const els = C.cenas.map((c, k) => {
    const el = document.createElement("section");
    // fundo da cena: o do cenas.json; "escuro" segue o fundo do look (laranja continua laranja: é a cena de destaque)
    const fundo = c.fundo && !(c.fundo === "escuro" && LOOK !== "noite") ? c.fundo : (Array.isArray(L.fundo) ? L.fundo[k % L.fundo.length] : L.fundo);
    el.className = `cn ${c.tipo === "fim" ? "papel fim" : fundo}`;
    el.dataset.n = String(k + 1).padStart(2, "0") + " / " + String(C.cenas.length).padStart(2, "0");
    if (L.trans === "chicote") el.style.top = k * 1920 + "px";  // cenas empilhadas: a câmera desce
    else if (L.trans === "lateral") el.style.left = k * 1080 + "px";  // lado a lado: a câmera anda para a direita
    else { el.style.top = "0px"; el.style.opacity = k ? "0" : "1"; }  // uma sobre a outra: zoom ou corte seco
    el.innerHTML = `<div class="grade"></div>` + (L.trans === "zoom" ? `<div class="in">${html(c)}</div>` : html(c));
    mundo.appendChild(el);
    return el;
  });
  // áreas borradas (nome/marca de cliente sem autorização): posição em % da imagem
  const posBorra = () => document.querySelectorAll(".borra").forEach((b) => {
    const img = b.parentElement.querySelector("img"); const [x, y, w, h] = b.dataset.r.split(",").map(Number);
    const W = img.offsetWidth, H = img.offsetHeight;
    Object.assign(b.style, { left: x / 100 * W + "px", top: y / 100 * H + "px", width: w / 100 * W + "px", height: h / 100 * H + "px" });
  });

  function legendas(tl) {
    const blocos = []; let b = [];
    LEG.forEach((w, i) => {
      b.push(w); const prox = LEG[i + 1];
      const max = L.leg === "palavra" ? 1 : L.leg === "karaoke" ? 4 : 3;
      if (b.length === max || PONT.test(w.w) || !prox || prox.fala !== w.fala) { blocos.push(b); b = []; }
    });
    const box = document.getElementById("leg");
    blocos.forEach((bl, k) => {
      const el = document.createElement("div"); el.className = "chunk";
      el.innerHTML = bl.map((w) => `<b>${w.w.replace(PONT, "")}</b>`).join(" ");
      box.appendChild(el);
      const a = bl[0].s - 0.04, nx = blocos[k + 1] && blocos[k + 1][0].s - 0.04;
      const z = Math.max(a + .06, nx && nx < bl.at(-1).e + 0.5 ? nx : bl.at(-1).e + 0.25);
      // a entrada nunca passa do tempo do bloco: senão o "some" acontece antes dela acabar e a palavra fica presa na tela
      const ent = Math.min(.16, (z - a) * .6);
      tl.fromTo(el, { opacity: 0, y: 40, scale: .86 }, { opacity: 1, y: 0, scale: 1, duration: ent, ease: "back.out(2.4)" }, a).set(el, { opacity: 0 }, z);
      [...el.children].forEach((c, j) => {
        // caixa: a palavra dita ganha o fundo laranja · karaokê: acende e continua acesa · palavra: uma por vez, grande
        tl.set(c, { className: "on" }, bl[j].s).set(c, { className: L.leg === "karaoke" ? "dito" : "" }, bl[j].e)
          .fromTo(c, { scale: L.leg === "palavra" ? 1.35 : 1.12 }, { scale: 1, duration: .18, ease: "power2.out" }, bl[j].s);
      });
    });
  }

  // quando aparece cada item: palavra dita na fala da cena, ou espaçado no tempo da cena
  const tempos = (c, t0, t1, n, quando) => quando.map((q, i) => q ? at(c.em, q) - .1 : t0 + .45 + i * Math.max(.35, (t1 - t0 - 1.1) / Math.max(n, 1)));

  window.montar = (tl) => {
    posBorra();
    const fim = C.fim || LEG.at(-1).e + 2.5;
    // depois: segundos após o início da fala; antes_do_fim: segundos antes do fim (acompanham a troca de voz)
    const T = C.cenas.map((c, k) => (k === 0 ? 0 : c.t ?? (c.antes_do_fim ? fim - c.antes_do_fim : ini(c.em) - .22 + (c.depois || 0))));
    if (C.serie) tl.fromTo("#serie", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: .4 }, .3);
    if (C.ilustrativo) tl.to("#ilus", { opacity: 1, duration: .4 }, .5);

    C.cenas.forEach((c, k) => {
      const el = els[k], t0 = T[k], t1 = k + 1 < T.length ? T[k + 1] : fim, q = (s) => el.querySelector(s), qa = (s) => el.querySelectorAll(s);
      // câmera: desce até a cena (chicote) e respira devagar enquanto ela dura
      const ant = els[k - 1];
      if (k > 0 && L.trans === "chicote") {
        tl.to(mundo, { y: -k * 1920, duration: .5, ease: "expo.inOut" }, t0 - .25);
        tl.fromTo(mundo, { rotate: k % 2 ? -1.2 : 1.2 }, { rotate: 0, duration: .5, ease: "power3.out" }, t0 - .25);
      } else if (k > 0 && L.trans === "lateral") {
        tl.to(mundo, { x: -k * 1080, duration: .6, ease: "expo.inOut" }, t0 - .3);
        tl.fromTo([...el.children].filter((x) => !x.classList.contains("grade")), { x: 160 }, { x: 0, duration: .8, ease: "power3.out", immediateRender: false }, t0 - .25);
      } else if (k > 0 && L.trans === "zoom") {
        tl.to(ant, { opacity: 0, scale: .92, filter: "blur(10px)", duration: .32, ease: "power2.in" }, t0 - .2);
        tl.fromTo(el, { opacity: 0, scale: 1.18, filter: "blur(14px)" }, { opacity: 1, scale: 1, filter: "blur(0px)", duration: .45, ease: "expo.out" }, t0 - .12);
      } else if (k > 0 && L.trans === "corte") {
        tl.set(ant, { opacity: 0 }, t0 - .04).set(el, { opacity: 1 }, t0 - .04);
        tl.fromTo("#flash", { opacity: .8 }, { opacity: 0, duration: .22, ease: "power1.out", immediateRender: false }, t0 - .04);
        tl.fromTo(mundo, { x: k % 2 ? -18 : 18 }, { x: 0, duration: .35, ease: "elastic.out(1, .35)", immediateRender: false }, t0 - .04);
      }
      // respira devagar enquanto a cena dura (no zoom, depois que a entrada termina)
      const resp = L.trans === "zoom" && k > 0 ? t0 + .35 : t0;
      tl.fromTo(L.trans === "zoom" ? el.querySelector(".in") : el, { scale: 1 }, { scale: 1.035, duration: Math.max(.5, t1 - resp), ease: "none", transformOrigin: "50% 40%" }, resp);
      // legenda escura no papel
      tl.set("#leg", { className: el.classList.contains("papel") ? "leg escuro" : "leg", "--hl": el.classList.contains("laranja") ? "#111110" : el.classList.contains("azul") ? "#2F6BFF" : "#F04E12" }, t0);
      // selo e aviso somem no fechamento
      if (c.tipo === "fim") { tl.to(["#serie", "#ilus"].filter((s) => document.querySelector(s)), { opacity: 0, duration: .3 }, t0); }
      if (q(".ct")) tl.from(q(".ct"), { opacity: 0, y: 40, duration: .4, ease: "back.out(1.8)" }, t0 + .1);

      switch (c.tipo) {
        case "frase": {
          const ws = window.palavras(q(".fr"));
          tl.from(ws, { opacity: 0, y: 60, rotate: 4, duration: .35, stagger: .07, ease: "back.out(2)" }, t0 + .1);
          if (q(".fr-sub")) tl.from(q(".fr-sub"), { opacity: 0, y: 30, duration: .4 }, t0 + .5 + ws.length * .07);
          break;
        }
        case "numero": {
          tl.from(q(".nb"), { opacity: 0, scale: 1.6, duration: .45, ease: "expo.out" }, t0 + .1);
          if (q(".nb-sub")) tl.from(q(".nb-sub"), { opacity: 0, y: 30, duration: .4 }, t0 + .45);
          break;
        }
        case "tela": {
          const mol = q(".mold"), img = q(".mold img");
          tl.from(mol, { y: 700, rotate: 6, duration: .6, ease: "expo.out" }, t0);
          if (c.zoom) { img.style.transformOrigin = c.foco || "50% 0%"; tl.fromTo(img, { scale: 1 }, { scale: c.zoom, duration: Math.max(.6, t1 - t0 - .8), ease: "power2.inOut" }, t0 + .6); }
          if (c.rolar) {
            const H = Math.max(0, img.offsetHeight - mol.offsetHeight);
            tl.set(img, { y: -H * c.rolar[0] }, 0)
              .to(img, { y: -H * c.rolar[1], duration: Math.max(.6, t1 - t0 - 1), ease: "power1.inOut" }, t0 + .6);
          }
          if (q(".selo")) tl.from(q(".selo"), { opacity: 0, scale: .4, duration: .35, ease: "back.out(3)" }, t0 + .55);
          break;
        }
        case "busca": {
          const alvo = q(".q"), txt = c.consulta, dur = Math.min(1.4, (t1 - t0) * .4);
          tl.from(q(".bx"), { opacity: 0, y: 60, scale: .9, duration: .4, ease: "back.out(1.6)" }, t0);
          for (let i = 1; i <= txt.length; i++) tl.call(() => { alvo.textContent = txt.slice(0, i); }, null, t0 + .35 + (i / txt.length) * dur);
          tl.call(() => { alvo.textContent = ""; }, null, t0 + .3);
          tl.from(qa(".res:not(.voce)"), { opacity: 0, y: 40, duration: .3, stagger: .12 }, t0 + .45 + dur);
          if (q(".voce")) tl.from(q(".voce"), { opacity: 0, scale: .7, duration: .35, ease: "back.out(2.5)" }, c.voce_em ? at(c.em, c.voce_em) - .1 : t0 + .9 + dur)
            .to(q(".voce"), { x: 10, duration: .05, repeat: 5, yoyo: true }, (c.voce_em ? at(c.em, c.voce_em) : t0 + 1 + dur) + .3);
          break;
        }
        case "lista": {
          const linhas = [...qa(".ls > div")];
          const ts = tempos(c, t0, t1, linhas.length, c.itens.map((it) => (Array.isArray(it) ? it[1] : null)));
          linhas.forEach((l, i) => {
            tl.from(l, { opacity: 0, x: -80, duration: .35, ease: "back.out(1.8)" }, ts[i]);
            if (c.riscar) tl.call(() => { const s = l.querySelector("span"); s.innerHTML = `<s>${s.innerHTML.replace(/^<s>|<\/s>$/g, "")}</s>`; }, null, ts[i] + .4);
          });
          break;
        }
        case "chat": {
          tl.from(q(".chat"), { y: 700, rotate: -5, duration: .6, ease: "expo.out" }, t0);
          const ms = [...qa(".m")];
          const ts = tempos(c, t0 + .3, t1, ms.length, c.msgs.map((m) => m[2] || null));
          ms.forEach((m, i) => tl.from(m, { opacity: 0, y: 60, scale: .9, duration: .3, ease: "back.out(1.6)" }, ts[i]));
          break;
        }
        case "fim": {
          tl.from(q(".logo"), { y: 40, opacity: 0, duration: .4, ease: "back.out(1.6)" }, t0 + .15)
            .from(q("h2"), { y: 80, opacity: 0, duration: .5, ease: "back.out(1.6)" }, t0 + .4);
          if (q(".sub")) tl.from(q(".sub"), { opacity: 0, y: 20, duration: .4 }, t0 + .9);
          if (q(".wpp")) tl.from(q(".wpp"), { y: 60, opacity: 0, scale: .8, duration: .45, ease: "back.out(2)" }, c.wpp_em ? at(c.em, c.wpp_em) - .1 : t0 + 1.4)
            .to(q(".wpp"), { scale: 1.05, duration: .3, yoyo: true, repeat: 3, ease: "sine.inOut" }, (c.wpp_em ? at(c.em, c.wpp_em) : t0 + 1.4) + .5);
          tl.from(q(".arroba"), { opacity: 0, y: 20, duration: .4 }, c.arroba_em ? at(c.em, c.arroba_em) - .1 : t0 + 1.9);
          break;
        }
      }
    });
    legendas(tl);
    // zoom no ritmo: a câmera dá um soco curto na palavra-chave (CTA em maiúsculas, número)
    if (L.punch) LEG.filter((w) => /^[A-ZÇÃÁÉÍÓÚÂÊÔ]{3,}[,.?!:]*$/.test(w.w) || /\d/.test(w.w)).forEach((w) => {
      tl.to(palco, { scale: 1.07, duration: .1, ease: "power2.out" }, w.s).to(palco, { scale: 1, duration: .4, ease: "power3.out" }, w.s + .1);
    });
    tl.to({}, { duration: .01 }, fim - .01);
  };
})();
