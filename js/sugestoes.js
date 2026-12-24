// Sugestões: a melhor combinação para o dia e para a noite. Só regras, sem depender de IA.
import { html, useState, Chips, dec, isoDia } from "./base.js";
import { lista, perfil, ativos, um, salvar, avisar } from "./dados.js";
import { sugestoesDe } from "./regras.js";
import { Prancheta } from "./pecas.js";

const climaAgora = () => { const c = perfil().clima; return c?.dia === isoDia() ? c : null; };
const PERIODOS = [["dia", "Para o dia"], ["noite", "Para a noite"]];
let escolhida = null;
export const escolher = o => { escolhida = o; };
export const ocasioes = () => perfil().ocasioes;
// Começa pela ocasião com mais looks prontos; sem looks, pela que tem mais roupas.
function ocasiaoInicial() {
  const looks = lista("looks"), conta = o => looks.filter(l => l.ocasioes?.includes(o.nome) || l.colecoes?.some(c => c.includes(o.nome))).length;
  const roupas = o => ativos().filter(i => i.ocasioes?.includes(o.nome)).length;
  return [...ocasioes()].sort((a, b) => conta(b) - conta(a) || roupas(b) - roupas(a))[0];
}
export const atual = () => ocasioes().find(o => o.nome === escolhida) || ocasiaoInicial() || { nome: "Dia a dia", formalidade: 3 };
export const nomesDoLook = l => l.itens.map(i => um("itens", i)?.nome).filter(Boolean).join(" + ");

/** As duas melhores, lado a lado, para a tela inicial. */
export function MelhoresDoDia({ abrirLook }) {
  const oc = atual(), l = PERIODOS.map(([p, r]) => { const s = sugestoesDe(p, oc, lista("looks"), climaAgora()); return [r, s.melhor]; }).filter(x => x[1]);
  return l.length > 0 && html`<div class="resumo-dn"><div class="u-entre"><h2 class="t-secao">Melhores para ${oc.nome.toLowerCase()}</h2><a href="#sugestoes">Ver todas</a></div>
    <div class="dupla">${l.map(([r, s]) => html`<button class="cartao-look" onClick=${() => abrirLook(s.look)}><${Prancheta} look=${s.look} /><strong>${r}</strong><span>${s.motivo}</span></button>`)}</div></div>`;
}

export function TelaSugestoes({ abrirLook }) {
  const [, f] = useState(0), oc = atual();
  const usar = l => { const d = isoDia(), dia = um("dias", d) || { id: d, entradas: [] }; salvar("dias", { ...dia, entradas: [...dia.entradas, { lookId: l.id || null, itens: l.itens, ocasiao: oc.nome, usado: true }] }); avisar("Look de hoje anotado na agenda"); };
  return html`<section class="tela sugestoes-dn"><div class="titulo"><h1>Sugestões</h1><p>A melhor combinação para cada período, com as suas roupas</p></div>
    <${Chips} rotulo="Ocasião" opcoes=${ocasioes().map(o => o.nome)} valor=${oc.nome} mudar=${o => { escolher(o); f(n => n + 1); }} />
    ${!ativos().length ? html`<p class="vaziop">Cadastre suas peças no <a href="#armario">Armário</a> e as sugestões aparecem aqui.</p>`
      : html`<div class="periodos">${PERIODOS.map(([p, r]) => { const { melhor: m, salvos, outros } = sugestoesDe(p, oc, lista("looks"), climaAgora()), resto = salvos.length ? salvos : outros, mais = salvos.length ? outros : [];
        return html`<section key=${p} class=${"periodo " + p}><h2>${r}</h2>
          ${!m ? html`<p>Suas peças ainda não formam um look bom para ${oc.nome.toLowerCase()}. Cadastre mais roupas ou pergunte ao <a href="#estilista">Estilista</a> o que falta.</p>` : html`
          <div class="melhor"><button onClick=${() => abrirLook(m.look)} aria-label=${"Abrir " + (m.look.nome || nomesDoLook(m.look))}><${Prancheta} look=${m.look} /></button>
            <div><strong class="etiqueta">Melhor opção</strong><h3>${nomesDoLook(m.look)}</h3><p>${m.motivo}</p>${m.dica && html`<p class="obs">${m.dica}</p>`}<p class="obs">${m.look.nome ? m.look.nome + ". " : ""}Nota ${dec(m.nota)} de 5 pelas regras do app</p>
              <button class="primario" onClick=${() => usar(m.look)}>Vou usar hoje</button></div></div>
          ${resto.length > 0 && html`<h3>Outras boas opções</h3><${Fila} l=${resto} abrir=${abrirLook} />`}
          ${mais.length > 0 && html`<h3>Combinações novas</h3><${Fila} l=${mais} abrir=${abrirLook} />`}`}</section>`; })}</div>`}
    <p><a href="#looks">Ver todos os looks salvos</a></p></section>`;
}
const Fila = ({ l, abrir }) => html`<div class="trilho">${l.map(s => html`<button key=${s.look.id || s.look.itens.join()} class="cartao-look" onClick=${() => abrir(s.look)}><${Prancheta} look=${s.look} /><strong>${nomesDoLook(s.look)}</strong><span>${s.motivo}</span></button>`)}</div>`;
