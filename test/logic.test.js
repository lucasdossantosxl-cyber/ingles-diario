import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import { LESSONS, STARTER, CHALLENGE, TALKS } from '../lessons.js';

const T = (d, h = 12) => new Date(2026, 11, d, h).getTime();
const run = (s, days) => days.reduce((a, d) => L.finishLesson(a, { n: a.next, now: T(d) }), s);
const seq = (n, from = 1) => Array.from({ length: n }, (_, i) => from + i);

test('sobe 5 minutos depois de 7 dias feitos, mesmo com dias perdidos', () => {
  let s = run(L.newState(), [1, 2, 3, 5, 6, 8]);
  assert.deepEqual([s.minutes, s.toward], [10, 6]);
  s = run(s, [12]);
  assert.deepEqual([s.minutes, s.toward, s.next], [15, 0, 8]);
});
test('segunda lição no mesmo dia avança, mas não conta para o tempo', () => {
  const s = run(L.newState(), [1, 1]);
  assert.deepEqual([s.next, s.toward], [3, 1]);
});
test('tocar duas vezes em feito conta uma vez', () => {
  const a = L.finishLesson(L.newState(), { n: 1, now: T(1) });
  assert.equal(L.finishLesson(a, { n: 1, now: T(1) }), a);
});
test('para em 30, pergunta, e só vai até 45 se a pessoa quiser', () => {
  let s = run(L.newState(), seq(28));
  assert.deepEqual([s.minutes, s.askCap], [30, false]);
  s = run(s, seq(7, 29));
  assert.deepEqual([s.minutes, s.askCap], [30, true]);
  assert.deepEqual([L.answerCap(s, false).minutes, L.answerCap(s, false).hold], [30, true]);
  s = run(L.answerCap(s, true), seq(40, 40));
  assert.equal(s.minutes, 45);
});
test('segurar o tempo impede a subida', () => assert.equal(run({ ...L.newState(), hold: true }, seq(14)).minutes, 10));
test('dia ruim não mexe na lição nem nas bolinhas', () => {
  const s = L.finishQuick(run(L.newState(), seq(6)), { now: T(9), phrases: [{ pt: 'a', en: 'b' }] });
  assert.deepEqual([s.next, s.toward, s.minutes, s.phrases.length], [7, 6, 10, 1]);
});
test('dia ruim com banco vazio usa frases reserva', () => {
  assert.equal(L.quickCards(L.newState(), '2026-12-01', STARTER).length, 3);
});
test('relógio usa a hora real depois de segundo plano', () => {
  const s = { minutes: 10, startedAt: T(1) };
  assert.equal(L.clock(s, T(1) + 3 * 60000).left, 420);
  assert.deepEqual(L.clock(s, T(1) + 12 * 60000), { left: 0, over: 120, ratio: 1 });
});
test('sessão que passa da meia-noite continua; a de ontem some', () => {
  const s = { startedAt: new Date(2026, 11, 1, 23, 55).getTime() };
  assert.equal(L.isStale(s, new Date(2026, 11, 2, 0, 10).getTime()), false);
  assert.equal(L.isStale(s, T(2)), true);
});
test('o dia é o local e atravessa mês e ano', () => {
  assert.equal(L.day(new Date(2026, 11, 31, 23, 59).getTime()), '2026-12-31');
  assert.equal(L.addDays('2026-12-31', 1), '2027-01-01');
});
test('passos da lição somam o tempo do dia', () => {
  for (let m = 10; m <= 45; m += 5) for (const l of LESSONS)
    assert.equal(L.steps(l, m).reduce((a, x) => a + x.m, 0), m);
});
test('aula longa sugere outra aula do mesmo nível', () => {
  for (const l of LESSONS.filter(l => l.type === 'aula')) assert.ok(L.steps(l, 45).at(-1).t.includes(`outra aula ${l.level} `));
});
test('prompt cresce com o tempo e só pede frases no finish', () => {
  const l = LESSONS[3], short = L.buildPrompt(l, 10, []), long = L.buildPrompt(l, 25, [{ en: 'Hello there' }]);
  assert.ok(!short.includes('Round 2') && long.includes(l.twist) && long.includes('Round 3') && long.includes('Hello there'));
  assert.ok(short.includes('When I say “finish”'));
});

const want = [{ pt: 'Podemos mudar para quinta?', en: 'Can we move it to Thursday?' }, { pt: 'Estou atrasado.', en: 'I am late.' }];
const formats = {
  'barra': 'PT: Podemos mudar para quinta? | EN: Can we move it to Thursday?\nPT: Estou atrasado. | EN: I am late.',
  'linhas separadas': 'Great job!\n\nPT: Podemos mudar para quinta?\nEN: Can we move it to Thursday?\n\nPT: Estou atrasado.\nEN: I am late.\n\nSee you tomorrow!',
  'tudo em uma linha': 'PT: Podemos mudar para quinta? EN: Can we move it to Thursday? PT: Estou atrasado. EN: I am late.',
  'markdown numerado': '1. **PT:** Podemos mudar para quinta?\n   **EN:** Can we move it to Thursday?\n2. **PT:** Estou atrasado.\n   **EN:** I am late.',
  'travessão': 'PT – Podemos mudar para quinta? EN – Can we move it to Thursday?\nPT – Estou atrasado. EN – I am late.',
  'nomes por extenso': 'Portuguese: Podemos mudar para quinta?\nEnglish: Can we move it to Thursday?\nPortuguês: Estou atrasado.\nInglês: I am late.',
  'inglês primeiro': 'EN: Can we move it to Thursday?\nPT: Podemos mudar para quinta?\nEN: I am late.\nPT: Estou atrasado.',
  'pipe falado': 'PT: Podemos mudar para quinta? pipe EN: Can we move it to Thursday? PT: Estou atrasado. pipe EN: I am late.',
};
for (const [name, text] of Object.entries(formats)) test('lê frases: ' + name, () => assert.deepEqual(L.parsePhrases(text), want));
test('ignora o próprio prompt e texto sem frases', () => {
  assert.deepEqual(L.parsePhrases(L.buildPrompt(LESSONS[1], 10, [])), []);
  assert.deepEqual(L.parsePhrases('We had a good talk. I went to the garden.'), []);
});
test('mantém hífen e números dentro da frase', () => assert.deepEqual(
  L.parsePhrases('PT: Reunião às 10.\nEN: The follow-up is at 10.'), [{ pt: 'Reunião às 10.', en: 'The follow-up is at 10.' }]));

test('frase não usada volta na próxima; usada se afasta', () => {
  const p = { id: 'x', box: 2, due: '2026-12-01', uses: 1 };
  assert.deepEqual([L.rate(p, true, '2026-12-01').due, L.rate(p, false, '2026-12-01').due], ['2026-12-08', '2026-12-01']);
});
test('não salva frase repetida', () => {
  const f = [{ pt: 'oi', en: 'Hi' }];
  let s = L.finishLesson(L.newState(), { n: 1, now: T(1), phrases: f });
  s = L.finishLesson(s, { n: 2, now: T(2), phrases: [{ pt: 'oi', en: 'hi' }] });
  assert.equal(s.phrases.length, 1);
});
test('lembrete é diário nos dois formatos', () => {
  assert.match(decodeURIComponent(L.calendarUrl(L.nextAt(T(1), '07:30'), 15, 'https://x.y')), /20261202T073000\/20261202T074500.*FREQ=DAILY/);
  assert.match(L.icsFile(T(1), L.nextAt(T(1), '20:00'), 15, 'https://x.y'), /DTSTART:20261201T200000[\s\S]*FREQ=DAILY[\s\S]*VALARM/);
});
test('cópia de segurança vai e volta; arquivo errado é recusado', () => {
  const s = run(L.newState(), [1, 2]);
  assert.deepEqual(L.readBackup(JSON.stringify(s)), s);
  assert.throws(() => L.readBackup('{"a":1}'));
});
test('lembrete de um dia só não se repete', () => {
  assert.doesNotMatch(L.calendarUrl(T(1), 10, 'https://x.y', false), /recur/);
  assert.doesNotMatch(L.icsFile(T(1), T(1), 10, 'https://x.y', false), /RRULE/);
});
test('dados da versão 0.1 são mantidos e ganham histórico', () => {
  const { log, ...old } = run(L.newState(), [1, 2]);
  const s = L.readSaved(JSON.stringify({ ...old, v: 1, ai: 'gemini', session: { n: 3, startedAt: T(3), minutes: 10, ids: [], phase: 'during' } }));
  assert.deepEqual([s.v, s.next, s.ai, s.session.n, s.log.length, s.log[0].id], [2, 3, 'gemini', 3, 2, 'v1-1']);
});
test('juntar cópias não perde nem repete', () => {
  const base = L.finishLesson(L.newState(), { n: 1, now: T(1), phrases: [{ pt: 'a', en: 'One' }] });
  const phone = L.finishLesson(base, { n: 2, now: T(2), phrases: [{ pt: 'b', en: 'Two' }] });
  const pc = L.finishQuick(base, { now: T(3), phrases: [{ pt: 'c', en: 'Three' }] });
  const m = L.merge(phone, pc), again = L.merge(m, pc);
  assert.deepEqual([m.next, m.phrases.length, m.log.length, Object.keys(m.done).length], [3, 3, 3, 2]);
  assert.deepEqual(again, m);
  assert.equal(L.merge(pc, phone).next, 3);
});
test('juntar cópias respeita a última escolha de minutos', () => {
  const start = L.setMinutes({ ...L.newState(), ai: 'claude' }, 10), base = run(start, [1]);
  const ahead = { ...run(base, [2, 3]), changed: 100 };
  const both = (a, b) => { const m = L.merge(a, b), w = L.merge(b, a); assert.deepEqual([w.minutes, w.hold, w.cap], [m.minutes, m.hold, m.cap]); return m; };
  const picked = { ...L.setHold(L.setMinutes(base, 30, 150), true, 160), changed: 200 };
  let m = both(ahead, picked);
  assert.deepEqual([m.next, m.minutes, m.hold, m.cap], [4, 30, true, 45]);
  // sem escolha nova, o tempo que subiu com as lições não volta atrás
  const grown = { ...run(base, seq(7, 2)), changed: 100 };
  assert.equal(grown.minutes, 15);
  assert.equal(both(grown, { ...base, time: '07:30', changed: 200 }).minutes, 15);
  // celular novo que escolheu 10 na primeira tela não rebaixa quem já está mais adiante
  assert.equal(both(grown, { ...L.finishQuick(start, { now: T(9) }), changed: 300 }).minutes, 15);
  assert.equal(L.readBackup(JSON.stringify(picked)).paced, 160);
  assert.equal(L.readBackup(JSON.stringify({ ...picked, paced: 'x' })).paced, 0);
});
test('continuar evoluindo: revisão, desafio e depois lição', () => {
  const f = ['x', 'y', 'z'].map(en => ({ pt: en, en }));
  let s = L.finishLesson(L.newState(), { n: 1, now: T(1), phrases: f });
  assert.equal(L.nextExtra(s, '2026-12-01'), 'revisao');
  const id = s.phrases[0].id;
  s = L.finishReview(s, { now: T(1), startedAt: T(1) - 240000, ratings: { [id]: true } });
  assert.deepEqual([s.phrases[0].box, s.phrases[0].uses, s.toward], [1, 1, 1]);
  assert.equal(L.nextExtra(s, '2026-12-01'), 'treino');
  s = L.finishTraining(s, { now: T(1), startedAt: T(1) - 240000 });
  assert.equal(L.nextExtra(s, '2026-12-01'), 'desafio');
  s = L.finishChallenge({ ...s, session: { startedAt: T(1) - 540000 } }, T(1));
  assert.equal(L.nextExtra(s, '2026-12-01'), 'licao');
  assert.equal(L.progress(s, '2026-12-01').today, 10 + 4 + 4 + 9);
});
test('desafio muda de rodada em 4 e 7 minutos', () => {
  const r = m => L.challengeRound({ startedAt: 0 }, m * 60000);
  assert.deepEqual([r(3.9), r(4), r(7), r(12)], [0, 1, 2, 2]);
  assert.equal(L.steps(CHALLENGE).length, 3);
});
test('app esquecido aberto não infla as horas', () => {
  const s = L.finishLesson({ ...L.newState(), session: { startedAt: T(1, 8), minutes: 10 } }, { n: 1, now: T(1, 12) });
  assert.equal(s.log[0].min, 15);
});
test('previsão só aparece depois de uma semana', () => {
  assert.equal(L.progress(run(L.newState(), [1, 2]), '2026-12-02').months, null);
  assert.equal(L.progress(run(L.newState(), seq(7)), '2026-12-07').months, 36);
});
test('começar em 30 libera até 45', () => {
  assert.equal(run(L.setMinutes(L.newState(), 30), seq(21)).minutes, 45);
  assert.equal(L.setMinutes(L.newState(), 15).cap, 30);
});
test('nível B1 vem depois do A2 e muda o prompt', () => {
  assert.deepEqual([LESSONS.length, LESSONS[23].level, LESSONS[24].level, LESSONS[57].level, LESSONS[58].level], [92, 'A2', 'B1', 'B1', 'B2']);
  assert.match(L.buildPrompt(LESSONS[25], 10, []), /moving to B1/);
});
test('cópia com valores estranhos não quebra o app', () => {
  const s = L.readSaved(JSON.stringify({ ...L.newState(), ai: 'outra', time: 'x', cap: 999, session: { n: 9, startedAt: 1, minutes: 10, ids: [], phase: 'after' } }));
  assert.deepEqual([s.ai, s.time, s.cap, s.session], [null, '20:00', 30, null]);
});
test('trocar de nível não perde nem repete lição', () => {
  let s = run(L.newState(), [1, 2]);
  s = L.setLevel(s, LESSONS, 'B1'); assert.equal(s.next, 25);
  s = L.finishLesson(s, { n: 25, now: T(3) }); assert.equal(s.next, 26);
  s = L.setLevel(s, LESSONS, 'A2'); assert.equal(s.next, 3);
  s = run(s, seq(22, 4)); assert.equal(s.next, 26);
  assert.equal(L.setLevel(s, LESSONS, 'A2'), s);
});
test('aparelho novo recebe a cópia inteira', () => {
  const b = { ...L.setLevel(L.newState(), LESSONS, 'B1'), ai: 'claude', time: '07:30' };
  assert.deepEqual(L.merge(L.newState(), b), b);
});
test('última lição feita acompanha a troca de nível', () => {
  const s = L.setLevel(run(L.newState(), [1, 2]), LESSONS, 'B1');
  assert.equal(L.lastLesson(s), 2);
});
test('versão do cache acompanha a do app', async () => {
  const { readFileSync } = await import('node:fs'), f = n => readFileSync(new URL('../' + n, import.meta.url), 'utf8');
  const v = JSON.parse(f('package.json')).version.replace(/\.0$/, '');
  assert.ok(f('sw.js').includes(`'ingles-${v}'`) && f('ui.js').includes(`VERSION = '${v}'`));
});
test('cópia adulterada: descarta o que não conhece e não quebra', () => {
  const p = { id: 'a', pt: 'x'.repeat(9999), en: 'Hi', source: '', box: 999, due: 'zzz', uses: '<b>' };
  const s = L.readBackup(JSON.stringify({ ...L.newState(), extra: '<script>', toward: -5, done: { 1: null, 2: { date: '2026-01-01', planned: 10, real: 9 }, x: { date: '2026-01-01' } },
    quick: [{}, null, '2026-01-01'], log: [{ id: 'l', date: '2026-01-01', min: 1e300, at: 1, type: '<b>' }, { id: 'm', date: 'x', min: 5, at: 1 }], phrases: [p, { ...p, en: 'Yo' }] }));
  assert.deepEqual([s.extra, s.toward, Object.keys(s.done), s.quick, s.log.length, s.log[0].type, s.log[0].min], [undefined, 0, ['2'], ['2026-01-01'], 1, 'aula', 1440]);
  assert.deepEqual([s.phrases[0].pt.length, s.phrases[0].box, s.phrases[0].uses, new Set(s.phrases.map(x => x.id)).size], [500, 5, 0, 2]);
  assert.equal(L.doneOn(s, '2026-01-01'), true);
});
test('texto gigante colado não congela o app', () => {
  const t = Date.now(); L.parsePhrases('PT' + ' '.repeat(1e6)); L.parsePhrases('PT: a' + '\n'.repeat(1e6) + 'x EN: b');
  assert.ok(Date.now() - t < 3000);
  assert.equal(L.parsePhrases('oi '.repeat(1e5) + '\nPT: a\nEN: b').length, 1);
});
test('ida e volta da cópia não perde nada', () => {
  const s = run({ ...L.newState(), ai: 'claude' }, [1, 2, 3]);
  assert.deepEqual(L.readBackup(JSON.stringify(s)), s);
});
test('pular não conta como feita', () => {
  const s = L.skipLesson(L.newState());
  assert.deepEqual([s.next, s.toward, s.log.length], [2, 0, 0]);
});
test('mesma frase duas vezes no mesmo envio entra uma vez', () => {
  assert.equal(L.finishLesson(L.newState(), { n: 1, now: T(1), phrases: [{ pt: 'a', en: 'Same' }, { pt: '', en: 'same' }] }).phrases.length, 1);
});
test('cada par tem um foco completo, usado no prompt', () => {
  LESSONS.forEach((l, i) => { assert.ok(Object.values(l.focus).every(x => x.length > 3)); assert.equal(l.focus, LESSONS[i ^ 1].focus); });
  assert.equal(new Set(LESSONS.map(l => l.focus.name)).size, 46);
  assert.match(L.buildPrompt(LESSONS[1], 10, []), /Language focus: present simple/);
});
test('lições alternam e recomeçam depois da última', () => {
  LESSONS.forEach((l, i) => assert.equal(l.type, i % 2 ? 'conversa' : 'aula'));
  const again = L.lessonAt(LESSONS, 93);
  assert.deepEqual([again.round, again.level, again.type, L.lessonAt(LESSONS, 160).title, L.lessonAt(LESSONS, 161).round], [2, 'B1', 'aula', LESSONS[91].title, 3]);
  assert.match(L.buildPrompt(L.lessonAt(LESSONS, 94), 10, []), /more difficult/);
});

test('outros estudos somam no total, mas não avançam a lição', () => {
  let s = run(L.newState(), [1]); const before = L.progress(s, '2026-12-01').total;
  s = L.addStudy(s, { src: 'curso', min: 90, now: T(1) });
  assert.deepEqual([L.progress(s, '2026-12-01').total - before, L.progress(s, '2026-12-01').plus, s.next, s.toward], [90, 90, 2, 1]);
  for (const bad of [{ src: 'x', min: 5 }, { src: 'curso', min: 0 }, { src: 'curso', min: 601 }, { src: 'curso', min: 1.5 }]) assert.equal(L.addStudy(s, { ...bad, now: T(2) }), s);
  assert.equal(L.readBackup(JSON.stringify(s)).log.at(-1).src, 'curso');
  assert.equal(L.progress(L.dropStudy(s, s.log.at(-1).id), '2026-12-01').plus, 0);
  assert.equal(L.dropStudy(s, s.log[0].id).log.length, 2);
});
test('voltar de um link sugere o tempo só quando faz sentido', () => {
  const at = m => L.awayMinutes({ away: { at: T(1) - m * 60000 } }, T(1));
  assert.deepEqual([at(1), at(25), at(300), L.awayMinutes({ away: null }, T(1))], [0, 25, 0, 0]);
});
test('link do curso só aceita https', () => {
  assert.deepEqual(['javascript:alert(1)', 'http://a.com', 'data:text/html,x', '', 'https://a.com/x'].map(L.httpsLink), [null, null, null, null, 'https://a.com/x']);
  assert.equal(L.readBackup(JSON.stringify({ ...L.newState(), course: 'javascript:alert(1)' })).course, L.COURSE);
});
test('treino mistura escuta e gramática e funciona sem frases salvas', () => {
  for (const s of [L.newState(), { ...run(L.newState(), [1, 2, 3]), next: 41 }]) for (let k = 0; k < 50; k++) {
    const t = L.training(s, LESSONS, T(1) + k);
    assert.deepEqual(t.map(x => x.kind), ['ouvir', 'ouvir', 'ouvir', 'escolha', 'escolha', 'escolha']);
    assert.equal(new Set(t.slice(3).map(x => x.name)).size, 3);
    t.slice(3).forEach(x => assert.ok(x.opts.includes(x.en) && new Set(x.opts).size === 2));
  }
  assert.ok(new Set(seq(20).map(k => L.training(L.newState(), LESSONS, T(1) + k)[3].opts[0])).size > 1);
});
test('ditado ignora pontuação e aponta a palavra que faltou', () => {
  assert.equal(L.compareText("i'm going to test it today", 'I’m going to test it today.').ok, true);
  const r = L.compareText('I going to test it', 'I’m going to test it today.');
  assert.deepEqual([r.ok, r.words.filter(x => !x.hit).map(x => x.w)], [false, ["i'm", 'today']]);
  assert.equal(L.compareText('a b extra c', 'a b c').ok, false);
});
test('ditado aceita contração e forma inteira', () => {
  const ok = (a, b) => L.compareText(a, b).ok;
  for (const [a, b] of [['I am going to test it', 'I’m going to test it.'], ['I’m late', 'I am late.'], ['I have worked here since 2020', 'I’ve worked here since 2020.'], ['It is very slow', 'It’s very slow.'], ['It has been slow', 'It’s been slow.'],
    ['I do not agree', 'I don’t agree.'], ['I cannot go', 'I can’t go.'], ['I will not go', 'I won’t go.'], ['Let us meet on Friday', 'Let’s meet on Friday.'], ['I would like that', 'I’d like that.']]) { assert.ok(ok(a, b), a); assert.ok(ok(b, a), b); }
  assert.equal(ok('This is Maria is computer', 'This is Maria’s computer.'), false);
  assert.equal(ok('I going', 'I’m going'), false);
  assert.equal(ok('He was late', 'He’s late'), false);
  assert.equal(ok('constructor is slow', 'toString is slow'), false);
  assert.deepEqual(L.compareText('I am', 'I’m late').words, [{ w: "i'm", hit: true }, { w: 'late', hit: false }]);
});
test('conversa extra guarda frases e tempo sem mexer na lição', () => {
  let s = { ...L.newState(), session: { type: 'papo', i: 1, startedAt: T(1) - 600000, minutes: 10, ids: [], phase: 'after' } };
  assert.equal(L.readSaved(JSON.stringify(s)).session.type, 'papo');
  s = L.finishTalk(s, { now: T(1), title: 'X', phrases: [{ pt: 'a', en: 'Hello' }] });
  assert.deepEqual([s.next, s.toward, s.phrases.length, s.log[0].type, s.log[0].min, s.session], [1, 0, 1, 'papo', 10, null]);
  assert.equal(L.finishTalk(s, { now: T(1), title: 'X' }), s);
  assert.deepEqual([TALKS.filter(t => t.level === 'A2').length, TALKS.length], [6, 16]);
});

test('sincronizar: dois aparelhos chegam ao mesmo resultado e param de gravar', () => {
  const touch = (s, c) => ({ ...s, changed: c }), base = { ...L.newState(), ai: 'claude' };
  let phone = touch(L.finishLesson(base, { n: 1, now: T(1), source: 'x', phrases: [{ pt: 'a', en: 'One' }] }), 10);
  let pc = touch(L.addStudy({ ...base, time: '07:30' }, { src: 'curso', min: 30, now: T(1, 9) }), 20);
  let cloud = L.syncWith(phone, null).text;
  const r = L.syncWith(pc, cloud); pc = r.state; cloud = r.text; assert.equal(r.changed, true);
  const q = L.syncWith(phone, cloud); phone = q.state; assert.equal(q.changed, false);
  assert.equal(L.cloudText(phone), L.cloudText(pc));
  assert.deepEqual([phone.next, phone.time, phone.log.length, phone.phrases.length], [2, '07:30', 2, 1]);
});
test('sincronizar: o que foi apagado não volta', () => {
  const a = L.addStudy(L.finishLesson({ ...L.newState(), ai: 'claude' }, { n: 1, now: T(1), source: 'x', phrases: [{ pt: 'a', en: 'One' }] }), { src: 'curso', min: 30, now: T(1) });
  const cut = { ...L.dropStudy(L.dropPhrase(a, a.phrases[0].id), 'complemento-' + T(1)), changed: 5 };
  for (const s of [L.syncWith(cut, L.cloudText(a)).state, L.syncWith(a, L.cloudText(cut)).state]) assert.deepEqual([s.phrases.length, s.log.length, s.next], [0, 1, 2]);
});
test('sincronizar: não interrompe a lição aberta, a menos que ela já tenha sido feita no outro', () => {
  const base = { ...L.newState(), ai: 'claude' }, open = { ...base, session: { n: 1, startedAt: 1, minutes: 10, ids: [], phase: 'during' } };
  assert.equal(L.syncWith(open, L.cloudText({ ...base, time: '07:00', changed: 9 })).state.session.n, 1);
  assert.equal(L.syncWith(open, L.cloudText(L.finishLesson(base, { n: 1, now: T(1) }))).state.session, null);
  assert.throws(() => L.syncWith(base, '{"lixo":1}'));
});

// ---------- 0.7 ----------
const REPLY = 'Great job!\nPT: Preciso de ajuda.\nEN: I need help.\n\nYour mistakes:\n\n1. **ERRADO:** He have a problem.\n**CERTO:** He has a problem.\n**DICA:** Com he, use has.\n\n2. ERRADO: I am agree\nCERTO: I agree\nDICA: Agree já é verbo.\n\nSee you tomorrow!';
test('lê os erros da conversa sem estragar as frases', () => {
  assert.deepEqual(L.parsePhrases(REPLY), [{ pt: 'Preciso de ajuda.', en: 'I need help.' }]);
  assert.deepEqual(L.parseMistakes(REPLY), [{ wrong: 'He have a problem.', right: 'He has a problem.', tip: 'Com he, use has.' }, { wrong: 'I am agree', right: 'I agree', tip: 'Agree já é verbo.' }]);
  const line = 'PT: oi EN: Hello ERRADO: He go CERTO: He goes DICA: he pede -s';
  assert.deepEqual([L.parsePhrases(line), L.parseMistakes(line)], [[{ pt: 'oi', en: 'Hello' }], [{ wrong: 'He go', right: 'He goes', tip: 'he pede -s' }]]);
  assert.deepEqual(L.parseMistakes(L.buildPrompt(LESSONS[1], 10, [])), []); // colou o próprio prompt
  assert.deepEqual(L.parseMistakes('ERRADO: I am late\nCERTO: I’m late'), []); // é a mesma frase
  assert.deepEqual(L.parsePhrases('PT: Está certo: vamos amanhã.\nEN: Right: let’s go tomorrow.'), [{ pt: 'Está certo: vamos amanhã.', en: 'Right: let’s go tomorrow.' }]);
});
test('erro da conversa entra no treino, avança e volta se repetir', () => {
  const [m] = L.parseMistakes(REPLY), one = { n: 1, now: T(1), source: 'x', mistakes: [m] };
  let s = L.finishLesson(L.newState(), one);
  const c = L.training(s, LESSONS, T(1))[3];
  assert.deepEqual([c.id, c.en, [...c.opts].sort()], [s.mistakes[0].id, m.right, [m.wrong, m.right].sort((a, b) => a < b ? -1 : 1)]);
  s = L.finishTraining(s, { now: T(1), startedAt: T(1) - 60000, ratings: { [c.id]: true } });
  assert.deepEqual([s.mistakes[0].box, s.mistakes[0].due], [2, '2026-12-04']);
  assert.equal(L.training(s, LESSONS, T(2))[3].id, undefined); // ainda não é hora
  s = L.finishLesson(s, { ...one, n: 2, now: T(2) });
  assert.deepEqual([s.mistakes.length, s.mistakes[0].box, s.mistakes[0].due], [1, 1, '2026-12-02']);
  const gone = L.dropMistake(s, s.mistakes[0].id);
  assert.deepEqual([L.merge(gone, s).mistakes.length, L.merge(s, gone).mistakes.length], [0, 0]);
});
test('frase não marcada fica como estava', () => {
  let s = L.finishLesson(L.newState(), { n: 1, now: T(1), phrases: [{ pt: 'a', en: 'One' }] });
  s = L.finishLesson(s, { n: 2, now: T(5), used: {} });
  assert.deepEqual([s.phrases[0].box, s.phrases[0].uses, s.phrases[0].due], [1, 0, '2026-12-02']);
});
test('fala do mês: pede depois de 5 lições e a cada 30 dias', () => {
  let s = run(L.newState(), seq(4)); assert.equal(L.voiceDue(s, '2026-12-05'), false);
  s = run(s, [5]); assert.equal(L.voiceDue(s, '2026-12-05'), true);
  s = L.addVoice(L.addVoice(s, { feel: 0, now: T(5) }), { feel: 2, now: T(5) });
  assert.deepEqual(s.voice, [{ id: 'fala-2026-12-05', date: '2026-12-05', feel: 2 }]);
  assert.deepEqual([L.voiceDue(s, '2027-01-03'), L.voiceDue(s, '2027-01-04')], [false, true]);
  assert.equal(L.addVoice(s, { feel: 9, now: T(6) }), s);
});
test('aviso de hoje some quando a tarefa foi feita', () => {
  const s = { ...L.newState(), time: '20:00' }, first = x => L.day(L.reminderTimes(x, T(1))[0]);
  assert.equal(first(s), '2026-12-01');
  assert.equal(first(L.finishLesson(s, { n: 1, now: T(1) })), '2026-12-02');
  assert.equal(first(L.finishQuick(s, { now: T(1) })), '2026-12-02');
  assert.equal(L.day(L.reminderTimes(L.finishLesson(s, { n: 1, now: T(1) }), T(1, 21))[0]), '2026-12-02'); // já passou da hora: não pula amanhã
  const all = L.reminderTimes(s, T(1)); assert.equal(new Set(all.map(L.day)).size, 60); assert.ok(all.every(t => new Date(t).getHours() === 20));
});
test('nível B2 e última escolha de nível ao juntar', () => {
  const s = { ...run(L.newState(), [1]), ai: 'claude' }, b2 = L.setLevel(s, LESSONS, 'B2', 500);
  assert.deepEqual([b2.next, b2.leveled], [59, 500]);
  assert.match(L.buildPrompt(LESSONS[59], 10, []), /B1 moving to B2/);
  assert.deepEqual([L.setLevel(b2, LESSONS, 'B1').next, L.setLevel(b2, LESSONS, 'A2').next], [25, 2]);
  const ahead = run(s, [2, 3]);
  for (const m of [L.merge(ahead, { ...b2, changed: 9 }), L.merge({ ...b2, changed: 9 }, ahead)]) assert.deepEqual([m.next, Object.keys(m.done).length], [59, 3]);
});
test('dados novos passam pela cópia e lixo é descartado', () => {
  const s = L.addVoice(L.finishLesson(L.newState(), { n: 1, now: T(1), source: 'x', mistakes: L.parseMistakes(REPLY) }), { feel: 1, now: T(1) });
  const back = L.readBackup(JSON.stringify(s));
  assert.deepEqual([back.mistakes, back.voice], [s.mistakes, s.voice]);
  const bad = L.readBackup(JSON.stringify({ ...s, mistakes: [null, { id: 1 }, { id: 'a', wrong: 'x', right: 'y', box: 99, due: 'z' }], voice: [{ date: 'x', feel: 1 }, { date: '2026-12-01', feel: 'map' }, null], leveled: 'x' }));
  assert.deepEqual([bad.mistakes.length, bad.mistakes[0].box, bad.voice, bad.leveled], [1, 5, [], 0]);
  assert.deepEqual(L.readBackup(JSON.stringify({ ...s, mistakes: undefined, voice: undefined })).mistakes, []); // cópia da versão anterior
});

// ---------- 0.8: flashcards, jogo, história e situação própria ----------
const { remember, wait } = await import('../fsrs.js');
const { STORIES } = await import('../stories.js');
const card = (id, o = {}) => ({ id, pt: 'pt ' + id, en: 'Phrase number ' + id, source: 'x', box: 1, due: '2026-12-01', uses: 0, ...o });
test('FSRS: lembrar afasta, difícil afasta menos, errar aproxima', () => {
  const first = remember(null, 0, 3); assert.deepEqual([first.s, wait(first.s)], [2.3065, 2]);
  const [bad, hard, good] = [1, 2, 3].map(g => remember({ s: 10, d: 5 }, 10, g).s);
  assert.ok(bad < 10 && hard > 10 && good > hard);
  assert.equal(wait(99999), 180); assert.equal(wait(.001), 1);
});
test('flashcard: nota muda o dia, e adiantar não infla', () => {
  const p = card('a'), g = L.grade(p, 3, '2026-12-01');
  assert.deepEqual([g.due, g.last, g.uses, g.box], ['2026-12-03', '2026-12-01', 1, 2]);
  assert.deepEqual([L.grade(p, 1, '2026-12-01').due, L.grade(p, 1, '2026-12-01').uses], ['2026-12-02', 0]);
  assert.ok(L.grade(card('b', { box: 4, uses: 3, due: '2026-12-01' }), 3, '2026-12-01').due > '2026-12-20'); // cartão antigo não recomeça do zero
  let s = { ...L.newState(), phrases: [g] };
  s = L.finishReview(s, { now: T(1), startedAt: T(1) - 60000, ratings: { a: 3 } });
  assert.deepEqual([s.phrases[0].due, s.phrases[0].uses], ['2026-12-03', 2]);
  s = L.finishReview(s, { now: T(2), startedAt: T(2) - 60000, ratings: { a: 1 } });
  assert.equal(s.phrases[0].due, '2026-12-03'); assert.equal(s.phrases[0].last, '2026-12-02');
});
test('baralho: aceita vários formatos e nada perigoso muda', () => {
  assert.deepEqual(L.parseCards('I’m on it. = Pode deixar.\n\n#separator:tab\nHello\tOlá<br>\nWell-known - Conhecido\nOnly English'),
    [{ en: 'I’m on it.', pt: 'Pode deixar.' }, { en: 'Hello', pt: 'Olá' }, { en: 'Well-known', pt: 'Conhecido' }, { en: 'Only English', pt: '' }]);
  assert.deepEqual(L.parseCards('PT: oi\nEN: Hi'), [{ pt: 'oi', en: 'Hi' }]); assert.deepEqual(L.parseCards(' \n123'), []);
});
test('baralho grande entra 10 por dia e a cobrança tem limite', () => {
  const cards = Array.from({ length: 25 }, (_, i) => ({ en: 'Card ' + i, pt: 'x' }));
  let s = L.addCards(L.newState(), { cards, now: T(1) });
  const per = d => s.phrases.filter(p => p.due === d).length;
  assert.deepEqual([per('2026-12-01'), per('2026-12-02'), per('2026-12-03')], [10, 10, 5]);
  s = L.addCards(s, { cards: [...cards, { en: 'New', pt: '' }], now: T(1) }); assert.deepEqual([s.phrases.length, per('2026-12-03')], [26, 6]);
  assert.equal(L.dueCount(s, '2026-12-01'), 10); assert.equal(L.dueCount(s, '2027-12-01'), L.SESSION); assert.equal(L.reviewCards(s, '2027-12-01').length, L.SESSION);
  s = L.finishReview(s, { now: T(1), startedAt: T(1), ratings: {} }); assert.equal(L.dueCount(s, '2026-12-01'), 0);
});
test('memória do cartão passa pela cópia e pela junção; valor estranho é descartado', () => {
  const g = L.grade(card('a'), 3, '2026-12-01'), s = { ...L.newState(), ai: 'claude', phrases: [g] };
  assert.deepEqual(L.readBackup(JSON.stringify(s)).phrases[0], g);
  for (const bad of [{ s: 'x' }, { s: -1 }, { d: 99 }, { last: '<b>' }, { s: null }]) assert.equal(L.readBackup(JSON.stringify({ ...s, phrases: [{ ...g, ...bad }] })).phrases[0].last, undefined);
  const later = { ...s, phrases: [L.grade(g, 1, '2026-12-05')], changed: 1 }, older = { ...s, changed: 9 };
  for (const m of [L.merge(later, older), L.merge(older, later)]) assert.equal(m.phrases[0].last, '2026-12-05'); // vale a revisão mais nova, mesmo sendo um erro
});
test('jogo: toda rodada tem resposta possível', () => {
  const lines = STORIES.flatMap(s => s.lines), s = { ...L.newState(), phrases: [card('a', { en: 'I’m on it right now.', pt: 'x' })] };
  for (let k = 1; k < 200; k++) {
    const g = L.game(s, lines, T(1) + k * 7919); assert.equal(g.length, 6); assert.ok(g.some(c => (c.full ?? c.en) === 'I’m on it right now.'));
    for (const c of g) if (c.kind === 'lacuna') { assert.equal(c.before + c.en + c.after, c.full); assert.equal(new Set(c.opts).size, 3); assert.ok(c.opts.includes(c.en)); assert.doesNotMatch(c.before + c.after, /undefined/); }
      else { const left = c.bits.map((b, i) => i), pick = L.pieces(c.en).map(w => left.splice(left.findIndex(i => c.bits[i] === w), 1)[0]); assert.ok(L.builtRight(c, pick)); assert.ok(!L.builtRight(c, pick.slice(1))); }
  }
  assert.deepEqual(L.pieces('“The team’s ready,” I said.'), ['The', 'team’s', 'ready', 'I', 'said']);
});
test('histórias seguem a ordem das lições e só usam gramática já vista', () => {
  // [padrão, lição em que o foco aparece]
  const SEEN = [[/\bcould\b/i, 3], [/\bgoing to\b/i, 5], [/\b(was|were|did|didn’t|had|went|said|started|asked)\b/i, 9], [/\bsorry for\b/i, 13], [/\b(like|likes) \w+ing\b/i, 17], [/\bthere (is|are|was|were)\b/i, 21], [/\b(have|has|’ve) (\w+ )?(been|made|\w+ed)\b/i, 23],
    [/\bif\b/i, 27], [/\bwould you mind\b/i, 29], [/\bsuggest\w* \w+ing\b/i, 35], [/\b(was|were) \w+ing\b/i, 37], [/\bmight\b/i, 47], [/\bused to\b/i, 57], [/\bif I were\b/i, 59], [/\b(was|were) (offered|restored|\w+ied)\b(?! about)/i, 61], [/\bdespite\b/i, 63], [/\bbeen \w+ing\b/i, 71], [/\bso that\b/i, 73], [/\bavoid\w* \w+ing\b/i, 75], [/\bhad (\w+ed|gone|seen)\b/i, 77], [/\brather\b/i, 83], [/\bso \w+ that\b/i, 85], [/\bhaving the \w+ \w+ed\b/i, 89], [/\b(said|told us) that\b/i, 91]];
  const LATE = /\bhadn’t\b|\bwould have\b/i; // nenhuma lição ensina
  for (const s of STORIES) {
    assert.equal(LESSONS[s.from - 1].level, s.level, s.title); assert.ok(s.from % 2 && s.lines.length === 5 && s.keys.length === 5 && s.lines.every(l => l.en && l.pt), s.title);
    for (const { en } of s.lines) { assert.doesNotMatch(en, LATE); for (const [re, n] of SEEN) if (re.test(en)) assert.ok(s.from >= n, `${s.title} (lição ${s.from}) usa ${re}, da lição ${n}: ${en}`); }
  }
  for (const n of [1, 25, 59]) assert.equal(STORIES.filter(s => s.from === n).length, 2); // quem começa em qualquer nível tem duas
});
test('simulação: do primeiro ao último dia, nada aparece antes da hora', () => {
  for (const start of [1, 25, 59]) {
    let s = { ...L.newState(), ai: 'claude', next: start }, told = [], offered = 0;
    for (let d = 1; d <= 92 - start + 1; d++) {
      const now = T(1) + d * 864e5, today = L.day(now), n = s.next, { level } = L.lessonAt(LESSONS, n);
      const lines = L.lessonLines(s, LESSONS, []); assert.ok(lines.every(x => x.pt && LESSONS.slice(0, n).some(l => l.focus.good === x.en)));
      for (const c of L.game(s, L.gameLines(s, LESSONS, STORIES, []), now)) { const en = c.full ?? c.en; assert.ok(lines.some(x => x.en === en) || STORIES.some(x => x.from <= n && x.lines.some(l => l.en === en)), `lição ${n}: ${en}`); }
      if (L.newStory(s, STORIES, level)) { const x = L.nextStory(s, STORIES); offered++; assert.ok(x.from <= n && !told.includes(x.h)); told.push(x.h);
        s = L.finishPractice(s, { type: 'eco', now, startedAt: now - 3e5, phrases: [x.lines[0]], source: 'História: ' + x.pt, h: x.h }); assert.equal(L.lastLesson(s), Math.max(start - 1, n - 1)); }
      assert.ok(L.talkPhrases(s, '2099-01-01').every(p => !p.source.startsWith('História')));
      s = L.finishLesson(s, { n, now, source: 'x', phrases: [{ en: 'Mine ' + n, pt: 'x' }] });
    }
    assert.equal(offered, STORIES.filter(x => x.from >= start).length); assert.equal(s.next, 93);
    assert.equal(L.nextStory({ ...s, next: 1 }, STORIES).from, 1); // voltou para o básico: história do básico
    assert.equal(L.readBackup(JSON.stringify(s)).log.filter(x => x.type === 'eco' && Number.isInteger(x.h)).length, offered);
  }
});
test('história nova vem antes do treino, e só no dia em que é nova', () => {
  const s = L.finishLesson(L.newState(), { n: 1, now: T(1), source: 'x' });
  assert.deepEqual([L.nextExtra(s, '2026-12-01', true), L.nextExtra(s, '2026-12-01')], ['eco', 'treino']);
});
test('situação própria: volta depois de fechar, e texto estranho não entra', () => {
  const base = { ...L.newState(), ai: 'claude' }, open = own => L.readSaved(JSON.stringify({ ...base, session: { type: 'papo', i: 0, own, startedAt: T(1), minutes: 10, ids: [], phase: 'during' } })).session.own;
  assert.deepEqual([open('explicar um atraso'), open('x'.repeat(201)), open({}), open('')], ['explicar um atraso', undefined, undefined, undefined]);
});

// ---------- 0.9: semana e versão nova ----------
test('semana: soma 7 dias, compara com a anterior e conta cartões e erros repetidos', () => {
  let s = { ...L.newState(), ai: 'claude', phrases: [card('a'), card('b'), card('c')] };
  s = L.addStudy(s, { src: 'outro', min: 40, now: T(1) }); s = L.addStudy(s, { src: 'curso', min: 30, now: T(5) });
  s = L.finishReview(s, { now: T(8), startedAt: T(8) - 300000, ratings: { a: 3, b: 1, c: true } });
  const m = { wrong: 'He go', right: 'He goes', tip: '' };
  s = L.finishLesson(s, { n: 1, now: T(9), source: 'x', mistakes: [m] }); s = L.finishLesson(s, { n: 2, now: T(10), source: 'x', mistakes: [m] });
  s = L.finishTraining(s, { now: T(10), startedAt: T(10) - 60000, ratings: { [s.mistakes[0].id]: false } });
  const w = L.weekSummary(s, '2026-12-11');
  assert.deepEqual([w.days.length, w.days.filter(d => d.min).length, w.hit, w.of, w.lessons, w.repeated[0].times, w.last], [7, 4, 2, 3, 2, 3, 40]);
  assert.equal(w.min, w.days.reduce((a, d) => a + d.min, 0));
  const back = L.readBackup(JSON.stringify(s)); assert.deepEqual(L.weekSummary(back, '2026-12-11'), w);
  assert.equal(L.merge(back, { ...back, mistakes: [{ ...back.mistakes[0], times: 7 }] }).mistakes[0].times, 7);
  const odd = L.readBackup(JSON.stringify({ ...s, log: s.log.map(x => ({ ...x, hit: 9, of: 2 })), mistakes: [{ ...s.mistakes[0], times: '<b>' }] }));
  assert.deepEqual([L.weekSummary(odd, '2026-12-11').of, odd.mistakes[0].times], [0, undefined]);
});
test('versão nova: só avisa quando é mesmo maior', () => {
  assert.deepEqual([['v0.9.1', '0.9'], ['v0.10.0', '0.9'], ['v1.0', '0.9.9'], ['v0.9.0', '0.9'], ['v0.8.9', '0.9'], ['<b>', '0.9'], [undefined, '0.9'], ['v9.9.9.9', '0.9']].map(x => L.newer(...x)), [true, true, true, false, false, false, false, false]);
});
test('jogo: palavra repetida serve nos dois lugares, mesmo com maiúscula', () => {
  const c = { en: 'The team likes the idea.', bits: ['The', 'team', 'likes', 'the', 'idea'] };
  assert.deepEqual([[0, 1, 2, 3, 4], [3, 1, 2, 0, 4], [1, 0, 2, 3, 4], [0, 1, 2, 3]].map(p => L.builtRight(c, p)), [true, true, false, false]);
});
