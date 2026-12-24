// Hoje: clima, look do período, atalhos e um resumo do armário. Funciona só com as regras, sem IA.
import { html, useState, Icone, Folha, isoDia, diaBonito, plural, cap } from "./base.js";
import { E, lista, ativos, um, salvar, salvarPerfil, perfil, avisar } from "./dados.js";
import { sugestoesDe } from "./regras.js";
import { Ic, Botao, Filtros, Esfera, LookDoDia, PecaTile, EstadoTela, Foto } from "./ui.js";
import { MelhoresDoDia, atual, escolher, ocasioes, nomesDoLook } from "./sugestoes.js";
import { previsao, erroIA, buscaWeb } from "./ia.js";
import { nomeViagem, datas } from "./agenda.js";

const TROCAS = 5;
const FUNCOES = [["sugestoes", "Sugestões"], ["vestir", "Vestir"], ["armario", "Armário"], ["looks", "Looks"], ["agenda", "Agenda"], ["malas", "Malas"], ["desejos", "Desejos"], ["numeros", "Números"]];
/** O clima vale só para o dia em que foi informado. */
export const climaDeHoje = () => { const c = perfil().clima; return c?.dia === isoDia() ? c : null; };
const vez = { chave: "", k: 0 };

function Clima({ fechar }) {
  const c = climaDeHoje(), [temp, setTemp] = useState(c?.temp ?? 25), [chuva, setChuva] = useState(!!c?.chuva), [indo, setIndo] = useState(false);
  const guardar = (o = {}) => { salvarPerfil({ clima: { dia: isoDia(), temp, chuva, resumo: "", ...o } }); fechar(); };
  const buscar = async () => { setIndo(true); try { const p = await previsao(perfil().cidade); guardar({ temp: Math.round((p.min + 2 * p.max) / 3), chuva: p.chuva, resumo: p.resumo, fonte: p.fonte }); } catch (e) { avisar((e?.code === "not_granted" && erroIA(e)) || "Não consegui a previsão. Ajuste a temperatura à mão."); setIndo(false); } };
  return html`<${Folha} titulo="Clima de hoje" fechar=${fechar}><div class="form"><p class="temp-grande" aria-live="polite">${temp} °C</p>
    <input type="range" min="5" max="40" value=${temp} aria-label="Temperatura" aria-valuetext=${temp + " graus"} onInput=${e => setTemp(cap(+e.target.value, 5, 40))} />
    <label class="marca"><input type="checkbox" checked=${chuva} onChange=${e => setChuva(e.target.checked)} /> Pode chover</label>
    ${buscaWeb() && html`<${Botao} tipo="branco" disabled=${indo} onClick=${buscar}>${indo ? "Consultando…" : "Buscar a previsão de " + perfil().cidade}<//>`}</div>
    <footer><button class="primario" onClick=${() => guardar()}>Usar este clima</button></footer><//>`;
}

function CartaoClima({ clima, ajustar }) {
  const h = new Date().getHours(), oi = h < 5 || h >= 18 ? "Boa noite" : h < 12 ? "Bom dia" : "Boa tarde", nome = perfil().nome?.trim();
  return html`<div class="u-cartao u-clima"><div class="u-entre"><div><p class="apoio inicial">${diaBonito(isoDia(), { weekday: "long", day: "numeric", month: "long" })}</p><h1 class="t-tela">${oi}${nome ? ", " + nome : ""}</h1></div>
    <button type="button" class="dir" onClick=${ajustar} aria-label=${clima ? `Clima: ${clima.temp} graus${clima.chuva ? ", com chuva" : ""}. Ajustar` : "Informar a temperatura de hoje"}><span class="u-grau t-cab">${clima ? clima.temp + " °C" : "Clima"} <${Ic} n=${clima?.chuva ? "chuva" : "sol"} t=${22} cor=${clima?.chuva ? undefined : "var(--sol)"} /></span><span class="apoio">${clima ? perfil().cidade : "Toque para informar"}</span></button></div>
    ${clima?.resumo && html`<p class="apoio">${clima.resumo} ${clima.fonte && html`<a href=${clima.fonte} target="_blank" rel="noopener">Fonte</a>`}</p>`}
    <a class="u-pergunta" href="#estilista"><${Esfera} t=${26} /><span>O que eu visto hoje?</span><${Ic} n="seta" t=${20} /></a></div>`;
}

export function TelaHoje({ abrirLook, abrirPeca, adicionar }) {
  const [, f] = useState(0), [ajuste, setAjuste] = useState(false), pinta = () => f(n => n + 1);
  const clima = climaDeHoje(), oc = atual(), noite = new Date().getHours() >= 17, periodo = noite ? "noite" : "dia", its = ativos();
  const s = its.length ? sugestoesDe(periodo, oc, lista("looks"), clima) : { salvos: [], outros: [] }, opcoes = [s.melhor, ...s.salvos.filter(x => !x.fora), ...s.outros].filter(Boolean).slice(0, TROCAS + 1);
  const chave = isoDia() + periodo + oc.nome; if (vez.chave !== chave) { vez.chave = chave; vez.k = 0; }
  const o = opcoes[vez.k % (opcoes.length || 1)], ps = o ? o.look.itens.map(i => um("itens", i)).filter(Boolean) : [], dia = um("dias", isoDia()), igual = e => e.usado && o && e.itens.length === o.look.itens.length && e.itens.every(i => o.look.itens.includes(i)), usado = dia?.entradas?.some(igual);
  const usar = () => { const d = dia || { id: isoDia(), entradas: [] }; salvar("dias", { ...d, entradas: [...d.entradas, { lookId: o.look.id || null, itens: o.look.itens, ocasiao: oc.nome, usado: true }] }); avisar("Look de hoje anotado na agenda"); };
  const viagem = lista("viagens").filter(v => !v.fim || v.fim >= isoDia()).sort((a, b) => String(a.inicio || "9").localeCompare(String(b.inicio || "9")))[0], recentes = [...its].sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || ""))).slice(0, 6);
  return html`<section class="tela hoje"><${CartaoClima} clima=${clima} ajustar=${() => setAjuste(true)} />
    <nav class="funcoes" aria-label="Funções do app">${FUNCOES.map(([k, n]) => html`<a key=${k} href=${"#" + k}><i><${Icone} n=${k === "armario" ? "pecas" : k} t=${24} /></i><span>${n}</span></a>`)}</nav>
    ${dia?.evento && html`<a class="u-cartao faixa-link" href="#agenda"><span><span class="apoio">Compromisso de hoje</span><strong>${dia.evento}</strong></span><${Ic} n="seta" t=${20} /></a>`}
    ${!its.length ? html`<${EstadoTela} tipo="vazio" titulo="Seu armário está vazio" texto="Fotografe a primeira peça. Com cinco, os looks começam a aparecer aqui." acao="Adicionar peça" fazer=${adicionar} />` : html`
    <div class="u-secao"><h2 class="t-secao">Por ocasião</h2><${Filtros} rotulo="Ocasião" opcoes=${ocasioes().map(x => x.nome)} valor=${oc.nome} mudar=${n => { escolher(n); pinta(); }} /></div>
    ${o ? html`<${LookDoDia} chapeu=${(noite ? "Para hoje à noite" : "Para hoje de dia") + ", pelas regras do app"} titulo=${nomesDoLook(o.look)} motivo=${o.motivo} pecas=${ps} abrir=${() => abrirLook(o.look)} abrirPeca=${abrirPeca} acoes=${html`<${Botao} tipo="cheio" compacto disabled=${usado} onClick=${usar}>${usado ? "Anotado" : "Usar hoje"}<//><${Botao} compacto disabled=${opcoes.length < 2} onClick=${() => { vez.k++; pinta(); }}>Trocar<//>`} />`
      : html`<div class="u-cartao"><h2 class="t-secao">Ainda falta roupa para ${oc.nome.toLowerCase()}</h2><p>As peças cadastradas não formam um look bom para esta ocasião. Cadastre outras que você tem ou pergunte ao estilista o que falta.</p><div class="u-linha"><${Botao} tipo="cheio" compacto onClick=${adicionar}>Adicionar peça<//><a class="u-bt compacto" href="#estilista">Estilista</a></div></div>`}
    ${o && !its.some(i => i.categoria === "calcado") && html`<p class="obs">Você ainda não cadastrou calçados, por isso os looks aparecem sem eles.</p>`}
    <${MelhoresDoDia} abrirLook=${abrirLook} />
    ${viagem && html`<a class="u-cartao faixa-link" href="#malas"><span><span class="apoio">Próxima viagem</span><strong>${nomeViagem(viagem)}</strong><span class="apoio">${datas(viagem)}</span></span><span class="mini-fotos" aria-hidden="true">${viagem.itens.slice(0, 3).map(i => um("itens", i)).filter(Boolean).map(i => html`<${Foto} key=${i.id} i=${i} />`)}</span><${Ic} n="seta" t=${20} /></a>`}
    <div class="u-secao"><div class="u-entre"><h2 class="t-secao">Seu armário</h2><a href="#armario">Ver ${plural(its.length, "peça", "peças")}</a></div><div class="u-grade">${recentes.map(i => html`<${PecaTile} key=${i.id} i=${i} estado=${i.emLavagem ? "lavagem" : i.favorita ? "favorita" : "normal"} onClick=${() => abrirPeca(i.id)} />`)}</div></div>`}
    ${ajuste && html`<${Clima} fechar=${() => setAjuste(false)} />`}</section>`;
}

const GRUPOS = [["Looks", [["sugestoes", "Sugestões"], ["vestir", "Vestir: sortear um look"], ["looks", "Looks"], ["agenda", "Agenda"]]], ["Viagens", [["malas", "Malas"]]], ["Armário", [["armario", "Armário"], ["numeros", "Números"], ["desejos", "Desejos"]]], ["Conta", [["dados", "Seus dados e cópia de segurança"]]]];
export function TelaPerfil() {
  const p = perfil(), nome = p.nome?.trim() || "Seu perfil", n = ativos().length, l = lista("looks").length;
  return html`<section class="tela"><div class="u-linha perfil-topo"><span class="u-avatar" aria-hidden="true">${nome[0]}</span><div><h1 class="t-tela">${nome}</h1><p class="apoio">${plural(n, "peça", "peças")}, ${plural(l, "look", "looks")}</p></div></div>
    ${p.palavras?.length > 0 && html`<div class="u-cartao"><p class="apoio">Palavras da sua imagem</p><p class="t-cartao">${p.palavras.join(", ")}</p></div>`}
    ${GRUPOS.map(([g, ls]) => html`<div class="u-secao" key=${g}><h2 class="t-secao">${g}</h2><nav class="lista-links" aria-label=${g}>${ls.map(([k, t]) => html`<a key=${k} href=${"#" + k}><${Icone} n=${{ dados: "perfil", armario: "pecas" }[k] || k} /><span>${t}</span><${Icone} n="dir" t=${18} /></a>`)}</nav></div>`)}
    ${E.local && html`<p class="obs">Tudo fica neste aparelho. Baixe uma cópia de vez em quando em Seus dados.</p>`}</section>`;
}
