// Agenda do que vestir e malas de viagem.
import { html, useState, Icone, Folha, Chips, Campo, Vazio, isoDia, deIso, diaBonito, somaDias, novoId, plural, useRascunho, CATEGORIAS } from "./base.js";
import { lista, um, ativos, salvar, apagar, avisar, perfil } from "./dados.js";
import { Prancheta, Mini, pecasDe, Foto } from "./pecas.js";
import { sortear, grupo, calorIdeal } from "./regras.js";

const deEntrada = en => { const l = en.lookId && um("looks", en.lookId); return l && l.itens.every(i => en.itens.includes(i)) ? l : { itens: en.itens }; };
export function TelaAgenda({ abrirLook }) {
  const hoje = isoDia(), [mes, setMes] = useState(hoje.slice(0, 7)), [dia, setDia] = useState(hoje), [escolhe, setEscolhe] = useState(false);
  const p = deIso(mes + "-01"), ini = somaDias(mes + "-01", -p.getDay()), semanas = Math.ceil((p.getDay() + new Date(p.getFullYear(), p.getMonth() + 1, 0).getDate()) / 7), dias = Array.from({ length: semanas * 7 }, (_, i) => somaDias(ini, i));
  const vai = n => { const d = new Date(p.getFullYear(), p.getMonth() + n, 1); setMes(isoDia(d).slice(0, 7)); }, d = um("dias", dia) || { id: dia, entradas: [] }, grava = entradas => entradas.length || d.evento ? salvar("dias", { ...d, entradas }) : apagar("dias", dia);
  const [ev, setEv] = useState(null);
  return html`<section class="tela agenda"><div class="titulo"><h1>${p.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h1><div class="linha"><button class="redondo" aria-label="Mês anterior" onClick=${() => vai(-1)}><${Icone} n="esq" /></button><button class="secundario" onClick=${() => { setMes(hoje.slice(0, 7)); setDia(hoje); }}>Hoje</button><button class="redondo" aria-label="Próximo mês" onClick=${() => vai(1)}><${Icone} n="dir" /></button></div></div>
    <div class="agenda-in"><div class="mes"><div class="sem" aria-hidden="true">${["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map(s => html`<span>${s}</span>`)}</div><div class="dias">${dias.map(x => { const o = um("dias", x), en = o?.entradas?.[0]; return html`<button key=${x} class=${(x.startsWith(mes) ? "" : "fora ") + (x === hoje ? "hoje" : "")} aria-pressed=${x === dia} aria-label=${diaBonito(x) + (en ? ", com look" : "")} onClick=${() => { setDia(x); setEv(null); }}><b>${+x.slice(8)}</b>${en && html`<${Prancheta} look=${deEntrada(en)} />`}${o?.evento && html`<small>${o.evento}</small>`}${en?.usado && html`<i><${Icone} n="ok" t=${14} /></i>`}</button>`; })}</div></div>
      <aside><h2>${diaBonito(dia)}</h2>
        <${Campo} r="Compromisso"><input value=${ev ?? d.evento ?? ""} placeholder="Ex.: visita a cliente às 10h" onInput=${e => setEv(e.target.value)} onBlur=${() => { if (ev != null && ev !== (d.evento || "")) { ev || d.entradas.length ? salvar("dias", { ...d, evento: ev }) : apagar("dias", dia); } setEv(null); }} /><//>
        ${d.entradas.map((en, n) => html`<article class="entrada"><button class="cartao-look" onClick=${() => abrirLook(deEntrada(en))}><${Prancheta} look=${deEntrada(en)} /></button><div><strong>${(en.lookId && um("looks", en.lookId)?.nome) || pecasDe(en).map(i => i.nome).join(" + ") || "Peças apagadas"}</strong>${en.ocasiao && html`<small>${en.ocasiao}</small>`}
          <label class="marca"><input type="checkbox" checked=${en.usado} onChange=${e => grava(d.entradas.map((x, k) => k === n ? { ...x, usado: e.target.checked } : x))} /> Usei este look</label><button class="texto" onClick=${() => grava(d.entradas.filter((_, k) => k !== n))}>Tirar do dia</button></div></article>`)}
        ${!d.entradas.length && html`<p class="obs">Nada planejado para este dia.</p>`}
        <button class="primario" onClick=${() => setEscolhe(true)}>${d.entradas.length ? "Pôr outro look" : "Escolher look"}</button></aside></div>
    ${escolhe && html`<${EscolheLook} titulo=${"Look para " + diaBonito(dia, { day: "numeric", month: "long" })} fechar=${() => setEscolhe(false)} escolher=${(l, oc) => { grava([...d.entradas, { lookId: l.id || null, itens: l.itens, ocasiao: oc || l.ocasioes?.[0] || "", usado: false }]); setEscolhe(false); }} />`}</section>`;
}
function EscolheLook({ titulo, fechar, escolher }) {
  const ocs = perfil().ocasioes, [oc, setOc] = useState(ocs[0]?.nome), [n, setN] = useState(0), o = ocs.find(x => x.nome === oc) || { nome: "", formalidade: 3 };
  const [cache] = useState({}), k = oc + n, ideias = cache[k] ||= Array.from({ length: 4 }, () => Object.values(sortear({ alvo: o.formalidade, temp: 24, chuva: false, ocasiao: o.nome })).filter(Boolean)).filter(l => l.length > 1), salvos = lista("looks");
  return html`<${Folha} titulo=${titulo} fechar=${fechar} larga>${salvos.length > 0 && html`<h3>Seus looks</h3><div class="grade-looks">${salvos.map(l => html`<button class="cartao-look" onClick=${() => escolher(l)}><${Prancheta} look=${l} /><strong>${l.nome}</strong></button>`)}</div>`}
    <h3>Ideias novas</h3><${Chips} rotulo="Ocasião" opcoes=${ocs.map(x => x.nome)} valor=${oc} mudar=${setOc} /><div class="grade-looks">${ideias.map(it => html`<button class="cartao-look" onClick=${() => escolher({ itens: it }, oc)}><${Prancheta} look=${{ itens: it }} /></button>`)}</div><button class="secundario" onClick=${() => setN(n + 1)}><${Icone} n="sorteio" t=${20} /> Outras ideias</button><//>`;
}

const ESSENCIAIS = ["Roupa íntima", "Meias", "Pijama", "Nécessaire", "Carregador", "Documentos"];
export function TelaMalas() {
  const [aberta, setAberta] = useState(null), vs = lista("viagens").sort((a, b) => String(a.inicio).localeCompare(b.inicio));
  return html`<section class="tela"><div class="titulo"><h1>Malas</h1><p>${plural(vs.length, "viagem", "viagens")}</p><button class="primario" onClick=${() => setAberta("nova")}><${Icone} n="add" t=${20} /> Nova viagem</button></div>
    ${vs.length ? html`<div class="viagens">${vs.map(v => { const tot = v.itens.length + v.extras.length, ok = (v.feitos || []).length; return html`<button key=${v.id} onClick=${() => setAberta(v.id)}><strong>${v.destino}</strong><span>${diaBonito(v.inicio, { day: "numeric", month: "short" })} a ${diaBonito(v.fim, { day: "numeric", month: "short" })}</span><div class="fotos">${v.itens.slice(0, 6).map(id => um("itens", id)).filter(Boolean).map(i => html`<${Foto} i=${i} />`)}</div><span class="barra"><i style=${{ width: (tot ? ok / tot * 100 : 0) + "%" }}></i></span><small>${ok} de ${tot} na mala</small></button>`; })}</div>`
      : html`<${Vazio} titulo="Nenhuma mala por enquanto" texto="Diga destino, dias e temperatura. A mala sai com poucas peças que combinam entre si."><button class="primario" onClick=${() => setAberta("nova")}>Planejar viagem</button><//>`}
    ${aberta === "nova" ? html`<${NovaMala} fechar=${id => setAberta(id || null)} />` : aberta && um("viagens", aberta) && html`<${Mala} id=${aberta} fechar=${() => setAberta(null)} />`}</section>`;
}
function montarMala(v) {
  const n = Math.max(1, Math.round((deIso(v.fim) - deIso(v.inicio)) / 864e5) + 1), ocs = perfil().ocasioes.filter(o => v.ocasioes.includes(o.nome)), base = new Set(), max = { cima: Math.min(n, 7), baixo: Math.ceil(n / 3) + 1, calcado: n > 3 ? 2 : 1, camada: v.temp < 24 || v.chuva ? 1 : 0, acessorio: 2 }, conta = {};
  for (let k = 0; k < n * 4; k++) { const o = ocs[k % (ocs.length || 1)] || { nome: "", formalidade: 2 }; for (const [c, id] of Object.entries(sortear({ alvo: o.formalidade, temp: v.temp, chuva: v.chuva, ocasiao: o.nome }))) if (id && !base.has(id) && (conta[c] || 0) < max[c]) { base.add(id); conta[c] = (conta[c] || 0) + 1; } }
  // O sorteio repete as campeãs; completa com as peças mais próximas do clima e da formalidade.
  const alvo = ocs.length ? ocs.reduce((a, o) => a + o.formalidade, 0) / ocs.length : 2, dist = i => Math.abs((i.formalidade || 3) - alvo) + Math.abs((i.calor || 2) - calorIdeal(v.temp));
  for (const c of ["cima", "baixo"]) for (const i of grupo(c).sort((a, b) => dist(a) - dist(b))) if ((conta[c] || 0) < max[c] && !base.has(i.id)) { base.add(i.id); conta[c] = (conta[c] || 0) + 1; }
  return [...base];
}
function NovaMala({ fechar }) {
  const [v, set, limpar] = useRascunho("viagem", { destino: "", inicio: isoDia(), fim: somaDias(isoDia(), 2), temp: 25, chuva: false, ocasioes: [] });
  const criar = e => { e.preventDefault(); const fim = v.fim < v.inicio ? v.inicio : v.fim, o = { ...v, fim, id: novoId("viagem"), destino: v.destino.trim() || "Viagem", extras: ESSENCIAIS, feitos: [] }; o.itens = montarMala(o); salvar("viagens", o); limpar(); fechar(o.id); };
  return html`<${Folha} titulo="Nova viagem" fechar=${() => fechar()}><form class="form" onSubmit=${criar}><${Campo} r="Destino"><input value=${v.destino} onInput=${e => set({ ...v, destino: e.target.value })} placeholder="Ex.: Curitiba" /><//>
    <div class="duas"><${Campo} r="Ida"><input type="date" value=${v.inicio} onInput=${e => e.target.value && set({ ...v, inicio: e.target.value })} /><//><${Campo} r="Volta"><input type="date" value=${v.fim} onInput=${e => e.target.value && set({ ...v, fim: e.target.value })} /><//></div>
    <${Campo} r=${"Temperatura esperada: " + v.temp + " °C"}><input type="range" min="5" max="38" value=${v.temp} onInput=${e => set({ ...v, temp: +e.target.value })} /><//><label class="marca"><input type="checkbox" checked=${v.chuva} onChange=${e => set({ ...v, chuva: e.target.checked })} /> Pode chover</label>
    <div class="campo"><span>O que vai fazer lá</span><${Chips} varios rotulo="Ocasiões" opcoes=${perfil().ocasioes.map(o => o.nome)} valor=${v.ocasioes} mudar=${x => set({ ...v, ocasioes: x })} /></div><footer><button class="primario">Montar mala</button></footer></form><//>`;
}
function Mala({ id, fechar }) {
  const v = um("viagens", id), [mais, setMais] = useState(false), [novo, setNovo] = useState(""), [ex, setEx] = useState(false), s = o => salvar("viagens", { ...v, ...o }), f = v.feitos || [], marca = k => s({ feitos: f.includes(k) ? f.filter(x => x !== k) : [...f, k] }), its = v.itens.map(i => um("itens", i)).filter(Boolean);
  if (mais) return html`<${Folha} titulo="Pôr na mala" fechar=${() => setMais(false)} larga>${CATEGORIAS.map(([c, n]) => { const g = ativos().filter(i => i.categoria === c); return g.length > 0 && html`<h3>${n}</h3><div class="gaveta solta">${g.map(i => html`<${Mini} i=${i} marcado=${v.itens.includes(i.id)} onClick=${() => s({ itens: v.itens.includes(i.id) ? v.itens.filter(x => x !== i.id) : [...v.itens, i.id], feitos: f.filter(x => x !== i.id) })} />`)}</div>`; })}<footer><button class="primario" onClick=${() => setMais(false)}>Pronto</button></footer><//>`;
  return html`<${Folha} titulo=${v.destino} fechar=${fechar} larga><p>${diaBonito(v.inicio, { day: "numeric", month: "long" })} a ${diaBonito(v.fim, { day: "numeric", month: "long" })}, ${v.temp} °C${v.chuva ? " com chance de chuva" : ""}. ${f.length} de ${v.itens.length + v.extras.length} na mala.</p>
    ${CATEGORIAS.map(([c, n]) => { const g = its.filter(i => i.categoria === c); return g.length > 0 && html`<h3>${n}</h3><ul class="checar">${g.map(i => html`<li><label><input type="checkbox" checked=${f.includes(i.id)} onChange=${() => marca(i.id)} /><span class="tecido"><${Foto} i=${i} /></span>${i.nome}</label></li>`)}</ul>`; })}
    <h3>Não esquecer</h3><ul class="checar">${v.extras.map(x => html`<li><label><input type="checkbox" checked=${f.includes(x)} onChange=${() => marca(x)} />${x}</label><button class="redondo" aria-label=${"Tirar " + x} onClick=${() => s({ extras: v.extras.filter(y => y !== x), feitos: f.filter(y => y !== x) })}><${Icone} n="x" t=${18} /></button></li>`)}</ul>
    <form class="linha" onSubmit=${e => { e.preventDefault(); const n = novo.trim(); if (n && !v.extras.includes(n)) s({ extras: [...v.extras, n] }); setNovo(""); }}><input aria-label="Outro item" placeholder="Outro item" value=${novo} onInput=${e => setNovo(e.target.value)} /><button class="secundario">Incluir</button></form>
    <footer class="espalha">${ex ? html`<span>Apagar esta mala?</span><button class="secundario" onClick=${() => setEx(false)}>Não</button><button class="perigo" onClick=${() => { apagar("viagens", id); fechar(); }}>Apagar</button>` : html`<button class="secundario" onClick=${() => setEx(true)}>Apagar</button><button class="secundario" onClick=${() => s({ itens: montarMala(v), feitos: f.filter(x => v.extras.includes(x)) })}>Refazer sugestão</button><button class="primario" onClick=${() => setMais(true)}>Escolher peças</button>`}</footer><//>`;
}
