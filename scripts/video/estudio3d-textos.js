/* Entrada e saída dos textos: cada um sobe borrado e some para cima. usa(id, entra, sai) devolve uma função de t. */
import { passo, E, clamp } from "./estudio3d.js";
export const LOGO = (c = "#111110") => `<svg viewBox="0 0 40 48" width="42" height="50"><path d="M2 14 L20 2 L38 14 V26 L14 40 V46 H2 Z M14 20 V31 L26 23 V18 L20 14 Z" fill="${c}" fill-rule="evenodd"/><path d="M16 36 L38 24 V36 L27 46 Z" fill="#F04E12"/></svg><span>projecta<i>.</i>tech</span><small>Lages, SC</small>`;
export const usa = (id, entra, sai = 999, d = 80) => { const el = document.getElementById(id); return (t) => {
  const a = entra <= 0 ? 1 : passo(t, entra, entra + 0.55, E.out), b = passo(t, sai, sai + 0.28, E.in);
  el.style.visibility = a > 0 && b < 1 ? "visible" : "hidden"; el.style.opacity = clamp(a * 1.6) * (1 - b); el.style.transform = `translateY(${(1 - a) * d - b * 120}px)`; el.style.filter = b > 0 || a < 1 ? `blur(${(1 - a) * 8 + b * 10}px)` : "none"; }; };
export const fontes = async () => { await Promise.all(['800 100px "Bricolage Grotesque"', '700 60px "Bricolage Grotesque"', '400 30px "Instrument Sans"', '500 30px "Instrument Sans"', '600 30px "Instrument Sans"', '700 30px "Instrument Sans"', 'italic 400 60px "Instrument Serif"'].map((f) => document.fonts.load(f))); await document.fonts.ready; };
export const ligar = (dur, desenha) => { window.DUR = dur; window.render = desenha; if (!new URLSearchParams(location.search).has("export")) { let z = performance.now(); addEventListener("keydown", (e) => { if (e.key === "r") z = performance.now(); }); const f = () => { desenha(((performance.now() - z) / 1000) % dur); requestAnimationFrame(f); }; f(); } window.READY = true; };
export const amostras = new URLSearchParams(location.search).has("export") ? 24 : 1;
export const FONTE = new URL("./assets/Bricolage-800.ttf", import.meta.url).href;
