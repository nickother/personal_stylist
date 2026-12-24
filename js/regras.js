// Regras de combinação: cor, formalidade, clima, chuva e rodízio. É o que faz o sorteio não ser aleatório.
import { cap, isoDia, somaDias, semAcento } from "./base.js";
import { ativos, usos } from "./dados.js";
const hsl = hex => { let [r, g, b] = [1, 3, 5].map(i => parseInt(String(hex).slice(i, i + 2), 16) / 255); const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
export function neutra(i) {
  if (i.tipo === "jeans" || /jeans/i.test(i.tecido || "")) return true;
  const [h, s, l] = hsl(i.cores?.[0]?.hex || "#888888");
  return s < .16 || l < .14 || l > .93 || (h > 200 && h < 255 && l < .3) || (h > 18 && h < 52 && s < .5) || (h > 50 && h < 80 && s < .32);
}
export const calorIdeal = t => cap(5.4 - t / 6.5, 1, 5);
export const semBaixo = l => l.some(i => i.categoria === "inteira");

export function avaliar(pecas, { alvo = 3, temp = 25, chuva = false, ocasiao } = {}, uso) {
  let p = 3; const bom = [], alerta = [];
  const roupa = pecas.filter(i => i.categoria !== "acessorio"); if (!roupa.length) return { p: 0, bom, alerta };
  const vivas = roupa.filter(i => !neutra(i)).map(i => hsl(i.cores[0].hex)[0]);
  if (!vivas.length) { p += .4; bom.push("Tudo em tons neutros: discreto e fácil de repetir"); }
  else if (vivas.length === 1) { p += .8; bom.push("Uma cor em destaque sobre base neutra"); }
  else { const d = Math.max(...vivas.flatMap((a, i) => vivas.slice(i + 1).map(b => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)))));
    if (d < 45) { p += .5; bom.push("Cores vizinhas, que conversam entre si"); } else if (d > 150 && vivas.length === 2) { p += .1; bom.push("Cores opostas: contraste forte, chama atenção"); } else { p -= .9; alerta.push("As cores disputam atenção entre si"); } }
  const claros = roupa.map(i => hsl(i.cores?.[0]?.hex || "#888888")[2]);
  if (Math.max(...claros) - Math.min(...claros) < .1 && roupa.length > 2) { p -= .4; alerta.push("Pouco contraste entre as peças"); }
  if (roupa.filter(i => i.estampa && !/^lis[ao]/i.test(i.estampa)).length > 1) { p -= .8; alerta.push("Mais de uma estampa no mesmo look"); }
  const fs = roupa.map(i => i.formalidade || 3), media = fs.reduce((a, b) => a + b, 0) / fs.length;
  if (Math.max(...fs) - Math.min(...fs) > 2) { p -= .9; alerta.push("Mistura peça muito casual com peça formal"); }
  const df = media - alvo;
  if (Math.abs(df) <= .5) { p += .7; bom.push("Formalidade certa para a ocasião"); }
  else { p -= Math.abs(df) * .7; if (Math.abs(df) > .7) alerta.push(df < 0 ? "Casual demais para a ocasião" : "Formal demais para a ocasião"); }
  const ideal = calorIdeal(temp), corpo = roupa.filter(i => i.categoria !== "calcado");
  const calor = corpo.reduce((a, i) => a + (i.calor || 2), 0) / (corpo.length || 1) + (corpo.some(i => i.categoria === "camada") ? .8 : 0), dc = calor - ideal;
  if (Math.abs(dc) < .9) { p += .5; bom.push("Peso de tecido bom para " + temp + " °C"); } else { p -= (Math.abs(dc) - .6) * .6; alerta.push(dc > 0 ? "Vai esquentar com " + temp + " °C" : "Pode passar frio com " + temp + " °C"); }
  if (chuva) { const pe = roupa.find(i => i.categoria === "calcado"); if (pe && !pe.chuva) { p -= .9; alerta.push("O calçado não aguenta chuva"); } else if (pe) { p += .2; bom.push("Calçado que aguenta chuva"); } if (pecas.some(i => i.tipo === "guarda-chuva" || (i.categoria === "camada" && i.chuva))) p += .4; else alerta.push("Leve guarda-chuva ou capa"); }
  else if (pecas.some(i => i.tipo === "guarda-chuva")) p -= .3;
  if (ocasiao) p += roupa.filter(i => (i.ocasioes || []).some(o => semAcento(o) === semAcento(ocasiao))).length * .15;
  if (uso) { const lim = somaDias(isoDia(), -4), rec = roupa.filter(i => i.categoria !== "calcado" && uso(i).ultimo >= lim); p -= rec.length * .35; if (rec.length) alerta.push("Repete de poucos dias atrás: " + rec[0].nome); }
  return { p: Math.round(cap(p, 0, 5) * 2) / 2, bruto: p, bom, alerta };
}

const pega = a => a[Math.floor(Math.random() * a.length)];
export const grupo = c => ativos().filter(i => !i.emLavagem).filter(i => c === "cima" ? i.categoria === "cima" || i.categoria === "inteira" : i.categoria === c);
/** Sorteia um look respeitando as peças travadas. sel = { camada, cima, baixo, calcado, acessorio } com ids. */
export function sortear(ctx, sel = {}, travas = {}) {
  const uso = usos(), g = Object.fromEntries(["camada", "cima", "baixo", "calcado", "acessorio"].map(c => [c, grupo(c)])), tent = [];
  const frio = cap((24 - ctx.temp) / 6, 0, 1), quer = { camada: ctx.chuva ? Math.max(.6, frio) : frio, acessorio: .75 };
  for (let k = 0; k < 260; k++) {
    const s = {};
    for (const c in g) s[c] = travas[c] ? sel[c] : !g[c].length ? null : c in quer && Math.random() > quer[c] ? null : pega(g[c]).id;
    const pecas = Object.entries(s).map(([c, id]) => g[c].find(i => i.id === id)).filter(Boolean), l = semBaixo(pecas) ? pecas.filter(i => i.categoria !== "baixo") : pecas;
    const igual = Object.keys(g).every(c => (s[c] || null) === (sel[c] || null));
    tent.push({ s, r: avaliar(l, ctx, uso).bruto - (igual ? 2 : 0) });
  }
  tent.sort((a, b) => b.r - a.r);
  return pega(tent.filter(t => t.r > tent[0].r - .35).slice(0, 14)).s;
}
/** Quantos conjuntos completos com nota boa uma peça forma com o que já existe. */
export function combinacoes(item) {
  const ctx = { alvo: item.formalidade || 3, temp: 23 }, g = c => item.categoria === c || (c === "cima" && item.categoria === "inteira") ? [item] : c === "calcado" && !grupo(c).length ? [null] : grupo(c);
  const out = []; if (item.categoria === "acessorio") return out;
  for (const a of g("cima")) for (const b of a.categoria === "inteira" ? [null] : g("baixo")) for (const d of g("calcado")) {
    const l = [item.categoria === "camada" ? item : null, a, b, d].filter(Boolean), v = avaliar(l, ctx); if (v.p >= 3.5) out.push({ pecas: l, p: v.p, bruto: v.bruto });
    if (out.length > 400) return out;
  }
  return out.sort((x, y) => y.bruto - x.bruto);
}
/** Posição padrão de cada peça na prancheta (em % da largura). */
export function arrumar(pecas) {
  const pos = { camada: [27, 27, 44], cima: [pecas.some(i => i.categoria === "camada") ? 69 : 50, 27, 46], inteira: [54, 42, 58], baixo: [50, 68, 44], calcado: [80, 88, 32], acessorio: [16, 66, 24] }, n = {};
  if (pecas.length === 2 && pecas.some(i => i.categoria === "cima") && pecas.some(i => i.categoria === "baixo")) { pos.cima = [50, 28, 50]; pos.baixo = [50, 74, 50]; }
  return pecas.map((i, z) => { const k = n[i.categoria] = (n[i.categoria] || 0) + 1, [x, y, w] = pos[i.categoria] || pos.acessorio; const d = (k - 1) * 14; return { id: i.id, x: cap(x + (i.categoria === "acessorio" ? 0 : d * .5), 10, 90), y: cap(y + d, 8, 94), w, z }; });
}

/** Dia ou noite: vale o que foi marcado no look; sem marca, o nome decide. */
export const periodoDe = l => l.periodo || (/noite|jantar|balada/i.test(l.nome || "") ? "noite" : "dia");
const regata = i => /regata/i.test(i.nome + " " + (i.notas || ""));
const uv = i => /\buv\b/i.test(i.nome + " " + (i.notas || ""));
const banho = i => /banho|short de praia/i.test(i.nome + " " + (i.notas || ""));
const banhoCerto = i => banho(i) && !/parece/i.test(i.notas || "");
const treino = i => (i.ocasioes || []).includes("Esporte") || /treino|esportiv/i.test(i.nome);
const estampada = i => !!i.estampa && !/^lis[ao]/i.test(i.estampa);
const veludo = i => /veludo/i.test(i.tecido || "");
const luz = i => hsl(i.cores?.[0]?.hex || "#888888")[2];
const nomeCor = i => (i.cores?.[0]?.nome || i.nome).toLowerCase();

/** Nota de um look para o dia ou para a noite, com o motivo principal em uma linha. */
export function notaPeriodo(pecas, periodo, oc, clima) {
  const noite = periodo === "noite", praia = oc.nome === "Praia", cima = pecas.find(i => i.categoria === "cima"), baixo = pecas.find(i => i.categoria === "baixo");
  const v = avaliar(pecas, { alvo: praia ? (noite ? 2 : 1) : oc.formalidade, temp: clima?.temp ?? (noite ? 23 : 29), chuva: !!clima?.chuva, ocasiao: noite && praia ? null : oc.nome }); let p = v.bruto; const motivos = [], dica = [];
  const diz = (peso, t) => { p += peso; motivos.push([Math.abs(peso), t]); };
  if (cima && baixo) {
    if (noite) {
      if (banho(baixo) || treino(baixo)) { p -= 1.5; dica.push("O short tem cara de praia ou treino para a noite."); }
      if (cima.tipo === "camisa") diz(.9, "a camisa de botão é a opção mais arrumada para a noite");
      if (estampada(cima) && !estampada(baixo)) diz(.3, "a estampa aparece bem sobre a parte de baixo lisa");
      if (uv(cima) || treino(cima)) { p -= .8; dica.push("A camiseta tem cara de esporte; para jantar, prefira a camisa ou uma camiseta comum."); }
      if (veludo(baixo)) diz(.5, cima.tipo === "camisa" ? "o veludo claro equilibra o look" : "a textura do veludo deixa mais arrumado");
      if (baixo.tipo === "jeans" || /jeans/i.test(baixo.tecido || "")) diz(.2, "o jeans segura o look sem formalidade");
      if (luz(cima) < .4 && luz(baixo) > .6) diz(.5, nomeCor(cima) + " em cima e claro embaixo dá um contraste limpo");
      if (!neutra(cima) && neutra(baixo)) diz(.2, nomeCor(cima) + " vira o destaque sobre base neutra");
      if (luz(cima) > .85 && luz(baixo) > .8) diz(.1, "tudo claro fica leve e combina com noite quente");
      if (regata(cima)) { p -= .7; dica.push("A regata deixa mais informal; para jantar, prefira camiseta."); }
    } else {
      if (uv(cima) && oc.formalidade <= 2) diz(.8, "a camiseta tem proteção UV e cobre os ombros");
      if (praia && banhoCerto(baixo)) diz(.5, "o short é de banho e pode molhar");
      if (praia && treino(cima) && !uv(cima)) diz(.3, "a malha esportiva é leve e cobre os ombros");
      if (treino(baixo)) diz(.1, "o short com forro acompanha caminhada e movimento");
      if (praia && (veludo(baixo) || /jeans|moletom/i.test(baixo.tecido || ""))) { p -= .6; dica.push("Este tecido demora a secar: deixe longe da areia molhada."); }
      if (regata(cima)) { diz(.05, "a regata é fresca para o calor"); if (praia) { p -= .4; dica.push("Os ombros ficam no sol: capriche no protetor."); } }
      if (luz(cima) < .2) { p -= .25; dica.push("Peça escura esquenta mais no sol forte."); }
    }
  }
  const m = motivos.sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]), t = m.length ? m.join(", e ") : (v.bom[0] || "Combinação simples, sem conflito de cor");
  return { p, nota: Math.round(cap(p, 0, 5) * 2) / 2, motivo: t[0].toUpperCase() + t.slice(1) + ".", fora: v.alerta.some(a => /demais para a ocasião/.test(a)) || (noite && !!baixo && (banho(baixo) || treino(baixo))) || (oc.formalidade >= 3 && baixo?.tipo === "bermuda"), dica: dica[0] || v.alerta[0] && v.alerta[0] + "." || "" };
}

/** Looks salvos do período, do melhor para o pior, e outras combinações que ainda não foram salvas. */
export function sugestoesDe(periodo, oc, looks, clima) {
  const chave = ids => [...ids].sort().join("|"), at = new Map(ativos().filter(i => !i.emLavagem).map(i => [i.id, i])), serve = l => (l.ocasioes || []).includes(oc.nome) || (l.colecoes || []).some(c => semAcento(c).includes(semAcento(oc.nome)));
  const da = l => l.itens.map(id => at.get(id)), completos = looks.filter(l => l.itens?.length > 1 && da(l).every(Boolean));
  const salvos = completos.filter(l => serve(l) && periodoDe(l) === periodo).map(l => ({ look: l, ...notaPeriodo(da(l), periodo, oc, clima) })).sort((a, b) => b.p - a.p);
  const ja = new Set(completos.map(l => chave(l.itens))), novos = [];
  for (const a of grupo("cima")) for (const b of a.categoria === "inteira" ? [null] : grupo("baixo")) {
    const base = [a, b].filter(Boolean); if (ja.has(chave(base.map(i => i.id)))) continue;
    const pes = grupo("calcado").map(c => [...base, c]), melhor = (pes.length ? pes : [base]).map(l => ({ l, ...notaPeriodo(l, periodo, oc, clima) })).sort((x, y) => y.p - x.p)[0];
    if (melhor.l.length > 1 && melhor.p >= 3 && !melhor.fora) novos.push({ look: { itens: melhor.l.map(i => i.id), nome: "", ocasioes: [oc.nome], periodo }, ...melhor });
  }
  novos.sort((a, b) => b.p - a.p);
  // no máximo dois looks com a mesma peça, para as opções não ficarem todas iguais
  const uso = {}, outros = novos.filter(n => n.look.itens.every(i => (uso[i] || 0) < 2) && (n.look.itens.forEach(i => { uso[i] = (uso[i] || 0) + 1; }), true)).slice(0, 6);
  // o melhor sai das duas listas; no empate, fica o look que já está salvo
  const melhor = outros[0] && (!salvos[0] || outros[0].p > salvos[0].p) ? outros[0] : salvos[0], resto = l => l.filter(x => x !== melhor);
  return { melhor, salvos: resto(salvos), outros: resto(outros) };
}
