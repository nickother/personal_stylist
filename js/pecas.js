// Peças: imagem, prancheta de look, tela do armário, cadastro em lote e ficha da peça.
import { html, useState, useEffect, useRef, Icone, Folha, Chips, Campo, Vazio, CATEGORIAS, TIPOS, NOME_TIPO, ORIGENS, FORMAL, CORES, novoId, plural, semAcento, isoDia, diaBonito, useRascunho, hexOk } from "./base.js";
import { E, lista, ativos, um, salvar, apagar, guardarFoto, apagarFoto, fotoUrl, usos, avisar, perfil } from "./dados.js";
import { combinacoes, arrumar } from "./regras.js";
import { etiquetar } from "./ia.js";
import { preparar } from "./fundo.js";
import { Ic, PecaTile, CartaoAtributo, Mosaico, Abas } from "./ui.js";
import { ListaLooks } from "./looks.js";

export const Foto = ({ i }) => { const [erro, setErro] = useState(false); useEffect(() => setErro(false), [i?.foto]);
  if (i?.foto && erro) return html`<span class="semfoto">A foto não abriu</span>`;
  return i?.foto ? html`<img class="foto" src=${fotoUrl(i.foto)} alt="" loading="lazy" draggable=${false} onError=${() => setErro(true)} />` : html`<span class="semfoto">Sem foto</span>`; };
export const pecasDe = l => (l.itens || []).map(id => um("itens", id)).filter(Boolean);
export function Prancheta({ look, pecas }) {
  const ps = pecas || pecasDe(look), salvas = look?.prancheta?.filter(p => ps.some(i => i.id === p.id)), pos = salvas?.length === ps.length ? salvas : arrumar(ps);
  return html`<div class=${"prancheta" + (pos === salvas ? "" : " auto")} role="img" aria-label=${ps.map(i => i.nome).join(", ")}>${pos.map(p => html`<div key=${p.id} style=${{ left: p.x + "%", top: p.y + "%", width: p.w + "%", zIndex: p.z }}><${Foto} i=${ps.find(i => i.id === p.id)} /></div>`)}</div>`;
}
export const Mini = ({ i, onClick, marcado, children }) => html`<button type="button" class="mini" aria-pressed=${marcado} onClick=${onClick} title=${i.nome}><span class="tecido"><${Foto} i=${i} /></span><span>${i.nome}</span>${children}</button>`;

const nova = () => ({ nome: "", categoria: "cima", tipo: "camiseta", cores: [{ nome: "Branco", hex: "#FAFAF8" }], estampa: "lisa", tecido: "", marca: "", tamanho: "", formalidade: 3, calor: 2, chuva: false, ocasioes: [], dataCompra: null, origem: null, notas: "", status: "ativo", foto: null, usosAntes: 0 });

export function FormPeca({ v, mudar }) {
  const s = (k, x) => mudar({ ...v, [k]: x }), cor = v.cores?.[0]?.hex, temCor = n => (v.cores || []).some(c => c.nome === n);
  const alternar = ([nome, hex]) => s("cores", temCor(nome) ? (v.cores.length > 1 ? v.cores.filter(c => c.nome !== nome) : v.cores) : [...(v.cores || []), { nome, hex }].slice(-3));
  return html`<div class="form">
    <${Campo} r="Nome"><input value=${v.nome} placeholder="Ex.: Camisa de linho branca" onInput=${e => s("nome", e.target.value)} /><//>
    <div class="campo"><span>Categoria</span><${Chips} rotulo="Categoria" opcoes=${CATEGORIAS} valor=${v.categoria} mudar=${c => mudar({ ...v, categoria: c, tipo: TIPOS[c].includes(v.tipo) ? v.tipo : TIPOS[c][0] })} /></div>
    <div class="campo"><span>Tipo</span><${Chips} rotulo="Tipo" opcoes=${TIPOS[v.categoria].map(t => [t, NOME_TIPO[t]])} valor=${v.tipo} mudar=${t => s("tipo", t)} /></div>
    <div class="campo"><span>Cores, até três: ${(v.cores || []).map(c => c.nome).join(", ")}</span><div class="paleta">${CORES.map(c => html`<button type="button" aria-label=${c[0]} title=${c[0]} aria-pressed=${temCor(c[0])} style=${{ background: c[1] }} onClick=${() => alternar(c)}></button>`)}</div></div>
    <div class="duas">
      <${Campo} r=${"Formalidade: " + FORMAL[v.formalidade || 3]}><input type="range" min="1" max="5" value=${v.formalidade || 3} onInput=${e => s("formalidade", +e.target.value)} /><//>
      <${Campo} r=${"Esquenta: " + ["", "muito leve", "leve", "médio", "quente", "muito quente"][v.calor || 2]}><input type="range" min="1" max="5" value=${v.calor || 2} onInput=${e => s("calor", +e.target.value)} /><//>
    </div>
    <label class="marca"><input type="checkbox" checked=${!!v.chuva} onChange=${e => s("chuva", e.target.checked)} /> Aguenta chuva</label>
    <div class="campo"><span>Ocasiões</span><${Chips} varios rotulo="Ocasiões" opcoes=${[...new Set([...perfil().ocasioes.map(o => o.nome), ...(v.ocasioes || [])])]} valor=${v.ocasioes || []} mudar=${x => s("ocasioes", x)} /></div>
    <div class="duas">
      <${Campo} r="Data da compra"><input type="date" value=${v.dataCompra || ""} onInput=${e => s("dataCompra", e.target.value || null)} /><//>
      <${Campo} r="Origem"><select value=${v.origem || ""} onChange=${e => s("origem", e.target.value || null)}>${ORIGENS.map(o => html`<option value=${o[0]}>${o[1]}</option>`)}</select><//>
      <${Campo} r="Usos antes do app"><input type="number" min="0" value=${v.usosAntes || 0} onInput=${e => s("usosAntes", Math.max(0, +e.target.value || 0))} /><//>
      <${Campo} r="Marca"><input value=${v.marca || ""} onInput=${e => s("marca", e.target.value)} /><//>
      <${Campo} r="Tamanho"><input value=${v.tamanho || ""} onInput=${e => s("tamanho", e.target.value)} /><//>
      <${Campo} r="Tecido"><input value=${v.tecido || ""} onInput=${e => s("tecido", e.target.value)} /><//>
      <${Campo} r="Estampa"><input value=${v.estampa || ""} onInput=${e => s("estampa", e.target.value)} /><//>
    </div>
    <${Campo} r="Anotações"><textarea rows="2" value=${v.notas || ""} onInput=${e => s("notas", e.target.value)}></textarea><//></div>`;
}

// Cadastro em lote: cada foto vira um rascunho com recorte, cores e etiquetas.
export function Adicionar({ fechar, desejo, arquivos }) {
  const [fila, setFila] = useState([]), [aberta, setAberta] = useState(null), [salvando, setSalvando] = useState(false), entrada = useRef(), camera = useRef(), vivo = useRef(true), corrente = useRef(Promise.resolve());
  const muda = (id, f) => vivo.current && setFila(q => q.map(x => x.id === id ? { ...x, ...f(x) } : x));
  const receber = fs => {
    const imgs = [...fs].filter(f => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)).slice(0, 20); if (!imgs.length) return;
    const novos = imgs.map(f => ({ id: novoId("peca"), f, etapa: "Na fila", v: { ...nova(), status: desejo ? "desejo" : "ativo" }, usar: true })); setFila(q => [...q, ...novos]);
    for (const n of novos) corrente.current = corrente.current.then(async () => {
      if (!vivo.current) return; muda(n.id, () => ({ etapa: "Recortando o fundo" }));
      let p; try { p = await preparar(n.f); } catch { return muda(n.id, () => ({ etapa: null, erro: "Não consegui abrir esta foto. Converta para JPG e tente de novo." })); }
      const u = b => b && URL.createObjectURL(b); muda(n.id, x => ({ ...p, uR: u(p.recorte), uO: u(p.original), usar: !!p.recorte, v: x.tocada ? x.v : { ...x.v, cores: p.cores.length ? p.cores : x.v.cores }, etapa: E.sample && E.limites?.images ? "Identificando a peça" : null }));
      if (E.sample && E.limites?.images) { try { const t = await etiquetar(p.original), { coresNome, ...r } = t, cs = coresNome.map(c => CORES.find(k => k[0] === c)).filter(Boolean).map(([nome, hex]) => ({ nome, hex: p.cores.find(q => q.nome === nome)?.hex || hex })); muda(n.id, x => x.tocada ? {} : { v: { ...x.v, ...r, cores: cs.length ? cs : x.v.cores, estimados: ["Tipo", "Cor", "Formalidade", "Tecido", "Estampa"] } }); } catch { /* sem etiqueta automática: a pessoa preenche */ } }
      muda(n.id, () => ({ etapa: null }));
    });
  };
  useEffect(() => { if (arquivos?.length) receber(arquivos); const cola = e => e.clipboardData?.files.length && receber(e.clipboardData.files); addEventListener("paste", cola); return () => { vivo.current = false; removeEventListener("paste", cola); }; }, []);
  const semFoto = () => { const id = novoId("peca"); setFila(q => [...q, { id, etapa: null, v: { ...nova(), status: desejo ? "desejo" : "ativo" } }]); setAberta(id); };
  const boas = fila.filter(x => !x.erro), ocupada = fila.some(x => x.etapa), x = fila.find(q => q.id === aberta);
  const guardar = async () => {
    setSalvando(true); let n = 0;
    for (const q of boas) { try { const b = q.usar ? q.recorte : q.original; const foto = b ? await guardarFoto(b) : null; const ok = await salvar("itens", { ...q.v, id: q.id, nome: q.v.nome.trim() || NOME_TIPO[q.v.tipo] + " " + (q.v.cores[0]?.nome || "").toLowerCase(), foto, criadoEm: isoDia() }); if (!ok) throw 0; n++; setFila(l => l.filter(y => y.id !== q.id)); } catch (e) { avisar(e?.message && e.code === "unsupported_type" ? e.message : "Uma peça não foi salva. Tente de novo."); } }
    setSalvando(false); if (n === boas.length) { avisar(plural(n, "peça guardada", "peças guardadas")); fechar(); }
  };
  return html`<${Folha} titulo=${x ? "Conferir peça" : desejo ? "Adicionar aos desejos" : "Adicionar peças"} fechar=${() => x ? setAberta(null) : fechar()} larga>
    ${x ? html`<div class="ficha"><div><div class="tecido grande">${x.uO ? html`<img class="foto" alt="" src=${x.usar ? x.uR : x.uO} />` : html`<${Foto} i=${x.v} />`}</div>
        ${x.recorte && html`<${Chips} rotulo="Fundo da foto" opcoes=${[[true, "Sem fundo"], [false, "Foto original"]]} valor=${x.usar} mudar=${b => muda(x.id, () => ({ usar: b }))} />`}${x.uO && !x.recorte && html`<p class="obs">Não consegui separar o fundo desta foto. Um fundo liso, de cor diferente da peça, ajuda.</p>`}</div>
        <${FormPeca} v=${x.v} mudar=${v => muda(x.id, () => ({ v, tocada: true }))} /></div><footer><button class="primario" onClick=${() => setAberta(null)}>Pronto</button></footer>`
    : html`<div class="captura" onDragOver=${e => e.preventDefault()} onDrop=${e => { e.preventDefault(); receber(e.dataTransfer.files); }}>
        <div class="modos" role="group" aria-label="Modo"><span class="u-filtro ativo">Foto</span><span class="u-filtro breve">Vídeo, em breve</span><span class="u-filtro breve">Etiqueta, em breve</span></div>
        <button class="visor" onClick=${() => camera.current.click()}><span class="disparador"><${Ic} n="camera" t=${34} /></span><strong>Fotografar uma peça</strong><small>Fundo liso e luz natural ajudam no recorte</small></button>
        <div class="linha"><button class="secundario" onClick=${() => entrada.current.click()}>Escolher da galeria, até 20</button>${desejo && html`<button class="secundario" onClick=${semFoto}>Cadastrar sem foto</button>`}</div>
        <p class="obs">${E.sample && E.limites?.images ? "O fundo sai sozinho e a peça chega com nome, tipo e cores sugeridos para você conferir." : "O fundo sai sozinho e as cores são sugeridas. Você completa nome e tipo."}</p>
        <input ref=${camera} type="file" accept="image/*" capture="environment" hidden onChange=${e => { receber(e.target.files); e.target.value = ""; }} /><input ref=${entrada} type="file" accept="image/*" multiple hidden onChange=${e => { receber(e.target.files); e.target.value = ""; }} /></div>
      ${fila.length > 0 && html`<ul class="fila">${fila.map(q => html`<li key=${q.id}><button class="abre" disabled=${!!q.erro} onClick=${() => setAberta(q.id)}><span class="tecido">${q.uO ? html`<img class="foto" alt="" src=${q.usar ? q.uR : q.uO} />` : q.f ? html`<span class="girando"></span>` : html`<${Foto} i=${q.v} />`}</span>
        <span><strong>${q.erro ? q.f.name : q.v.nome || (q.etapa ? "Nova peça" : NOME_TIPO[q.v.tipo] + " " + (q.v.cores[0]?.nome || "").toLowerCase())}</strong><small>${q.erro || q.etapa || NOME_TIPO[q.v.tipo] + ", " + q.v.cores.map(c => c.nome.toLowerCase()).join(" e ") + ". Toque para conferir"}</small></span></button>
        <button class="redondo" aria-label="Tirar da lista" onClick=${() => setFila(l => l.filter(y => y.id !== q.id))}><${Icone} n="x" /></button></li>`)}</ul>
      <footer><button class="primario" disabled=${ocupada || salvando || !boas.length} onClick=${guardar}>${salvando ? "Guardando…" : ocupada ? "Preparando as fotos…" : "Guardar " + plural(boas.length, "peça", "peças")}</button></footer>`}`}<//>`;
}

export function FichaPeca({ id, fechar, abrirLook }) {
  const i = um("itens", id), [ed, setEd, limpar] = useRascunho("peca-" + id, null), [certeza, setCerteza] = useState(false), troca = useRef();
  if (!i) return null;
  const u = usos()(i), looks = lista("looks").filter(l => l.itens?.includes(id)), comb = i.categoria === "acessorio" ? [] : combinacoes(i);
  const editar = () => setEd({ ...i }), vestir = () => { const d = isoDia(), dia = um("dias", d) || { id: d, entradas: [] }; salvar("dias", { ...dia, entradas: [...dia.entradas, { lookId: null, itens: [id], usado: true }] }); avisar("Uso de hoje marcado"); };
  const novaFoto = async f => { try { avisar("Preparando a foto…"); const p = await preparar(f), foto = await guardarFoto(p.recorte || p.original); await salvar("itens", { ...um("itens", id), foto }); if (i.foto) apagarFoto(i.foto); avisar("Foto trocada"); } catch { avisar("Não consegui usar essa foto. Tente em JPG ou PNG."); } };
  if (ed) return html`<${Folha} titulo="Editar peça" fechar=${() => limpar(null)} larga><${FormPeca} v=${ed} mudar=${setEd} /><footer><button class="secundario" onClick=${() => limpar(null)}>Cancelar</button><button class="primario" onClick=${() => { salvar("itens", { ...ed, estimados: [] }); limpar(null); avisar("Peça atualizada"); }}>Salvar</button></footer><//>`;
  const sug = i.estimados || [], atr = [["Tipo", NOME_TIPO[i.tipo]], ["Cor", (i.cores || []).map(c => c.nome).join(", "), hexOk(i.cores?.[0]?.hex)], ["Formalidade", FORMAL[i.formalidade]], ["Ocasiões", (i.ocasioes || []).join(", ")], ["Tecido", i.tecido], ["Estampa", i.estampa], ["Marca", i.marca], ["Tamanho", i.tamanho], ["Modelagem", i.modelagem], ["Origem", i.origem && ORIGENS.find(o => o[0] === i.origem)?.[1]], ["Compra", i.dataCompra && diaBonito(i.dataCompra, { day: "numeric", month: "long", year: "numeric" })], ["Último uso", u.ultimo && diaBonito(u.ultimo)], ["Anotações", i.notas]].filter(x => x[1]);
  const liga = (k, sim, nao) => { salvar("itens", { ...i, [k]: !i[k] }); avisar(i[k] ? nao : sim); };
  return html`<${Folha} titulo=${i.nome} fechar=${fechar} larga><div class="ficha">
    <div><div class="tecido grande"><${Foto} i=${i} /></div><div class="linha"><button class="secundario" aria-pressed=${!!i.favorita} onClick=${() => liga("favorita", "Peça nas favoritas", "Peça fora das favoritas")}><${Ic} n="coracao" t=${20} cheio=${!!i.favorita} /> Favorita</button>${i.status !== "desejo" && html`<button class="secundario" aria-pressed=${!!i.emLavagem} onClick=${() => liga("emLavagem", "Em lavagem: fica fora das sugestões", "Peça de volta às sugestões")}>Em lavagem</button>`}<button class="secundario" onClick=${() => troca.current.click()}>${i.foto ? "Trocar foto" : "Pôr foto"}</button></div>
      <input ref=${troca} type="file" accept="image/*" hidden onChange=${e => { const f = e.target.files[0]; e.target.value = ""; f && novaFoto(f); }} />
      <div class="numeros"><div><b>${u.n}</b>${u.n === 1 ? "uso" : "usos"}</div><div><b>${comb.length > 400 ? "400+" : comb.length}</b>looks possíveis</div></div></div>
    <div class="atributos">${atr.map(([r, v, cor]) => html`<${CartaoAtributo} key=${r} rotulo=${r} valor=${v} cor=${cor} sugerido=${sug.includes(r)} editar=${editar} />`)}<button class="secundario" onClick=${editar}>Editar todos os dados</button></div></div>
    ${comb.length > 0 && html`<h3>Combina assim</h3><div class="trilho">${comb.slice(0, 8).map(c => html`<button class="cartao-look" onClick=${() => abrirLook({ itens: c.pecas.map(p => p.id) })}><${Prancheta} pecas=${c.pecas} /><span>${c.pecas.filter(p => p.id !== id).map(p => p.nome).join(" + ")}</span></button>`)}</div>`}
    ${looks.length > 0 && html`<h3>Looks salvos com ela</h3><div class="trilho">${looks.map(l => html`<button class="cartao-look" onClick=${() => abrirLook(l)}><${Prancheta} look=${l} /><span>${l.nome}</span></button>`)}</div>`}
    <footer class="espalha">${certeza ? html`<span>Apagar de vez?</span><button class="secundario" onClick=${() => setCerteza(false)}>Não</button><button class="perigo" onClick=${() => { apagar("itens", id); if (i.foto) apagarFoto(i.foto); avisar("Peça apagada"); fechar(); }}>Apagar</button>` : html`<button class="secundario" onClick=${() => setCerteza(true)}>Apagar</button>
      <button class="secundario" onClick=${() => { salvar("itens", { ...i, status: i.status === "arquivado" ? "ativo" : "arquivado" }); avisar(i.status === "arquivado" ? "Peça de volta ao armário" : "Peça arquivada"); }}>${i.status === "arquivado" ? "Desarquivar" : "Arquivar"}</button>
      ${i.status === "desejo" ? html`<button class="primario" onClick=${() => { salvar("itens", { ...i, status: "ativo", dataCompra: isoDia() }); avisar("Agora ela está no armário"); fechar(); }}>Já comprei</button>` : html`<button class="secundario" onClick=${() => abrirLook({ itens: [id] })}>Criar look</button><button class="primario" onClick=${vestir}>Usar hoje</button>`}`}</footer><//>`;
}

const ABAS = ["Peças", "Looks", "Coleções"];
export function TelaArmario({ aba = "Peças", ...r }) {
  const [a, setA] = useState(aba), [col, setCol] = useState(""), looks = lista("looks"), cols = [...new Set(looks.flatMap(l => l.colecoes || []))];
  return html`<section class="tela"><div class="titulo"><h1>Armário</h1><p>${plural(ativos().length, "peça", "peças")}, ${plural(looks.length, "look", "looks")}</p></div><${Abas} rotulo="Armário" opcoes=${ABAS} valor=${a} mudar=${x => { setCol(""); setA(x); }} />
    ${a === "Peças" ? html`<${Pecas} ...${r} />` : a === "Looks" ? html`<${ListaLooks} key=${col} inicial=${col} abrirLook=${r.abrirLook} />`
      : cols.length ? html`<div class="mosaicos">${cols.map(c => { const ls = looks.filter(l => l.colecoes?.includes(c)), ps = [...new Set(ls.flatMap(l => l.itens))].map(i => um("itens", i)).filter(Boolean); return html`<${Mosaico} key=${c} nome=${c} pecas=${ps} legenda=${plural(ls.length, "look", "looks")} onClick=${() => { setCol(c); setA("Looks"); }} />`; })}</div>` : html`<${Vazio} titulo="Nenhuma coleção ainda" texto="Ao salvar um look, ponha numa coleção, como Trabalho ou Viagem." />`}</section>`;
}
function Pecas({ adicionar, abrirPeca }) {
  const [busca, setBusca] = useState(""), [cat, setCat] = useState(""), [cor, setCor] = useState(""), [oc, setOc] = useState(""), [ordem, setOrdem] = useState("novas"), [status, setStatus] = useState("ativo"), [sel, setSel] = useState(null), [lote, setLote] = useState(false), [ex, setEx] = useState(false), [mais, setMais] = useState(false);
  const u = usos(), todas = lista("itens").filter(i => (i.status || "ativo") === status), q = semAcento(busca);
  const vis = todas.filter(i => (!cat || i.categoria === cat) && (!cor || i.cores?.some(c => c.nome === cor)) && (!oc || i.ocasioes?.includes(oc)) && (!q || semAcento([i.nome, i.marca, i.tecido, NOME_TIPO[i.tipo], ...(i.cores || []).map(c => c.nome)].join(" ")).includes(q)));
  const ord = { novas: (a, b) => String(b.criadoEm || "").localeCompare(a.criadoEm || ""), usadas: (a, b) => u(b).n - u(a).n, paradas: (a, b) => u(a).n - u(b).n, nome: (a, b) => a.nome.localeCompare(b.nome) }[ordem]; vis.sort(ord);
  const cores = [...new Set(todas.flatMap(i => (i.cores || []).map(c => c.nome)))], filtros = cat || cor || oc || busca, marcar = id => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  return html`<div class="u-secao"><div class="u-busca"><label class="u-campo"><${Ic} n="busca" t=${20} /><input type="search" id="busca" aria-label="Buscar peça" placeholder="Nome, cor ou marca" value=${busca} onInput=${e => setBusca(e.target.value)} /></label><button type="button" class="u-red" aria-label="Filtros" aria-expanded=${mais} onClick=${() => setMais(!mais)}><${Ic} n="menu" t=${22} /></button></div>
    ${mais && html`<div class="filtros"><select aria-label="Cor" value=${cor} onChange=${e => setCor(e.target.value)}><option value="">Todas as cores</option>${cores.map(c => html`<option>${c}</option>`)}</select>
      <select aria-label="Ocasião" value=${oc} onChange=${e => setOc(e.target.value)}><option value="">Todas as ocasiões</option>${perfil().ocasioes.map(o => html`<option>${o.nome}</option>`)}</select>
      <select aria-label="Ordem" value=${ordem} onChange=${e => setOrdem(e.target.value)}><option value="novas">Mais novas</option><option value="usadas">Mais usadas</option><option value="paradas">Menos usadas</option><option value="nome">Nome</option></select>
      <select aria-label="Situação" value=${status} onChange=${e => setStatus(e.target.value)}><option value="ativo">No armário</option><option value="arquivado">Arquivadas</option></select></div>`}
    <${Chips} rotulo="Categoria" opcoes=${[["", "Tudo"], ...CATEGORIAS.filter(c => todas.some(i => i.categoria === c[0]))]} valor=${cat} mudar=${setCat} />
    ${!vis.length && html`<${Vazio} titulo=${filtros ? "Nada com esse filtro" : status === "arquivado" ? "Nenhuma peça arquivada" : "Armário vazio"} texto=${filtros ? "Tire algum filtro para ver mais peças." : status === "arquivado" ? "Arquive o que você não usa mais para tirar das sugestões sem perder o histórico." : "Comece pelas dez peças que você mais usa."}>${!filtros && status === "ativo" && html`<button class="primario" onClick=${adicionar}>Adicionar peça</button>`}${filtros && html`<button class="secundario" onClick=${() => { setBusca(""); setCat(""); setCor(""); setOc(""); }}>Limpar filtros</button>`}<//>`}
    <div class="u-entre"><p class="apoio">${filtros ? vis.length + " de " + plural(todas.length, "peça", "peças") : plural(todas.length, "peça", "peças")}</p>${todas.length > 0 && html`<button class="texto" onClick=${() => { setSel(sel ? null : []); setEx(false); }}>${sel ? "Cancelar seleção" : "Selecionar"}</button>`}</div>
    ${CATEGORIAS.map(([c, nome]) => { const g = vis.filter(i => i.categoria === c); return g.length > 0 && html`<section class="u-secao" key=${c}><h2 class="t-secao">${nome} <span class="conta-cat">${g.length}</span></h2><div class="u-grade">${g.map(i => { const k = sel ? sel.indexOf(i.id) : -1; return html`<div key=${i.id} class="com-nome"><${PecaTile} i=${i} estado=${k >= 0 ? "selecionada" : i.emLavagem ? "lavagem" : i.favorita ? "favorita" : "normal"} n=${k + 1} onClick=${() => sel ? marcar(i.id) : abrirPeca(i.id)} /><span aria-hidden="true">${i.nome}</span></div>`; })}</div></section>`; })}
    ${sel?.length > 0 && html`<div class="barra-lote"><strong>${plural(sel.length, "peça", "peças")}</strong>${ex ? html`<span>Apagar todas?</span><button class="secundario" onClick=${() => setEx(false)}>Não</button><button class="perigo" onClick=${() => { for (const id of sel) { const i = um("itens", id); apagar("itens", id); if (i?.foto) apagarFoto(i.foto); } avisar(plural(sel.length, "peça apagada", "peças apagadas")); setEx(false); setSel(null); }}>Apagar</button>` : html`<button class="secundario" onClick=${() => setLote(true)}>Editar juntas</button><button class="secundario" onClick=${() => { sel.forEach(id => salvar("itens", { ...um("itens", id), status: status === "ativo" ? "arquivado" : "ativo" })); setSel(null); }}>${status === "ativo" ? "Arquivar" : "Desarquivar"}</button><button class="secundario" onClick=${() => setEx(true)}>Apagar</button>`}</div>`}
    ${lote && html`<${Lote} ids=${sel} fechar=${() => { setLote(false); setSel(null); }} />`}</div>`;
}
function Lote({ ids, fechar }) {
  const [v, setV] = useState({ ocasioes: [], formalidade: "", origem: "", marca: "" });
  const ok = () => { for (const id of ids) { const i = um("itens", id); salvar("itens", { ...i, ocasioes: [...new Set([...(i.ocasioes || []), ...v.ocasioes])], ...(v.formalidade && { formalidade: +v.formalidade }), ...(v.origem && { origem: v.origem }), ...(v.marca && { marca: v.marca }) }); } avisar(plural(ids.length, "peça atualizada", "peças atualizadas")); fechar(); };
  return html`<${Folha} titulo=${"Editar " + plural(ids.length, "peça", "peças")} fechar=${fechar}><div class="form"><p class="obs">Só o que você preencher muda. As ocasiões são somadas às que já existem.</p>
    <div class="campo"><span>Ocasiões</span><${Chips} varios rotulo="Ocasiões" opcoes=${perfil().ocasioes.map(o => o.nome)} valor=${v.ocasioes} mudar=${x => setV({ ...v, ocasioes: x })} /></div>
    <${Campo} r="Formalidade"><select value=${v.formalidade} onChange=${e => setV({ ...v, formalidade: e.target.value })}><option value="">Não mudar</option>${FORMAL.slice(1).map((f, i) => html`<option value=${i + 1}>${f}</option>`)}</select><//>
    <${Campo} r="Origem"><select value=${v.origem} onChange=${e => setV({ ...v, origem: e.target.value })}>${ORIGENS.map(o => html`<option value=${o[0]}>${o[0] ? o[1] : "Não mudar"}</option>`)}</select><//>
    <${Campo} r="Marca"><input value=${v.marca} onInput=${e => setV({ ...v, marca: e.target.value })} /><//></div><footer><button class="primario" onClick=${ok}>Aplicar</button></footer><//>`;
}
