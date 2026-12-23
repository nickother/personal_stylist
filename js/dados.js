// Dados: um documento por peça, look, dia etc. Sem banco disponível, tudo fica só na memória da página.
import { useState, useEffect, OCASIOES, isoDia } from "./base.js";
const COLS = ["itens", "looks", "dias", "viagens", "analises", "inspiracoes", "conversa", "config"];
const real = Object.fromEntries(COLS.map(c => [c, new Map()]));
export const E = { local: null, carregado: false, salva: false, db: null, assets: null, sample: null, limites: null, downloads: null, aviso: null, desatualizado: false };
export const urls = new Map();

const ouvintes = new Set(); let agendado = false;
export const mudou = () => { if (!agendado) { agendado = true; queueMicrotask(() => { agendado = false; ouvintes.forEach(f => f()); }); } };
export function useDados() { const [, f] = useState(0); useEffect(() => { const g = () => f(n => n + 1); ouvintes.add(g); return () => ouvintes.delete(g); }, []); }
let tAviso; export const avisar = (texto, acao) => { E.aviso = { texto, acao }; clearTimeout(tAviso); tAviso = setTimeout(() => { E.aviso = null; mudou(); }, acao ? 7000 : 4500); mudou(); };

export const lista = c => [...real[c].values()];
export const um = (c, id) => real[c].get(id);
export const ativos = () => lista("itens").filter(i => i.status === "ativo" || !i.status);
export const perfil = () => ({ cidade: "São Paulo", ocasioes: OCASIOES, palavras: [], fase: 1, ...(real.config.get("perfil") || {}) });
export const fotoUrl = f => f ? urls.get(f) || (E.local && f.startsWith("site:") ? "roupas/" + encodeURIComponent(f.slice(5)) + ".webp" : E.local ? "data:," : "/_blob/" + encodeURIComponent(f)) : null;

// Uma gravação por vez em cada documento; se chegarem várias, só a última espera.
const filas = new Map();
const motivo = e => e?.code === "quota_exceeded" ? "O espaço do armário acabou. Apague algo e tente de novo." : "Não consegui salvar. Confira a conexão e tente de novo.";
function gravar(c, id, corpo) {
  const k = c + "/" + id, f = filas.get(k);
  if (f) { f.prox = { corpo }; return f.p; }
  const st = { prox: { corpo } }; filas.set(k, st);
  st.p = (async () => {
    let ok = true;
    while (st.prox) {
      const { corpo } = st.prox; st.prox = null; ok = true;
      const vai = () => corpo ? E.db.doc(k).set(corpo) : E.db.doc(k).delete();
      try { await vai(); } catch (e) {
        if (e?.code === "unavailable") { await new Promise(r => setTimeout(r, 600 + Math.random() * 900)); try { await vai(); } catch (e2) { ok = false; avisar(motivo(e2)); } }
        else { ok = false; avisar(motivo(e)); }
      }
    }
    filas.delete(k); return ok;
  })();
  return st.p;
}
export function salvar(c, obj) {
  const o = JSON.parse(JSON.stringify(obj));
  real[c].set(o.id, o); mudou();
  return E.db ? gravar(c, o.id, o) : Promise.resolve(true);
}
export function apagar(c, id) {
  real[c].delete(id); mudou();
  if (E.db) gravar(c, id, null);
}
export const salvarPerfil = p => salvar("config", { ...(real.config.get("perfil") || {}), ...p, id: "perfil" });
export async function guardarFoto(blob) {
  if (E.assets) { const a = await E.assets.upload(blob); urls.set(a.id, URL.createObjectURL(blob)); return a.id; }
  const id = "local-" + Math.random().toString(36).slice(2); urls.set(id, URL.createObjectURL(blob)); return id;
}
export async function apagarFoto(id) { if (id && E.assets && !String(id).startsWith("local-")) try { await E.assets.delete(id); } catch { /* a foto pode já ter sido apagada */ } }

export async function iniciar() {
  const c = window.claude;
  if (!c?.use && !/claude/.test(location.hostname)) return iniciarLocal().catch(() => { E.carregado = true; mudou(); });
  if (!c?.use) { E.carregado = true; return mudou(); }
  c.use("sample").then(async s => { E.sample = s; if (s) E.limites = await s.limits().catch(() => null); mudou(); }).catch(() => {});
  c.use("assets").then(a => { E.assets = a; mudou(); }).catch(() => {});
  c.use("downloads").then(d => { E.downloads = d; mudou(); }).catch(() => {});
  const relogio = setTimeout(() => { E.desatualizado = true; mudou(); }, 10000);
  const db = await c.use("db").catch(() => null);
  if (!db) { clearTimeout(relogio); E.desatualizado = false; E.carregado = true; return mudou(); }
  ouvir(db, relogio);
}
function ouvir(db, relogio) {
  const falta = new Set(COLS);
  for (const col of COLS) db.collection(col).onSnapshot(s => {
    for (const ch of s.docChanges()) {
      if (filas.has(col + "/" + ch.doc.id)) continue; // a gravação local em curso vale mais
      if (ch.type === "removed") real[col].delete(ch.doc.id); else real[col].set(ch.doc.id, { ...ch.doc.data(), id: ch.doc.id });
    }
    if (!s.metadata.fromCache) falta.delete(col);
    if (!falta.size && !E.carregado) { E.carregado = E.salva = true; E.db = db; E.desatualizado = false; clearTimeout(relogio); }
    mudou();
  }, () => { E.desatualizado = true; mudou(); });
}

// Fora do Claude (site próprio): banco, fotos e chave ficam no aparelho.
async function iniciarLocal() {
  const L = await import("./local.js"); E.local = L; E.assets = L.assets; E.downloads = L.downloads;
  for (const [id, b] of await L.fotos()) urls.set(id, URL.createObjectURL(b));
  await L.semear().catch(() => {}); ouvir(L.db); navigator.storage?.persist?.().catch(() => {}); await ligarChave();
}
export async function ligarChave() { E.sample = await E.local.criarSample().catch(() => null); E.limites = E.sample ? await E.sample.limits() : null; mudou(); }

// Cópia completa, com as fotos dentro. Serve para levar os dados de um aparelho a outro.
const paraTexto = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
const deTexto = t => { const [c, d] = t.split(","); return new Blob([Uint8Array.from(atob(d), x => x.charCodeAt(0))], { type: /data:([^;]+)/.exec(c)[1] }); };
export async function copiaCompleta() {
  const docs = {}, fotos = {}, ids = new Set();
  for (const c of COLS) for (const [id, d] of real[c]) { docs[c + "/" + id] = d; if (d.foto) ids.add(d.foto); (d.fotos || []).forEach(f => typeof f === "string" && ids.add(f)); }
  for (const id of ids) try { fotos[id] = await paraTexto(await (await fetch(fotoUrl(id))).blob()); } catch { /* foto que não abre fica de fora */ }
  return { app: "arara", versao: 1, em: isoDia(), docs, fotos };
}
/** Aceita a cópia completa e também { trocarFotos: { idDaPeca: "data:..." } }, que só troca imagens. */
export async function restaurar(r) {
  if (r?.app !== "arara") throw new Error("formato"); let n = 0; const novo = {};
  const manda = async t => { const b = deTexto(t), a = await E.assets.upload(b); urls.set(a.id, URL.createObjectURL(b)); return a.id; };
  const usadas = new Set(Object.values(r.docs || {}).flatMap(d => [d.foto, ...(Array.isArray(d.fotos) ? d.fotos : [])]).filter(x => typeof x === "string"));
  for (const [id, t] of Object.entries(r.fotos || {})) if (usadas.has(id)) novo[id] = await manda(t);
  for (const [k, d] of Object.entries(r.docs || {})) { const [c, id] = k.split("/"); if (!COLS.includes(c) || !id) continue; const velha = c === "itens" && real.itens.get(id)?.foto; const o = { ...d, id, ...(d.foto && { foto: novo[d.foto] || d.foto }), ...(Array.isArray(d.fotos) && { fotos: d.fotos.map(f => novo[f] || f) }) }; if (await salvar(c, o)) { n++; if (velha && velha !== o.foto) apagarFoto(velha); } }
  for (const [id, t] of Object.entries(r.trocarFotos || {})) { const i = real.itens.get(id); if (!i) continue; const foto = await manda(t); if (await salvar("itens", { ...i, foto })) { n++; if (i.foto) apagarFoto(i.foto); } }
  return n;
}

// Usos: o que foi marcado como usado na agenda, mais o que a pessoa disse que já tinha usado.
export function usos() {
  const m = new Map();
  for (const d of lista("dias")) for (const en of d.entradas || []) if (en.usado) for (const i of new Set(en.itens || [])) { const u = m.get(i) || { n: 0, ultimo: "" }; u.n++; if (d.id > u.ultimo) u.ultimo = d.id; m.set(i, u); }
  return i => { const u = m.get(i.id) || { n: 0, ultimo: "" }; return { n: u.n + (Number(i.usosAntes) || 0), ultimo: u.ultimo }; };
}
