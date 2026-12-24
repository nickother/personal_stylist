// Fora do Claude: guarda tudo no IndexedDB deste aparelho e fala com a API usando a chave que a pessoa digitou aqui.
// Nenhuma chave nem dado pessoal faz parte deste código.
const pedido = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let banco;
const abrir = () => banco ||= new Promise((ok, no) => { const r = indexedDB.open("arara", 1); r.onupgradeneeded = () => { r.result.createObjectStore("docs"); r.result.createObjectStore("fotos"); r.result.createObjectStore("ajustes"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const loja = async (n, modo = "readonly") => (await abrir()).transaction(n, modo).objectStore(n);
async function tudo(n) { const s = await loja(n), [k, v] = await Promise.all([pedido(s.getAllKeys()), pedido(s.getAll())]); return k.map((x, i) => [x, v[i]]); }
const por = async (n, k, v) => pedido((await loja(n, "readwrite")).put(v, k)), tirar = async (n, k) => pedido((await loja(n, "readwrite")).delete(k));

const cheio = e => { throw { code: e?.name === "QuotaExceededError" ? "quota_exceeded" : "local", message: String(e?.message || e) }; };
export const db = {
  collection: c => ({ onSnapshot(cb, erro) {
    tudo("docs").then(l => cb({ metadata: { fromCache: false }, docChanges: () => l.filter(([k]) => k.startsWith(c + "/")).map(([k, d]) => ({ type: "added", doc: { id: k.slice(c.length + 1), data: () => d } })) })).catch(erro);
    return () => {};
  } }),
  doc: k => ({ set: d => por("docs", k, d).catch(cheio), delete: () => tirar("docs", k).catch(cheio) })
};
// O Safari antigo perde Blobs guardados direto; por isso vão como bytes.
export const assets = {
  async upload(b, id = "f-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)) { await por("fotos", id, { tipo: b.type, bytes: await b.arrayBuffer() }).catch(cheio); return { id }; },
  delete: id => tirar("fotos", id)
};
export const fotos = async () => (await tudo("fotos")).map(([id, f]) => [id, new Blob([f.bytes], { type: f.tipo })]);

/** Roupas que vêm com o site. Entram uma vez cada: o que a pessoa editou, importou ou apagou não volta. */
export async function semear() {
  const r = await fetch("roupas/pecas.json"); if (!r.ok) return;
  const ja = new Set(await pedido((await loja("ajustes")).get("semeadas")) || []), tem = new Set((await tudo("docs")).map(([k]) => k)); let novas = 0;
  const j = await r.json();
  for (const p of j.pecas) if (!ja.has(p.id)) { if (!tem.has("itens/" + p.id)) await por("docs", "itens/" + p.id, { ...p, foto: "site:" + p.id }); ja.add(p.id); novas++; }
  if (novas) await por("ajustes", "semeadas", [...ja]);
  // Correção de nome e cor de peça do app: só vale se a pessoa não mudou o nome.
  for (const [id, { de, para }] of Object.entries(j.dadosTrocados || {})) {
    const i = await pedido((await loja("docs")).get("itens/" + id));
    if (i?.nome === de) await por("docs", "itens/" + id, { ...i, ...para });
  }
  // Imagens antigas que vieram com o app, reconhecidas pelo tamanho exato, dão lugar às atuais. Foto trocada pela pessoa fica.
  for (const [id, tamanhos] of Object.entries(j.fotosTrocadas || {})) {
    const i = await pedido((await loja("docs")).get("itens/" + id)), f = i?.foto && await pedido((await loja("fotos")).get(i.foto));
    if (f && tamanhos.includes(f.bytes.byteLength)) { await por("docs", "itens/" + id, { ...i, foto: "site:" + id }); await tirar("fotos", i.foto); }
  }
}

export const downloads = { async save({ filename, data }) {
  const b = new Blob([data], { type: "application/json" }), f = new File([b], filename, { type: "application/json" });
  if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
} };

export const temChave = async () => !!await pedido((await loja("ajustes")).get("chave"));
export const guardarChave = k => k ? por("ajustes", "chave", k) : tirar("ajustes", "chave");

const MODELO = "claude-opus-5-6";
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = no; r.readAsDataURL(b); });
function codigo(e, A) {
  if (e?.code) return e;
  const c = e instanceof A.APIUserAbortError ? "cancelled" : e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError ? "chave" : e instanceof A.RateLimitError ? "rate_limited"
    : e instanceof A.BadRequestError && /credit|billing/i.test(e.message) ? "credito" : e instanceof A.BadRequestError && /image/i.test(e.message) ? "image_rejected" : e instanceof A.APIConnectionError ? "rede" : "api";
  return { code: c, message: e?.message };
}
export async function criarSample() {
  const chave = await pedido((await loja("ajustes")).get("chave")); if (!chave) return null;
  const { default: A } = await import("./vendor/anthropic-sdk-1.25.0.js"), cli = new A({ apiKey: chave, dangerouslyAllowBrowser: true });
  const sample = async (entrada, o = {}) => {
    const l = typeof entrada === "string" ? [{ role: "user", content: entrada }] : entrada.map(m => ({ ...m })); let system;
    if (l.length > 1 && l[0].role === "user" && l[1].role === "user") system = l.shift().content;
    if (o.images?.length) { const u = l[l.length - 1]; u.content = [...await Promise.all(o.images.map(async b => ({ type: "image", source: { type: "base64", media_type: b.type, data: await b64(b) } }))), { type: "text", text: u.content }]; }
    const tools = [...(o.tools || []).map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema })), ...(o.webSearch ? [{ type: "web_search_20260318", name: "web_search", max_uses: 6 }] : [])];
    let texto = ""; const fontes = new Map();
    try {
      for (let volta = 0; volta < 8; volta++) {
        const s = cli.beta.messages.stream({ model: MODELO, max_tokens: 32000, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", output_config: { effort: o.modelTier === "quick" ? "low" : o.modelTier === "complex" ? "high" : "medium" }, cache_control: { type: "ephemeral" }, ...(system && { system }), ...(tools.length && { tools }), messages: l }, { signal: o.signal });
        if (texto) texto += "\n\n";
        s.on("text", t => { texto += t; o.onText?.({ text: texto, delta: t }); });
        const r = await s.finalMessage();
        for (const b of r.content) if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const x of b.content) x.url && fontes.set(x.url, { url: x.url, title: x.title });
        if (r.stop_reason === "refusal") throw { code: "refused", text: texto };
        if (r.stop_reason === "pause_turn") { l.push({ role: "assistant", content: r.content }); continue; }
        if (r.stop_reason !== "tool_use") return { text: texto.trim(), truncated: r.stop_reason === "max_tokens", sources: [...fontes.values()] };
        const res = [];
        for (const b of r.content) if (b.type === "tool_use") { const t = o.tools.find(x => x.name === b.name); try { if (!t) throw new Error("ferramenta desconhecida"); res.push({ type: "tool_result", tool_use_id: b.id, content: String(await t.execute(b.input)) }); } catch (e) { res.push({ type: "tool_result", tool_use_id: b.id, is_error: true, content: String(e?.message || e) }); } }
        l.push({ role: "assistant", content: r.content }, { role: "user", content: res });
      }
      return { text: texto.trim(), truncated: true, sources: [...fontes.values()] };
    } catch (e) { throw { ...codigo(e, A), text: texto }; }
  };
  sample.json = async (p, o) => { const { text } = await sample(p, o), i = text.search(/[[{]/), f = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]")); try { return JSON.parse(text.slice(i, f + 1)); } catch { throw { code: "invalid_json", text }; } };
  sample.limits = async () => ({ images: { maxCount: 4 }, tools: { maxCount: 9 }, webSearch: true, juntos: true });
  return sample;
}
