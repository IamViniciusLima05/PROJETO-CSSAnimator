/* CSSAnimator — editor visual de @keyframes com prévia ao vivo e código pronto para copiar */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const banco = {
  ler(k, padrao) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padrao; } catch { return padrao; } },
  salvar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sem storage */ } }
};

// propriedades editáveis em cada keyframe (valor neutro = sem efeito)
const PROPS = [
  { k: 'tx', nome: 'Mover na horizontal', un: 'px', min: -300, max: 300, passo: 1, neutro: 0 },
  { k: 'ty', nome: 'Mover na vertical', un: 'px', min: -200, max: 200, passo: 1, neutro: 0 },
  { k: 'sc', nome: 'Escala', un: '', min: 0, max: 3, passo: 0.05, neutro: 1 },
  { k: 'scx', nome: 'Esticar na horizontal', un: '', min: 0, max: 3, passo: 0.05, neutro: 1 },
  { k: 'scy', nome: 'Esticar na vertical', un: '', min: 0, max: 3, passo: 0.05, neutro: 1 },
  { k: 'rot', nome: 'Girar', un: 'deg', min: -720, max: 720, passo: 1, neutro: 0 },
  { k: 'rx', nome: 'Girar em 3D (eixo X)', un: 'deg', min: -360, max: 360, passo: 1, neutro: 0 },
  { k: 'ry', nome: 'Girar em 3D (eixo Y)', un: 'deg', min: -360, max: 360, passo: 1, neutro: 0 },
  { k: 'skx', nome: 'Inclinar', un: 'deg', min: -60, max: 60, passo: 1, neutro: 0 },
  { k: 'op', nome: 'Opacidade', un: '', min: 0, max: 1, passo: 0.05, neutro: 1 },
  { k: 'blur', nome: 'Desfoque', un: 'px', min: 0, max: 20, passo: 0.5, neutro: 0 }
];
const NEUTRO = Object.fromEntries(PROPS.map((p) => [p.k, p.neutro]));
const kf = (pct, v = {}, cor = null) => ({ pct, v: { ...v }, cor });

const PRESETS = {
  'Surgir': { dur: 0.6, timing: 'ease-out', iter: '1', dir: 'normal', fill: 'both', kfs: [kf(0, { op: 0, ty: 30 }), kf(100)] },
  'Quicar': { dur: 1, timing: 'ease', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(20), kf(40, { ty: -60, scy: 1.05, scx: 0.95 }), kf(53), kf(70, { ty: -30 }), kf(80, { scy: 0.92, scx: 1.06 }), kf(90, { ty: -8 }), kf(100)] },
  'Pulsar': { dur: 1.2, timing: 'ease-in-out', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(50, { sc: 1.15 }), kf(100)] },
  'Batimento': { dur: 1.3, timing: 'ease-in-out', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(14, { sc: 1.25 }), kf(28), kf(42, { sc: 1.25 }), kf(70)] },
  'Tremer': { dur: 0.6, timing: 'linear', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(20, { tx: -12 }), kf(40, { tx: 12 }), kf(60, { tx: -8 }), kf(80, { tx: 8 }), kf(100)] },
  'Girar': { dur: 1.5, timing: 'linear', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(100, { rot: 360 })] },
  'Virar 3D': { dur: 1.6, timing: 'ease-in-out', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(50, { ry: 180 }), kf(100, { ry: 360 })] },
  'Balançar': { dur: 1.4, timing: 'ease-in-out', iter: 'infinite', dir: 'alternate', fill: 'none', kfs: [kf(0, { rot: -12 }), kf(100, { rot: 12 })] },
  'Gelatina': { dur: 1, timing: 'ease', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(30, { scx: 1.25, scy: 0.75 }), kf(40, { scx: 0.75, scy: 1.25 }), kf(50, { scx: 1.15, scy: 0.85 }), kf(65, { scx: 0.95, scy: 1.05 }), kf(75, { scx: 1.05, scy: 0.95 }), kf(100)] },
  'Deslizar': { dur: 0.8, timing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', iter: '1', dir: 'normal', fill: 'both', kfs: [kf(0, { tx: -250, op: 0 }), kf(100)] },
  'Zoom': { dur: 0.5, timing: 'cubic-bezier(0.34, 1.56, 0.64, 1)', iter: '1', dir: 'normal', fill: 'both', kfs: [kf(0, { sc: 0, op: 0 }), kf(100)] },
  'Flutuar': { dur: 3, timing: 'ease-in-out', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0), kf(50, { ty: -20, rot: 3 }), kf(100)] },
  'Arco-íris': { dur: 3, timing: 'linear', iter: 'infinite', dir: 'normal', fill: 'none', kfs: [kf(0, {}, '#ff4ecd'), kf(33, {}, '#3ee6ff'), kf(66, {}, '#ffd166'), kf(100, {}, '#ff4ecd')] },
  'Desfocar': { dur: 2, timing: 'ease-in-out', iter: 'infinite', dir: 'alternate', fill: 'none', kfs: [kf(0), kf(100, { blur: 8, op: 0.4, sc: 1.1 })] }
};

let estado = banco.ler('ca_estado', null) ?? { nome: 'quicar', forma: 'caixa', preset: 'Quicar', ...structuredClone(PRESETS['Quicar']), delay: 0 };
let sel = 0, tocando = true;
const salvar = () => banco.salvar('ca_estado', estado);

/* ---------- Geração do CSS ---------- */
const arred = (n) => Math.round(n * 1000) / 1000;
function usadas() {
  // só entram no código as propriedades que mudam em algum keyframe
  return PROPS.filter((p) => estado.kfs.some((f) => (f.v[p.k] ?? p.neutro) !== p.neutro)).map((p) => p.k);
}
function declaracoes(f, us) {
  const v = { ...NEUTRO, ...f.v }, d = [];
  const tr = [];
  if (us.includes('tx') || us.includes('ty')) tr.push(`translate(${arred(v.tx)}px, ${arred(v.ty)}px)`);
  if (us.includes('sc')) tr.push(`scale(${arred(v.sc)})`);
  if (us.includes('scx') || us.includes('scy')) tr.push(`scale(${arred(v.scx)}, ${arred(v.scy)})`);
  if (us.includes('rot')) tr.push(`rotate(${arred(v.rot)}deg)`);
  if (us.includes('rx')) tr.push(`rotateX(${arred(v.rx)}deg)`);
  if (us.includes('ry')) tr.push(`rotateY(${arred(v.ry)}deg)`);
  if (us.includes('skx')) tr.push(`skewX(${arred(v.skx)}deg)`);
  if (tr.length) d.push(['transform', (us.includes('rx') || us.includes('ry') ? 'perspective(600px) ' : '') + tr.join(' ')]);
  if (us.includes('op')) d.push(['opacity', arred(v.op)]);
  if (us.includes('blur')) d.push(['filter', `blur(${arred(v.blur)}px)`]);
  if (estado.kfs.some((x) => x.cor)) d.push(['background', f.cor || corBase()]);
  return d;
}
const corBase = () => ({ caixa: '#ff4ecd', circulo: '#3ee6ff', botao: '#3ee6ff', texto: '#ff4ecd' }[estado.forma]);
function nomeValido() { return (estado.nome || 'animacao').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/^[-\d]+/, '') || 'animacao'; }
function shorthand() { return `${nomeValido()} ${estado.dur}s ${estado.timing}${estado.delay ? ` ${estado.delay}s` : ''} ${estado.iter} ${estado.dir} ${estado.fill}`; }
function gerarCSS() {
  const us = usadas(), kfs = [...estado.kfs].sort((a, b) => a.pct - b.pct);
  // keyframes com as mesmas declarações são agrupados (ex.: "0%, 53%, 100%")
  const grupos = [];
  kfs.forEach((f) => {
    const d = declaracoes(f, us), chave = JSON.stringify(d);
    const g = grupos.find((x) => x.chave === chave);
    if (g) g.pcts.push(f.pct); else grupos.push({ chave, pcts: [f.pct], d });
  });
  let css = `@keyframes ${nomeValido()} {\n`;
  grupos.sort((a, b) => a.pcts[0] - b.pcts[0]).forEach((g) => {
    css += `  ${g.pcts.map((p) => `${p}%`).join(', ')} {${g.d.length ? '\n' + g.d.map(([p, v]) => `    ${p}: ${v};`).join('\n') + '\n  ' : ' '}}\n`;
  });
  css += `}\n\n.elemento {\n  animation: ${shorthand()};\n}`;
  if (us.includes('rx') || us.includes('ry')) css += `\n/* dica: para o 3D ficar bonito, use backface-visibility: hidden no elemento */`;
  return css;
}
function destacar(css) {
  return escapar(css).replace(/(\/\*.*?\*\/)/g, '<span class="com">$1</span>').replace(/^(@keyframes [\w-]+|\.elemento)/gm, '<span class="sel">$1</span>')
    .replace(/^(\s+)([a-z-]+)(:)/gm, '$1<span class="prop">$2</span>$3').replace(/(-?\d*\.?\d+)(px|deg|s|%)?(?=[\s,;)])/g, '<span class="num">$1$2</span>');
}

/* ---------- Prévia ---------- */
function aplicar(reiniciar = false) {
  const css = gerarCSS();
  $('#anim-css').textContent = css.replace(/\.elemento/, '#alvo');
  const alvo = $('#alvo');
  alvo.className = `alvo ${estado.forma}`;
  if (reiniciar) { alvo.style.animation = 'none'; void alvo.offsetWidth; alvo.style.animation = ''; }
  alvo.style.animationPlayState = tocando ? 'running' : 'paused';
  $('#codigo').innerHTML = destacar(css);
  salvar();
}
function scrub(pct) {
  // pausa a animação num ponto exato usando atraso negativo
  tocando = false; $('#play').textContent = '▶'; $('#play').setAttribute('aria-label', 'Tocar');
  const alvo = $('#alvo'), t = (pct / 100) * estado.dur;
  alvo.style.animation = `${nomeValido()} ${estado.dur}s ${estado.timing} -${t}s 1 normal both paused`;
  $('#scrub').value = pct; $('#scrub-val').textContent = `${Math.round(pct)}%`;
  agulha(pct);
}
function agulha(pct) { let a = $('#trilho .agulha'); if (!a) { a = document.createElement('div'); a.className = 'agulha'; $('#trilho').append(a); } a.style.left = `${pct}%`; }
let raf;
function acompanhar() {
  // move a agulha da linha do tempo junto com a animação que está tocando
  cancelAnimationFrame(raf);
  const ini = performance.now();
  const passo = (agora) => {
    if (!tocando) return;
    const t = (agora - ini) / 1000 - estado.delay;
    if (t >= 0) {
      const n = estado.iter === 'infinite' ? Infinity : +estado.iter;
      let ciclo = Math.floor(t / estado.dur), p = (t % estado.dur) / estado.dur;
      if (ciclo >= n) { p = 1; ciclo = n - 1; }
      const inverte = estado.dir === 'reverse' || (estado.dir === 'alternate' && ciclo % 2 === 1) || (estado.dir === 'alternate-reverse' && ciclo % 2 === 0);
      const pct = (inverte ? 1 - p : p) * 100;
      $('#scrub').value = pct; $('#scrub-val').textContent = `${Math.round(pct)}%`; agulha(pct);
      if (ciclo >= n - 1 && p >= 1) return;
    }
    raf = requestAnimationFrame(passo);
  };
  raf = requestAnimationFrame(passo);
}
function tocar() { tocando = true; $('#play').textContent = '⏸'; $('#play').setAttribute('aria-label', 'Pausar'); $('#alvo').style.animation = ''; aplicar(true); acompanhar(); }

/* ---------- Linha do tempo ---------- */
function desenharTrilho() {
  $$('#trilho .kf').forEach((e) => e.remove());
  estado.kfs.forEach((f, i) => {
    const b = document.createElement('button');
    b.className = 'kf'; b.style.left = `${f.pct}%`; b.dataset.i = i;
    b.setAttribute('aria-pressed', i === sel); b.setAttribute('aria-label', `Keyframe ${f.pct}%`); b.title = `${f.pct}%`;
    $('#trilho').append(b);
  });
}
let arrasto = null;
$('#trilho').addEventListener('pointerdown', (e) => {
  const r = $('#trilho').getBoundingClientRect(), pct = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  const b = e.target.closest('.kf');
  if (b) { sel = +b.dataset.i; arrasto = { i: sel, moveu: false }; b.setPointerCapture(e.pointerId); b.classList.add('arrastando'); desenharTrilho(); desenharEditor(); scrub(estado.kfs[sel].pct); return; }
  if (estado.kfs.some((f) => f.pct === pct)) { sel = estado.kfs.findIndex((f) => f.pct === pct); }
  else {
    // novo keyframe começa com os valores interpolados do ponto clicado
    estado.kfs.push(kf(pct, interpolar(pct))); sel = estado.kfs.length - 1; estado.preset = null; marcarPreset();
    toast(`Keyframe criado em ${pct}%`);
  }
  desenharTrilho(); desenharEditor(); aplicar(); scrub(pct);
});
$('#trilho').addEventListener('pointermove', (e) => {
  if (!arrasto) return;
  const r = $('#trilho').getBoundingClientRect(), pct = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  if (pct === estado.kfs[arrasto.i].pct || estado.kfs.some((f, j) => j !== arrasto.i && f.pct === pct)) return;
  estado.kfs[arrasto.i].pct = pct; arrasto.moveu = true;
  $(`#trilho .kf[data-i="${arrasto.i}"]`).style.left = `${pct}%`;
  $('#kf-titulo').textContent = `Keyframe ${pct}%`; $('#kf-pos').value = pct; $('#kf-pos-val').textContent = `${pct}%`;
  aplicar(); scrub(pct);
});
addEventListener('pointerup', () => { if (arrasto) { if (arrasto.moveu) { estado.preset = null; marcarPreset(); } arrasto = null; desenharTrilho(); } });
function interpolar(pct) {
  const kfs = [...estado.kfs].sort((a, b) => a.pct - b.pct);
  const antes = [...kfs].reverse().find((f) => f.pct <= pct) || kfs[0], depois = kfs.find((f) => f.pct >= pct) || kfs.at(-1);
  if (!antes || !depois) return {};
  const t = depois.pct === antes.pct ? 0 : (pct - antes.pct) / (depois.pct - antes.pct), r = {};
  PROPS.forEach((p) => { const a = antes.v[p.k] ?? p.neutro, b = depois.v[p.k] ?? p.neutro, v = a + (b - a) * t; if (v !== p.neutro) r[p.k] = Math.round(v / p.passo) * p.passo; });
  return r;
}

/* ---------- Editor do keyframe ---------- */
function desenharEditor() {
  const f = estado.kfs[sel]; if (!f) return;
  $('#kf-titulo').textContent = `Keyframe ${f.pct}%`;
  $('#kf-pos').value = f.pct; $('#kf-pos-val').textContent = `${f.pct}%`;
  $('#kf-remover').hidden = estado.kfs.length <= 2;
  $('#props').innerHTML = PROPS.map((p) => {
    const v = f.v[p.k] ?? p.neutro, mudou = v !== p.neutro;
    return `<div class="prop-linha ${mudou ? 'mudou' : ''}" data-k="${p.k}"><span><b>${p.nome}</b><i data-reset="${p.k}" title="Voltar ao normal">↺ ${p.neutro}${p.un}</i></span>
      <input type="range" min="${p.min}" max="${p.max}" step="${p.passo}" value="${v}" aria-label="${p.nome}"><input type="number" min="${p.min}" max="${p.max}" step="${p.passo}" value="${v}" aria-label="${p.nome} (${p.un || 'valor'})"></div>`;
  }).join('') + `<div class="prop-linha ${f.cor ? 'mudou' : ''}"><span><b>Cor de fundo</b><i data-reset="cor">↺ padrão</i></span><input type="color" id="kf-cor" value="${f.cor || corBase()}" aria-label="Cor de fundo neste keyframe"></div>`;
}
$('#props').addEventListener('input', (e) => {
  const f = estado.kfs[sel];
  if (e.target.id === 'kf-cor') { f.cor = e.target.value; e.target.closest('.prop-linha').classList.add('mudou'); }
  else {
    const linha = e.target.closest('[data-k]'); if (!linha) return;
    const p = PROPS.find((x) => x.k === linha.dataset.k);
    let v = parseFloat(e.target.value); if (Number.isNaN(v)) return;
    v = Math.min(p.max, Math.max(p.min, v));
    if (v === p.neutro) delete f.v[p.k]; else f.v[p.k] = v;
    linha.querySelectorAll('input').forEach((i) => { if (i !== e.target) i.value = v; });
    linha.classList.toggle('mudou', v !== p.neutro);
  }
  estado.preset = null; marcarPreset(); aplicar(); scrub(f.pct);
});
$('#props').addEventListener('click', (e) => {
  const r = e.target.closest('[data-reset]'); if (!r) return;
  const f = estado.kfs[sel];
  if (r.dataset.reset === 'cor') f.cor = null; else delete f.v[r.dataset.reset];
  desenharEditor(); aplicar(); scrub(f.pct);
});
$('#kf-pos').addEventListener('input', (e) => {
  const v = +e.target.value, f = estado.kfs[sel];
  if (estado.kfs.some((x) => x !== f && x.pct === v)) return;
  f.pct = v; $('#kf-pos-val').textContent = `${v}%`; $('#kf-titulo').textContent = `Keyframe ${v}%`;
  desenharTrilho(); aplicar(); scrub(v);
});
$('#kf-remover').addEventListener('click', () => {
  if (estado.kfs.length <= 2) return;
  estado.kfs.splice(sel, 1); sel = Math.max(0, sel - 1); estado.preset = null; marcarPreset();
  desenharTrilho(); desenharEditor(); aplicar(); scrub(estado.kfs[sel].pct);
});
$('#kf-zerar').addEventListener('click', () => { const f = estado.kfs[sel]; f.v = {}; f.cor = null; desenharEditor(); aplicar(); scrub(f.pct); });

/* ---------- Tempo e opções ---------- */
function desenharTempo() {
  $('#dur').value = estado.dur; $('#dur-val').textContent = `${estado.dur}s`;
  $('#delay').value = estado.delay; $('#delay-val').textContent = `${estado.delay}s`;
  $('#timing').value = estado.timing; $('#iter').value = estado.iter; $('#dir').value = estado.dir; $('#fill').value = estado.fill;
  $('#nome').value = estado.nome;
  $$('[data-forma]').forEach((b) => b.setAttribute('aria-checked', b.dataset.forma === estado.forma));
}
['dur', 'delay'].forEach((id) => $('#' + id).addEventListener('input', (e) => { estado[id] = +e.target.value; $(`#${id}-val`).textContent = `${estado[id]}s`; tocar(); }));
['timing', 'iter', 'dir', 'fill'].forEach((id) => $('#' + id).addEventListener('change', (e) => { estado[id] = e.target.value; tocar(); }));
$('#nome').addEventListener('input', (e) => { estado.nome = e.target.value; aplicar(); });
$$('[data-forma]').forEach((b) => b.addEventListener('click', () => { estado.forma = b.dataset.forma; desenharTempo(); desenharEditor(); aplicar(); }));
$('#play').addEventListener('click', () => { if (tocando) { tocando = false; $('#alvo').style.animationPlayState = 'paused'; $('#play').textContent = '▶'; $('#play').setAttribute('aria-label', 'Tocar'); } else tocar(); });
$('#reiniciar').addEventListener('click', tocar);
$('#scrub').addEventListener('input', (e) => scrub(+e.target.value));

/* ---------- Presets ---------- */
$('#presets').innerHTML = Object.keys(PRESETS).map((n) => `<button data-preset="${n}" aria-pressed="false">${n}</button>`).join('');
function marcarPreset() { $$('[data-preset]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.preset === estado.preset)); }
$('#presets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-preset]'); if (!b) return;
  const p = structuredClone(PRESETS[b.dataset.preset]);
  Object.assign(estado, p, { preset: b.dataset.preset, delay: 0, nome: b.dataset.preset.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\W+/g, '-') });
  sel = 0; desenharTempo(); desenharTrilho(); desenharEditor(); marcarPreset(); tocar();
});

$('#copiar').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(gerarCSS()); toast('Código copiado!'); }
  catch { const r = document.createRange(); r.selectNodeContents($('#codigo')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Selecionei o código — use Ctrl+C'); }
});

let timerToast;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, 1800); }

desenharTempo(); desenharTrilho(); desenharEditor(); marcarPreset(); tocar();
