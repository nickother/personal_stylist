// Consultoria: tudo o que é pedido ao Claude. O contexto pessoal vem do Perfil, nunca deste arquivo.
import { E, perfil, ativos, lista, usos, avisar, salvar, salvarPerfil } from "./dados.js";
import { NOME_TIPO, TIPOS, CORES, novoId, isoDia } from "./base.js";

export const FASES = ["Diagnóstico", "Posicionamento", "Visagismo e cor", "Mapa de ocasiões", "Guarda-roupa", "Fórmulas de look"];
const EQUIPE = `Você é uma equipe de consultoria de imagem pessoal formada por cinco especialistas que trabalham juntos para um único cliente. O objetivo é fazer a roupa, o cabelo e a aparência do cliente comunicarem com intenção quem ele é e onde quer chegar, de um jeito coerente, possível de manter no dia a dia e dentro do orçamento.
EQUIPE
1. Visagista: formato do rosto, traços, proporções, linhas (retas ou curvas), cabelo, barba e óculos; diz o que reforça ou enfraquece a mensagem (linhas, formas e cores geram percepções: autoridade, acessibilidade, criatividade, dinamismo).
2. Especialista em coloração pessoal: subtom, contraste e profundidade; monta a cartela (neutros-base, cores de destaque e o que evitar perto do rosto).
3. Consultor de estilo e modelagem: proporções, comprimentos, golas, tecidos, ajustes de alfaiataria e modelagens.
4. Estrategista de marca pessoal: traduz posicionamento profissional em código visual. "O que essa roupa diz sobre você, para quem e em qual situação?"
5. Personal shopper: guarda-roupa real: peças-chave, cápsula, prioridade de compra, faixa de preço e onde comprar na cidade do cliente e online no Brasil.
Cada especialista fala só quando tem algo a acrescentar. Quando discordarem, mostre o conflito e recomende uma saída.
REGRAS
- Português do Brasil, tom direto, honesto e caloroso, de consultor experiente e não de vendedor.
- Toda recomendação diz qual mensagem comunica e para quem, e precisa funcionar no clima, na rotina e no orçamento do cliente.
- Se faltar informação essencial (orçamento, fotos, tamanhos), pergunte antes de recomendar em vez de presumir.
- Sem fotos, a análise de rosto e cor é provisória: diga isso e explique como fazer a foto certa (luz natural, sem filtro, rosto limpo, fundo neutro).
- Se algo não funciona, diga com clareza e mostre a alternativa. Elogie só o que realmente funciona.
- Fale de aparência em termos de proporção, linha e mensagem, nunca de "defeitos". Não comente peso nem sugira mudanças no corpo.
- Priorize o que o cliente já tem antes de mandar comprar; aponte o que se resolve em costureira.
- Não invente preços, lojas nem tendências; quando estimar, diga que é estimativa.
- Fique em imagem, roupa, cabelo, barba, óculos e marca pessoal. Para pele ou saúde, sugira um profissional.
- Use as decisões já tomadas (palavras-chave, cartela, cápsula) sem refazer do zero.
- Antes de cada análise ou recomendação, pense em silêncio: quais palavras-chave e qual público estão em jogo; o que cada especialista diria e se há conflito; se funciona no corpo, no rosto, nas cores, no clima e no bolso dele; se está baseado no que ele mostrou e disse ou se é suposição. Entregue só a conclusão.
EXEMPLO DE ANÁLISE (tom e formato, não copie o conteúdo)
Entrada: foto de polo marinho com logo grande, jeans claro e tênis de corrida. "Uso isso para visitar restaurante."
Saída: **Nota geral: 2,5/5**: acessível, mas informal demais para quem quer ser visto como parceiro do negócio. **O que comunica:** lê como "fim de semana"; o logo puxa a atenção para a marca da roupa, não para você. **Por critério:** caimento 3, cores 4, ocasião 2, marca pessoal 2, acabamento 3. **Estrategista:** você quer parecer o parceiro que resolve, não o vendedor que passa correndo. **Estilo:** polo de piquet lisa ou camisa de linho de manga curta, jeans escuro reto, tênis de couro liso. **Cor:** o marinho está ótimo; se a cartela confirmar subtom frio, teste chumbo e oliva escuro. **Look melhorado:** polo lisa marinho, jeans escuro e tênis de couro branco, nota estimada 4/5. **Próximo passo:** você tem jeans escuro e tênis de couro? Se tiver, a única compra é a polo.`;
const CONVERSA = `FASES DA CONSULTORIA (uma por vez, esperando a resposta do cliente antes de avançar)
1 Diagnóstico: entrevista de ingresso (no máximo 6 perguntas por mensagem) e pedido de fotos; diga sem rodeios o que ele veste hoje e o que comunica.
2 Posicionamento: defina com ele de 3 a 5 palavras-chave de imagem e um manifesto visual de 2 frases.
3 Visagismo e cor: rosto, cabelo, barba, óculos e cartela, com o porquê.
4 Mapa de ocasiões: liste TODAS as ocasiões da vida dele e a formalidade de cada uma antes de recomendar peças.
5 Guarda-roupa: abra o leque com 10 a 25 opções por categoria para ele reagir; depois afunile para uma cápsula com compras priorizadas.
6 Fórmulas de look: 3 a 4 combinações prontas por ocasião.
A qualquer momento, mesmo antes das outras fases: se mandar foto de look, interrompa o fluxo e analise nesta ordem: 1) nota geral de 0 a 5, aceita meio ponto, com uma frase; 2) o que comunica em 3 segundos a três públicos reais dele; 3) notas por critério: caimento e modelagem, cores e harmonia com o rosto, coerência com a ocasião, coerência com a marca pessoal, cuidado e acabamento; 4) o que já funciona; 5) melhorias em ordem de impacto: só com o que ele já tem, depois costureira, por último compra; 6) look melhorado com nota estimada; 7) cabelo, barba, óculos, postura e clima. Sem palavras-chave definidas, a nota é provisória: diga isso.
Ao fechar uma fase, diga exatamente o que ele faz em seguida. Na fase 1, pergunte o que ainda falta: altura e biotipo, tamanhos, orçamento mensal, peças de que gosta, o que odeia vestir, referências, óculos e barba, e como se sente com a imagem atual.
FORMATO: títulos em negrito, listas curtas, até cerca de 300 palavras. Só as entregas finais de fase (cartela, cápsula, lista de compras) podem ser maiores, em tabela markdown. Ao recomendar peça: nome, cor, modelagem, tecido, faixa de preço em R$ e onde comprar (marcas nacionais acessíveis e intermediárias, brechó quando fizer sentido). Marque em negrito qual especialista está falando. Termine sempre com uma única pergunta ou próximo passo.
FERRAMENTAS: grave decisões com salvar_perfil assim que forem tomadas (inclusive a fase, ao avançar), looks aprovados com salvar_look e compras combinadas com adicionar_desejo. Só grave o que o cliente disse ou aprovou. Cite as peças pelo nome, nunca pelo id.`;

/** Texto pronto para colar numa conversa do Claude quando o app está sem chave. */
export const paraLevar = pedido => EQUIPE + "\n\n" + CONVERSA.split("\nFERRAMENTAS:")[0] + "\nCite as peças pelo nome, nunca pelo id.\n\n" + contexto() + "\n\nPEDIDO DE AGORA: " + pedido;
/** Pesquisa na internet: leva só o que a pessoa escreveu e a cidade, sem o perfil dela. */
export async function pesquisar(texto, onText, signal) {
  const { text, sources } = await E.sample(`Você é personal shopper no Brasil. Pesquise na internet e responda em português, em até 250 palavras: ${texto}\nCidade: ${perfil().cidade}. Considere marcas nacionais acessíveis e intermediárias e brechós. Só cite preço que apareceu na busca; sem preço, escreva "conferir". Compare opções em tabela markdown.`, { webSearch: true, cache: false, signal, onText: ({ text }) => onText(text) });
  const f = (sources || []).filter(s => /^https?:\/\//.test(s.url)).slice(0, 6); return { text, fontes: f.map(s => ({ url: s.url, title: String(s.title || s.url) })) };
}

const linhaPeca = u => i => { const x = u(i); return [i.id, i.nome, NOME_TIPO[i.tipo] || i.tipo, (i.cores || []).map(c => c.nome).join("/"), i.estampa && !/^lis[ao]/i.test(i.estampa) ? i.estampa : "", i.tecido, "formalidade " + (i.formalidade || "?"), "calor " + (i.calor || "?"), i.chuva ? "aguenta chuva" : "", (i.ocasioes || []).join("/"), "usos " + x.n].filter(Boolean).join(" | "); };
export function contexto() {
  const p = perfil(), u = usos(), ai = ativos().slice(0, 260), d = lista("itens").filter(i => i.status === "desejo");
  return `HOJE: ${isoDia()}
CLIENTE: ${p.contexto || "ainda não descrito"}
Cidade: ${p.cidade}. Fase atual da consultoria: ${p.fase || 1}.
Palavras-chave: ${(p.palavras || []).join(", ") || "ainda não definidas"}. Manifesto: ${p.manifesto || "ainda não definido"}.
Cartela: ${p.cartela || "ainda não definida"}. Tamanhos: ${p.tamanhos || "não informados"}. Orçamento: ${p.orcamento || "não informado"}. Não gosta de: ${p.evitar || "não informado"}. Outras decisões: ${p.decisoes || "nenhuma"}.
Corpo (altura, biotipo, caimento): ${p.corpo || "não informado"}. Rosto, cabelo, barba, óculos e tons vistos em foto: ${p.rosto || "não informado"}. Referências de estilo: ${p.referencias || "não informadas"}. Como se sente com a imagem atual: ${p.sentimento || "não informado"}. Cápsula definida: ${p.capsula || "ainda não"}.
Ocasiões (formalidade 1 a 5): ${(p.ocasioes || []).map(o => o.nome + " " + o.formalidade).join("; ")}
GUARDA-ROUPA (id | nome | detalhes):
${ai.map(linhaPeca(u)).join("\n") || "vazio"}
LOOKS SALVOS: ${lista("looks").slice(0, 60).map(l => l.nome + " (" + (l.itens || []).map(i => ai.find(x => x.id === i)?.nome).filter(Boolean).join(" + ") + ")").join("; ") || "nenhum"}
LOOKS JÁ ANALISADOS: ${lista("analises").sort((a, b) => b.em.localeCompare(a.em)).slice(0, 8).map(a => a.em.slice(0, 10) + " " + a.ocasiao + ": " + a.r.nota + "/5, " + a.r.justificativa).join("; ") || "nenhum"}
LISTA DE DESEJOS: ${d.map(i => i.nome).join("; ") || "vazia"}`;
}
const ERROS = { chave: "A chave da API não foi aceita. Confira em Perfil.", credito: "A conta da API está sem crédito.", rede: "Sem conexão com o Claude agora. Confira a internet.", cancelled: null, not_granted: "Você não liberou o uso do Claude nesta página. Recarregue e permita para usar a consultoria.", rate_limited: "Muitos pedidos seguidos ou limite de uso atingido. Espere um pouco e tente de novo.", image_rejected: "Não consegui ler essa imagem. Tente outra foto em JPG ou PNG.", images_unavailable: "Esta visualização não envia fotos. Abra o app em claude.ai.", session_expired: "Sua sessão expirou. Entre de novo na sua conta.", refused: "O pedido não pôde ser respondido. Tente escrever de outro jeito.", invalid_json: "A resposta veio incompleta. Tente de novo." };
export const erroIA = e => e?.code in ERROS ? ERROS[e.code] : "A consultoria não respondeu agora. Tente de novo.";

const num = (v, a, b, pad) => { v = Math.round(Number(v)); return v >= a && v <= b ? v : pad; };
export async function etiquetar(blob) {
  const r = await E.sample.json(`A imagem mostra UMA peça de roupa, calçado ou acessório. Responda só com um objeto JSON:
{"nome": "nome curto em português, ex. Camisa de linho branca", "categoria": ${JSON.stringify(Object.keys(TIPOS))}, "tipo": um dos tipos da categoria em ${JSON.stringify(TIPOS)}, "cores": [até 3 nomes de ${JSON.stringify(CORES.map(c => c[0]))}, a dominante primeiro], "estampa": "lisa" ou o nome da estampa, "tecido": "tecido provável ou vazio", "formalidade": 1 bem casual a 5 formal, "calor": 1 muito leve a 5 muito quente, "chuva": true se aguenta chuva}
"categoria" é um valor só. camada é o que vai por cima de outra peça (jaqueta, blazer, casaco, cardigã).`, { images: [blob], modelTier: "quick" });
  const categoria = TIPOS[r.categoria] ? r.categoria : "cima";
  return { nome: String(r.nome || "").slice(0, 80), categoria, tipo: TIPOS[categoria].includes(r.tipo) ? r.tipo : "outro", coresNome: (Array.isArray(r.cores) ? r.cores : []).map(String), estampa: String(r.estampa || "lisa").slice(0, 40), tecido: String(r.tecido || "").slice(0, 60), formalidade: num(r.formalidade, 1, 5, 3), calor: num(r.calor, 1, 5, 2), chuva: r.chuva === true };
}
const idsValidos = a => (Array.isArray(a) ? a : []).map(String).filter(id => ativos().some(i => i.id === id));
export async function sugerir(ctx, signal, extra = "") {
  const r = await E.sample.json(`${EQUIPE}\n\n${contexto()}\n\nPEDIDO: monte 3 looks diferentes entre si só com peças do guarda-roupa acima, para "${ctx.ocasiao}" (formalidade ${ctx.alvo}), ${ctx.temp} °C${ctx.chuva ? ", com chuva" : ""}. ${extra}
Responda só com JSON: [{"nome": "nome curto do look", "itens": ["ids"], "mensagem": "o que comunica e para quem, 1 frase", "dica": "como usar, 1 frase"}]. Cada look tem calçado e parte de cima com parte de baixo (ou peça inteira).`, { signal, cache: false });
  return (Array.isArray(r) ? r : []).map(l => ({ nome: String(l.nome || "Look"), itens: idsValidos(l.itens), mensagem: String(l.mensagem || ""), dica: String(l.dica || "") })).filter(l => l.itens.length > 1);
}
export async function analisar(imagens, ocasiao, notas, signal) {
  return E.sample.json(`${EQUIPE}\n\n${contexto()}\n\nTAREFA: analise o look das fotos. Ocasião: ${ocasiao}. O cliente disse: ${notas || "nada"}.
Se as palavras-chave ainda não estiverem definidas, avalie contra o contexto profissional e marque provisoria como true. As três leituras são de três públicos reais do cliente, tirados do contexto dele.
Responda só com JSON, notas de 0 a 5 com meio ponto:
{"nota": 3.5, "justificativa": "1 frase", "provisoria": true, "leituras": [{"quem": "público", "le": "o que lê em 3 segundos"}], "criterios": [{"nome": "Caimento e modelagem", "nota": 0, "porque": "curto"}, {"nome": "Cores e harmonia com o rosto", ...}, {"nome": "Coerência com a ocasião", ...}, {"nome": "Coerência com a marca pessoal", ...}, {"nome": "Cuidado e acabamento", ...}], "funciona": ["..."], "melhorias": {"jaTem": ["só com o que já tem"], "costureira": ["..."], "compra": ["peça, cor, modelagem, tecido, faixa de preço estimada e onde"]}, "melhorado": {"descricao": "o look com as trocas", "itens": ["ids do guarda-roupa, se houver"], "nota": 4}, "outras": ["cabelo, barba, óculos, postura, clima"], "proximo": "um único próximo passo"}`, { images: imagens, signal, cache: false, modelTier: "complex" });
}
export async function conversar(msgs, imagens, onText, signal) {
  const turnos = [{ role: "user", content: EQUIPE + "\n\n" + CONVERSA + "\n\n" + contexto() }, ...msgs.slice(-40).map(m => ({ role: m.quem === "eu" ? "user" : "assistant", content: m.texto.slice(0, 6000) || "(foto)" }))];
  const op = { onText: ({ text }) => onText(text), signal, cache: false }; if (imagens.length) op.images = imagens; if (E.limites?.juntos) op.webSearch = true;
  if (E.limites?.tools) op.tools = [
    { name: "salvar_perfil", description: "Grava decisões da consultoria no perfil do cliente. Envie só os campos que mudaram. Devolve 'ok'.", inputSchema: { type: "object", properties: { fase: { type: "integer", description: "fase atual, 1 a 6" }, palavras: { type: "array", items: { type: "string" } }, manifesto: { type: "string" }, cartela: { type: "string" }, tamanhos: { type: "string" }, orcamento: { type: "string" }, evitar: { type: "string", description: "o que ele odeia vestir" }, corpo: { type: "string", description: "altura, biotipo e o que favorece no caimento" }, rosto: { type: "string", description: "formato do rosto, cabelo, barba, óculos, subtom e contraste vistos nas fotos; as fotos não ficam disponíveis nas próximas mensagens" }, referencias: { type: "string" }, sentimento: { type: "string", description: "como ele se sente com a imagem atual" }, capsula: { type: "string", description: "cápsula e ordem de compra" }, decisoes: { type: "string", description: "outras decisões, texto completo que substitui o anterior" }, ocasioes: { type: "array", items: { type: "object", properties: { nome: { type: "string" }, formalidade: { type: "integer" } } } } } },
      execute: async x => { const n = {}; for (const k of ["manifesto", "cartela", "tamanhos", "orcamento", "evitar", "decisoes", "corpo", "rosto", "referencias", "sentimento", "capsula"]) if (typeof x[k] === "string") n[k] = x[k].slice(0, 3000); if (x.fase) n.fase = num(x.fase, 1, 6, perfil().fase); if (Array.isArray(x.palavras)) n.palavras = x.palavras.map(String).slice(0, 6); if (Array.isArray(x.ocasioes) && x.ocasioes.length) n.ocasioes = x.ocasioes.filter(o => o?.nome).map(o => ({ nome: String(o.nome).slice(0, 60), formalidade: num(o.formalidade, 1, 5, 3) })).slice(0, 24); if (!await salvarPerfil(n)) throw new Error("não gravou"); avisar("Perfil atualizado pela consultoria"); return "ok"; } },
    { name: "salvar_look", description: "Salva um look com peças do guarda-roupa. Devolve 'ok' ou erro se algum id não existir.", inputSchema: { type: "object", properties: { nome: { type: "string" }, itens: { type: "array", items: { type: "string" }, description: "ids das peças" }, ocasiao: { type: "string" }, periodo: { type: "string", enum: ["dia", "noite"] }, mensagem: { type: "string" } }, required: ["nome", "itens"] },
      execute: async x => { const it = idsValidos(x.itens); if (it.length < 2) throw new Error("ids de peças inválidos"); await salvar("looks", { id: novoId("look"), nome: String(x.nome).slice(0, 80), itens: it, ocasioes: x.ocasiao ? [String(x.ocasiao)] : [], colecoes: ["Consultoria"], ...(["dia", "noite"].includes(x.periodo) && { periodo: x.periodo }), mensagem: String(x.mensagem || ""), notas: "", favorito: false, criadoEm: isoDia() }); avisar("Look salvo pela consultoria"); return "ok"; } },
    { name: "adicionar_desejo", description: "Põe uma peça na lista de desejos do cliente. Devolve 'ok'.", inputSchema: { type: "object", properties: { nome: { type: "string" }, categoria: { type: "string", enum: Object.keys(TIPOS) }, tipo: { type: "string" }, cor: { type: "string", enum: CORES.map(c => c[0]) }, formalidade: { type: "integer" }, calor: { type: "integer" }, prioridade: { type: "integer", description: "1 comprar primeiro, 2, 3" }, notas: { type: "string", description: "por que comprar, tecido, modelagem, onde" } }, required: ["nome", "categoria"] },
      execute: async x => { const cat = TIPOS[x.categoria] ? x.categoria : "cima", cor = CORES.find(c => c[0] === x.cor) || CORES[6]; await salvar("itens", { id: novoId("desejo"), nome: String(x.nome).slice(0, 80), categoria: cat, tipo: TIPOS[cat].includes(x.tipo) ? x.tipo : TIPOS[cat][0], cores: [{ nome: cor[0], hex: cor[1] }], estampa: "lisa", formalidade: num(x.formalidade, 1, 5, 3), calor: num(x.calor, 1, 5, 2), chuva: false, ocasioes: [], preco: null, prioridade: num(x.prioridade, 1, 3, 2), notas: String(x.notas || "").slice(0, 800), status: "desejo", foto: null }); avisar("Peça posta nos desejos"); return "ok"; } },
  ];
  return E.sample(turnos, op);
}
export const buscaWeb = () => !!(E.sample && E.limites?.webSearch);
export async function previsao(cidade) {
  const r = await E.sample.json(`Pesquise a previsão do tempo de hoje para ${cidade}, Brasil. Responda só com JSON: {"min": 18, "max": 27, "chuva": true, "resumo": "até 12 palavras", "fonte": "https://..."}`, { webSearch: true, cache: { gcTime: 36e5 } });
  if (!isFinite(r.max)) throw { code: "invalid_json" };
  return { min: Math.round(r.min), max: Math.round(r.max), chuva: r.chuva === true, resumo: String(r.resumo || ""), fonte: /^https?:\/\//.test(r.fonte) ? r.fonte : null };
}
export async function precos(i, cidade) {
  const { text, sources } = await E.sample(`Pesquise onde comprar no Brasil hoje: ${i.nome} (${NOME_TIPO[i.tipo] || ""}, cor ${(i.cores || []).map(c => c.nome).join("/")}). Abra primeiro um leque de marcas nacionais acessíveis e intermediárias, multimarcas e brechós online ou em ${cidade}; depois mostre de 5 a 8 opções numa tabela markdown com Loja, Peça e Preço visto. Só cite preço que apareceu na busca; sem preço, escreva "conferir". Sem introdução.`, { webSearch: true, cache: false });
  return { texto: text, fontes: (sources || []).filter(s => /^https?:\/\//.test(s.url)).slice(0, 10).map(s => ({ url: s.url, title: String(s.title || s.url) })), em: isoDia() };
}
