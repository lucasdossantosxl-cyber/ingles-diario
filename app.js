import * as L from './logic.js';
import { LESSONS, STARTER, CHALLENGE } from './lessons.js';
import * as store from './store.js';
import { ART, ICON } from './art.js';

const $ = q => document.querySelector(q), app = $('#app'), sheet = $('#sheet');
const AI = { chatgpt: ['ChatGPT', 'https://chatgpt.com/'], gemini: ['Gemini', 'https://gemini.google.com/app'], claude: ['Claude', 'https://claude.ai/new'] };
const LINK = location.origin + location.pathname;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const now = () => Date.now(), today = () => L.day(now());

let S = await store.load(), extra = false, checked = new Set(), draft = {}, tick, audio, installer;
const DRAFT = 'ingles-rascunho';
try { // o celular pode fechar a aba enquanto você está na IA: o que foi digitado volta
  const d = JSON.parse(localStorage.getItem(DRAFT));
  if (d?.day === today() && d.n === (S.session?.n ?? null) && (S.session || d.draft.cards?.every(c => typeof c.en === 'string'))) draft = d.draft;
} catch {}
const keepDraft = () => { try { localStorage.setItem(DRAFT, JSON.stringify({ day: today(), n: S.session?.n ?? null, draft })); } catch {} };
const PACE = [[10, 'Leve'], [15, 'Firme'], [20, 'Forte'], [30, 'Intenso']];
const LEVELS = [['A2', 'Básico'], ['B1', 'Intermediário']];
const TIMES = [['07:30', 'Manhã'], ['12:30', 'Almoço'], ['20:00', 'Noite'], ['22:00', 'Mais tarde']];
const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
const iPhone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function save(next) {
  S = next;
  store.save(S).then(ok => ok || toast('Não consegui salvar neste navegador. Saia do modo anônimo.'));
}
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2600); }
function copy(text) { // síncrono: precisa terminar antes de o outro app abrir
  const a = document.createElement('textarea');
  a.value = text; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, text.length);
  let ok = false; try { ok = document.execCommand('copy'); } catch {}
  a.remove();
  const bad = () => toast('Não copiou. Toque em “Ver prompt” e copie à mão.');
  if (ok) toast('Prompt copiado. Cole no chat e envie.');
  else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Prompt copiado. Cole no chat e envie.'), bad);
  else bad();
}
function say(text) {
  if (!('speechSynthesis' in window)) return toast('Este navegador não lê em voz alta.');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.rate = .9; speechSynthesis.speak(u);
}
function beep() {
  if (!audio) return;
  [0, .25, .5].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t; o.frequency.value = 520 + i * 130; g.gain.setValueAtTime(.2, at); g.gain.exponentialRampToValueAtTime(.001, at + .22); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .25); });
}
const current = () => S.session?.type === 'desafio' ? { ...CHALLENGE, n: L.lastLesson(S), about: L.lessonAt(LESSONS, L.lastLesson(S)).title } : L.lessonAt(LESSONS, S.session?.n ?? S.next);
const promptNow = () => L.buildPrompt(current(), S.session?.minutes ?? S.minutes, S.phrases.filter(p => (S.session?.ids ?? L.duePhrases(S, today()).map(x => x.id)).includes(p.id)));
const kind = l => ({ aula: 'Aula', conversa: 'Conversa', desafio: 'Desafio' })[l.type];
const label = l => l.type === 'desafio' ? 'Desafio de fala' : `${kind(l)}, lição ${l.n}`;
const chips = (list, on, act, key) => `<div class="opts" role="group">${list.map(([v, n]) => `<button data-do="${act}" data-v="${v}" aria-pressed="${v === on}"><b>${key === 'min' ? v : n}</b><span>${key === 'min' ? n : v}</span></button>`).join('')}</div>`;
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// ---------- pedaços ----------
const icons = () => `<div class="icons"><button class="ico" data-do="progress" aria-label="Minha evolução">${ICON.chart}</button><button class="ico" data-do="phrases" aria-label="Minhas frases: ${S.phrases.length}">${ICON.book}${S.phrases.length ? `<span class="badge">${S.phrases.length}</span>` : ''}</button><button class="ico" data-do="settings" aria-label="Ajustes">${ICON.gear}</button></div>`;
const week = () => `<section class="week"><p><b>${S.toward} de 7 lições</b><span>${S.hold || S.minutes >= L.MAX_CAP ? `${S.minutes} min por dia` : S.minutes >= S.cap ? 'depois, você escolhe' : `depois, ${S.minutes + 5} min`}</span></p><div class="bar" aria-hidden="true">${[...Array(7)].map((_, i) => `<i class="${i < S.toward ? 'on' : ''}"></i>`).join('')}</div></section>`;
const stepList = (l, m, live) => L.steps(l, m).map((s, i) => `<${live ? `button data-do="step" data-i="${i}" aria-pressed="${checked.has(i)}"` : 'div'} class="step"><span class="n">${live && checked.has(i) ? ICON.check : i + 1}</span>${esc(s.t)}<span class="m">${s.m} min</span></${live ? 'button' : 'div'}>`).join('');
const focusCard = f => f ? `<section class="focus"><p><b>Foco: ${esc(f.name)}</b></p><p>${esc(f.tip)}</p><p class="no" lang="en"><span>Evite</span>${esc(f.wrong)}</p><p class="yes" lang="en"><span>Diga</span>${esc(f.right)}</p><button class="ghost" data-do="say" data-t="${esc(f.good)}">${ICON.play}<span lang="en">${esc(f.good)}</span></button></section>` : '';
const phraseCard = (p, action) => `<div class="phrase"><div><b lang="en">${esc(p.en)}</b>${p.pt ? `<span>${esc(p.pt)}</span>` : ''}${p.from ? `<span>${esc(p.from)}</span>` : ''}${p.box ? `<span class="tag">${L.status(p)}</span>` : ''}</div><button class="ico" data-do="say" data-t="${esc(p.en)}" aria-label="Ouvir">${ICON.play}</button>${action || ''}</div>`;

// ---------- telas ----------
const V = {
  start: () => `<div class="screen start"><div class="intro">${ART.conversa}</div><h1>Uma tarefa de inglês por dia</h1>
    <div class="group"><label id="ai">Com qual IA você vai conversar?</label><div class="pick" role="group" aria-labelledby="ai">${Object.entries(AI).map(([k, [n]]) => `<button data-do="ai" data-k="${k}" aria-pressed="${S.ai === k}">${n}<span class="dot"></span></button>`).join('')}</div></div>
    <div class="group"><label>Qual é o seu nível?</label>${chips(LEVELS, draft.level ?? 'A2', 'level', 'min')}<p class="note">Básico: frases simples do dia a dia. Intermediário: você já conta histórias e dá opiniões. Na dúvida, fique no básico.</p></div>
    <div class="group"><label>Quantos minutos por dia?</label>${chips(PACE, draft.min ?? S.minutes, 'pace', 'min')}<p class="note">Escolha o que cabe até em um dia ruim. O tempo sobe 5 minutos a cada 7 lições.</p></div>
    <div class="push"><button class="cta" data-do="begin">Começar</button><button class="plain" data-do="import">Já uso o app: trazer minha cópia</button></div></div>`,

  home: () => { const l = current(), back = Object.keys(S.done).length && !L.doneOn(S, L.addDays(today(), -1)) && !L.doneOn(S, today());
    return `<div class="screen home ${l.type}"><header class="top"><strong>${back ? 'Que bom te ver' : `Lição ${l.n}`}</strong>${icons()}</header>
    <section class="hero"><div class="art">${ART[l.type]}</div><div class="chips"><span class="chip">${kind(l)}</span><span class="chip time">${S.minutes} min</span><span class="chip lvl">${l.level}${l.round > 1 ? `, volta ${l.round}` : ''}</span></div><h1>${esc(l.title)}</h1><p class="en" ${l.en ? 'lang="en"' : ''}>${l.type === 'aula' ? esc(l.en) : `Por voz, no ${AI[S.ai][0]}`}</p></section>
    ${week()}<section class="panel todo"><h2>O que você vai fazer</h2>${stepList(l, S.minutes)}</section>
    <a class="cta" data-do="go" href="${l.type === 'aula' ? l.url : AI[S.ai][1]}" target="_blank" rel="noopener">${l.type === 'aula' ? 'Abrir aula' : 'Copiar e abrir'}${ICON.out}</a>
    <div class="links"><button class="plain" data-do="quick">Só tenho 5 min</button><button class="plain" data-do="later">Estudar mais tarde</button></div></div>`; },

  during: () => { const l = current(), href = l.type === 'aula' ? l.url : AI[S.ai][1];
    return `<div class="screen run ${l.type}"><header class="top"><strong>${label(l)}</strong><button class="ico" data-do="cancel" aria-label="Sair sem concluir">${ICON.close}</button></header><h1>${esc(l.title)}</h1>${l.about ? `<p class="note">Assunto: ${esc(l.about)}</p>` : ''}
    <div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle class="fg" cx="100" cy="100" r="90" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg><div role="timer"><b id="left"></b><span id="lefttext"></span></div></div>
    <section class="panel">${stepList(l, S.session.minutes, true)}${l.type === 'desafio' ? '' : `<div class="pairbtn">${l.type === 'conversa' ? `<button class="ghost" data-do="recopy">${ICON.copy}Copiar</button><button class="ghost" data-do="prompt">Ver prompt</button>` : ''}<a class="ghost" ${l.type === 'aula' ? 'style="grid-column:1/-1"' : 'style="grid-column:1/-1"'} href="${href}" target="_blank" rel="noopener">${l.type === 'aula' ? 'Abrir aula de novo' : `Abrir ${AI[S.ai][0]}`}${ICON.out}</a></div>`}</section>${focusCard(l.focus)}
    <button class="cta" data-do="after">Terminei</button>${l.type === 'desafio' ? '' : '<button class="plain" data-do="pass">Não abriu ou não serve? Pular lição</button>'}</div>`; },

  after: () => { const l = current(), used = S.phrases.filter(p => S.session.ids.includes(p.id)), found = draft.found || [];
    const manual = l.type === 'aula' || draft.manual;
    return `<div class="screen after ${l.type}"><header class="top"><strong>${kind(l)}, lição ${l.n}</strong><button class="ico" data-do="back" aria-label="Voltar ao relógio">${ICON.close}</button></header>
    <h1>${l.type === 'aula' ? 'Qual frase você quer guardar?' : 'O que você leva da conversa?'}</h1>
    ${l.type === 'conversa' ? `<div><label for="paste">Cole o final da conversa <small>O app separa as frases.</small></label><textarea id="paste" placeholder="PT: …&#10;EN: …">${esc(draft.paste || '')}</textarea></div>` : ''}
    <div id="found" class="group">${found.map((p, i) => phraseCard(p, `<button class="ico" data-do="drop" data-i="${i}" aria-label="Não guardar">${ICON.close}</button>`)).join('')}</div>
    <p class="err" id="err" role="alert">${esc(draft.err || '')}</p>
    <div id="manual" class="group" ${found.length ? 'hidden' : ''}>${manual ? `<div><label for="en">Frase em inglês</label><input type="text" id="en" lang="en" autocapitalize="sentences" value="${esc(draft.en || '')}" placeholder="Copie da aula ou escreva"></div><div><label for="pt">Em português <small>opcional</small></label><input type="text" id="pt" value="${esc(draft.pt || '')}"></div>` : `<button class="ghost" data-do="manual">Escrever uma frase</button>`}</div>
    ${used.length ? `<div class="group"><label>Você usou estas frases? <small>Desmarque a que não saiu. Ela volta logo.</small></label>${used.map(p => `<button class="use" data-do="used" data-id="${esc(p.id)}" aria-pressed="${draft.used?.[p.id] !== false}"><span class="n">${ICON.check}</span><span lang="en">${esc(p.en)}</span></button>`).join('')}</div>` : ''}
    <div class="push"><button class="cta" data-do="finish">Feito</button><button class="plain" data-do="skip">Pular frase por hoje</button></div></div>`; },

  done: () => { const n = L.lessonAt(LESSONS, S.next), quick = !L.doneOn(S, today()), day = L.progress(S, today()).today;
    const next = quick ? 'licao' : L.nextExtra(S, today()), [what, mins] = { revisao: ['Revisar suas frases', '5 min'], desafio: ['Desafio de fala', '9 min'], licao: [quick ? 'Fazer a lição de hoje' : 'Fazer a próxima lição', `${S.minutes} min`] }[next];
    if (S.askCap) return `<div class="screen done"><div class="art">${ART.feito}</div><h1>Você chegou a 30 minutos</h1><p>Dá para ficar aqui ou subir aos poucos até 45. As duas opções funcionam.</p><div class="push"><button class="cta" data-do="cap" data-yes="1">Subir para 35</button><button class="ghost" data-do="cap">Ficar em 30</button></div></div>`;
    return `<div class="screen done"><header class="top"><strong>${quick ? 'Revisão feita' : `Lição ${L.lastLesson(S)} feita`}</strong>${icons()}</header><div class="art">${ART.feito}</div><h1>${draft.up ? `Agora são ${S.minutes} minutos` : 'Feito por hoje'}</h1><p>${quick ? 'A lição continua esperando, sem atraso.' : `Você estudou ${hm(day)} hoje. Amanhã: ${esc(n.title)}.`}</p>${week()}
    <div class="more"><p><b>Quer evoluir mais rápido?</b> É opcional.</p><button class="cta" data-do="extra" data-v="${next}"><span>${what}</span><span class="mins">${mins}</span></button></div>
    <div class="two"><a class="ghost" href="https://www.duolingo.com/learn" target="_blank" rel="noopener">Duolingo${ICON.out}</a><button class="ghost" data-do="remind">Lembrete</button></div>
    </div>`; },

  quick: () => { const c = draft.cards[draft.at];
    const name = draft.review ? 'Revisão' : '5 minutos';
    if (!c) return `<div class="screen quick"><header class="top"><strong>${name}</strong><button class="ico" data-do="cancel" aria-label="Sair">${ICON.close}</button></header><h1 style="font-size:36px">Agora crie uma sua</h1><p class="note">Mude uma parte da frase para falar do seu dia. Diga em voz alta antes de escrever.</p>${phraseCard(draft.cards.at(-1))}<div><label for="en">Sua frase em inglês</label><input type="text" id="en" lang="en" value="${esc(draft.en || '')}"></div><div><label for="pt">Em português <small>opcional</small></label><input type="text" id="pt" value="${esc(draft.pt || '')}"></div><div class="push"><button class="cta" data-do="quickdone">Feito</button><button class="plain" data-do="quickdone" data-skip="1">Pular frase por hoje</button></div></div>`;
    return `<div class="screen quick"><header class="top"><strong>${name}, frase ${draft.at + 1} de ${draft.cards.length}</strong><button class="ico" data-do="cancel" aria-label="Sair">${ICON.close}</button></header>
    <section class="flash"><p><b>${c.pt ? 'Diga em inglês, em voz alta' : 'Ouça e repita sem ler'}</b></p>${c.pt ? `<h1>${esc(c.pt)}</h1>` : draft.open ? '' : `<button class="cta" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir a frase</button>`}${draft.open ? `<p class="en" lang="en">${esc(c.en)}</p><button class="ghost" style="background:#fff;color:#15162B" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir e repetir 3 vezes</button>` : ''}</section>
    ${draft.open ? `<div class="two"><button class="ghost" style="min-height:64px;background:var(--card)" data-do="card">Ainda não</button><button class="cta" data-do="card" data-ok="1">Consegui</button></div>` : `<button class="cta" data-do="reveal">Ver a resposta</button>`}</div>`; },
};

function route() {
  if (!S.ai) return 'start';
  if (S.session && L.isStale(S.session, now())) save({ ...S, session: null });
  if (S.session) return S.session.phase;
  if (draft.cards) return 'quick';
  if (S.askCap) return 'done';
  if (!extra && (L.doneOn(S, today()) || S.quick.includes(today()))) return 'done';
  return 'home';
}
let shown;
function render(keepScroll) {
  const r = route(), was = document.activeElement?.dataset, moved = shown && !keepScroll; shown = r;
  app.innerHTML = V[r](); keepDraft();
  if (moved) { const h = app.querySelector('h1') || app.querySelector('.flash'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } // leitor de tela acompanha a troca
  else if (was?.do) [...app.querySelectorAll(`[data-do="${was.do}"]`)].find(e => e.dataset.i === was.i && e.dataset.id === was.id)?.focus({ preventScroll: true });
  document.body.className = r === 'during' ? 'run-' + current().type : r === 'done' ? 'end' : '';
  if (!keepScroll) scrollTo(0, 0);
  clearInterval(tick);
  if (r === 'during') { paint(); tick = setInterval(paint, 1000); }
}
function paint() {
  const c = L.clock(S.session, now());
  $('#left').textContent = c.left ? mmss(c.left) : c.over < 60 ? '00:00' : `+${Math.floor(c.over / 60)}`;
  $('#lefttext').textContent = c.left ? `de ${S.session.minutes} minutos` : c.over < 60 ? 'Pode parar' : 'min além do tempo';
  $('.fg').style.strokeDashoffset = c.ratio * 100;
  if (S.session.type === 'desafio') { const r = L.challengeRound(S.session, now());
    document.querySelectorAll('.step').forEach((e, i) => e.classList.toggle('now', i === r));
    if (draft.round !== undefined && r > draft.round) { beep(); toast(`Agora de novo, em ${4 - r} minutos.`); } draft.round = r; }
  if (!c.left && !S.session.rang) { save({ ...S, session: { ...S.session, rang: true } }); if (c.over < 5) beep(); toast('Tempo completo. Pare quando quiser.'); }
}
const field = id => $('#' + id)?.value.trim() || '';
const keep = () => { draft.en = field('en'); draft.pt = field('pt'); if ($('#paste')) draft.paste = $('#paste').value; };
function finish(phrases) {
  const l = current(), before = S.minutes, used = Object.fromEntries(S.session.ids.map(id => [id, draft.used?.[id] !== false]));
  save(L.finishLesson(S, { n: l.n, now: now(), source: `${kind(l)}: ${l.title}`, phrases, used: l.type === 'conversa' ? used : {} }));
  draft = { up: S.minutes > before }; extra = false; render();
}
function open(html) { sheet.innerHTML = `<div class="sheet">${html}</div>`; if (!sheet.open) sheet.showModal(); }
const head = t => `<header class="top"><h2>${t}</h2><button class="ico" data-do="close" aria-label="Fechar">${ICON.close}</button></header>`;
function file(name, type, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
const dailyUrl = () => L.calendarUrl(L.nextAt(now(), S.time), S.minutes, LINK);
const reminder = () => `<div class="block" id="reminder"><label for="rtime">Quando você quer estudar?</label>${chips(TIMES, S.time, 'when')}<input type="time" id="rtime" aria-label="Outro horário" value="${esc(S.time)}"><div class="two"><a class="ghost" id="gcal" href="${esc(dailyUrl())}" target="_blank" rel="noopener">Google Agenda</a><button class="ghost" data-do="ics">Outra agenda</button></div><p class="note">Antes de salvar, confira se aparece “Todos os dias”. Se não aparecer, mude a repetição ali mesmo.${location.hostname === 'localhost' ? ' Este é um teste no computador: crie o lembrete só depois que o app estiver publicado.' : ''}</p></div>`;

const DO = {
  ai: d => { draft.ai = d.k; document.querySelectorAll('[data-do=ai]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === d.k)); if (sheet.open) { save({ ...S, ai: d.k }); render(); } },
  begin: () => { if (!draft.ai) return toast('Escolha uma IA para começar.'); save({ ...L.setMinutes(L.setLevel(S, LESSONS, draft.level ?? L.lessonAt(LESSONS, S.next).level), draft.min ?? S.minutes), ai: draft.ai }); store.protect(); draft = {}; render(); open(head('Lembrete') + reminder() + '<button class="plain" data-do="close">Agora não</button>'); },
  go: () => { const l = current(), ids = l.type === 'conversa' ? L.duePhrases(S, today()).map(p => p.id) : [];
    if (l.type === 'conversa') copy(promptNow());
    try { audio ??= new AudioContext(); audio.resume(); } catch {}
    save({ ...S, session: { n: l.n, startedAt: now(), minutes: S.minutes, ids, phase: 'during' } });
    checked = new Set(); draft = {}; setTimeout(render, 60); },
  pace: d => { const m = +d.v; if (S.ai) { save(L.setMinutes(S, m)); render(true); DO.settings(); } else { draft.min = m; document.querySelectorAll('[data-do=pace]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); } },
  level: d => { if (S.ai) { const n = L.setLevel(S, LESSONS, d.v); if (n === S) return L.lessonAt(LESSONS, S.next).level === d.v || toast('Você já terminou as lições desse nível.'); save(n); draft = {}; render(true); DO.settings(); } else { draft.level = d.v; document.querySelectorAll('[data-do=level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); } },
  pass: () => { if (!confirm('Pular esta lição? Ela não conta como feita.')) return; save(L.skipLesson(S)); draft = {}; render(); },
  when: d => { save({ ...S, time: d.v }); $('#reminder').outerHTML = reminder(); },
  later: () => { const t = now(), night = L.nextAt(t, '20:00'), opts = [['Daqui a 1 hora', t + 3600e3], ['Daqui a 3 horas', t + 3 * 3600e3], ...(L.day(night) === today() ? [['Hoje à noite, 20:00', night]] : [])];
    open(head('Estudar mais tarde') + `<p class="note">Cria um aviso só para hoje. Seu lembrete diário não muda.</p><div class="block">${opts.map(([n, at]) => `<div class="phrase"><div><b>${n}</b></div><a class="ghost" href="${esc(L.calendarUrl(at, S.minutes, LINK, false))}" target="_blank" rel="noopener">Google</a><button class="ghost" data-do="once" data-at="${at}">Outra</button></div>`).join('')}</div><button class="plain" data-do="remind">Mudar o lembrete diário</button>`); },
  once: d => file('ingles-mais-tarde.ics', 'text/calendar', L.icsFile(now(), +d.at, S.minutes, LINK, false)),
  extra: d => { draft = {};
    if (d.v === 'revisao') draft = { review: true, cards: L.reviewCards(S, today()), at: 0, ratings: {}, startedAt: now() };
    else if (d.v === 'desafio') { try { audio ??= new AudioContext(); audio.resume(); } catch {} checked = new Set(); save({ ...S, session: { type: 'desafio', startedAt: now(), minutes: 9, ids: [], phase: 'during' } }); }
    else extra = true;
    render(); },
  progress: () => { const p = L.progress(S, today()), pct = Math.min(100, p.total / (L.goalHours(S) * 60) * 100);
    open(head('Minha evolução') + `<div class="stats"><div class="wide"><b>${hm(p.total)}</b><span>de estudo no app</span></div><div><b>${p.lessons}</b><span>lições</span></div><div><b>${S.phrases.length}</b><span>frases, ${p.mastered} dominadas</span></div></div>
    <div class="block"><label>Caminho do ${S.from === 'B1' ? 'B1 ao B2' : 'A2 ao B1'}</label><div class="road"><i style="width:${Math.max(2, pct)}%"></i></div><p class="note">${p.total >= L.goalHours(S) * 60 ? 'Você passou das horas médias. Faça um teste de nível para confirmar.' : p.months ? `No ritmo das últimas duas semanas, faltam cerca de ${p.months} ${p.months === 1 ? 'mês' : 'meses'}.` : 'A previsão aparece depois de uma semana de uso.'} É uma estimativa: em média são ${L.goalHours(S)} horas de estudo, contando também o que você faz fora do app.</p></div><p class="note">Últimos 7 dias: ${hm(p.week)}.</p>`); },
  install: async () => { installer.prompt(); await installer.userChoice; installer = null; sheet.close(); },
  step: d => { const i = +d.i; checked.has(i) ? checked.delete(i) : checked.add(i); render(true); },
  recopy: () => copy(promptNow()),
  prompt: () => open(head('Prompt') + `<pre lang="en">${esc(promptNow())}</pre><button class="cta" data-do="recopy">Copiar</button>`),
  after: () => { if (S.session.type === 'desafio') { save(L.finishChallenge(S, now())); draft = {}; return render(); } save({ ...S, session: { ...S.session, phase: 'after' } }); render(); },
  back: () => { keep(); save({ ...S, session: { ...S.session, phase: 'during' } }); render(); },
  cancel: () => { save({ ...S, session: null }); draft = {}; render(); },
  manual: () => { keep(); draft.manual = true; render(true); $('#en').focus(); },
  drop: d => { keep(); draft.found.splice(+d.i, 1); render(true); },
  used: d => { keep(); draft.used = { ...draft.used, [d.id]: draft.used?.[d.id] === false }; render(true); },
  finish: () => { keep(); const list = [...(draft.found || [])];
    if (draft.en) list.push({ en: draft.en, pt: draft.pt });
    if (!list.length) { draft.err = draft.paste ? 'Não encontrei frases nesse texto. Escreva uma aqui embaixo.' : 'Guarde uma frase ou toque em “Pular frase por hoje”.'; if (draft.paste) draft.manual = true; return render(true); }
    finish(list); },
  skip: () => finish([]),
  cap: d => { save(L.answerCap(S, !!d.yes)); render(); },
  quick: () => { draft = { cards: L.quickCards(S, today(), STARTER), at: 0, ratings: {}, startedAt: now() }; render(); },
  reveal: () => { draft.open = true; render(); say(draft.cards[draft.at].en); },
  card: d => { const c = draft.cards[draft.at]; if (c.id) draft.ratings[c.id] = !!d.ok; draft.at++; draft.open = false;
    if (draft.review && draft.at === draft.cards.length) { save(L.finishReview(S, { now: now(), startedAt: draft.startedAt, ratings: draft.ratings })); draft = {}; }
    render(); },
  quickdone: d => { const en = field('en'); if (!en && !d.skip) return toast('Escreva uma frase ou toque em pular.'); save(L.finishQuick(S, { now: now(), startedAt: draft.startedAt, ratings: draft.ratings, phrases: d.skip ? [] : [{ en, pt: field('pt') }] })); draft = {}; extra = false; render(); },
  say: d => say(d.t),
  close: () => sheet.close(),
  remind: () => open(head('Lembrete') + reminder()),
  ics: () => file('ingles-de-hoje.ics', 'text/calendar', L.icsFile(now(), L.nextAt(now(), S.time), S.minutes, LINK)),
  phrases: () => open(head('Minhas frases') + (S.phrases.length ? `<div class="group">${[...S.phrases].reverse().map(p => phraseCard({ ...p, from: p.source }, `<button class="ico" data-do="del" data-id="${esc(p.id)}" aria-label="Apagar">${ICON.close}</button>`)).join('')}</div>` : '<p class="note">Sua primeira frase aparece aqui quando você terminar a lição de hoje.</p>')),
  del: d => { const p = S.phrases.find(x => x.id === d.id); if (!confirm(`Apagar “${p.en}”?`)) return; save({ ...S, phrases: S.phrases.filter(x => x.id !== d.id) }); DO.phrases(); render(true); },
  settings: () => open(head('Ajustes') + reminder() + `<div class="block"><label>IA para conversar</label><div class="pick">${Object.entries(AI).map(([k, [n]]) => `<button data-do="ai" data-k="${k}" aria-pressed="${S.ai === k}">${n}<span class="dot"></span></button>`).join('')}</div></div>
    <div class="block"><label>Nível das lições</label>${chips(LEVELS, L.lessonAt(LESSONS, S.next).level, 'level', 'min')}</div>
    <div class="block"><label>Minutos por dia</label>${chips([...PACE, [45, 'Máximo']], S.minutes, 'pace', 'min')}</div>
    <button class="row" role="switch" aria-checked="${S.hold}" data-do="hold"><span>Ficar em ${S.minutes} minutos</span><span class="switch"></span></button>
    <div class="block"><label>Cópia de segurança <small>Para levar seu progresso a outro aparelho, salve aqui e abra lá.</small></label><div class="two"><button class="ghost" data-do="export">Salvar cópia</button><button class="ghost" data-do="import">Trazer cópia</button></div></div>${installer ? '<button class="cta" data-do="install">Instalar como app</button>' : iPhone ? '<p class="note">No iPhone, continue usando pelo navegador por enquanto. O ícone na tela inicial guarda um progresso separado.</p>' : ''}<p class="note">Versão 0.3.1</p>`),
  hold: () => { save({ ...S, hold: !S.hold }); render(true); $('[role=switch]').setAttribute('aria-checked', S.hold); },
  export: () => file(`ingles-${today()}.json`, 'application/json', JSON.stringify({ ...S, session: null }, null, 1)),
  import: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { try { if (i.files[0].size > 1e7) throw Error('grande demais'); const d = L.readBackup(await i.files[0].text()); if (!confirm(`Juntar a cópia com o que já está aqui? Ela está na lição ${d.next}, com ${d.phrases.length} frases. Nada será apagado.`)) return; save(L.merge(S, d)); draft = {}; sheet.close(); render(); toast('Pronto, tudo junto.'); } catch { toast('Esse arquivo não é uma cópia do app.'); } }; i.click(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) DO[b.dataset.do](b.dataset); else if (e.target === sheet) sheet.close(); });
document.addEventListener('input', e => {
  if (e.target.id === 'paste') { keep(); draft.found = L.parsePhrases(draft.paste); draft.err = '';
    $('#found').innerHTML = draft.found.map((p, i) => phraseCard(p, `<button class="ico" data-do="drop" data-i="${i}" aria-label="Não guardar">${ICON.close}</button>`)).join(''); $('#err').textContent = ''; $('#manual').hidden = draft.found.length > 0; }
  if (['en', 'pt'].includes(e.target.id)) keep();
  if (['en', 'pt', 'paste'].includes(e.target.id)) keepDraft();
  if (e.target.id === 'rtime' && e.target.value) { save({ ...S, time: e.target.value }); $('#gcal').href = dailyUrl(); document.querySelectorAll('[data-do=when]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.time)); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (shown === 'during' && route() === 'during') paint(); else if (route() !== shown) render(); });
addEventListener('storage', e => { if (store.isOurs(e)) try { S = store.read() ?? S; render(); } catch {} }); // outra aba mudou
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (S.ai) store.save(S); // cria a reserva de quem veio da versão 0.1
render();
