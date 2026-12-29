// Regras do app, sem tela e sem armazenamento, para poder testar tudo.
import { remember, wait } from './fsrs.js';
export const AIS = ['chatgpt', 'gemini', 'claude'];
export const STEP = 5, GOAL = 7, FIRST_CAP = 30, MAX_CAP = 45;
const GAPS = [0, 1, 3, 7, 14, 30]; // dias até rever, por caixa

export const COURSE = 'https://www.udemy.com/course/domine-o-ingles-rapido/';
export const newState = () => ({
  v: 2, from: 'A2', ai: null, time: '20:00', next: 1, minutes: 10, toward: 0, cap: FIRST_CAP,
  askCap: false, hold: false, done: {}, quick: [], phrases: [], log: [], session: null,
  course: COURSE, plusTime: '12:30', away: null,
  mistakes: [], voice: [], // erros da conversa e fala do mês
  changed: 0, paced: 0, leveled: 0, gone: [], // paced e leveled: quando a pessoa mudou os minutos e o nível
});

export function day(ms) { // dia no fuso do aparelho, não em UTC
  const d = new Date(ms), p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return day(new Date(y, m - 1, d + n, 12).getTime());
}

// Depois da última lição, repete a partir do B1, mais difícil. Nunca volta para o A2.
export function lessonAt(list, n) {
  const b1 = list.findIndex(l => l.level === 'B1'), size = list.length - b1, over = n - 1 - list.length;
  return over < 0 ? { ...list[n - 1], n, round: 1 } : { ...list[b1 + over % size], n, round: 2 + Math.floor(over / size) };
}
export const lastLesson = s => s.log.findLast(x => x.n)?.n ?? s.next - 1; // com troca de nível, não é sempre a anterior
const open = (done, n) => { while (done[n]) n++; return n; };
export const skipLesson = s => ({ ...s, session: null, next: open(s.done, s.next + 1) });
export function setLevel(s, list, level, now = s.leveled) {
  const at = n => lessonAt(list, n).level, next = open(s.done, list.findIndex(l => l.level === level) + 1);
  if (at(s.next) === level || at(next) !== level) return s; // já está nele, ou já terminou
  return { ...s, session: null, next, leveled: now, from: s.log.length ? s.from : level === 'A2' ? 'A2' : 'B1' };
}
export const doneOn = (s, date) => Object.values(s.done).some(d => d.date === date);
export const studied = (s, date) => doneOn(s, date) || s.quick.includes(date);

// ---------- Relógio: usa a hora real, então não congela em segundo plano ----------
export function clock(session, now) {
  const total = session.minutes * 60, passed = Math.max(0, Math.floor((now - session.startedAt) / 1000));
  return { left: Math.max(0, total - passed), over: Math.max(0, passed - total), ratio: Math.min(1, passed / total) };
}
export const isStale = (session, now) => now - session.startedAt > 6 * 3600e3 && day(session.startedAt) !== day(now);

// ---------- Tarefa cresce junto com o tempo ----------
export function steps(lesson, minutes) {
  if (lesson.type === 'desafio') return [
    { t: 'Fale por 4 minutos, sem parar para corrigir', m: 4 },
    { t: 'Conte a mesma coisa em 3 minutos', m: 3 },
    { t: 'Agora em 2 minutos, mais direto', m: 2 },
  ];
  if (lesson.type === 'conversa') {
    const list = [
      { t: 'Cole o texto no chat e envie', m: 1 },
      { t: 'Abra a voz nessa mesma conversa e fale', m: minutes - 2 },
      { t: 'Diga “finish” para receber suas frases e erros', m: 1 },
    ];
    return list;
  }
  const extra = [
    { t: 'Fale junto com o áudio, imitando o ritmo', m: 5 },
    { t: 'Conte em inglês o que você ouviu', m: 5 },
    { t: 'Diga como seria essa situação no seu trabalho', m: 5 },
    { t: 'Conte tudo de novo, mais rápido', m: 5 },
  ];
  const list = [
    { t: 'Faça uma vez sem ler o texto', m: 3 },
    { t: 'Faça de novo, lendo o texto', m: 4 },
    { t: 'Repita três frases em voz alta, com o foco de hoje', m: 3 },
    ...extra.slice(0, Math.max(0, Math.floor((minutes - 10) / 5))),
  ];
  const rest = minutes - list.reduce((a, x) => a + x.m, 0);
  if (rest > 0) list.push({ t: `Escolha outra aula ${lesson.level} na mesma página e repita os passos`, m: rest });
  return list;
}

export function buildPrompt(lesson, minutes, phrases) {
  const rounds = ['Round 1: do the situation slowly.'];
  if (minutes >= 15) rounds.push(`Round 2: do it again with a surprise. ${lesson.twist}`);
  if (minutes >= 25) rounds.push('Round 3: change roles. I play your part and you play mine.');
  if (minutes >= 35) rounds.push('Round 4: ask for my opinion about the situation, with follow-up questions.');
  rounds.push('Last round: repeat the situation a little faster.');
  return [
    `You are my English speaking partner. I am a Brazilian IT professional, level ${{ A2: 'A2', B1: 'A2 moving to B1', B2: 'B1 moving to B2' }[lesson.level]}.`,
    `Situation: ${lesson.situation}`,
    ...(lesson.round > 1 ? ['I already practised this situation. Use new details and make it more difficult.'] : []),
    `Language focus: ${lesson.focus.en}. Example: “${lesson.focus.good}” Give me chances to use it, and correct it first.`,
    `We will talk by voice for about ${minutes} minutes.`,
    'Rules:',
    lesson.level !== 'A2' ? '- Speak clearly and naturally, with contractions like “I’m” and “don’t”. Use common words.' : '- Speak slowly, in short sentences. Use simple words.',
    '- Ask one question at a time and wait for my answer.',
    '- After each answer, correct only my most important mistake. If there is no mistake, just continue.',
    lesson.level !== 'A2' ? '- Say the better sentence and go back to the conversation. Ask me to repeat it only if I make the same mistake again.' : '- Say the better sentence and ask me to repeat it.',
    '- If I speak Portuguese, teach me how to say it in English.',
    '- Do not ask for real names or real company information.',
    ...rounds.map(r => '- ' + r),
    ...(phrases.length ? ['Help me use these phrases again:', ...phrases.map(p => `- ${p.en}`)] : []),
    'Do not finish before I say “finish”. When I say “finish”, stop and write 3 useful phrases from our conversation, in correct and natural English. Use one line for each language, exactly like this:',
    'PT: (frase em português)',
    'EN: (phrase in English)',
    'After the phrases, write my 1 to 3 most important mistakes. Use only mistakes I really made. If there were none, skip this part. Use one line for each part, exactly like this:',
    'ERRADO: (what I said)',
    'CERTO: (the correct sentence in English)',
    'DICA: (motivo curto em português)',
    'Start now with your first question.',
  ].join('\n');
}

// ---------- Leitor das frases coladas, tolerante a formatos quebrados ----------
const LABEL = /(?<![\p{L}])(?:(portugu[eê]s|portuguese|pt(?:-br)?)|(ingl[eê]s|english|en))\s*[*_]*\s*(?::|(?<=PT|EN|PT\s|EN\s)[-–—=])\s*[*_]*/giu;
const tidy = (s, last) => {
  s = s.replace(/[*_`]/g, '');
  if (last) s = s.split(/\n/).map(x => x.trim()).filter(Boolean)[0] || '';
  else s = s.replace(/(^|\n|[.?!"”])\s*(?:\d+[.)]|[-•*])\s*$/u, '$1');
  return s.replace(/\s+/g, ' ').replace(/\s*(?:[|/;,–—-]|\bpipe\b|\bbarra\b)\s*$/iu, '')
    .replace(/^[\s"“”'|-]+|[\s"“”|]+$/gu, '').trim();
};
const ERROR = /(?<![\p{L}])(?:(errado|wrong)|(certo|right|correct)|(dica|tip))\s*[*_]*\s*:\s*[*_]*/giu;
const errorMarks = text => [...text.matchAll(ERROR)]
  .filter(m => /^\p{Lu}{3}/u.test(m[0]) || /(^|\n)[\s*_\d.)•-]*$/.test(text.slice(Math.max(0, m.index - 20), m.index))) // “está certo: vamos” não é rótulo
  .map(m => ({ lang: m[1] ? 'wrong' : m[2] ? 'right' : 'tip', from: m.index, to: m.index + m[0].length }));
const real = x => /\p{L}/u.test(x) && !/^\(.*\)$/.test(x);
function cutParts(text) { // pedaços na ordem em que aparecem: frases (pt, en) e erros (wrong, right, tip)
  const marks = [...[...text.matchAll(LABEL)].map(m => ({ lang: m[1] ? 'pt' : 'en', from: m.index, to: m.index + m[0].length })), ...errorMarks(text)].sort((a, b) => a.from - b.from);
  const phrase = m => m && ['pt', 'en'].includes(m.lang);
  return marks.map((m, i) => {
    const raw = text.slice(m.to, marks[i + 1]?.from ?? text.length);
    const line = phrase(m) ? raw : raw.split('\n').map(x => x.trim()).filter(Boolean)[0] ?? '';
    return { lang: m.lang, text: tidy(line, phrase(m) && !phrase(marks[i + 1])) };
  });
}
export function parseMistakes(text) {
  const parts = cutParts(text.slice(-20000)), out = [], seen = new Set();
  parts.forEach((p, i) => {
    const r = parts[i + 1], t = parts[i + 2];
    if (p.lang !== 'wrong' || r?.lang !== 'right' || !real(p.text) || !real(r.text) || seen.has(r.text.toLowerCase()) || compareText(p.text, r.text).ok) return;
    seen.add(r.text.toLowerCase());
    out.push({ wrong: p.text, right: r.text, tip: t?.lang === 'tip' && real(t.text) ? t.text : '' });
  });
  return out.slice(0, 5);
}
export function parsePhrases(text) {
  const parts = cutParts(text.slice(-20000)); // as frases ficam no fim; texto gigante não trava a tela
  const out = [], seen = new Set();
  for (let i = 0; i + 1 < parts.length; i++) {
    const [a, b] = [parts[i], parts[i + 1]];
    if (!(a.lang === 'pt' && b.lang === 'en') && !(a.lang === 'en' && b.lang === 'pt')) continue;
    i++;
    const p = a.lang === 'pt' ? { pt: a.text, en: b.text } : { pt: b.text, en: a.text };
    if (!real(p.pt) || !real(p.en) || seen.has(p.en.toLowerCase())) continue;
    seen.add(p.en.toLowerCase());
    out.push(p);
  }
  return out;
}

// ---------- Revisão espaçada ----------
export const duePhrases = (s, today, max = 3) =>
  s.phrases.filter(p => p.due <= today).sort((a, b) => a.box - b.box || a.due.localeCompare(b.due)).slice(0, max);
export const rate = (p, ok, today) => ok
  ? { ...p, box: Math.min(5, p.box + 1), due: addDays(today, GAPS[Math.min(5, p.box + 1)]), uses: p.uses + 1 }
  : { ...p, box: 1, due: today };
// Flashcards: a memória de cada um fica em s, d e last (ver fsrs.js). Cartão das versões antigas só tem a caixa,
// então a caixa vira uma memória parecida na primeira revisão. A caixa continua existindo para mostrar o estado.
const memory = p => p.last ? { s: p.s, d: p.d, last: p.last } : p.uses || p.box > 1 ? { s: GAPS[p.box], d: 5, last: addDays(p.due, -GAPS[p.box]) } : null;
const daysTo = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5));
const boxOf = s => s >= 30 ? 5 : s >= 14 ? 4 : s >= 7 ? 3 : s >= 2 ? 2 : 1;
export function grade(p, g, today) { // g: 1 errei, 2 difícil, 3 lembrei
  const old = memory(p), { s, d } = remember(old, old ? daysTo(old.last, today) : 0, g);
  return { ...p, s, d, last: today, box: boxOf(s), due: addDays(today, wait(s)), uses: p.uses + (g > 1 ? 1 : 0) };
}
export const daysAway = (p, g, today) => daysTo(today, grade(p, g, today).due);
export const status = p => p.box >= 5 ? 'dominada' : p.box >= 3 ? 'praticando' : 'nova';

function addPhrases(list, fresh, source, today, stamp) {
  const have = new Set(list.map(p => p.en.toLowerCase()));
  const add = fresh.filter(p => { const k = p.en.trim().toLowerCase(); return k && !have.has(k) && have.add(k); })
    .map((p, i) => ({ id: `${stamp}-${i}`, pt: p.pt.trim(), en: p.en.trim(), source, box: 1, due: addDays(today, 1), uses: 0 }));
  return [...list, ...add];
}
// Erros da conversa viram exercício. Errar de novo a mesma coisa faz o exercício recomeçar.
function addMistakes(list, fresh, source, today, stamp) {
  const key = m => m.right.trim().toLowerCase(), back = new Set(fresh.map(key)), have = new Set(list.map(key));
  const add = fresh.filter(m => !have.has(key(m))).map((m, i) => ({ id: `e${stamp}-${i}`, wrong: m.wrong.trim(), right: m.right.trim(), tip: m.tip.trim(), source, box: 1, due: today, uses: 0 }));
  return [...list.map(m => back.has(key(m)) ? again({ ...m, box: 1, due: today }) : m), ...add];
}
export const dueMistakes = (s, today, max = 3) => s.mistakes.filter(m => m.due <= today).sort((a, b) => a.box - b.box || a.due.localeCompare(b.due)).slice(0, max);
// Acertar antes da hora conta como uso, mas não adianta a caixa: senão tudo viraria "dominada" em um dia.
const again = m => ({ ...m, times: (m.times ?? 1) + 1 }); // quantas vezes o mesmo erro apareceu
const applyRatings = (list, ratings, today) => list.map(p => !Object.hasOwn(ratings, p.id) ? p
  : !ratings[p.id] ? again(rate(p, false, today)) : ratings[p.id] && p.due > today ? { ...p, uses: p.uses + 1 } : rate(p, ratings[p.id], today));

const gradeAll = (list, ratings, today) => list.map(p => {
  if (!Object.hasOwn(ratings, p.id)) return p;
  const r = ratings[p.id], g = r === true ? 3 : r === false ? 1 : r;
  return g > 1 && p.due > today ? { ...p, uses: p.uses + 1 } : grade(p, g, today);
});

// ---------- Baralho: cartões que a pessoa cria ou cola ----------
export const NEW_A_DAY = 10, SESSION = 15; // cartões novos por dia e cartões por revisão: o que passar disso espera
export function parseCards(text) { // uma por linha: inglês = português. Aceita também o texto que o Anki exporta
  const labelled = parsePhrases(text);
  if (labelled.length) return labelled;
  const plain = x => (x ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/^[\s"“”]+|[\s"“”]+$/g, '').replace(/\s+/g, ' ').slice(0, 500);
  return text.slice(0, 200000).split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => {
    const [en, pt] = l.includes('\t') ? l.split('\t') : l.split(/\s*[=;|]\s*|\s+[-–—]\s+/);
    return { en: plain(en), pt: plain(pt) };
  }).filter(c => real(c.en)).slice(0, 500);
}
export function addCards(s, { cards, now, source = 'Seus cartões' }) {
  const today = day(now), all = addPhrases(s.phrases, cards, source, today, now), fresh = all.slice(s.phrases.length), load = {};
  for (const p of s.phrases) if (!memory(p)) { const d = p.due < today ? today : p.due; load[d] = (load[d] ?? 0) + 1; }
  let at = today;
  for (const p of fresh) { while ((load[at] ?? 0) >= NEW_A_DAY) at = addDays(at, 1); load[at] = (load[at] ?? 0) + 1; p.due = at; }
  return { ...s, phrases: all };
}
// Quantos cartões mostrar como “para hoje”. Depois de uma revisão no dia, não cobra mais.
export const dueCount = (s, today) => s.log.some(x => x.date === today && x.type === 'revisao') ? 0 : Math.min(SESSION, s.phrases.filter(p => p.due <= today).length);

// ---------- Histórico: uma linha por estudo, com identidade própria ----------
function addLog(s, type, now, real, planned, n) {
  const min = Math.max(1, Math.min(real, Math.ceil(planned * 1.5))); // esquecer aberto não infla o total
  return [...s.log, { id: `${type}-${now}`, type, at: now, date: day(now), min, ...(n ? { n } : {}) }];
}
const spent = (from, now) => Math.round((now - from) / 60000);

// ---------- Feito ----------
export function finishLesson(s, { n, now, source, phrases = [], mistakes = [], used = {} }) {
  if (n !== s.next || s.done[n]) return s; // um registro por lição: tocar duas vezes não conta duas
  const today = day(now), counts = !doneOn(s, today);
  const planned = s.session?.minutes ?? s.minutes, real = s.session ? Math.max(1, spent(s.session.startedAt, now)) : planned;
  const r = { ...s, next: open(s.done, n + 1), session: null, done: { ...s.done, [n]: { date: today, planned, real } }, log: addLog(s, n % 2 ? 'aula' : 'conversa', now, real, planned, n) };
  r.phrases = addPhrases(gradeAll(s.phrases, used, today), phrases, source, today, now);
  r.mistakes = addMistakes(s.mistakes, mistakes, source, today, now);
  if (!counts) return r;
  r.toward = s.toward + 1;
  if (r.toward < GOAL) return r;
  r.toward = 0;
  if (s.hold) return r;
  if (s.minutes < s.cap) r.minutes = Math.min(s.cap, s.minutes + STEP);
  else if (s.cap < MAX_CAP) r.askCap = true;
  return r;
}
// Dia ruim: guarda a revisão, mas não avança a lição nem as 7 bolinhas.
export function finishQuick(s, { now, startedAt = now - 300000, ratings = {}, phrases = [] }) {
  const today = day(now);
  return { ...s, session: null, quick: [...new Set([...s.quick, today])], log: addLog(s, 'cinco', now, spent(startedAt, now), 5),
    phrases: addPhrases(gradeAll(s.phrases, ratings, today), phrases, 'Tarefa de 5 minutos', today, now) };
}
// ---------- Continuar evoluindo: o app escolhe um próximo passo por vez ----------
export function nextExtra(s, today, story = false) { // story: há história nova para a lição de agora
  const did = t => s.log.some(x => x.date === today && x.type === t);
  if (s.phrases.length >= 3 && !did('revisao')) return 'revisao';
  if (story && Object.keys(s.done).length && !did('eco')) return 'eco';
  if (Object.keys(s.done).length && !did('treino')) return 'treino';
  if (Object.keys(s.done).length && !did('desafio')) return 'desafio';
  return 'licao';
}
export function reviewCards(s, today) { // só os do dia; sem nenhum, adianta alguns para treinar
  const due = duePhrases(s, today, SESSION);
  return due.length ? due : [...s.phrases].sort((a, b) => a.box - b.box).slice(0, 8);
}
const tag = (log, more) => log.map((x, i) => i === log.length - 1 ? { ...x, ...more } : x); // completa a última linha
export function finishReview(s, { now, startedAt, ratings }) {
  const all = Object.values(ratings), hit = all.filter(r => r === true || r > 1).length;
  return { ...s, session: null, phrases: gradeAll(s.phrases, ratings, day(now)), log: tag(addLog(s, 'revisao', now, spent(startedAt, now), 10), { hit, of: all.length }) };
}
// História (eco) e jogo: contam o tempo e podem guardar frases. Não mudam a lição nem as 7 bolinhas.
export const finishPractice = (s, { type, now, startedAt, phrases = [], source = '', h }) =>
  ({ ...s, session: null, phrases: addPhrases(s.phrases, phrases, source, day(now), now), log: tag(addLog(s, type, now, spent(startedAt, now), 10), Number.isInteger(h) ? { h } : {}) });
// Histórias liberadas até a lição de agora. Vem primeiro a menos feita e, no empate, a mais perto da lição.
const openStories = (s, stories) => stories.map((x, h) => ({ ...x, h })).filter(x => x.from <= s.next);
const told = (s, h) => s.log.filter(x => x.type === 'eco' && x.h === h).length;
export const nextStory = (s, stories) => openStories(s, stories).sort((a, b) => told(s, a.h) - told(s, b.h) || b.from - a.from || a.h - b.h)[0];
export const newStory = (s, stories, level) => openStories(s, stories).some(x => x.level === level && !told(s, x.h));
// Frases-modelo das lições do seu nível, da primeira até a de agora. Nunca adianta gramática que ainda não apareceu.
export function lessonLines(s, list, starter) {
  const { level } = lessonAt(list, s.next), focus = list.slice(0, s.next).filter(l => l.level === level).map(l => l.focus);
  return [...starter, ...[...new Set(focus)].map(f => ({ en: f.good, pt: f.pt }))];
}
export const gameLines = (s, list, stories, starter) => [...lessonLines(s, list, starter), ...openStories(s, stories).slice(-4).flatMap(x => x.lines)];
export const missingLines = (s, lines) => { const have = new Set(s.phrases.map(p => p.en.toLowerCase())); return lines.filter(l => !have.has(l.en.toLowerCase())); };
// Na conversa entram só frases que servem para falar. Frase contada de uma história fica no flashcard.
export const talkPhrases = (s, today) => duePhrases({ phrases: s.phrases.filter(p => !p.source.startsWith('História')) }, today);
export const finishChallenge = (s, now) => ({ ...s, session: null, log: addLog(s, 'desafio', now, spent(s.session.startedAt, now), 9) });
// ---------- Outros estudos (Duolingo, curso, escuta): a pessoa decide o tempo ----------
export const SOURCES = { duolingo: 'Duolingo', curso: 'Meu curso', ouvir: 'Ouvir inglês', outro: 'Outro estudo' };
export const MAX_PLUS = 600; // 10 horas de uma vez já é engano
export function addStudy(s, { src, min, now }) {
  if (!Object.hasOwn(SOURCES, src) || !Number.isInteger(min) || min < 1 || min > MAX_PLUS) return s;
  return { ...s, away: null, log: [...s.log, { id: `complemento-${now}`, type: 'complemento', at: now, date: day(now), min, src }] };
}
// O que foi apagado fica anotado, senão voltaria do outro aparelho.
const bury = (s, id) => [...new Set([...s.gone, id])].slice(-3000);
export const dropStudy = (s, id) => ({ ...s, gone: bury(s, id), log: s.log.filter(x => x.id !== id || x.type !== 'complemento') });
export const dropMistake = (s, id) => ({ ...s, gone: bury(s, id), mistakes: s.mistakes.filter(x => x.id !== id) });
export const dropPhrase = (s, id) => ({ ...s, gone: bury(s, id), phrases: s.phrases.filter(x => x.id !== id) });
// Voltou de um link: sugere o tempo que passou, se for um tempo possível.
export function awayMinutes(s, now) {
  const m = s.away ? spent(s.away.at, now) : 0;
  return m >= 2 && m <= 180 ? m : 0;
}
export function httpsLink(x) { // nunca aceita javascript: nem http
  try { const u = new URL(String(x).trim()); return u.protocol === 'https:' && u.href.length <= 500 ? u.href : null; } catch { return null; }
}

// ---------- Fala do mês: a pessoa grava fora do app e anota como foi, para comparar ----------
export const FEEL = ['Travei muito', 'Travei um pouco', 'Falei sem travar'];
export const VOICE_EVERY = 30, VOICE_AFTER = 5; // dias entre gravações; lições antes da primeira
export function addVoice(s, { feel, now }) {
  if (!FEEL[feel]) return s;
  const date = day(now), id = `fala-${date}`; // uma por dia: gravar de novo troca a anotação
  return { ...s, voice: [...s.voice.filter(x => x.id !== id), { id, date, feel }] };
}
export const voiceDue = (s, today) => Object.keys(s.done).length >= VOICE_AFTER && !s.voice.some(x => x.date > addDays(today, -VOICE_EVERY));

// ---------- Treino: três frases para ouvir e escrever, três erros para reconhecer (primeiro os seus) ----------
const shuffler = now => {
  let seed = now % 2147483647 || 1;
  const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647;
  return l => l.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
};
export function training(s, list, now) {
  const mix = shuffler(now);
  const here = lessonAt(list, s.next).focus, all = [...new Set(list.map(l => l.focus))], seen = [...new Set(list.filter((l, i) => s.done[i + 1]).map(l => l.focus))];
  const pool = [...new Set([here, ...mix(seen), ...all.slice(all.indexOf(here)), ...all])];
  const mine = mix(s.phrases.filter(p => p.en.length <= 90)).sort((a, b) => a.box - b.box).map(p => ({ en: p.en, pt: p.pt }));
  const hear = [...mine, ...pool.map(f => ({ en: f.good, pt: '' }))].slice(0, 3);
  const own = dueMistakes(s, day(now)).map(m => ({ kind: 'escolha', id: m.id, en: m.right, name: 'um erro seu', tip: m.tip, opts: mix([m.right, m.wrong]) }));
  const common = pool.map(f => ({ kind: 'escolha', en: f.right, name: f.name, tip: f.tip, opts: mix([f.right, f.wrong]) }));
  return [...hear.map(p => ({ kind: 'ouvir', ...p })), ...[...own, ...common].slice(0, 3)];
}
// ---------- Jogo: montar a frase e achar a palavra que falta, primeiro com as suas frases ----------
const bare = w => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
export const pieces = en => en.split(/\s+/).map(bare).filter(Boolean);
export function game(s, extra, now, rounds = 6) {
  const mix = shuffler(now), fits = p => { const n = pieces(p.en).length; return p.pt && n >= 3 && n <= 10; }, seen = new Set();
  const list = [...mix(s.phrases.filter(fits)).sort((a, b) => a.box - b.box), ...mix(extra)].filter(p => { const k = p.en.toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, rounds);
  // a primeira palavra fica de fora: a maiúscula entregaria a resposta
  const long = p => [...new Set(pieces(p.en).slice(1).filter(w => /^\p{L}{4,}$/u.test(w)))], bank = [...new Set([...list, ...extra].flatMap(long))];
  return mix(list).map(({ en, pt }, i) => {
    const own = pieces(en).map(w => w.toLowerCase()), miss = mix(long({ en }))[0];
    const others = mix(bank.filter(w => !own.includes(w.toLowerCase()))).slice(0, 2);
    if (i % 2 && miss && others.length === 2) {
      const at = en.search(new RegExp(`(?<!\\p{L})${miss}(?!\\p{L})`, 'u'));
      return { kind: 'lacuna', full: en, pt, before: en.slice(0, at), after: en.slice(at + miss.length), en: miss, opts: mix([miss, ...others]) };
    }
    return { kind: 'montar', en, pt, bits: mix(pieces(en)) };
  });
}
// sem olhar maiúscula: em “The … the”, as duas peças servem nos dois lugares
export const builtRight = (c, picked) => picked.map(i => c.bits[i]).join(' ').toLowerCase() === pieces(c.en).join(' ').toLowerCase();
const words = x => x.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').split(/\s+/).filter(Boolean);
// “I'm” e “I am” são a mesma resposta: a contração vira duas partes. ’s e ’d têm dois sentidos, então aceitam os dois.
const SHORT = { "n't": 'not', "'m": 'am', "'re": 'are', "'ve": 'have', "'ll": 'will', "'d": "'d", "'s": "'s" };
const WHOLE = { "can't": ['can', 'not'], cannot: ['can', 'not'], "won't": ['will', 'not'], "let's": ['let', 'us'] };
const HAS_S = /^(?:he|she|it|that|there|here|what|who|where|when|how)'s$/; // em Maria's, o ’s é posse
const split = w => {
  if (Object.hasOwn(WHOLE, w)) return WHOLE[w];
  const m = w.match(/^(.+?)(n't|'(?:m|re|ve|ll|d|s))$/);
  return m && (m[2] !== "'s" || HAS_S.test(w)) ? [m[1], SHORT[m[2]]] : [w];
};
const TWO = new Map([["'s", ['is', 'has']], ["'d", ['would', 'had']]]);
const same = (x, y) => x === y || !!TWO.get(x)?.includes(y) || !!TWO.get(y)?.includes(x);
export function compareText(typed, right) { // quais palavras da frase certa apareceram, na ordem
  const shown = words(right), parts = shown.flatMap((w, k) => split(w).map(p => [p, k]));
  const a = words(typed.slice(0, 300)).flatMap(split), b = parts.map(p => p[0]), t = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) t[i][j] = same(a[i], b[j]) ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const hit = new Set();
  for (let i = 0, j = 0; i < a.length && j < b.length;) if (same(a[i], b[j])) { hit.add(j); i++; j++; } else if (t[i + 1][j] >= t[i][j + 1]) i++; else j++;
  return { ok: a.length === b.length && hit.size === b.length, words: shown.map((w, k) => ({ w, hit: parts.every((p, j) => p[1] !== k || hit.has(j)) })) };
}
export const finishTraining = (s, { now, startedAt, ratings = {} }) => ({ ...s, session: null, mistakes: applyRatings(s.mistakes, ratings, day(now)), log: addLog(s, 'treino', now, spent(startedAt, now), 10) });
// Conversa extra: guarda frases e tempo, sem mexer na lição do dia.
export function finishTalk(s, { now, title, phrases = [], mistakes = [], used = {} }) {
  if (s.session?.type !== 'papo') return s;
  const today = day(now);
  return { ...s, session: null, mistakes: addMistakes(s.mistakes, mistakes, `Conversa extra: ${title}`, today, now), log: addLog(s, 'papo', now, spent(s.session.startedAt, now), s.session.minutes),
    phrases: addPhrases(gradeAll(s.phrases, used, today), phrases, `Conversa extra: ${title}`, today, now) };
}
export const challengeRound = (session, now) => { const m = (now - session.startedAt) / 60000; return m < 4 ? 0 : m < 7 ? 1 : 2; };

export const B1_HOURS = 185; // meio da faixa da Cambridge: 170 a 200 horas do A2 ao B1
export const B2_HOURS = 175; // do B1 ao B2: 150 a 200 horas
export const goalHours = s => s.from === 'B1' ? B2_HOURS : B1_HOURS;
export function progress(s, today) {
  const sum = l => l.reduce((a, x) => a + x.min, 0), from = addDays(today, -13), recent = s.log.filter(x => x.date >= from && x.date <= today);
  const first = s.log.reduce((a, x) => x.date < a ? x.date : a, today), total = sum(s.log);
  const span = Math.min(14, Math.round((Date.parse(today) - Date.parse(first)) / 864e5) + 1), pace = sum(recent) / span;
  const left = goalHours(s) * 60 - total;
  const plus = s.log.filter(x => x.type === 'complemento');
  return { total, plus: sum(plus), plusWeek: sum(plus.filter(x => x.date >= addDays(today, -6) && x.date <= today)), today: sum(s.log.filter(x => x.date === today)), week: sum(s.log.filter(x => x.date >= addDays(today, -6) && x.date <= today)),
    lessons: Object.keys(s.done).length, mastered: s.phrases.filter(p => p.box >= 5).length,
    months: span >= 7 && pace > 0 && left > 0 ? Math.max(1, Math.round(left / pace / 30.4)) : null };
}
// Os últimos 7 dias, comparados com os 7 anteriores. Só mostra; não cobra dia perdido.
export function weekSummary(s, today) {
  const from = addDays(today, -6), before = addDays(today, -13), sum = l => l.reduce((a, x) => a + x.min, 0);
  const now = s.log.filter(x => x.date >= from && x.date <= today), cards = now.filter(x => x.of);
  return {
    days: Array.from({ length: 7 }, (_, i) => { const date = addDays(from, i); return { date, min: sum(now.filter(x => x.date === date)) }; }),
    min: sum(now), last: sum(s.log.filter(x => x.date >= before && x.date < from)), lessons: now.filter(x => x.n).length,
    hit: cards.reduce((a, x) => a + x.hit, 0), of: cards.reduce((a, x) => a + x.of, 0),
    repeated: s.mistakes.filter(m => m.times > 1).sort((a, b) => b.times - a.times).slice(0, 3),
  };
}
const numbers = v => /^v?\d+(\.\d+){1,2}$/.test(v ?? '') ? v.replace('v', '').split('.').map(Number) : null;
export function newer(a, b) { // a versão a é mais nova que b? Texto estranho nunca é
  const x = numbers(a), y = numbers(b);
  if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}
// Quem começa em 30 já mostrou que quer ir rápido: o teto passa a ser 45.
// `now` marca uma mudança feita de propósito. Na primeira abertura não vem, para não passar por cima da nuvem.
export const setMinutes = (s, m, now = s.paced) => ({ ...s, minutes: m, askCap: false, cap: m >= FIRST_CAP ? MAX_CAP : s.cap, paced: now });
export const setHold = (s, hold, now) => ({ ...s, hold, paced: now });

export const answerCap = (s, yes, now = s.paced) => ({ ...s, askCap: false, paced: now, ...(yes ? { cap: MAX_CAP, minutes: s.minutes + STEP } : { hold: true }) });

export function quickCards(s, today, starter) {
  const mine = [...duePhrases(s, today), ...s.phrases.filter(p => p.due > today)].slice(0, 3);
  return [...mine, ...starter.slice(0, 3 - mine.length)];
}

// ---------- Lembrete e cópia de segurança ----------
export function nextAt(now, time) {
  const [h, m] = time.split(':').map(Number), d = new Date(now);
  d.setHours(h, m, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 1);
  return d.getTime();
}
// Um aviso por dia. O de hoje sai da lista quando a tarefa já foi feita.
export function reminderTimes(s, now, count = 60) {
  const [h, m] = s.time.split(':').map(Number), first = new Date(nextAt(now, s.time));
  if (day(first.getTime()) === day(now) && studied(s, day(now))) first.setDate(first.getDate() + 1);
  return Array.from({ length: count }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i, h, m).getTime());
}
const stampAt = (at, minutes) => {
  const d = new Date(at);
  const f = x => day(x).replaceAll('-', '') + 'T' + String(x.getHours()).padStart(2, '0') + String(x.getMinutes()).padStart(2, '0') + '00';
  return [f(d), f(new Date(d.getTime() + minutes * 60000))];
};
export function calendarUrl(at, minutes, link, daily = true, text = 'Inglês de hoje') {
  const q = new URLSearchParams({ action: 'TEMPLATE', text, details: link, dates: stampAt(at, minutes).join('/'), ...(daily ? { recur: 'RRULE:FREQ=DAILY' } : {}) });
  return 'https://calendar.google.com/calendar/render?' + q;
}
export function icsFile(now, at, minutes, link, daily = true) {
  const [a, b] = stampAt(at, minutes);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ingles-diario//PT', 'BEGIN:VEVENT', `UID:ingles-diario-${daily ? 'lembrete' : at}`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${a}`, `DTEND:${b}`, ...(daily ? ['RRULE:FREQ=DAILY'] : []), 'SUMMARY:Inglês de hoje',
    `DESCRIPTION:${link}`, `URL:${link}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Inglês de hoje', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
// Versão 0.1 -> 0.2: mantém tudo e monta o histórico a partir das lições feitas.
function upgrade(d) {
  if (!d || d.v !== 1) return d;
  const log = Object.entries(d.done || {}).map(([n, x]) => ({ id: `v1-${n}`, type: n % 2 ? 'aula' : 'conversa', at: Date.parse(x.date + 'T12:00'), date: x.date, min: Math.max(1, Math.min(x.real ?? x.planned, Math.ceil(x.planned * 1.5))), n: +n }));
  return { ...d, v: 2, log };
}
// Junta duas cópias (celular e computador) sem perder nem repetir nada.
export function merge(a, b) {
  if (!a.ai && !a.log.length) return { ...b, session: null }; // aparelho novo: vale a cópia inteira
  // Progresso vem de quem fez mais lições; escolhas (hora, IA, curso) vêm de quem mexeu por último.
  const size = s => Object.keys(s.done).length, [newer, older] = b.changed > a.changed ? [b, a] : [a, b];
  const [base, other] = size(older) > size(newer) ? [older, newer] : [newer, older];
  // Minutos: vale a última escolha feita de propósito. Sem escolha nova, vale o tempo de quem fez mais lições.
  const { minutes, cap, hold, askCap, paced } = other.paced > base.paced ? other : base;
  const gone = [...new Set([...a.gone, ...b.gone])].sort().slice(-3000), dead = new Set(gone);
  const cards = (what, side) => { // frases e erros: um de cada, com a revisão mais nova
    const all = new Map();
    for (const p of [...newer[what], ...older[what]]) { if (dead.has(p.id)) continue; const k = p[side].toLowerCase(), q = all.get(k); if (!q || (p.last ?? '') > (q.last ?? '') || (p.last ?? '') === (q.last ?? '') && p.uses > q.uses) all.set(k, { ...p, id: q?.id ?? p.id }); const times = Math.max(p.times ?? 1, q?.times ?? 1); if (times > 1) all.get(k).times = times; }
    return [...all.values()];
  };
  const voice = new Map([...older.voice, ...newer.voice].map(x => [x.id, x]));
  const { next, from, leveled } = other.leveled > base.leveled ? other : base; // nível: a última escolha
  const log = new Map([...other.log, ...base.log].filter(x => !dead.has(x.id)).map(x => [x.id, x]));
  const done = { ...other.done, ...base.done };
  return { ...base, minutes, cap, hold, askCap, paced, gone, changed: Math.max(a.changed, b.changed), course: newer.course, plusTime: newer.plusTime, away: null, ai: newer.ai ?? older.ai, time: newer.time, from, leveled, done, next: open(done, next), quick: [...new Set([...a.quick, ...b.quick])].sort(),
    phrases: cards('phrases', 'en'), mistakes: cards('mistakes', 'right'), voice: [...voice.values()].sort((x, y) => x.date < y.date ? -1 : 1), log: [...log.values()].sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1)), session: null };
}
const TYPES = ['aula', 'conversa', 'cinco', 'revisao', 'desafio', 'treino', 'papo', 'eco', 'jogo', 'complemento'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const isDay = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x));
export function readBackup(text) {
  const d = upgrade(JSON.parse(text));
  const ok = d && d.v === 2 && Array.isArray(d.log) && d.log.every(x => typeof x.id === 'string' && typeof x.date === 'string' && Number.isFinite(x.min)) && Number.isInteger(d.next) && d.next > 0 && Number.isInteger(d.minutes) && d.minutes >= 5 && d.minutes <= MAX_CAP
    && Number.isInteger(d.toward) && Array.isArray(d.quick) && d.done && typeof d.done === 'object' && Array.isArray(d.phrases)
    && d.phrases.every(p => ['id', 'pt', 'en', 'due', 'source'].every(k => typeof p[k] === 'string') && Number.isInteger(p.box));
  if (!ok) throw new Error('Arquivo inválido');
  // Só entra o que o app conhece, no formato e tamanho certos. O resto do arquivo é descartado.
  const cut = x => x.slice(0, 500), int = (x, lo, hi) => Math.min(hi, Math.max(lo, Number.isInteger(x) ? x : lo));
  const done = Object.fromEntries(Object.entries(d.done).filter(([n, x]) => /^[1-9]\d{0,4}$/.test(n) && isDay(x?.date))
    .map(([n, x]) => [n, { date: x.date, planned: int(x.planned, 5, MAX_CAP), real: x.real == null ? null : int(x.real, 1, 1440) }]));
  const ids = new Set(), log = d.log.filter(x => isDay(x.date) && Number.isFinite(x.at)).slice(-20000)
    .map(x => ({ id: cut(x.id), type: TYPES.includes(x.type) ? x.type : 'aula', at: x.at, date: x.date, min: Math.min(1440, Math.max(1, Math.round(x.min))), ...(Number.isInteger(x.n) && x.n > 0 ? { n: int(x.n, 1, 99999) } : {}), ...(x.type === 'eco' && Number.isInteger(x.h) && x.h >= 0 ? { h: int(x.h, 0, 9999) } : {}), ...(x.type === 'revisao' && Number.isInteger(x.hit) && Number.isInteger(x.of) && x.hit >= 0 && x.of >= x.hit ? { hit: int(x.hit, 0, 9999), of: int(x.of, 0, 9999) } : {}), ...(Object.hasOwn(SOURCES, x.src ?? '') ? { src: x.src } : {}) }));
  const phrases = d.phrases.slice(-5000).map((p, i) => { let id = cut(p.id); if (ids.has(id)) id += '-' + i; ids.add(id);
    return { id, pt: cut(p.pt), en: cut(p.en), source: cut(p.source), box: int(p.box, 1, 5), due: isDay(p.due) ? p.due : '2000-01-01', uses: int(p.uses, 0, 99999), ...(p.s >= .001 && p.s <= 36500 && p.d >= 1 && p.d <= 10 && Number.isFinite(p.s + p.d) && isDay(p.last) ? { s: p.s, d: p.d, last: p.last } : {}) }; });
  const list = x => Array.isArray(x) ? x : [], stamp = x => Number.isFinite(x) && x > 0 ? x : 0;
  const mistakes = list(d.mistakes).filter(m => ['id', 'wrong', 'right'].every(k => typeof m?.[k] === 'string' && m[k])).slice(-1000).map((m, i) => { let id = cut(m.id); if (ids.has(id)) id += '-' + i; ids.add(id);
    return { id, wrong: cut(m.wrong), right: cut(m.right), tip: typeof m.tip === 'string' ? cut(m.tip) : '', source: typeof m.source === 'string' ? cut(m.source) : '', box: int(m.box, 1, 5), due: isDay(m.due) ? m.due : '2000-01-01', uses: int(m.uses, 0, 99999), ...(Number.isInteger(m.times) && m.times > 1 ? { times: int(m.times, 1, 9999) } : {}) }; });
  const voice = [...new Map(list(d.voice).filter(x => isDay(x?.date) && Number.isInteger(x.feel) && FEEL[x.feel]).map(x => [x.date, { id: `fala-${x.date}`, date: x.date, feel: x.feel }])).values()].slice(-600);
  return { v: 2, changed: stamp(d.changed), paced: stamp(d.paced), leveled: stamp(d.leveled), mistakes, voice, gone: Array.isArray(d.gone) ? d.gone.filter(x => typeof x === 'string').slice(-3000).map(cut) : [],
    next: int(d.next, 1, 99999), minutes: d.minutes, toward: int(d.toward, 0, GOAL - 1), done, log, phrases, quick: d.quick.filter(isDay), session: null, ai: AIS.includes(d.ai) ? d.ai : null, from: d.from === 'B1' ? 'B1' : 'A2', cap: d.cap === MAX_CAP ? MAX_CAP : FIRST_CAP,
    course: httpsLink(d.course) ?? COURSE, plusTime: TIME.test(d.plusTime) ? d.plusTime : '12:30', away: null,
    time: TIME.test(d.time) ? d.time : '20:00', hold: d.hold === true, askCap: d.askCap === true };
}
export function readSaved(text) { // igual à cópia, mas mantém a lição em andamento
  if (!text) return newState();
  const s = readBackup(text), x = JSON.parse(text).session;
  const ok = x && Number.isFinite(x.startedAt) && x.minutes >= 5 && x.minutes <= MAX_CAP && Array.isArray(x.ids) && (x.type === 'papo' ? Number.isInteger(x.i) && x.i >= 0 && ['during', 'after'].includes(x.phase) : x.type === 'desafio' ? x.phase === 'during' && Object.keys(s.done).length : x.n === s.next && ['during', 'after'].includes(x.phase));
  const w = JSON.parse(text).away;
  if (x && (typeof x.own !== 'string' || !x.own.trim() || x.own.length > 200)) delete x.own; // situação escrita pela pessoa
  return { ...s, session: ok ? x : null, away: w && Object.hasOwn(SOURCES, w.src ?? '') && Number.isFinite(w.at) ? { src: w.src, at: w.at } : null };
}

// ---------- Nuvem: junta o aparelho com a cópia guardada, sem interromper a lição aberta ----------
const plain = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v);
export const cloudText = s => plain({ ...s, session: null, away: null });
export function syncWith(local, text) {
  if (!text) return { state: local, text: cloudText(local), changed: true };
  const far = readBackup(text), m = merge(local, far), x = local.session;
  const open = x && (['desafio', 'papo'].includes(x.type) || x.n === m.next) ? x : null;
  const state = { ...m, session: open, away: local.away }, out = cloudText(state);
  return { state, text: out, changed: out !== cloudText(far) };
}
