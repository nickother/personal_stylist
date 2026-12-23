// Navegação e abertura das folhas que aparecem sobre qualquer tela.
import { html, render, useState, useEffect, Icone, Folha, rascunhos } from "./base.js";
import { E, iniciar, useDados, um } from "./dados.js";
import { TelaVestir } from "./vestir.js";
import { TelaAmostra } from "./amostra.js";
import { TelaSugestoes } from "./sugestoes.js";
import { TelaPecas, FichaPeca, Adicionar } from "./pecas.js";
import { TelaLooks, Montador } from "./looks.js";
import { TelaAgenda, TelaMalas } from "./agenda.js";
import { TelaConsultoria } from "./consultoria.js";
import { TelaNumeros, TelaDesejos, TelaPerfil } from "./outras.js";

const TELAS = { consultoria: ["Consultoria", TelaConsultoria], sugestoes: ["Sugestões", TelaSugestoes], vestir: ["Vestir", TelaVestir], armario: ["Armário", TelaPecas], looks: ["Looks", TelaLooks], agenda: ["Agenda", TelaAgenda], numeros: ["Números", TelaNumeros], malas: ["Malas", TelaMalas], desejos: ["Desejos", TelaDesejos], perfil: ["Perfil", TelaPerfil], amostra: ["Design novo", TelaAmostra] };
const IC = { armario: "pecas" }, FIXAS = ["consultoria", "sugestoes", "vestir", "armario"];
const qual = () => { const h = location.hash.slice(1); return TELAS[h] ? h : "consultoria"; };

function App() {
  useDados();
  const [t, setT] = useState(qual), [peca, setPeca] = useState(null), [look, setLook] = useState(null), [add, setAdd] = useState(null), [mais, setMais] = useState(false);
  useEffect(() => { const f = () => { setT(qual()); setPeca(null); setLook(null); setMais(false); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { const over = e => e.preventDefault(), drop = e => { e.preventDefault(); if (!document.querySelector("dialog[open]") && t !== "consultoria" && e.dataTransfer.files.length) setAdd({ desejo: t === "desejos", arquivos: [...e.dataTransfer.files] }); }; addEventListener("dragover", over); addEventListener("drop", drop); return () => { removeEventListener("dragover", over); removeEventListener("drop", drop); }; }, [t]);
  const Tela = TELAS[t][1], link = k => html`<a key=${k} href=${"#" + k} aria-current=${t === k ? "page" : undefined} onClick=${() => { setMais(false); setPeca(null); setLook(null); setT(k); }}><${Icone} n=${IC[k] || k} /><span>${TELAS[k][0]}</span></a>`;
  if (t === "amostra" && E.carregado) return html`<${TelaAmostra} /><${Aviso} />`;
  return html`<header class="topo"><a class="marca-app" href="#consultoria"><svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect width="40" height="40" rx="9" fill="#0B57C9"/><path d="M8 12h24" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M20 12v5M20 17 9 27h22Z" fill="none" stroke="#FFC629" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>Arara</a><nav aria-label="Telas">${Object.keys(TELAS).map(link)}</nav></header>
    ${E.carregado && !E.salva && html`<p class="aviso-topo">Nada está sendo salvo nesta visualização. Abra o app na sua conta do Claude para guardar suas peças.</p>`}
    ${E.carregado && E.desatualizado && html`<p class="aviso-topo">Sem contato com o seu armário agora. O que aparece pode estar desatualizado.</p>`}
    <main>${!E.carregado ? html`<div class="abrindo"><svg viewBox="0 0 120 60" width="150" aria-hidden="true"><path d="M4 8h112" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g class="balanca"><path d="M60 8v10M60 18 30 48h60Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></g></svg><p>${E.desatualizado ? "Está demorando mais que o normal. Continuo tentando abrir seu armário." : "Abrindo seu armário"}</p></div>`
      : html`<${Tela} key=${t} abrirPeca=${setPeca} abrirLook=${setLook} adicionar=${() => setAdd({ desejo: t === "desejos" })} />`}</main>
    <nav class="baixo-nav" aria-label="Telas principais">${FIXAS.map(link)}<button aria-current=${!FIXAS.includes(t) ? "page" : undefined} onClick=${() => setMais(true)}><${Icone} n="mais" /><span>${FIXAS.includes(t) ? "Mais" : TELAS[t][0]}</span></button></nav>
    ${mais && html`<${Folha} titulo="Mais" fechar=${() => setMais(false)}><nav class="mais-nav">${Object.keys(TELAS).filter(k => !FIXAS.includes(k)).map(link)}</nav><//>`}
    ${peca && um("itens", peca) && html`<${FichaPeca} key=${peca} id=${peca} fechar=${() => setPeca(null)} abrirLook=${l => { setPeca(null); setLook(l); }} />`}
    ${look && html`<${Montador} key=${look.id || "novo"} look=${look} fechar=${() => setLook(null)} />`}
    ${add && html`<${Adicionar} ...${add} fechar=${() => setAdd(null)} />`}
    <${Aviso} />`;
}
// Fica no topo de tudo, inclusive das folhas abertas.
function Aviso() {
  useEffect(() => { const e = document.getElementById("aviso"); if (!e) return; try { if (E.aviso) { e.hidePopover?.(); e.showPopover?.(); } else e.hidePopover?.(); } catch { /* sem popover: o aviso fica na página */ } });
  return html`<div id="aviso" popover="manual" role="status" class=${E.aviso ? "on" : ""}>${E.aviso?.texto}</div>`;
}
const comecar = d => { Object.assign(rascunhos, d?.rascunhos || {}); const raiz = document.getElementById("app"); raiz.textContent = ""; render(html`<${App} />`, raiz); iniciar(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ rascunhos: JSON.parse(JSON.stringify(rascunhos)) }));
if (hot?.ready) hot.ready(comecar); else comecar(hot?.data);
