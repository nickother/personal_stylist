// Fotos: reduz, corrige a rotação, recorta o fundo no próprio aparelho (modelo U²-Net pequeno) e lê as cores.
import { nomeCor } from "./base.js";
let sessao;
const script = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function modelo() {
  return sessao ||= (async () => {
    if (!window.ort) await script(new URL("js/vendor/ort-wasm-1.17.3.min.js", document.baseURI).href);
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL("modelo/", document.baseURI).href;
    const r = await fetch("modelo/u2netp.json"); if (!r.ok) throw new Error("modelo " + r.status);
    return ort.InferenceSession.create(Uint8Array.from(atob((await r.json()).dados), c => c.charCodeAt(0)), { executionProviders: ["wasm"] });
  })().catch(e => { sessao = null; throw e; });
}
const tela = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const blob = (c, t = "image/webp", q = .86) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("imagem")), t, q));
// Safari antigo não aceita as opções do createImageBitmap; o <img> abre tudo o que o aparelho abre, HEIC incluído, já girado.
async function abrir(file) {
  try { return await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { /* tenta pelo <img> */ }
  const u = URL.createObjectURL(file), i = new Image(); i.src = u;
  try { await i.decode(); return i; } finally { setTimeout(() => URL.revokeObjectURL(u), 1000); }
}
export async function reduzir(file, max = 900) {
  const b = await abrir(file), w = b.naturalWidth || b.width, h = b.naturalHeight || b.height, k = Math.min(1, max / Math.max(w, h));
  const c = tela(Math.round(w * k), Math.round(h * k)), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); return c;
}
export async function fotoLeve(file, max = 1200) { return blob(await reduzir(file, max), "image/jpeg", .85); }

// O Safari não grava WebP pelo canvas e devolve PNG, bem maior: nesse caso guarda a peça um pouco menor.
async function transparente(c) {
  const b = await blob(c); if (b.type === "image/webp" || Math.max(c.width, c.height) <= 640) return b;
  const k = 640 / Math.max(c.width, c.height), p = tela(Math.round(c.width * k), Math.round(c.height * k)), x = p.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, p.width, p.height); return blob(p, "image/png");
}
export async function preparar(file) {
  const c = await reduzir(file), original = await blob(c, "image/jpeg", .88);
  let recorte = null, base = c;
  try { const r = await recortar(c); if (r) { base = r; recorte = await transparente(r); } } catch (e) { console.warn("recorte indisponível", e); }
  return { original, recorte, cores: cores(base) };
}
async function recortar(c) {
  const s = await modelo(), N = 320, t = tela(N, N), x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0, N, N);
  const px = x.getImageData(0, 0, N, N).data, inp = new Float32Array(3 * N * N), M = [.485, .456, .406], D = [.229, .224, .225];
  let mx = 1; for (let i = 0; i < px.length; i++) if (i % 4 < 3 && px[i] > mx) mx = px[i];
  for (let i = 0; i < N * N; i++) for (let k = 0; k < 3; k++) inp[k * N * N + i] = (px[i * 4 + k] / mx - M[k]) / D[k];
  const out = (await s.run({ [s.inputNames[0]]: new ort.Tensor("float32", inp, [1, 3, N, N]) }))[s.outputNames[0]].data;
  let lo = 1, hi = 0; for (let i = 0; i < N * N; i++) { const v = out[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  const m = x.createImageData(N, N); let area = 0;
  for (let i = 0; i < N * N; i++) { let v = ((out[i] - lo) / (hi - lo || 1) - .3) / .45; v = Math.min(1, Math.max(0, v)); v = v * v * (3 - 2 * v); area += v; m.data[i * 4 + 3] = v * 255; }
  if (area / (N * N) < .03) return null; // não achou a peça: fica a foto original
  x.putImageData(m, 0, 0);
  const r = tela(c.width, c.height), y = r.getContext("2d", { willReadFrequently: true }); y.imageSmoothingQuality = "high"; y.drawImage(t, 0, 0, r.width, r.height); y.globalCompositeOperation = "source-in"; y.drawImage(c, 0, 0);
  const d = y.getImageData(0, 0, r.width, r.height).data; let x0 = r.width, y0 = r.height, x1 = 0, y1 = 0;
  for (let j = 0; j < r.height; j += 2) for (let i = 0; i < r.width; i += 2) if (d[(j * r.width + i) * 4 + 3] > 40) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  const g = 6; x0 = Math.max(0, x0 - g); y0 = Math.max(0, y0 - g); x1 = Math.min(r.width, x1 + g); y1 = Math.min(r.height, y1 + g);
  const f = tela(x1 - x0, y1 - y0); f.getContext("2d").drawImage(r, -x0, -y0); return f;
}
function cores(c) {
  const t = tela(48, 48), x = t.getContext("2d", { willReadFrequently: true }); x.drawImage(c, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data, n = new Map();
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const h = "#" + [0, 1, 2].map(k => d[i + k].toString(16).padStart(2, "0")).join(""), nome = nomeCor(h), v = n.get(nome) || { q: 0, s: [0, 0, 0] }; v.q++; for (let k = 0; k < 3; k++) v.s[k] += d[i + k]; n.set(nome, v); }
  const tot = [...n.values()].reduce((a, v) => a + v.q, 0) || 1;
  return [...n].sort((a, b) => b[1].q - a[1].q).filter((v, i) => !i || v[1].q / tot > .2).slice(0, 3).map(([nome, v]) => ({ nome, hex: "#" + v.s.map(k => Math.round(k / v.q).toString(16).padStart(2, "0")).join("") }));
}
