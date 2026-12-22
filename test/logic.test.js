import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../logic.js';
import { LESSONS, STARTER } from '../lessons.js';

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
  assert.match(decodeURIComponent(L.calendarUrl(T(1), '07:30', 'https://x.y')), /20261202T073000\/20261202T074500.*FREQ=DAILY/);
  assert.match(L.icsFile(T(1), '20:00', 'https://x.y'), /DTSTART:20261201T200000[\s\S]*FREQ=DAILY[\s\S]*VALARM/);
});
test('cópia de segurança vai e volta; arquivo errado é recusado', () => {
  const s = run(L.newState(), [1, 2]);
  assert.deepEqual(L.readBackup(JSON.stringify(s)), s);
  assert.throws(() => L.readBackup('{"a":1}'));
});
test('lições alternam e recomeçam depois da última', () => {
  LESSONS.forEach((l, i) => assert.equal(l.type, i % 2 ? 'conversa' : 'aula'));
  assert.equal(L.lessonAt(LESSONS, LESSONS.length + 1).round, 2);
});
