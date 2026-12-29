// As telas do app. Cada uma recebe `x`, o estado do momento, e devolve o HTML. As ações ficam em app.js.
import * as L from './logic.js';
import { LESSONS } from './lessons.js';
import { STORIES } from './stories.js';
import { ART, ICON } from './art.js';
import { AI, LEVELS, PACE, aiPick, chips, esc, focusCard, foundCards, hm, icons, kind, label, phraseCard, stepList, title, updateBar, week } from './ui.js';

const top = (title, act, name) => `<header class="top"><strong>${title}</strong><button class="ico" data-do="${act}" aria-label="${name}">${ICON.close}</button></header>`;
const ownPhrase = draft => `<div><label for="en">Sua frase em inglês</label><input type="text" id="en" lang="en" value="${esc(draft.en || '')}"></div>
  <div><label for="pt">Em português <small>opcional</small></label><input type="text" id="pt" value="${esc(draft.pt || '')}"></div>`;

export function start({ S, draft, lesson }) {
  return `<div class="screen start"><div class="intro">${ART.conversa}</div><h1>Uma tarefa de inglês por dia</h1>
    <div class="group"><label id="ai">Com qual IA você vai conversar?</label><div class="pick" role="group" aria-labelledby="ai">${aiPick(S.ai)}</div></div>
    <div class="group"><label>Qual é o seu nível?</label>${chips(LEVELS, draft.level ?? lesson.level, 'level', 'min')}
      <p class="note">Básico: frases simples do dia a dia. Médio: você já conta histórias e dá opiniões. Alto: você discute ideias com detalhes. Na dúvida, fique no básico.</p></div>
    <div class="group"><label>Quantos minutos por dia?</label>${chips(PACE, draft.min ?? S.minutes, 'pace', 'min')}
      <p class="note">Escolha o que cabe até em um dia ruim. O tempo sobe 5 minutos a cada 7 lições.</p></div>
    <div class="push"><button class="cta" data-do="begin">Começar</button>
      <button class="plain" data-do="enter">Já uso o app: entrar com Google</button>
      <button class="plain" data-do="import">Trazer uma cópia de segurança</button></div></div>`;
}

export function home({ S, lesson: l, today, saved, update }) {
  const due = L.dueCount(S, today);
  const back = Object.keys(S.done).length && !L.doneOn(S, L.addDays(today, -1)) && !L.doneOn(S, today), aula = l.type === 'aula';
  return `<div class="screen home ${l.type}"><header class="top">${title(back ? 'Que bom te ver' : `Lição ${l.n}`, saved)}${icons(S, due)}</header>${updateBar(update)}
    <section class="hero"><div class="art">${ART[l.type]}</div>
      <div class="chips"><span class="chip">${kind(l)}</span><span class="chip time">${S.minutes} min</span><span class="chip lvl">${l.level}${l.round > 1 ? `, volta ${l.round}` : ''}</span></div>
      <h1>${esc(l.title)}</h1><p class="en" ${l.en ? 'lang="en"' : ''}>${aula ? esc(l.en) : `Por voz, no ${AI[S.ai][0]}`}</p></section>
    ${week(S)}
    <section class="panel todo"><h2>O que você vai fazer</h2>${stepList(l, S.minutes)}</section>
    <a class="cta" data-do="go" href="${aula ? l.url : AI[S.ai][1]}" target="_blank" rel="noopener">${aula ? 'Abrir aula' : 'Copiar e abrir'}${ICON.out}</a>
    <div class="links"><button class="plain" data-do="quick">Só tenho 5 min</button><button class="plain" data-do="later">Estudar mais tarde</button><button class="plain" data-do="flash">Flashcards${due ? `: ${due} hoje` : ''}</button><button class="plain" data-do="more">Mais treinos</button></div></div>`;
}

export function during({ S, lesson: l, checked }) {
  const aula = l.type === 'aula', copy = `<button class="ghost" data-do="recopy">${ICON.copy}Copiar</button><button class="ghost" data-do="prompt">Ver prompt</button>`;
  const links = l.type === 'desafio' ? '' : `<div class="pairbtn">${aula ? '' : copy}
    <a class="ghost" style="grid-column:1/-1" href="${aula ? l.url : AI[S.ai][1]}" target="_blank" rel="noopener">${aula ? 'Abrir aula de novo' : `Abrir ${AI[S.ai][0]}`}${ICON.out}</a></div>`;
  return `<div class="screen run ${l.type}">${top(label(l), 'cancel', 'Sair sem concluir')}<h1>${esc(l.title)}</h1>
    ${l.about ? `<p class="note">Assunto: ${esc(l.about)}</p>` : ''}
    <div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle class="fg" cx="100" cy="100" r="90" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0"/></svg>
      <div role="timer"><b id="left"></b><span id="lefttext"></span></div></div>
    <section class="panel">${stepList(l, S.session.minutes, checked)}${links}</section>${focusCard(l.focus)}
    <button class="cta" data-do="after">Terminei</button>
    ${l.type === 'desafio' || l.extra ? '' : '<button class="plain" data-do="pass">Não abriu ou não serve? Pular lição</button>'}</div>`;
}

export function after({ S, lesson: l, draft }) {
  const aula = l.type === 'aula', asked = S.phrases.filter(p => S.session.ids.includes(p.id));
  const paste = `<div><label for="paste">Cole o final da conversa <small>O app separa as frases e os erros.</small></label>
    <textarea id="paste" placeholder="PT: …&#10;EN: …&#10;ERRADO: …&#10;CERTO: …">${esc(draft.paste || '')}</textarea></div>`;
  const manual = `<div><label for="en">Frase em inglês</label><input type="text" id="en" lang="en" autocapitalize="sentences" value="${esc(draft.en || '')}" placeholder="Copie da aula ou escreva"></div>
    <div><label for="pt">Em português <small>opcional</small></label><input type="text" id="pt" value="${esc(draft.pt || '')}"></div>`;
  const use = p => `<button class="use" data-do="used" data-id="${esc(p.id)}" aria-pressed="${draft.used?.[p.id] === true}"><span class="n">${ICON.check}</span><span lang="en">${esc(p.en)}</span></button>`;
  return `<div class="screen after ${l.type}">${top(label(l), 'back', 'Voltar ao relógio')}
    <h1>${aula ? 'Qual frase você quer guardar?' : 'O que você leva da conversa?'}</h1>
    ${aula ? '' : paste}
    <div id="found" class="group">${foundCards(draft)}</div>
    <p class="err" id="err" role="alert">${esc(draft.err || '')}</p>
    <div id="manual" class="group" ${draft.found?.length ? 'hidden' : ''}>${aula || draft.manual ? manual : '<button class="ghost" data-do="manual">Escrever uma frase</button>'}</div>
    ${asked.length ? `<div class="group"><label>Você falou alguma destas? <small>Marque só as que saíram. As outras voltam depois.</small></label>${asked.map(use).join('')}</div>` : ''}
    <div class="push"><button class="cta" data-do="finish">Feito</button><button class="plain" data-do="skip">Pular frase por hoje</button></div></div>`;
}

const capQuestion = () => `<div class="screen done"><div class="art">${ART.feito}</div><h1>Você chegou a 30 minutos</h1>
  <p>Dá para ficar aqui ou subir aos poucos até 45. As duas opções funcionam.</p>
  <div class="push"><button class="cta" data-do="cap" data-yes="1">Subir para 35</button><button class="ghost" data-do="cap">Ficar em 30</button></div></div>`;

export function done({ S, draft, today, saved, update }) {
  if (S.askCap) return capQuestion();
  const quick = !L.doneOn(S, today), next = quick ? 'licao' : L.nextExtra(S, today, L.newStory(S, STORIES, L.lessonAt(LESSONS, S.next).level));
  const [what, mins] = {
    revisao: ['Revisar seus flashcards', '5 min'],
    eco: ['Ouvir uma história nova', '5 min'],
    treino: ['Treinar ouvido e gramática', '5 min'],
    desafio: ['Desafio de fala', '9 min'],
    licao: [quick ? 'Fazer a lição de hoje' : 'Fazer a próxima lição', `${S.minutes} min`],
  }[next];
  const text = quick ? 'A lição continua esperando, sem atraso.' : `Você estudou ${hm(L.progress(S, today).today)} hoje. Amanhã: ${esc(L.lessonAt(LESSONS, S.next).title)}.`;
  return `<div class="screen done"><header class="top">${title(quick ? 'Revisão feita' : `Lição ${L.lastLesson(S)} feita`, saved)}${icons(S, L.dueCount(S, today))}</header>${updateBar(update)}
    <div class="art">${ART.feito}</div><h1>${draft.up ? `Agora são ${S.minutes} minutos` : 'Feito por hoje'}</h1><p>${text}</p>${week(S)}
    <div class="more"><p><b>Quer evoluir mais rápido?</b> É opcional.</p><button class="cta" data-do="extra" data-v="${next}"><span>${what}</span><span class="mins">${mins}</span></button></div>
    <div class="two"><button class="ghost" data-do="more">Escolher treino</button><button class="ghost" data-do="plus">Outros estudos</button></div>
    ${L.voiceDue(S, today) ? '<button class="plain" data-do="voice">Gravar a fala do mês, 1 min</button>' : '<button class="plain" data-do="remind">Mudar lembrete</button>'}</div>`;
}

function choice(c, draft, header, next) {
  const a = draft.answer, open = a === undefined;
  const option = (o, i) => { const good = !open && o === c.en, mine = !open && a === i;
    return `<button class="opt ${good ? 'good' : mine ? 'bad' : ''}" data-do="choose" data-i="${i}" ${open ? '' : 'disabled'}><span lang="en">${esc(o)}</span>${good ? '<small>Certa</small>' : mine ? '<small>Sua resposta</small>' : ''}</button>`; };
  return `<div class="screen quick train">${header}<h1>Qual frase está certa?</h1><p class="note">Foco: ${esc(c.name)}</p>
    <div class="group" role="group">${c.opts.map(option).join('')}</div>
    ${open ? '' : `<div class="answer" role="status"><b>${c.opts[a] === c.en ? 'Isso mesmo' : 'Quase'}</b>${c.tip ? `<p>${esc(c.tip)}</p>` : ''}
      <button class="ghost" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir e repetir</button></div><div class="push">${next}</div>`}</div>`;
}
function dictation(c, draft, header, next) {
  const a = draft.answer, r = a === undefined ? null : L.compareText(a, c.en);
  const result = () => `<div class="answer" role="status"><b>${r.ok ? 'Você entendeu tudo' : `${r.words.filter(x => x.hit).length} de ${r.words.length} palavras`}</b>
    <p class="heard" lang="en">${r.words.map(x => x.hit ? esc(x.w) : `<mark>${esc(x.w)}</mark>`).join(' ')}</p>
    ${r.ok ? '' : '<p class="note">As palavras marcadas faltaram ou saíram diferentes. Ouça de novo lendo.</p>'}${c.pt ? `<p>${esc(c.pt)}</p>` : ''}${a ? `<p class="note">Você escreveu: ${esc(a)}</p>` : ''}</div><div class="push">${next}</div>`;
  const ask = () => `<div><label for="dict">O que você ouviu? <small>Pode ouvir quantas vezes quiser.</small></label>
    <input type="text" id="dict" lang="en" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="${esc(draft.dict || '')}"></div>
    <div class="push"><button class="cta" data-do="check">Conferir</button></div>`;
  return `<div class="screen quick train">${header}<h1>Ouça e escreva</h1>
    <div class="two"><button class="cta" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir</button><button class="ghost" data-do="slow" data-t="${esc(c.en)}">Mais devagar</button></div>
    ${r ? result() : ask()}</div>`;
}
const sentence = c => `<div class="answer" role="status"><b>${c.good ? 'Isso mesmo' : 'Quase'}</b><p class="heard" lang="en">${esc(c.full)}</p>${c.pt ? `<p class="note">${esc(c.pt)}</p>` : ''}
  <button class="ghost" data-do="say" data-t="${esc(c.full)}">${ICON.play}Ouvir e repetir</button></div>`;
function gap(c, draft, header, next) {
  const a = draft.answer, open = a === undefined;
  return `<div class="screen quick train">${header}<h1>Qual palavra falta?</h1><p class="note">${esc(c.pt)}</p>
    <p class="cloze" lang="en">${esc(c.before)}<i>${open ? '?' : esc(c.en)}</i>${esc(c.after)}</p>
    <div class="group" role="group">${c.opts.map((o, i) => `<button class="opt ${!open && o === c.en ? 'good' : !open && a === i ? 'bad' : ''}" data-do="choose" data-i="${i}" ${open ? '' : 'disabled'}><span lang="en">${esc(o)}</span></button>`).join('')}</div>
    ${open ? '' : `${sentence({ ...c, good: c.opts[a] === c.en })}<div class="push">${next}</div>`}</div>`;
}
function build(c, draft, header, next) {
  const picked = draft.picked ?? [], open = draft.answer === undefined;
  const bit = (i, act) => `<button class="bit" data-do="${act}" data-i="${i}" lang="en">${esc(c.bits[i])}</button>`;
  return `<div class="screen quick train">${header}<h1>Monte a frase</h1><p class="note">${esc(c.pt)}</p>
    <div class="built" aria-label="Sua frase">${picked.map(i => open ? bit(i, 'unpick') : `<span class="bit" lang="en">${esc(c.bits[i])}</span>`).join('') || '<span class="note">Toque nas palavras, na ordem.</span>'}</div>
    ${open ? `<div class="bits">${c.bits.map((_, i) => picked.includes(i) ? '' : bit(i, 'pick')).join('')}</div>
      ${picked.length === c.bits.length ? '<div class="push"><button class="cta" data-do="built">Conferir</button></div>' : ''}`
    : `${sentence({ full: c.en, good: draft.answer })}<div class="push">${next}</div>`}</div>`;
}
export function train({ draft }) {
  const c = draft.train[draft.at], n = draft.train.length;
  const header = top(`${draft.game ? 'Jogo' : 'Treino'}, ${draft.at + 1} de ${n}`, 'cancel', 'Sair'), next = `<button class="cta" data-do="trainnext">${draft.at === n - 1 ? 'Terminar' : 'Próxima'}</button>`;
  return ({ escolha: choice, lacuna: gap, montar: build }[c.kind] ?? dictation)(c, draft, header, next);
}

// História curta: ouvir sem ler, repetir frase por frase, contar sem ler e conferir.
export function echo({ draft, mic }) {
  const s = draft.echo, step = draft.at, all = s.lines.map(l => l.en).join(' '), x = s.lines[step - 1], n = s.lines.length;
  const page = (name, body) => `<div class="screen quick train">${top(name, 'cancel', 'Sair')}${body}</div>`;
  const record = !mic.can ? '' : mic.on ? `<button class="ghost rec" data-do="recstop"><i></i>Gravando. Toque para parar</button>`
    : mic.has ? `<div class="two"><button class="ghost" data-do="recplay">${ICON.play}Minha voz</button><button class="ghost" data-do="recstart">Gravar de novo</button></div>` : '<button class="ghost" data-do="recstart">Gravar a minha voz</button>';
  const listen = t => `<div class="two"><button class="cta" data-do="say" data-t="${esc(t)}">${ICON.play}Ouvir</button><button class="ghost" data-do="slow" data-t="${esc(t)}">Mais devagar</button></div>`;
  const next = t => `<div class="push"><button class="cta" data-do="echonext">${t}</button></div>`;
  if (!step) return page('História, ouvir', `<h1 lang="en">${esc(s.title)}</h1><p class="note">${esc(s.pt)}. Ouça uma ou duas vezes, sem ler. Não precisa entender tudo.</p>${listen(all)}${next('Já ouvi')}`);
  if (x) return page(`História, repetir ${step} de ${n}`, `<h1>Ouça e repita junto</h1><section class="flash"><p class="en" lang="en">${esc(x.en)}</p><p>${esc(x.pt)}</p></section>${mic.on ? '' : listen(x.en)}${record}${next(step === n ? 'Agora sem ler' : 'Próxima frase')}`);
  if (step === n + 1) return page('História, contar', `<h1>Conte a história em voz alta</h1><p class="note">Use as suas palavras. Pode errar e pode mudar a ordem. Estas pistas ajudam:</p>
    <div class="bits">${s.keys.map(k => `<span class="bit" lang="en">${esc(k)}</span>`).join('')}</div>${record}${mic.can ? '<p class="note">Gravar é opcional. O áudio não sai do aparelho e some quando você termina.</p>' : ''}${next('Contei')}`);
  return page('História, conferir', `<h1>O que faltou?</h1><p class="note">Leia e compare com o que você falou. Toque nas frases que quer guardar nos flashcards.</p>${mic.has ? `<button class="ghost" data-do="recplay">${ICON.play}Ouvir o que eu contei</button>` : ''}
    <div class="group">${s.lines.map((l, i) => `<button class="use" data-do="keepline" data-i="${i}" aria-pressed="${!!draft.keep?.includes(i)}"><span class="n">${ICON.check}</span><span lang="en">${esc(l.en)}</span></button>`).join('')}</div>
    <div class="push"><button class="cta" data-do="echodone">Terminar</button></div>`);
}

const inDays = n => n === 1 ? 'volta amanhã' : `volta em ${n} dias`;
const grades = (c, today) => `<div class="grades">${[[1, 'Errei'], [2, 'Difícil'], [3, 'Lembrei']].map(([g, name]) =>
  `<button data-do="card" data-g="${g}" class="g${g}"><b>${name}</b><span>${g === 1 ? 'repete já' : c.again || c.due > today ? 'segue' : inDays(L.daysAway(c, g, today))}</span></button>`).join('')}</div>`;

export function quick({ draft, today }) {
  const c = draft.cards[draft.at], name = draft.review ? 'Flashcards' : '5 minutos';
  if (!c) return `<div class="screen quick">${top(name, 'cancel', 'Sair')}<h1 style="font-size:36px">Agora crie uma sua</h1>
    <p class="note">Mude uma parte da frase para falar do seu dia. Diga em voz alta antes de escrever.</p>${phraseCard(draft.cards.at(-1))}${ownPhrase(draft)}
    <div class="push"><button class="cta" data-do="quickdone">Feito</button><button class="plain" data-do="quickdone" data-skip="1">Pular frase por hoje</button></div></div>`;
  const front = c.pt ? `<h1>${esc(c.pt)}</h1>` : draft.open ? '' : `<button class="cta" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir a frase</button>`;
  const answer = draft.open ? `<p class="en" lang="en">${esc(c.en)}</p><button class="ghost" style="background:#fff;color:#15162B" data-do="say" data-t="${esc(c.en)}">${ICON.play}Ouvir e repetir 3 vezes</button>` : '';
  return `<div class="screen quick">${top(draft.review ? `${name}, ${draft.cards.length - draft.at === 1 ? 'último' : `faltam ${draft.cards.length - draft.at}`}` : `${name}, frase ${draft.at + 1} de ${draft.cards.length}`, 'cancel', 'Sair')}
    <section class="flash"><p><b>${c.pt ? 'Diga em inglês, em voz alta' : 'Ouça e repita sem ler'}</b></p>${front}${answer}</section>
    ${draft.open && draft.review ? grades(c, today) : draft.open ? '<div class="two"><button class="ghost" style="min-height:64px;background:var(--card)" data-do="card">Ainda não</button><button class="cta" data-do="card" data-ok="1">Consegui</button></div>' : '<button class="cta" data-do="reveal">Ver a resposta</button>'}</div>`;
}
