// Base: Preact + htm, constantes do guarda-roupa e funções pequenas usadas em todas as telas.
export { html, render, useState, useEffect, useRef, useMemo } from "./vendor/htm-preact-3.1.1.js";
import { html, useState, useEffect, useRef } from "./vendor/htm-preact-3.1.1.js";

export const CATEGORIAS = [
  ["camada", "Camadas"], ["cima", "Partes de cima"], ["baixo", "Partes de baixo"],
  ["inteira", "Peças inteiras"], ["calcado", "Calçados"], ["acessorio", "Acessórios"],
];
export const TIPOS = {
  camada: ["jaqueta", "blazer", "sueter", "outro"], cima: ["camiseta", "polo", "camisa", "sueter", "outro"],
  baixo: ["calca", "jeans", "bermuda", "saia", "outro"], inteira: ["vestido", "outro"],
  calcado: ["tenis", "sapato", "bota", "sandalia", "outro"],
  acessorio: ["cinto", "bolsa", "mochila", "relogio", "oculos", "chapeu", "guarda-chuva", "outro"],
};
export const NOME_TIPO = { camiseta: "Camiseta", polo: "Polo", camisa: "Camisa", sueter: "Suéter", jaqueta: "Jaqueta", blazer: "Blazer", calca: "Calça", jeans: "Jeans", bermuda: "Bermuda", saia: "Saia", vestido: "Vestido", tenis: "Tênis", sapato: "Sapato", bota: "Bota", sandalia: "Sandália", cinto: "Cinto", bolsa: "Bolsa", mochila: "Mochila", relogio: "Relógio", oculos: "Óculos", chapeu: "Chapéu", "guarda-chuva": "Guarda-chuva", outro: "Outro" };
export const ORIGENS = [["", "Não informada"], ["nova", "Nova"], ["brecho", "Brechó"], ["presente", "Presente"]];
export const FORMAL = ["", "Bem casual", "Casual", "Casual arrumado", "Social", "Formal"];
export const OCASIOES = [
  { nome: "Trabalho", formalidade: 3 }, { nome: "Reunião online", formalidade: 3 }, { nome: "Evento", formalidade: 4 },
  { nome: "Fim de semana", formalidade: 2 }, { nome: "Em casa", formalidade: 1 }, { nome: "Praia", formalidade: 1 },
];
export const CORES = [
  ["Branco", "#FAFAF8"], ["Cru", "#EDE4D3"], ["Bege", "#D2BC98"], ["Caramelo", "#B47B45"], ["Marrom", "#5E3E2B"],
  ["Cinza-claro", "#C6CACE"], ["Cinza", "#8A9096"], ["Chumbo", "#474C53"], ["Preto", "#17181B"],
  ["Marinho", "#1D2A4A"], ["Azul", "#2F62B5"], ["Azul-claro", "#A9C7E8"], ["Jeans", "#4C6A92"], ["Turquesa", "#2BA5A5"],
  ["Verde", "#2F8A4E"], ["Oliva", "#5F6539"], ["Menta", "#B4DCC4"], ["Amarelo", "#F2C230"], ["Laranja", "#E57A2E"],
  ["Terracota", "#B4532F"], ["Vermelho", "#C4262E"], ["Vinho", "#6B1F33"], ["Rosa", "#EBA6B8"], ["Roxo", "#6B4A97"], ["Lilás", "#C7B5E0"],
];

export const novoId = p => p + "-" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
export const cap = (v, a, b) => Math.min(b, Math.max(a, v));
export const reais = v => v == null || v === "" || isNaN(v) ? "sem preço" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: v < 100 ? 2 : 0 });
export const dec = v => String(v).replace(".", ",");
export const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);
export const semAcento = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const isoDia = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
export const deIso = s => { const [a, m, d] = String(s).split("-").map(Number); return new Date(a, m - 1, d); };
export const diaBonito = (s, o = { weekday: "long", day: "numeric", month: "long" }) => deIso(s).toLocaleDateString("pt-BR", o);
export const somaDias = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return isoDia(d); };
export const nomeCor = hex => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex);
  let m = null, best = 1e9;
  for (const [n, h] of CORES) { const b = p(h), r = (a[0] + b[0]) / 2, d = (2 + r / 256) * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + (2 + (255 - r) / 256) * (a[2] - b[2]) ** 2; if (d < best) { best = d; m = n; } }
  return m;
};
export const hexOk = h => /^#[0-9a-f]{6}$/i.test(h) ? h : "#8A9096";

// Rascunhos: o que a pessoa digitou volta depois que uma versão nova recarrega a página.
export const rascunhos = {};
export function useRascunho(chave, inicial) {
  const [v, set] = useState(() => rascunhos[chave] ?? inicial);
  const mudar = x => set(a => { const n = typeof x === "function" ? x(a) : x; rascunhos[chave] = n; return n; });
  const limpar = (x = inicial) => { delete rascunhos[chave]; set(x); };
  return [v, mudar, limpar];
}

const I = {
  vestir: "M12 4a2 2 0 1 1 2 2c-1.2 0-2 .8-2 2v1L3 15.5V18h18v-2.500L12 9",
  pecas: "M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-.5 1.500-2 2.500-4 2.500S8.500 5.500 8 4Z",
  looks: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z", agenda: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  sugestoes: "M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M12 8a4 4 0 1 0 4 4 3 3 0 0 1-4-4z", consultoria: "M4 5h16v11H11l-5 4v-4H4z", numeros: "M5 20V11M12 20V4M19 20v-6", malas: "M5 8h14v12H5zM9 8V4h6v4M9 12v4M15 12v4",
  desejos: "M12 20s-8-5-8-10.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15 12 20 12 20Z", perfil: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.500-6 8-6s8 2 8 6",
  mais: "M4 7h16M4 12h16M4 17h16", add: "M12 5v14M5 12h14", x: "M6 6l12 12M18 6 6 18", trava: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3", solta: "M6 11h12v9H6zM8.500 11V7a3.500 3.500 0 0 1 6.800-1.200",
  esq: "M15 5l-7 7 7 7", dir: "M9 5l7 7-7 7", sorteio: "M4 7h3c5 0 5 10 10 10h3M4 17h3c2 0 3-1.500 4-3M14 9c.8-1.200 1.700-2 3-2h3M17 4l3 3-3 3M17 14l3 3-3 3",
  busca: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l5 5", foto: "M4 7h4l1.500-2h5L16 7h4v12H4zM12 16a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z", ok: "M5 12.500l4.500 4.500L19 7.500", envia: "M4 12l16-7-6 15-3-6z", para: "M7 7h10v10H7z", frente: "M12 19V5M6 11l6-6 6 6", lixo: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
};
export const Icone = ({ n, t = 22 }) => html`<svg class="ic" width=${t} height=${t} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${I[n]} /></svg>`;

export function Folha({ titulo, fechar, children, larga }) {
  const r = useRef();
  useEffect(() => { const d = r.current; d.showModal(); return () => d.open && d.close(); }, []);
  return html`<dialog ref=${r} class=${"folha" + (larga ? " larga" : "")} aria-label=${titulo} onCancel=${e => { if (e.target === r.current) { e.preventDefault(); fechar(); } }} onMouseDown=${e => e.target === r.current && fechar()}>
    <div class="folha-in"><header><h2>${titulo}</h2><button class="redondo" aria-label="Fechar" onClick=${fechar}><${Icone} n="x" /></button></header>${children}</div></dialog>`;
}
export const Chips = ({ opcoes, valor, mudar, rotulo, varios }) => html`<div class="chips" role="group" aria-label=${rotulo}>${opcoes.map(o => {
  const [v, t] = Array.isArray(o) ? o : [o, o], on = varios ? (valor || []).includes(v) : valor === v;
  return html`<button type="button" class="chip" aria-pressed=${on} onClick=${() => mudar(varios ? (on ? valor.filter(x => x !== v) : [...(valor || []), v]) : v)}>${t}</button>`;
})}</div>`;
export const Campo = ({ r, children, dica }) => html`<label class="campo"><span>${r}</span>${children}${dica && html`<small>${dica}</small>`}</label>`;
export const Vazio = ({ titulo, texto, children }) => html`<div class="vazio"><h3>${titulo}</h3><p>${texto}</p>${children}</div>`;

// Markdown simples virando nós (nunca HTML em texto): títulos, listas, tabelas, negrito e itálico.
const linha = s => s.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`)/g).map(p => /^\*\*.+\*\*$/.test(p) ? html`<strong>${p.slice(2, -2)}</strong>` : /^\*[^*]+\*$/.test(p) ? html`<em>${p.slice(1, -1)}</em>` : /^`.+`$/.test(p) ? p.slice(1, -1) : p);
export function Texto({ children }) {
  const ls = String(children || "").split("\n"), out = [];
  for (let i = 0; i < ls.length;) {
    const l = ls[i];
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const t = []; while (i < ls.length && /^\s*\|/.test(ls[i])) t.push(ls[i++].trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()));
      const [cab, ...resto] = t.filter(c => !c.every(x => /^:?-+:?$/.test(x)));
      out.push(html`<div class="scroll"><table><thead><tr>${cab.map(c => html`<th>${linha(c)}</th>`)}</tr></thead><tbody>${resto.map(r => html`<tr>${r.map(c => html`<td>${linha(c)}</td>`)}</tr>`)}</tbody></table></div>`);
    } else if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) {
      const num = /^\s*\d/.test(l), it = []; const re = num ? /^\s*\d+[.)]\s+/ : /^\s*[-*•]\s+/, ini = num ? parseInt(l) : 1;
      while (i < ls.length && re.test(ls[i])) it.push(ls[i++].replace(re, ""));
      out.push(num ? html`<ol start=${ini}>${it.map(x => html`<li>${linha(x)}</li>`)}</ol>` : html`<ul>${it.map(x => html`<li>${linha(x)}</li>`)}</ul>`);
    } else { const h = l.match(/^#{1,4}\s+(.*)/); if (h) out.push(html`<h4>${linha(h[1])}</h4>`); else if (l.trim() && !/^-{3,}$/.test(l.trim())) out.push(html`<p>${linha(l)}</p>`); i++; }
  }
  return html`<div class="md">${out}</div>`;
}
