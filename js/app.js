// Navegação e abertura das folhas que aparecem sobre qualquer tela.
import { html, render, useState, useEffect, rascunhos } from "./base.js";
import { E, iniciar, useDados, um } from "./dados.js";
import { TelaHoje, TelaPerfil } from "./hoje.js";
import { TelaVestir } from "./vestir.js";
import { TelaSugestoes } from "./sugestoes.js";
import { TelaArmario, FichaPeca, Adicionar } from "./pecas.js";
import { Montador } from "./looks.js";
import { TelaAgenda, TelaMalas } from "./agenda.js";
import { TelaEstilista } from "./consultoria.js";
import { TelaNumeros, TelaDesejos, TelaDados } from "./outras.js";
import { BarraInferior, Redondo, Esfera } from "./ui.js";

const TelaLooks = p => html`<${TelaArmario} ...${p} aba="Looks" />`;
// rota: [tela, aba da barra, mostra Voltar]
const TELAS = { hoje: [TelaHoje, "hoje"], armario: [TelaArmario, "armario"], estilista: [TelaEstilista, "estilista"], perfil: [TelaPerfil, "perfil"], looks: [TelaLooks, "armario"],
  sugestoes: [TelaSugestoes, "hoje", true], vestir: [TelaVestir, "hoje", true], agenda: [TelaAgenda, "hoje", true], malas: [TelaMalas, "perfil", true], numeros: [TelaNumeros, "perfil", true], desejos: [TelaDesejos, "perfil", true], dados: [TelaDados, "perfil", true] };
const ANTIGAS = { consultoria: "estilista", amostra: "hoje" };
const qual = () => { const h = location.hash.slice(1), k = ANTIGAS[h] || h; return TELAS[k] ? k : "hoje"; };
let passos = 0; // telas abertas dentro do app: decide se Voltar usa o histórico

function App() {
  useDados();
  const [t, setT] = useState(qual), [peca, setPeca] = useState(null), [look, setLook] = useState(null), [add, setAdd] = useState(null);
  useEffect(() => { const f = () => { passos++; setT(qual()); setPeca(null); setLook(null); scrollTo(0, 0); }; addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => { const over = e => e.preventDefault(), drop = e => { e.preventDefault(); if (!document.querySelector("dialog[open]") && t !== "estilista" && e.dataTransfer.files.length) setAdd({ desejo: t === "desejos", arquivos: [...e.dataTransfer.files] }); }; addEventListener("dragover", over); addEventListener("drop", drop); return () => { removeEventListener("dragover", over); removeEventListener("drop", drop); }; }, [t]);
  const [Tela, aba, volta] = TELAS[t], ir = k => { if (k === t) scrollTo({ top: 0, behavior: "smooth" }); else location.hash = k; };
  return html`${E.carregado && !E.salva && html`<p class="aviso-topo">Nada está sendo salvo nesta visualização. Abra o app na sua conta do Claude para guardar suas peças.</p>`}
    ${E.carregado && E.desatualizado && html`<p class="aviso-topo">Sem contato com o seu armário agora. O que aparece pode estar desatualizado.</p>`}
    <main>${!E.carregado ? html`<div class="abrindo" role="status"><${Esfera} estado="pensando" t=${96} /><p>${E.desatualizado ? "Está demorando mais que o normal. Continuo tentando abrir seu armário." : "Abrindo seu armário"}</p></div>`
      : html`${volta && html`<div class="voltar"><${Redondo} n="voltar" rotulo="Voltar" onClick=${() => { if (passos > 0) { passos -= 2; history.back(); } else ir(aba); }} /></div>`}<${Tela} key=${t} abrirPeca=${setPeca} abrirLook=${setLook} adicionar=${() => setAdd({ desejo: t === "desejos" })} />`}</main>
    <${BarraInferior} ativa=${aba} ir=${ir} adicionar=${() => E.carregado && setAdd({ desejo: false })} />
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
