// Estilista: resposta rápida pelas regras, consultoria em fases e análise de look com nota de 0 a 5.
import { html, useState, useEffect, useRef, Icone, Folha, Chips, Campo, Texto, novoId, dec, cap, isoDia, diaBonito, useRascunho, plural } from "./base.js";
import { E, lista, ativos, um, salvar, apagar, perfil, avisar, guardarFoto, apagarFoto, fotoUrl } from "./dados.js";
import { FASES, conversar, analisar, erroIA, paraLevar, pesquisar, buscaWeb } from "./ia.js";
import { fotoLeve } from "./fundo.js";
import { atual, escolher, ocasioes } from "./sugestoes.js";
import { sugestoesDe } from "./regras.js";
import { climaDeHoje } from "./hoje.js";
import { Esfera, Balao, LooksDaConversa, Filtros, Abas, Ic } from "./ui.js";
import { Prancheta, Foto } from "./pecas.js";

const curso = { ctl: null, texto: "" }; // a resposta em andamento sobrevive à troca de tela
let redesenha = () => {};
async function enviar(texto, fotos, web) {
  const t0 = new Date().toISOString(), eu = { id: "m-" + Date.now(), quem: "eu", texto, em: t0, nFotos: fotos.length };
  curso.ctl = new AbortController(); curso.texto = ""; salvar("conversa", eu); redesenha();
  const msgs = lista("conversa").sort((a, b) => a.em.localeCompare(b.em)).map(m => m.id === eu.id && fotos.length ? { ...m, texto: (m.texto || "Analise este look.") + "\n(anexei " + plural(fotos.length, "foto", "fotos") + ")" } : m);
  let txt = "", falha = null, fontes; try { const mostra = t => { curso.texto = t; redesenha(); }, r = web ? await pesquisar(texto, mostra, curso.ctl.signal) : await conversar(msgs, fotos, mostra, curso.ctl.signal); txt = r.text; fontes = r.fontes; if (r.truncated) falha = "A resposta foi cortada. Peça para continuar."; } catch (e) { txt = e?.text || ""; falha = erroIA(e); }
  if (txt) salvar("conversa", { id: "m-" + Date.now() + "r", quem: "equipe", texto: txt, ...(fontes?.length && { fontes }), em: new Date().toISOString() });
  curso.ctl = null; curso.texto = ""; if (falha) avisar(falha); redesenha();
}
const Estrelas = ({ n, max = 5 }) => html`<span class="medida" aria-hidden="true"><i style=${{ width: cap(n / max * 100, 0, 100) + "%" }}></i></span>`;

// Peças citadas pelo nome na resposta aparecem com a foto logo abaixo.
function Citadas({ texto, abrir }) {
  let t = texto.toLowerCase(); const l = lista("itens").filter(i => i.nome?.length > 4).sort((a, b) => b.nome.length - a.nome.length).filter(i => { const n = i.nome.toLowerCase(), k = t.includes(n); if (k) t = t.split(n).join(" "); return k; }).slice(0, 10);
  return l.length > 0 && html`<div class="citadas">${l.map(i => html`<button key=${i.id} onClick=${() => abrir(i.id)} aria-label=${i.nome}><${Foto} i=${i} /></button>`)}</div>`;
}
async function levar(pedido, fotos = []) {
  const text = paraLevar(pedido), fs = fotos.map((b, i) => new File([b], "foto-" + (i + 1) + ".jpg", { type: b.type }));
  let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { /* sem permissão para copiar */ }
  if (fs.length && navigator.canShare?.({ files: fs })) { try { await navigator.share({ files: fs, ...(!ok && { text }) }); } catch { /* a pessoa fechou */ } }
  avisar(ok ? "Texto copiado. Abra o Claude e cole na conversa." : "Não consegui copiar. Tente de novo.");
  return ok;
}
function Levar({ fechar, inicial = "" }) {
  const [t, setT] = useState(inicial), [fotos, setFotos] = useState([]), [ok, setOk] = useState(false), arq = useRef();
  const juntar = async fs => { for (const x of [...fs].slice(0, 4)) try { const b = await fotoLeve(x); setFotos(l => [...l, { b, u: URL.createObjectURL(b) }].slice(0, 4)); } catch { avisar("Não consegui abrir uma das fotos. Use JPG ou PNG."); } };
  return html`<${Folha} titulo="Consultar pelo Claude" fechar=${fechar}><div class="form"><p>O app copia as instruções da equipe, seu perfil e a lista das suas peças. Você cola no Claude, anexa as fotos e conversa por lá, sem pagar nada além do seu plano.</p>
    <${Campo} r="O que você quer agora?"><textarea rows="3" value=${t} onInput=${e => setT(e.target.value)} placeholder="Ex.: analise este look para visitar um restaurante"></textarea><//>
    ${navigator.canShare && html`<div class="linha"><button class="secundario" onClick=${() => arq.current.click()}>${fotos.length ? plural(fotos.length, "foto", "fotos") : "Juntar fotos do look"}</button><input ref=${arq} type="file" accept="image/*" multiple hidden onChange=${e => { juntar(e.target.files); e.target.value = ""; }} /></div>`}</div>
    <footer><button class=${ok ? "secundario" : "primario"} onClick=${async () => setOk(await levar(t.trim() || "Vamos começar.", fotos.map(f => f.b)))}>${ok ? "Copiar de novo" : "Copiar texto"}</button>${ok && html`<a class="primario" href="https://claude.ai/new" target="_blank" rel="noopener">Abrir o Claude</a>`}</footer><//>`;
}

// Pedido de look respondido na hora pelas regras: funciona sem IA e sem internet.
let rapido = null;
function Rapido({ abrirLook }) {
  const [, f] = useState(0), oc = atual(), s = sugestoesDe(rapido, oc, lista("looks"), climaDeHoje()), l = [s.melhor, ...s.salvos.filter(x => !x.fora), ...s.outros].filter(Boolean).slice(0, 3), quando = rapido === "noite" ? "a noite" : "o dia";
  const looks = l.map(x => ({ x, favorito: !!(x.look.id && um("looks", x.look.id)?.favorito), pecas: x.look.itens.map(i => um("itens", i)).filter(Boolean) }));
  const favoritar = ({ x, favorito }) => { const o = x.look; salvar("looks", o.id ? { ...um("looks", o.id), favorito: !favorito } : { id: novoId("look"), nome: "Look para " + quando + ": " + oc.nome.toLowerCase(), itens: o.itens, ocasioes: [oc.nome], colecoes: [], periodo: rapido, notas: "", favorito: true, criadoEm: isoDia() }); avisar(favorito ? "Fora dos favoritos" : "Look salvo nos favoritos"); };
  return html`<div class="u-conversa"><${Balao} eu>Um look para ${quando}<//><${Filtros} rotulo="Ocasião" opcoes=${ocasioes().map(o => o.nome)} valor=${oc.nome} mudar=${o => { escolher(o); f(n => n + 1); }} />
    ${looks.length ? html`<${Balao}>${looks.length === 1 ? "Separei 1 look" : "Separei " + looks.length + " looks"} para ${oc.nome.toLowerCase()}. O primeiro é o melhor: ${l[0].motivo[0].toLowerCase() + l[0].motivo.slice(1)}<//><${LooksDaConversa} looks=${looks} abrir=${k => abrirLook(k.x.look)} favoritar=${favoritar} /><p class="apoio">Escolhidos pelas regras do app, sem IA.</p>`
      : html`<${Balao}>Suas peças ainda não formam um look bom para ${oc.nome.toLowerCase()}. ${ativos().some(i => i.categoria === "calcado") ? "Cadastre outras roupas que você usa nessa ocasião." : "Faltam calçados e roupas mais arrumadas no armário. Se você tem, mande as fotos."}<//>`}</div>`;
}

export function TelaEstilista({ abrirLook, abrirPeca }) {
  const [aba, setAba] = useState("Conversa"), [web, setWeb] = useState(false), [fora, setFora] = useState(null);
  const [, f] = useState(0), [txt, setTxt, limpar] = useRascunho("conversa", ""), [fotos, setFotos] = useState([]), [an, setAn] = useState(null), [apagando, setApagando] = useState(false), fim = useRef(), arq = useRef(), p = perfil();
  redesenha = () => f(n => n + 1); useEffect(() => () => { redesenha = () => {}; }, []);
  const ms = lista("conversa").sort((a, b) => a.em.localeCompare(b.em)), ans = lista("analises").sort((a, b) => b.em.localeCompare(a.em)), tem = !!E.sample, fotosOk = !!E.limites?.images;
  useEffect(() => { if (ms.length && aba === "Conversa") fim.current?.scrollIntoView({ block: "center" }); }, [ms.length, curso.texto.length > 0]);
  useEffect(() => { const e = document.getElementById("mensagem"); if (e) { e.style.height = "auto"; e.style.height = Math.min(180, e.scrollHeight) + "px"; } }, [txt]); // o iOS não cresce o campo sozinho
  const manda = async (t = txt) => { if (curso.ctl || (!t.trim() && !fotos.length)) return; const fs = fotos.map(x => x.b); limpar(""); setFotos([]); const w = web && !fs.length; setWeb(false); await enviar(t.trim(), fs, w); };
  const anexar = async fs => { for (const x of [...fs].slice(0, 4)) try { const b = await fotoLeve(x); setFotos(l => [...l, { b, u: URL.createObjectURL(b) }].slice(0, 4)); } catch { avisar("Não consegui abrir uma das fotos. Use JPG ou PNG."); } };
  const look = q => { rapido = q; f(n => n + 1); }, analise = () => tem && fotosOk ? setAn("nova") : setFora("Analise este look. Ocasião: "), comeca = () => { const t = ms.length ? "Vamos para a próxima fase." : "Vamos começar."; setAba("Conversa"); tem ? manda(t) : setFora(t); };
  const atalhos = [["Look para o dia", "sol", () => look("dia")], ["Look para a noite", "lua", () => look("noite")], ["Analisar um look", "camera", analise], [ms.length || p.fase > 1 ? "Próxima fase da consultoria" : "Começar a consultoria", "brilho", comeca]];
  return html`<section class="tela estilista"><div class="titulo"><h1>Estilista</h1></div><${Abas} rotulo="Estilista" opcoes=${["Conversa", "Consultoria", "Análises"]} valor=${aba} mudar=${setAba} />
    ${aba === "Conversa" && html`<div class="conversa">
      ${!ms.length && !curso.ctl && html`<div class="u-entrada"><${Esfera} t=${rapido ? 64 : 112} /><h2 class="t-cartao">O que você quer resolver?</h2></div>`}
      <div class="falas" aria-live="polite">${ms.map(m => html`<div key=${m.id} class=${"fala " + m.quem}>${m.quem === "eu" ? html`<p>${m.texto}</p>${m.nFotos > 0 && html`<small>${plural(m.nFotos, "foto enviada", "fotos enviadas")}</small>`}` : html`<${Texto}>${m.texto}<//><${Citadas} texto=${m.texto} abrir=${abrirPeca} />${m.fontes?.length > 0 && html`<p class="obs">Fontes: ${m.fontes.map(s => html`<a href=${s.url} target="_blank" rel="noopener">${s.title}</a> `)}</p>`}`}</div>`)}
        ${curso.ctl && html`<div class="espera"><${Esfera} t=${40} estado="pensando" /><div class="fala equipe">${curso.texto ? html`<${Texto}>${curso.texto}<//>` : html`<p class="pensando">Pensando…</p>`}</div></div>`}<div ref=${fim}></div></div>
      ${!curso.ctl && html`<div class="atalhos">${atalhos.map(([t, n, faz]) => html`<button key=${t} onClick=${faz}><${Ic} n=${n} t=${22} /><span>${t}</span></button>`)}</div>`}
      ${rapido && !curso.ctl && html`<${Rapido} abrirLook=${abrirLook} />`}
      ${!tem && E.local ? html`<div class="u-cartao"><h2 class="t-secao">Conversar com a equipe</h2><p>Visagista, colorista, estilista, estrategista e personal shopper. O app copia as instruções, seu perfil e suas peças para você colar no Claude.</p><div class="linha"><button class="primario" onClick=${() => setFora("")}>Consultar pelo Claude</button><a class="secundario" href="#dados">Usar chave da API</a></div></div>` : !tem ? html`<p class="obs">A conversa com a equipe funciona com o app aberto no Claude, na sua conta.</p>` : html`
      <form class="escrever" onSubmit=${e => { e.preventDefault(); manda(); }}>${fotos.length > 0 && html`<div class="anexos">${fotos.map((x, i) => html`<button type="button" aria-label="Tirar foto" onClick=${() => setFotos(l => l.filter((_, k) => k !== i))}><img src=${x.u} alt="" /><${Icone} n="x" t=${16} /></button>`)}</div>`}
        ${fotosOk && html`<button type="button" class="redondo" aria-label="Anexar fotos" onClick=${() => arq.current.click()}><${Icone} n="foto" /></button><input ref=${arq} type="file" accept="image/*" multiple hidden onChange=${e => { anexar(e.target.files); e.target.value = ""; }} />`}
        ${buscaWeb() && !E.limites?.juntos && html`<button type="button" class="redondo" aria-label="Pesquisar na internet" title="Pesquisar na internet" aria-pressed=${web} onClick=${() => setWeb(!web)}><${Icone} n="busca" /></button>`}<textarea id="mensagem" rows="1" aria-label="Mensagem" placeholder=${web ? "O que pesquisar?" : "Escreva para o estilista"} value=${txt} onInput=${e => setTxt(e.target.value)} onKeyDown=${e => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); manda(); } }}></textarea>
        ${curso.ctl ? html`<button type="button" class="redondo cheio" aria-label="Parar" onClick=${() => curso.ctl.abort()}><${Icone} n="para" /></button>` : html`<button class="redondo cheio" aria-label="Enviar" disabled=${!txt.trim() && !fotos.length}><${Icone} n="envia" /></button>`}</form>`}
      ${ms.length > 0 && !curso.ctl && (apagando ? html`<div class="linha"><span>Apagar a conversa? As decisões ficam.</span><button class="secundario" onClick=${() => setApagando(false)}>Não</button><button class="perigo" onClick=${() => { ms.forEach(m => apagar("conversa", m.id)); setApagando(false); }}>Apagar</button></div>` : html`<button class="texto" onClick=${() => setApagando(true)}>Apagar conversa</button>`)}</div>`}
    ${aba === "Consultoria" && html`<div class="u-secao"><p>Uma equipe de imagem conduz seis fases, uma por vez, e guarda aqui o que vocês decidirem.</p><ol class="fases">${FASES.map((n, i) => html`<li class=${i + 1 < p.fase ? "feita" : i + 1 === p.fase ? "agora" : ""} aria-current=${i + 1 === p.fase ? "step" : undefined}><b>${i + 1 < p.fase ? html`<${Icone} n="ok" t=${18} />` : i + 1}</b><span>${n}<small>${i + 1 < p.fase ? "Concluída" : i + 1 === p.fase ? "Fase atual" : ""}</small></span></li>`)}</ol>
      <button class="primario" onClick=${comeca}>${ms.length || p.fase > 1 ? "Continuar a consultoria" : "Começar a consultoria"}</button>
      <h2 class="t-secao">Decisões</h2><div class="u-cartao">${[["Palavras-chave", p.palavras?.join(", ")], ["Manifesto visual", p.manifesto], ["Cartela de cores", p.cartela], ["Cápsula", p.capsula], ["Outras decisões", p.decisoes]].map(([r, v]) => html`<div><p class="apoio">${r}</p>${v ? html`<${Texto}>${v}<//>` : html`<p>Ainda não definido</p>`}</div>`)}<a href="#dados">Editar meus dados</a></div></div>`}
    ${aba === "Análises" && html`<div class="u-secao"><p>Mande a foto de um look e receba nota de 0 a 5, o que ele comunica e como melhorar com as suas roupas.</p><button class="primario" onClick=${analise}>Analisar um look</button>
      ${ans.length ? html`<ul class="analises">${ans.map(a => html`<li><button onClick=${() => setAn(a.id)}>${a.fotos?.[0] && html`<img src=${fotoUrl(a.fotos[0])} alt="" />`}<b>${dec(a.r.nota)}</b><span>${a.ocasiao}<small>${diaBonito(a.em.slice(0, 10), { day: "numeric", month: "short" })}</small></span></button></li>`)}</ul>` : html`<p class="obs">Nenhum look analisado ainda. A evolução das notas fica guardada aqui.</p>`}</div>`}
    ${fora !== null && html`<${Levar} inicial=${fora} fechar=${() => setFora(null)} />`}${an && html`<${Analise} id=${an} fechar=${x => setAn(x || null)} abrirLook=${abrirLook} />`}</section>`;
}

const arr = a => (Array.isArray(a) ? a : a ? [a] : []).map(x => typeof x === "string" ? x : Object.values(x || {}).join(": "));
const nota = v => cap(Math.round((Number(v) || 0) * 2) / 2, 0, 5);
export function Analise({ id, fechar, abrirLook }) {
  const [fotos, setFotos] = useState([]), [oc, setOc] = useState(perfil().ocasioes[0]?.nome), [notas, setNotas] = useState(""), [ctl, setCtl] = useState(null), [ex, setEx] = useState(false), arq = useRef(), a = id !== "nova" && um("analises", id);
  const juntar = async fs => { for (const x of [...fs].slice(0, 4)) try { const b = await fotoLeve(x); setFotos(l => [...l, { b, u: URL.createObjectURL(b) }].slice(0, 4)); } catch { avisar("Não consegui abrir uma das fotos. Use JPG ou PNG."); } };
  const vai = async () => { const c = new AbortController(); setCtl(c); try {
    const r = await analisar(fotos.map(f => f.b), oc, notas, c.signal);
    const limpo = { nota: nota(r.nota), justificativa: String(r.justificativa || ""), provisoria: r.provisoria === true, leituras: (r.leituras || []).slice(0, 4).map(l => ({ quem: String(l.quem || ""), le: String(l.le || "") })), criterios: (r.criterios || []).slice(0, 6).map(k => ({ nome: String(k.nome || ""), nota: nota(k.nota), porque: String(k.porque || "") })), funciona: arr(r.funciona), jaTem: arr(r.melhorias?.jaTem), costureira: arr(r.melhorias?.costureira ?? r.costureira), compra: arr(r.melhorias?.compra ?? r.compra), melhorado: { descricao: String(r.melhorado?.descricao || ""), nota: nota(r.melhorado?.nota), itens: arr(r.melhorado?.itens).filter(i => um("itens", i)) }, outras: arr(r.outras), proximo: String(r.proximo || "") };
    const ids = []; for (const f of fotos) try { ids.push(await guardarFoto(f.b)); } catch { /* a análise vale mesmo sem guardar a foto */ }
    const o = { id: novoId("analise"), em: new Date().toISOString(), ocasiao: oc, notas, fotos: ids, r: limpo }; await salvar("analises", o); fechar(o.id);
  } catch (e) { const m = erroIA(e); m && avisar(m); } setCtl(null); };
  if (!a) return html`<${Folha} titulo="Analisar um look" fechar=${() => { ctl?.abort(); fechar(); }}><div class="form"><div class="soltar" onDragOver=${e => e.preventDefault()} onDrop=${e => { e.preventDefault(); juntar(e.dataTransfer.files); }}>${fotos.length ? html`<div class="anexos">${fotos.map((x, i) => html`<button type="button" aria-label="Tirar foto" onClick=${() => setFotos(l => l.filter((_, k) => k !== i))}><img src=${x.u} alt="" /><${Icone} n="x" t=${16} /></button>`)}</div>` : html`<${Icone} n="foto" t=${34} /><p><strong>Corpo inteiro de frente e de lado, mais uma do rosto.</strong><br/>Luz natural, sem filtro, fundo neutro. Até 4 fotos.</p>`}<button class="secundario" onClick=${() => arq.current.click()}>${fotos.length ? "Mais fotos" : "Escolher fotos"}</button><input ref=${arq} type="file" accept="image/*" multiple hidden onChange=${e => { juntar(e.target.files); e.target.value = ""; }} /></div>
    <div class="campo"><span>Para qual ocasião</span><${Chips} rotulo="Ocasião" opcoes=${perfil().ocasioes.map(o => o.nome)} valor=${oc} mudar=${setOc} /></div><${Campo} r="Quer contar algo?"><textarea rows="2" value=${notas} onInput=${e => setNotas(e.target.value)} placeholder="Ex.: uso isso para visitar restaurante"></textarea><//></div>
    <footer>${ctl ? html`<span class="pensando">Analisando. Costuma levar até um minuto.</span><button class="secundario" onClick=${() => ctl.abort()}>Parar</button>` : html`<button class="primario" disabled=${!fotos.length} onClick=${vai}>Analisar</button>`}</footer><//>`;
  const r = a.r, bloco = (t, l) => l.length > 0 && html`<h3>${t}</h3><ul>${l.map(x => html`<li>${x}</li>`)}</ul>`;
  return html`<${Folha} titulo=${"Look para " + a.ocasiao.toLowerCase()} fechar=${() => fechar()} larga><div class="analise"><div class="placar">${a.fotos?.length > 0 && html`<div class="trilho">${a.fotos.map(f => html`<img src=${fotoUrl(f)} alt="Foto do look analisado" />`)}</div>`}<div><b>${dec(r.nota)}</b><span>de 5${r.provisoria ? ", nota provisória" : ""}</span><p>${r.justificativa}</p></div></div>
    <h3>O que comunica em 3 segundos</h3><dl class="leituras">${r.leituras.map(l => html`<dt>${l.quem}</dt><dd>${l.le}</dd>`)}</dl>
    <h3>Por critério</h3><ul class="criterios">${r.criterios.map(k => html`<li><span>${k.nome}</span><${Estrelas} n=${k.nota} /><b>${dec(k.nota)}</b>${k.porque && html`<small>${k.porque}</small>`}</li>`)}</ul>
    ${bloco("Já funciona, mantenha", r.funciona)}${bloco("Melhore com o que já tem", r.jaTem)}${bloco("Leve à costureira", r.costureira)}${bloco("Compre por último", r.compra)}
    <div class="melhorado"><div><h3>Look melhorado</h3><p>${r.melhorado.descricao}</p>${r.melhorado.itens.length > 1 && html`<button class="secundario" onClick=${() => abrirLook({ nome: "Melhorado para " + a.ocasiao.toLowerCase(), itens: r.melhorado.itens, ocasioes: [a.ocasiao], colecoes: ["Consultoria"] })}>Abrir na prancheta</button>`}</div>${r.melhorado.itens.length > 1 && html`<${Prancheta} look=${{ itens: r.melhorado.itens }} />`}<div class="de-para"><b>${dec(r.nota)}</b><${Icone} n="dir" /><b>${dec(r.melhorado.nota)}</b></div></div>
    ${bloco("Outras observações", r.outras)}${r.proximo && html`<p class="proximo"><strong>Próximo passo:</strong> ${r.proximo}</p>`}</div>
    <footer class="espalha">${ex ? html`<span>Apagar análise e fotos?</span><button class="secundario" onClick=${() => setEx(false)}>Não</button><button class="perigo" onClick=${() => { (a.fotos || []).forEach(apagarFoto); apagar("analises", a.id); fechar(); }}>Apagar</button>` : html`<button class="secundario" onClick=${() => setEx(true)}>Apagar</button><button class="primario" onClick=${() => fechar()}>Fechar</button>`}</footer><//>`;
}
