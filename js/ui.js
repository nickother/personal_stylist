// Componentes do design novo. Recebem dados prontos e avisam por funções; não leem nem gravam nada.
import { html, useState, useEffect, useRef } from "./base.js";
import { fotoUrl } from "./dados.js";
import { Desenho } from "./desenhos.js";

const I = {
  hoje: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", armario: "M5 4h14v16H5zM12 4v16M9.5 11v2M14.5 11v2", estilista: "M4 5h16v11h-9l-4 4v-4H4z", perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6z",
  mais: "M12 5v14M5 12h14", seta: "M5 12h14M13 6l6 6-6 6", lapis: "M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3", busca: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.500", menu: "M4 7h16M4 12h16M4 17h10", coracao: "M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z",
  mic: "M12 15a3.5 3.5 0 0 0 3.5-3.5v-4a3.5 3.5 0 0 0-7 0v4A3.5 3.5 0 0 0 12 15zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3", sol: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.400", brilho: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z", fechar: "M6 6l12 12M18 6 6 18", nuvem: "M4 4l16 16M8 8a5 5 0 0 0-1 9.5h9M10.5 6.3A5.5 5.5 0 0 1 17 11a3.5 3.5 0 0 1 2.5 5.500", ok: "M5 12.5l4.5 4.5L19 7.500",
};
export const Ic = ({ n, t = 24, cheio, cor }) => html`<svg viewBox="0 0 24 24" width=${t} height=${t} aria-hidden="true" fill=${cheio ? "currentColor" : "none"} stroke=${cor || "currentColor"} stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d=${I[n]} /></svg>`;

/** Botão em pílula. tipo: cheio (a única ação escura do bloco), cinza, branco, premium. */
export const Botao = ({ tipo = "", compacto, children, ...r }) => html`<button type="button" ...${r} class=${"u-bt " + tipo + (compacto ? " compacto" : "")}>${children}</button>`;
export const Redondo = ({ n, rotulo, t, ...r }) => html`<button type="button" ...${r} class="u-red" aria-label=${rotulo}><${Ic} n=${n} t=${t || 22} /></button>`;
export const Filtros = ({ opcoes, valor, mudar, rotulo }) => html`<div class="u-filtros" role="group" aria-label=${rotulo}>${opcoes.map(o => html`<button key=${o} class="u-filtro" aria-pressed=${o === valor} onClick=${() => mudar(o)}>${o}</button>`)}</div>`;
export const Abas = ({ opcoes, valor, mudar, rotulo }) => html`<div class="u-abas" role="tablist" aria-label=${rotulo}>${opcoes.map(o => html`<button key=${o} role="tab" aria-selected=${o === valor} onClick=${() => mudar(o)}>${o}</button>`)}</div>`;

// Peça clara some no fundo claro: ganha um contorno fino na silhueta.
const clara = i => { const h = i.cores?.[0]?.hex || "#888888", [r, g, b] = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); return .3 * r + .59 * g + .11 * b > 205; };
const Imagem = ({ i }) => i.foto ? html`<img src=${fotoUrl(i.foto)} alt="" draggable=${false} />` : html`<${Desenho} tipo=${i.tipo} hex=${i.cores?.[0]?.hex || "#8A9096"} />`;
export const Foto = ({ i }) => html`<span class=${"u-foto" + (clara(i) ? " clara" : "")}><${Imagem} i=${i} /></span>`;

/** estado: normal, selecionada, favorita, lavagem ou carregando. */
export function PecaTile({ i, estado = "normal", n = 1, ...r }) {
  if (estado === "carregando") return html`<div class="u-peca osso" role="status" aria-label="Carregando peça"></div>`;
  const s = estado === "selecionada", l = estado === "lavagem", f = estado === "favorita";
  return html`<button type="button" ...${r} class=${"u-peca" + (s ? " sel" : "") + (l ? " lava" : "")} aria-pressed=${s} aria-label=${i.nome + (i.cores?.[0]?.nome ? ", " + i.cores[0].nome.toLowerCase() : "") + (l ? ", em lavagem" : f ? ", favorita" : "")}>
    <${Foto} i=${i} />${s && html`<span class="conta">${n}</span>`}${f && html`<span class="fav"><${Ic} n="coracao" t=${18} cheio /></span>`}${l && html`<span class="etq">Em lavagem</span>`}</button>`;
}

// O look é montado com as próprias peças, sem modelo.
const LUGAR = { cima: [0, 54, 70], inteira: [2, 90, 74], baixo: [46, 46, 62], camada: [0, 56, 78], calcado: [84, 16, 36], acessorio: [6, 18, 24] };
const Montagem = ({ pecas }) => [...pecas].sort((a, b) => (b.categoria === "baixo") - (a.categoria === "baixo")).map(i => { const [y, h, w] = LUGAR[i.categoria] || LUGAR.acessorio; return html`<div key=${i.id} class=${clara(i) ? "clara" : ""} style=${{ top: y + "%", height: h + "%", width: w + "%" }}><${Imagem} i=${i} /></div>`; });
const nomes = l => l.map(i => i.nome).join(", ");

export function Esfera({ estado = "parada", t = 96, volume = .6 }) {
  const fala = { parada: "Estilista", ouvindo: "Estilista ouvindo", pensando: "Estilista pensando", erro: "Estilista com erro" }[estado];
  return html`<span class=${"u-esfera " + estado + (t < 60 ? " mini" : "")} style=${{ "--t": t + "px", "--vol": volume }} role="img" aria-label=${fala}><i class="halo"></i><i class="anel"></i><i class="anel"></i><i class="aro"></i><i class="bola"></i><i class="olho e"></i><i class="olho d"></i></span>`;
}
export const Microfone = ({ onClick }) => html`<span class="u-mic"><i></i><i></i><button type="button" class="u-red mic" aria-label="Falar com o estilista" onClick=${onClick}><${Ic} n="mic" t=${26} /></button></span>`;

export const CartaoClima = ({ saudacao, nome, clima, perguntar }) => html`<div class="u-cartao u-clima"><div class="u-entre"><div><p class="apoio">${saudacao}</p><h2 class="t-cartao">${nome}</h2></div>
  <div class="dir"><p class="u-grau t-cab">${clima.temp} °C <${Ic} n="sol" t=${22} cor="var(--sol)" /></p><p class="apoio">${clima.cidade}</p><p class="apoio">${clima.resumo}</p></div></div>
  <button type="button" class="u-pergunta" onClick=${perguntar}><${Esfera} t=${26} /><span>O que eu visto hoje?</span><${Ic} n="seta" t=${20} /></button></div>`;

export const LookDoDia = ({ ia, titulo, motivo, pecas, provar, trocar }) => html`<article class="u-cartao u-dia"><div class="corpo"><div class="tx">${ia && html`<span class="u-selo"><${Ic} n="brilho" t=${14} cheio /> Escolhido pela IA</span>`}<h2 class="t-cartao">${titulo}</h2><p class="motivo">${motivo}</p>
  <div class="u-linha"><${Botao} tipo="cheio" compacto onClick=${provar}>Provar<//><${Botao} compacto onClick=${trocar}>Trocar<//></div></div><div class="u-figura" role="img" aria-label=${nomes(pecas)}><${Montagem} pecas=${pecas} /></div></div>
  <div class="u-tira">${pecas.slice(0, 5).map(i => html`<span key=${i.id} role="img" aria-label=${i.nome}><${Foto} i=${i} /></span>`)}</div></article>`;

export const MosaicoPessoa = ({ nome, pecas, total }) => html`<article class="u-cartao u-mosaico"><div class="u-linha"><span class="u-avatar" aria-hidden="true">${nome[0]}</span><div><h3 class="t-secao">${nome}</h3><p class="apoio">${total} peças</p></div></div>
  <div class="q">${pecas.slice(0, 3).map(i => html`<span key=${i.id} role="img" aria-label=${i.nome}><${Foto} i=${i} /></span>`)}<span>+${Math.max(0, total - 3)}</span></div></article>`;

/** Folha com busca, grade de 3 colunas e botão fixo. fechar ausente = mostrada parada na página. */
export function FolhaInferior({ titulo, pecas, adicionar, fechar }) {
  const [sel, setSel] = useState([]), [q, setQ] = useState(""), r = useRef();
  useEffect(() => { if (!fechar) return; const antes = document.activeElement, k = e => { if (e.key === "Escape") fechar(); if (e.key === "Tab") { const f = [...r.current.querySelectorAll("button:not(:disabled),input")], a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } }; addEventListener("keydown", k); r.current.focus(); document.body.style.overflow = "hidden"; return () => { removeEventListener("keydown", k); document.body.style.overflow = ""; antes?.focus?.(); }; }, []);
  const vis = pecas.filter(i => i.nome.toLowerCase().includes(q.toLowerCase())), n = sel.length;
  const corpo = html`<div class=${"u-folha" + (fechar ? "" : " parada")} ref=${r} tabindex="-1" role=${fechar ? "dialog" : "group"} aria-modal=${fechar ? "true" : undefined} aria-label=${titulo} onClick=${e => e.stopPropagation()}><span class="u-alca"></span><div class="miolo"><div class="u-entre"><h2 class="t-cab">${titulo}</h2>${fechar && html`<${Redondo} n="fechar" rotulo="Fechar" onClick=${fechar} />`}</div>
    <div class="u-busca"><label class="u-campo"><${Ic} n="busca" t=${20} /><input type="search" placeholder="Buscar peça" aria-label="Buscar peça" value=${q} onInput=${e => setQ(e.target.value)} /></label></div>
    ${vis.length ? html`<div class="u-grade">${vis.map(i => { const k = sel.indexOf(i.id); return html`<${PecaTile} key=${i.id} i=${i} estado=${k >= 0 ? "selecionada" : "normal"} n=${k + 1} onClick=${() => setSel(k >= 0 ? sel.filter(x => x !== i.id) : [...sel, i.id])} />`; })}</div>` : html`<p class="apoio">Nenhuma peça com esse nome.</p>`}</div>
    <div class="pe"><${Botao} tipo="cheio" disabled=${!n} onClick=${() => adicionar(sel)}>Adicionar ${n} ${n === 1 ? "peça" : "peças"}<//></div></div>`;
  return fechar ? html`<div class="u-veu" onClick=${fechar}>${corpo}</div>` : corpo;
}

/** Valor sugerido pela IA fica marcado até a pessoa confirmar ou corrigir. */
export function CartaoAtributo({ rotulo, valor, cor, sugerido, mudar }) {
  const [ed, setEd] = useState(false), [v, setV] = useState(valor), fim = () => { setEd(false); mudar(v.trim() || valor); };
  return html`<div class="u-atr"><div><p class="apoio">${rotulo}</p>${ed ? html`<input aria-label=${rotulo} value=${v} autofocus onInput=${e => setV(e.target.value)} onKeyDown=${e => e.key === "Enter" && fim()} />` : html`<p class="v">${cor && html`<i class="amostra-cor" style=${{ background: cor }}></i>`}${valor}${sugerido && html`<span class="sug">sugerido</span>`}</p>`}</div>
    <${Redondo} n=${ed ? "ok" : "lapis"} rotulo=${(ed ? "Confirmar " : "Editar ") + rotulo.toLowerCase()} onClick=${() => { if (ed) fim(); else { setV(valor); setEd(true); } }} /></div>`;
}

export const Balao = ({ eu, children }) => eu ? html`<p class="u-balao eu t-conversa">${children}</p>` : html`<div class="u-fala"><${Esfera} t=${40} /><p class="u-balao ela t-conversa">${children}</p></div>`;
export function LooksDaConversa({ looks, abrir }) {
  const [fav, setFav] = useState([]);
  return html`<div class="u-looks">${looks.slice(0, 3).map((l, k) => html`<div key=${k} class="u-look"><button type="button" class="abre" aria-label=${"Abrir look " + (k + 1) + ": " + nomes(l)} onClick=${() => abrir(l)}><${Montagem} pecas=${l} /></button><button type="button" class="cora" aria-pressed=${fav.includes(k)} aria-label=${"Favoritar look " + (k + 1)} onClick=${() => setFav(fav.includes(k) ? fav.filter(x => x !== k) : [...fav, k])}><${Ic} n="coracao" t=${20} cheio=${fav.includes(k)} /></button></div>`)}</div>`;
}

// O recorte tem medida fixa e fica no centro; só os trechos retos esticam com a largura.
const recorte = w => { const c = w / 2, x = d => c + d; return `M0,24 Q0,0 24,0 H${x(-67)} C${x(-49)},0 ${x(-45)},10 ${x(-40)},20 C${x(-32)},38 ${x(-17)},46 ${c},46 C${x(17)},46 ${x(32)},38 ${x(40)},20 C${x(45)},10 ${x(49)},0 ${x(67)},0 H${w - 24} Q${w},0 ${w},24 V92 H0 Z`; };
export function BarraInferior({ ativa, ir, adicionar, solta }) {
  const r = useRef(), [w, setW] = useState(390);
  useEffect(() => { const o = new ResizeObserver(() => r.current && setW(r.current.clientWidth)); o.observe(r.current); return () => o.disconnect(); }, []);
  const aba = ([k, n]) => html`<a key=${k} href=${"#" + k} aria-current=${ativa === k ? "page" : undefined} onClick=${e => { e.preventDefault(); ir(k); }}><${Ic} n=${k} cheio=${ativa === k} /><span>${n}</span></a>`;
  return html`<div class=${"u-barra" + (solta ? " solta" : "")} ref=${r}><svg class="fundo" width=${w} height="92" viewBox=${`0 0 ${w} 92`} aria-hidden="true"><path d=${recorte(w)} fill="#fff" /></svg><span class="resto"></span>
    <nav aria-label="Principal">${[["hoje", "Hoje"], ["armario", "Armário"]].map(aba)}<span></span>${[["estilista", "Estilista"], ["perfil", "Perfil"]].map(aba)}</nav><button type="button" class="u-mais" aria-label="Adicionar peça" onClick=${adicionar}><${Ic} n="mais" t=${28} /></button></div>`;
}

/** tipo: vazio, erro ou offline. */
export const EstadoTela = ({ tipo, titulo, texto, acao, fazer }) => html`<div class="u-cartao u-estado" role=${tipo === "erro" ? "alert" : "status"}>${tipo === "erro" ? html`<${Esfera} estado="erro" t=${64} />` : html`<${Ic} n=${tipo === "offline" ? "nuvem" : "armario"} t=${40} />`}<h3 class="t-secao">${titulo}</h3><p class="apoio">${texto}</p>${acao && html`<${Botao} tipo="cheio" compacto onClick=${fazer}>${acao}<//>`}</div>`;
export const Esqueleto = () => html`<div class="u-cartao" role="status" aria-label="Carregando"><div class="osso" style="height:22px;width:60%"></div><div class="osso" style="height:14px;width:90%"></div><div class="osso" style="height:120px"></div></div>`;
