// Vestir: o sorteio em trilhos. Travar uma peça e sortear o resto, com clima e ocasião.
import { html, useState, useEffect, useRef, Icone, Chips, cap, isoDia, dec } from "./base.js";
import { E, perfil, um, salvar, avisar, ativos } from "./dados.js";
import { grupo, sortear, avaliar, semBaixo } from "./regras.js";
import { Foto, Prancheta } from "./pecas.js";
import { usos } from "./dados.js";
import { sugerir, erroIA, buscaWeb, previsao } from "./ia.js";

const TRILHOS = [["camada", "Camada", true], ["cima", "Parte de cima"], ["baixo", "Parte de baixo"], ["calcado", "Calçado"], ["acessorio", "Acessório", true]];
export const estado = { sel: null, travas: {}, oc: null, temp: 25, chuva: false, sugestoes: null, prev: null };

function Trilho({ c, nome, opcional, sel, escolher, trava, travar, apagado }) {
  const r = useRef(), t = useRef(), dedo = useRef(false), itens = [...(opcional ? [null] : []), ...grupo(c)], k = Math.max(0, itens.findIndex(i => (i?.id || null) === (sel || null)));
  const ir = (n, suave = true) => { const e = r.current?.children[n]; if (e) r.current.scrollTo({ left: e.offsetLeft - (r.current.clientWidth - e.clientWidth) / 2, behavior: suave && !matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto" }); };
  useEffect(() => { ir(k); }, [k, itens.length]);
  useEffect(() => { const o = new ResizeObserver(() => ir(k, false)); o.observe(r.current); return () => o.disconnect(); }, [k]);
  const rolou = () => { clearTimeout(t.current); if (dedo.current) return; t.current = setTimeout(() => { const e = r.current; if (!e) return; const m = e.scrollLeft + e.clientWidth / 2; let b = 0, bd = 1e9; [...e.children].forEach((f, i) => { const d = Math.abs(f.offsetLeft + f.clientWidth / 2 - m); if (d < bd) { bd = d; b = i; } }); if (b !== k && itens[b] !== undefined) escolher(itens[b]?.id || null); }, 140); };
  const passo = d => escolher(itens[cap(k + d, 0, itens.length - 1)]?.id || null);
  return html`<div class=${"trilho-v t-" + c + (apagado ? " apagado" : "")}>
    <button class="trava" aria-pressed=${!!trava} aria-label=${(trava ? "Soltar " : "Travar ") + nome.toLowerCase()} onClick=${travar}><${Icone} n=${trava ? "trava" : "solta"} /></button>
    <button class="seta" aria-label=${nome + " anterior"} disabled=${k === 0} onClick=${() => passo(-1)}><${Icone} n="esq" /></button>
    <div class="rolo" ref=${r} onScroll=${rolou} onTouchStart=${() => { dedo.current = true; clearTimeout(t.current); }} onTouchEnd=${() => { dedo.current = false; rolou(); }} onTouchCancel=${() => { dedo.current = false; rolou(); }} tabindex="0" role="listbox" aria-label=${nome} onKeyDown=${e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); passo(e.key === "ArrowRight" ? 1 : -1); } }}>
      ${itens.length ? itens.map((i, n) => html`<div key=${i?.id || "nada"} role="option" aria-selected=${n === k} aria-label=${i?.nome || "Sem " + nome.toLowerCase()} onClick=${() => escolher(i?.id || null)}>${i ? html`<${Foto} i=${i} />` : html`<span class="nada">Sem ${nome.toLowerCase()}</span>`}</div>`) : html`<div><span class="nada">Nenhuma peça em ${nome.toLowerCase()}</span></div>`}</div>
    <button class="seta" aria-label=${"Próxima opção de " + nome.toLowerCase()} disabled=${k >= itens.length - 1} onClick=${() => passo(1)}><${Icone} n="dir" /></button></div>`;
}

export function TelaVestir({ abrirLook, abrirPeca }) {
  const [, f] = useState(0), s = estado, muda = o => { Object.assign(s, o); f(n => n + 1); }, ocs = perfil().ocasioes, oc = ocs.find(o => o.nome === s.oc) || ocs[0] || { nome: "Dia a dia", formalidade: 3 };
  const ctx = { alvo: oc.formalidade, temp: s.temp, chuva: s.chuva, ocasiao: oc.nome }, [pedindo, setPedindo] = useState(null), [clima, setClima] = useState(false);
  const roda = (o = {}) => { Object.assign(s, o); const p = ocs.find(x => x.nome === s.oc) || oc; muda({ sel: sortear({ alvo: p.formalidade, temp: s.temp, chuva: s.chuva, ocasiao: p.nome }, s.sel || {}, s.travas) }); };
  useEffect(() => { if (!s.sel || !Object.values(s.sel).some(id => id && um("itens", id))) roda(); }, [ativos().length]);
  const sel = s.sel || {}, todas = TRILHOS.map(([c]) => sel[c] && um("itens", sel[c])).filter(Boolean), inteira = semBaixo(todas), pecas = inteira ? todas.filter(i => i.categoria !== "baixo") : todas, v = avaliar(pecas, ctx, usos());
  const pedir = async () => { const c = new AbortController(); setPedindo(c); try { const l = await sugerir(ctx, c.signal, Object.keys(s.travas).some(k => s.travas[k]) ? "Use obrigatoriamente estas peças: " + Object.keys(s.travas).filter(k => s.travas[k] && sel[k]).map(k => sel[k]).join(", ") : ""); muda({ sugestoes: l }); if (!l.length) avisar("Não veio nenhum look completo. Cadastre mais peças e tente de novo."); } catch (e) { const m = erroIA(e); m && avisar(m); } setPedindo(null); };
  const verClima = async () => { setClima(true); try { const p = await previsao(perfil().cidade); roda({ prev: p, temp: Math.round((p.min + 2 * p.max) / 3), chuva: p.chuva }); } catch (e) { const m = erroIA(e); avisar(e?.code === "not_granted" && m ? m : "Não consegui a previsão. Ajuste a temperatura à mão."); } setClima(false); };
  const usar = () => { const d = isoDia(), dia = um("dias", d) || { id: d, entradas: [] }; salvar("dias", { ...dia, entradas: [...dia.entradas, { lookId: null, itens: pecas.map(i => i.id), ocasiao: oc.nome, usado: true }] }); avisar("Look de hoje anotado na agenda"); };
  return html`<section class="vestir"><div class="palco"><h1>O que vestir hoje</h1>
      ${!ativos().length ? html`<p class="vaziop">Cadastre suas peças no Armário e elas aparecem aqui.</p>` : TRILHOS.filter(([c]) => grupo(c).length || c === "cima" || c === "baixo").map(([c, nome, op]) => html`<${Trilho} key=${c} c=${c} nome=${nome} opcional=${op} sel=${sel[c]} apagado=${c === "baixo" && inteira} escolher=${id => muda({ sel: { ...s.sel, [c]: id } })} trava=${s.travas[c]} travar=${() => muda({ travas: { ...s.travas, [c]: !s.travas[c] } })} />`)}
      <div class="acoes"><button class="sortear" onClick=${() => roda()}><${Icone} n="sorteio" /> Sortear</button></div></div>
    <div class="painel">
      <div class="campo"><span>Para</span><${Chips} rotulo="Ocasião" opcoes=${ocs.map(o => o.nome)} valor=${oc.nome} mudar=${o => roda({ oc: o })} /></div>
      <div class="clima"><label><span><b>${s.temp} °C</b></span><input id="temp" type="range" min="8" max="38" value=${s.temp} aria-label="Temperatura" onInput=${e => muda({ temp: +e.target.value })} onChange=${() => roda()} /></label>
        <label class="marca"><input type="checkbox" checked=${s.chuva} onChange=${e => roda({ chuva: e.target.checked })} /> Chuva</label>
        ${buscaWeb() && html`<button class="secundario" disabled=${clima} onClick=${verClima}>${clima ? "Consultando…" : "Previsão de hoje"}</button>`}</div>
      ${s.prev && html`<p class="obs">${perfil().cidade}: ${s.prev.min} a ${s.prev.max} °C. ${s.prev.resumo} ${s.prev.fonte && html`<a href=${s.prev.fonte}>Fonte</a>`}</p>`}
      <div class="nota"><b>${dec(v.p)}</b><div><strong>de 5 na combinação</strong><ul>${v.bom.slice(0, 3).map(t => html`<li class="bom">${t}</li>`)}${v.alerta.slice(0, 3).map(t => html`<li class="alerta">${t}</li>`)}</ul></div></div>
      <ul class="nomes">${pecas.map(i => html`<li><button onClick=${() => abrirPeca(i.id)}><i style=${{ background: i.cores?.[0]?.hex }}></i>${i.nome}</button></li>`)}</ul>
      <div class="linha"><button class="primario" disabled=${pecas.length < 2} onClick=${usar}>Vou usar hoje</button><button class="secundario" disabled=${pecas.length < 2} onClick=${() => abrirLook({ itens: pecas.map(i => i.id), ocasioes: [oc.nome] })}>Salvar look</button></div>
      ${E.sample && html`<div class="pedir"><button class="secundario" onClick=${() => pedindo ? pedindo.abort() : pedir()}><${Icone} n=${pedindo ? "para" : "consultoria"} t=${20} /> ${pedindo ? "Montando os looks… parar" : "Pedir 3 looks à consultoria"}</button></div>`}
    </div>
    ${s.sugestoes?.length > 0 && html`<div class="sugestoes"><h2>Sugestões da consultoria</h2><div class="grade-looks">${s.sugestoes.map(l => html`<article><button class="cartao-look" onClick=${() => abrirLook({ ...l, ocasioes: [oc.nome] })}><${Prancheta} look=${l} /></button><h3>${l.nome}</h3><p>${l.mensagem}</p><p class="obs">${l.dica}</p></article>`)}</div></div>`}
  </section>`;
}
