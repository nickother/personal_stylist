// Componentes de tela. Recebem dados prontos e avisam por funções; não leem nem gravam nada.
import { html, useState, useEffect, useRef } from "./base.js";
import { fotoUrl } from "./dados.js";

const I = {
  hoje: "M4 11 12 4l8 7v9h-5v-6H9v6H4z", armario: "M5 4h14v16H5zM12 4v16M9.5 11v2M14.5 11v2", estilista: "M4 5h16v11h-9l-4 4v-4H4z", perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.8-4 3.7-6 7.5-6s6.7 2 7.5 6z",
  mais: "M12 5v14M5 12h14", seta: "M5 12h14M13 6l6 6-6 6", lapis: "M4 20l1-4L16.5 4.5l3 3L8 19zM14 7l3 3", busca: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.5 4.500", menu: "M4 7h16M4 12h16M4 17h10", coracao: "M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z",
  lua: "M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z", chuva: "M7 15a4 4 0 0 1 .5-8A5 5 0 0 1 17 8.500a3.300 3.300 0 0 1 0 6.500zM8 18l-1 2.500M12 18l-1 2.500M16 18l-1 2.500", camera: "M4 7h4l1.500-2h5L16 7h4v12H4zM12 16a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z",
  voltar: "M15 5l-7 7 7 7", mic: "M12 15a3.5 3.5 0 0 0 3.5-3.5v-4a3.5 3.5 0 0 0-7 0v4A3.5 3.5 0 0 0 12 15zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3", sol: "M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.400", brilho: "M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z", fechar: "M6 6l12 12M18 6 6 18", nuvem: "M4 4l16 16M8 8a5 5 0 0 0-1 9.5h9M10.5 6.3A5.5 5.5 0 0 1 17 11a3.5 3.5 0 0 1 2.5 5.500", ok: "M5 12.5l4.5 4.5L19 7.500",
};
export const Ic = ({ n, t = 24, cheio, cor }) => html`<svg viewBox="0 0 24 24" width=${t} height=${t} aria-hidden="true" fill=${cheio ? "currentColor" : "none"} stroke=${cor || "currentColor"} stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d=${I[n]} /></svg>`;

/** Botão em pílula. tipo: cheio (a única ação escura do bloco), cinza, branco, premium. */
export const Botao = ({ tipo = "", compacto, children, ...r }) => html`<button type="button" ...${r} class=${"u-bt " + tipo + (compacto ? " compacto" : "")}>${children}</button>`;
export const Redondo = ({ n, rotulo, t, ...r }) => html`<button type="button" ...${r} class="u-red" aria-label=${rotulo}><${Ic} n=${n} t=${t || 22} /></button>`;
export const Filtros = ({ opcoes, valor, mudar, rotulo }) => { const r = useRef(); useEffect(() => { const c = r.current, e = c.querySelector("[aria-pressed=true]"); if (e) c.scrollLeft = e.offsetLeft - c.offsetLeft - 20; }, [valor]); return html`<div ref=${r} class="u-filtros" role="group" aria-label=${rotulo}>${opcoes.map(o => html`<button key=${o} class="u-filtro" aria-pressed=${o === valor} onClick=${() => mudar(o)}>${o}</button>`)}</div>`; };
export const Abas = ({ opcoes, valor, mudar, rotulo }) => html`<div class="u-abas" role="tablist" aria-label=${rotulo}>${opcoes.map(o => html`<button key=${o} role="tab" aria-selected=${o === valor} onClick=${() => mudar(o)}>${o}</button>`)}</div>`;

// Peça clara some no fundo claro: ganha um contorno fino na silhueta.
const clara = i => { const h = i.cores?.[0]?.hex || "#888888", [r, g, b] = [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)); return .3 * r + .59 * g + .11 * b > 205; };
const Imagem = ({ i }) => { const [erro, setErro] = useState(false); useEffect(() => setErro(false), [i.foto]); return i.foto && !erro ? html`<img src=${fotoUrl(i.foto)} alt="" draggable=${false} loading="lazy" onError=${() => setErro(true)} />` : html`<span class="semfoto">${i.foto ? "A foto não abriu" : "Sem foto"}</span>`; };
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
export const Montagem = ({ pecas }) => [...pecas].sort((a, b) => (b.categoria === "baixo") - (a.categoria === "baixo")).map(i => { const [y, h, w] = LUGAR[i.categoria] || LUGAR.acessorio; return html`<div key=${i.id} class=${clara(i) ? "clara" : ""} style=${{ top: y + "%", height: h + "%", width: w + "%" }}><${Imagem} i=${i} /></div>`; });
const nomes = l => l.map(i => i.nome).join(", ");

export function Esfera({ estado = "parada", t = 96, volume = .6 }) {
  const fala = { parada: "Estilista", ouvindo: "Estilista ouvindo", pensando: "Estilista pensando", erro: "Estilista com erro" }[estado];
  return html`<span class=${"u-esfera " + estado + (t < 60 ? " mini" : "")} style=${{ "--t": t + "px", "--vol": volume }} role="img" aria-label=${fala}><i class="halo"></i><i class="anel"></i><i class="anel"></i><i class="aro"></i><i class="bola"></i><i class="olho e"></i><i class="olho d"></i></span>`;
}
/** O selo de IA só aparece quando a IA escolheu de fato. acoes: botões do bloco, um deles cheio. */
export const LookDoDia = ({ ia, chapeu, titulo, motivo, pecas, acoes, abrir, abrirPeca }) => html`<article class="u-cartao u-dia"><div class="corpo"><div class="tx">${ia ? html`<span class="u-selo"><${Ic} n="brilho" t=${14} cheio /> Escolhido pela IA</span>` : html`<p class="apoio">${chapeu}</p>`}<h2 class="t-cartao">${titulo}</h2><p class="motivo">${motivo}</p></div>
  <button type="button" class="u-figura" aria-label=${"Abrir o look: " + nomes(pecas)} onClick=${abrir}><${Montagem} pecas=${pecas} /></button></div><div class="u-linha">${acoes}</div>
  <div class="u-tira">${pecas.slice(0, 5).map(i => html`<button type="button" key=${i.id} aria-label=${i.nome} onClick=${() => abrirPeca(i.id)}><${Foto} i=${i} /></button>`)}</div></article>`;

/** Coleção em mosaico 2x2; a quarta célula mostra quantas peças faltam ver. */
export const Mosaico = ({ nome, pecas, legenda, ...r }) => html`<button type="button" ...${r} class="u-cartao u-mosaico"><span class="q">${pecas.slice(0, 3).map(i => html`<span key=${i.id}><${Foto} i=${i} /></span>`)}<span>${pecas.length > 3 ? "+" + (pecas.length - 3) : ""}</span></span><strong class="t-secao">${nome}</strong><span class="apoio">${legenda}</span></button>`;

/** Valor sugerido fica marcado até a pessoa confirmar ou corrigir. */
export const CartaoAtributo = ({ rotulo, valor, cor, sugerido, editar }) => html`<div class="u-atr"><div><p class="apoio">${rotulo}</p><p class="v">${cor && html`<i class="amostra-cor" style=${{ background: cor }}></i>`}${valor}${sugerido && html`<span class="sug">sugerido</span>`}</p></div><${Redondo} n="lapis" rotulo=${"Editar " + rotulo.toLowerCase()} onClick=${editar} /></div>`;

export const Balao = ({ eu, children }) => eu ? html`<p class="u-balao eu t-conversa">${children}</p>` : html`<div class="u-fala"><${Esfera} t=${40} /><p class="u-balao ela t-conversa">${children}</p></div>`;
/** looks: [{ pecas, favorito }], até três. */
export const LooksDaConversa = ({ looks, abrir, favoritar }) => html`<div class="u-looks">${looks.slice(0, 3).map((l, k) => html`<div key=${l.pecas.map(i => i.id).join()} class="u-look"><button type="button" class="abre" aria-label=${"Abrir look " + (k + 1) + ": " + nomes(l.pecas)} onClick=${() => abrir(l)}><${Montagem} pecas=${l.pecas} /></button><button type="button" class="cora" aria-pressed=${!!l.favorito} aria-label=${"Favoritar look " + (k + 1)} onClick=${() => favoritar(l)}><${Ic} n="coracao" t=${20} cheio=${!!l.favorito} /></button></div>`)}</div>`;

// O recorte tem medida fixa e fica no centro; só os trechos retos esticam com a largura.
const recorte = w => { const c = w / 2, x = d => c + d; return `M0,24 Q0,0 24,0 H${x(-67)} C${x(-49)},0 ${x(-45)},10 ${x(-40)},20 C${x(-32)},38 ${x(-17)},46 ${c},46 C${x(17)},46 ${x(32)},38 ${x(40)},20 C${x(45)},10 ${x(49)},0 ${x(67)},0 H${w - 24} Q${w},0 ${w},24 V92 H0 Z`; };
export function BarraInferior({ ativa, ir, adicionar }) {
  const r = useRef(), [w, setW] = useState(390);
  useEffect(() => { const o = new ResizeObserver(() => r.current && setW(r.current.clientWidth)); o.observe(r.current); return () => o.disconnect(); }, []);
  const aba = ([k, n]) => html`<a key=${k} href=${"#" + k} aria-current=${ativa === k ? "page" : undefined} onClick=${e => { e.preventDefault(); ir(k); }}><${Ic} n=${k} cheio=${ativa === k} /><span>${n}</span></a>`;
  return html`<div class=${"u-barra"} ref=${r}><svg class="fundo" width=${w} height="92" viewBox=${`0 0 ${w} 92`} aria-hidden="true"><path d=${recorte(w)} fill="#fff" /></svg><span class="resto"></span>
    <nav aria-label="Principal">${[["hoje", "Hoje"], ["armario", "Armário"]].map(aba)}<span></span>${[["estilista", "Estilista"], ["perfil", "Perfil"]].map(aba)}</nav><button type="button" class="u-mais" aria-label="Adicionar peça" onClick=${adicionar}><${Ic} n="mais" t=${28} /></button></div>`;
}

/** tipo: vazio, erro ou offline. */
export const EstadoTela = ({ tipo, titulo, texto, acao, fazer }) => html`<div class="u-cartao u-estado" role=${tipo === "erro" ? "alert" : "status"}>${tipo === "erro" ? html`<${Esfera} estado="erro" t=${64} />` : html`<${Ic} n=${tipo === "offline" ? "nuvem" : "armario"} t=${40} />`}<h3 class="t-secao">${titulo}</h3><p class="apoio">${texto}</p>${acao && html`<${Botao} tipo="cheio" compacto onClick=${fazer}>${acao}<//>`}</div>`;
export const Esqueleto = () => html`<div class="u-cartao" role="status" aria-label="Carregando"><div class="osso" style="height:22px;width:60%"></div><div class="osso" style="height:14px;width:90%"></div><div class="osso" style="height:120px"></div></div>`;
