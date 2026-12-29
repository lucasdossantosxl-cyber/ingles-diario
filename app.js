// Estado, ações e sincronização. As telas ficam em screens.js, as janelas em sheets.js e os pedaços em ui.js.
import * as L from './logic.js';
import { LESSONS, STARTER, CHALLENGE, TALKS } from './lessons.js';
import { STORIES } from './stories.js';
import * as store from './store.js';
import * as cloud from './cloud.js';
import * as device from './platform.js';
import * as screens from './screens.js';
import * as sheets from './sheets.js';
import * as voice from './voice.js';
import { VERSION, esc, foundCards, head, hm, kind, mmss } from './ui.js';

const $ = q => document.querySelector(q),
  app = $('#app'),
  sheet = $('#sheet');
const LINK = device.link;
const now = () => Date.now(),
  today = () => L.day(now());

let S = await store.load(),
  extra = false,
  checked = new Set(),
  draft = {},
  tick,
  audio,
  installer;
const DRAFT = 'ingles-rascunho';
try {
  // o celular pode fechar a aba enquanto você está na IA: o que foi digitado volta
  const d = JSON.parse(localStorage.getItem(DRAFT));
  if (
    d?.day === today() &&
    d.n === (S.session?.n ?? null) &&
    (S.session || d.draft.cards?.every(c => typeof c.en === 'string') || d.draft.train?.length || d.draft.echo?.lines)
  )
    draft = d.draft;
} catch {}
const keepDraft = () => {
  try {
    localStorage.setItem(DRAFT, JSON.stringify({ day: today(), n: S.session?.n ?? null, draft }));
  } catch {}
};
const iPhone = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function save(next) {
  S = { ...next, changed: Math.max(now(), S.changed + 1) };
  soon();
  rearm();
  store.save(S).then(ok => ok || toast('Não consegui salvar neste navegador. Saia do modo anônimo.'));
}
// ---------- Conta: tudo continua funcionando sem ela e sem internet ----------
let syncing,
  again,
  timer,
  waiting = false, // há mudança esperando para subir
  failed = false,
  lost = false, // a sessão acabou: precisa entrar de novo
  cloudNote = '';
const savedText = () => {
  if (!cloud.linked()) return 'Só neste aparelho';
  if (lost) return 'Entre de novo na conta';
  if (syncing || waiting) return 'Salvando…';
  if (failed) return navigator.onLine === false ? 'Sem internet, salvo aqui' : 'Não salvou na nuvem';
  return cloudNote ? 'Salvo na nuvem' : 'Conectando…';
};
const showSaved = () => {
  const e = $('#saved');
  if (e) e.textContent = savedText();
};
const soon = (ms = 1500) => {
  if (cloud.linked()) {
    waiting = true;
    showSaved();
    clearTimeout(timer);
    timer = setTimeout(sync, ms);
  }
};
const WHY = {
  'permission-denied': 'O banco recusou o acesso. Confira as regras no Firebase.',
  'not-found': 'O banco Firestore ainda não foi criado.',
  'auth/unauthorized-domain': 'Este endereço ainda não está nos domínios autorizados do Firebase.',
  'auth/popup-blocked': 'O navegador bloqueou a janela. Toque de novo.',
  'auth/network-request-failed': 'Sem internet. Tente de novo depois.',
  apagada: 'Os dados da nuvem foram apagados em outro aparelho. Seu progresso continua aqui. Para voltar a salvar na nuvem, entre de novo.',
  grande: 'Seus dados passaram do tamanho da nuvem. Salve uma cópia em Ajustes.',
};
// Avisos do celular: um por dia, sem o de hoje se a tarefa já foi feita. Refaz a lista só quando algo muda.
let armed, didBefore;
function rearm() {
  const did = L.studied(S, today()),
    key = [S.time, did, today()].join();
  if (!device.NATIVE || key === armed) return;
  armed = key;
  if (did && didBefore === false) device.dropLater(); // só quando acabou de estudar; um aviso marcado depois disso fica
  didBefore = did;
  if (device.reminding())
    device.remind(true, L.reminderTimes(S, now()), false).catch(() => {
      armed = null;
    });
}
const remind = on => device.remind(on, L.reminderTimes(S, now())).catch(() => false);
function adopt(next) {
  S = next;
  rearm();
} // veio de outro aparelho ou de uma cópia
async function sync() {
  // devolve se salvou
  if (!cloud.linked()) return;
  if (syncing) {
    again = true;
    return;
  }
  syncing = true;
  waiting = false;
  showSaved();
  if (!cloud.who()) {
    // abriu sem internet: tenta voltar para a conta agora
    try {
      lost = !(await cloud.resume());
    } catch {
      failed = true;
    }
    if (!cloud.who()) {
      syncing = again = false;
      return showSaved();
    }
  }
  let ok = false;
  try {
    const text = await cloud.exchange(t => L.syncWith(S, t)),
      before = L.cloudText(S),
      r = L.syncWith(S, text); // S pode ter mudado durante a espera
    if (r.text !== before) {
      const route0 = shown,
        typing = ['after', 'quick', 'train', 'echo'].includes(shown);
      adopt(r.state);
      store.save(S);
      if (!sheet.open && !typing) render(true);
      else if (route0 === 'after' && !S.session) {
        draft = {};
        render();
        toast('Esta lição já foi feita no outro aparelho.');
      }
    }
    cloudNote = `Salvo na nuvem às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`;
    ok = true;
    failed = lost = false;
  } catch (e) {
    failed = true;
    if (e.code === 'apagada') {
      await cloud.leave().catch(() => {});
      toast(WHY.apagada, 8000);
    }
    cloudNote =
      navigator.onLine === false
        ? 'Sem internet. Envio quando ela voltar.'
        : (WHY[e.code] ?? 'Não consegui salvar na nuvem agora. Seus dados continuam neste aparelho.');
  }
  syncing = false;
  if (!cloud.who() && $('#account')) $('#account').outerHTML = account();
  const n = $('#cloudnote');
  if (n) n.textContent = cloudNote;
  if (again) {
    again = false;
    soon();
  }
  showSaved();
  return ok;
}
const account = () => sheets.account(cloud.who()?.email, cloudNote);

function toast(t, ms = 2600) {
  const e = $('#toast');
  e.textContent = t;
  clearTimeout(toast.t);
  if (e.matches('.on')) e.hidePopover?.();
  e.showPopover?.();
  /* por cima até da janela aberta */ void e.offsetWidth;
  e.classList.add('on');
  toast.t = setTimeout(() => {
    e.classList.remove('on');
    toast.t = setTimeout(() => e.hidePopover?.(), 400);
  }, ms);
}
function copy(text) {
  // síncrono: precisa terminar antes de o outro app abrir
  const a = document.createElement('textarea');
  a.value = text;
  a.style.cssText = 'position:fixed;top:0;opacity:0';
  document.body.append(a);
  a.select();
  a.setSelectionRange(0, text.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {}
  a.remove();
  const bad = () => toast('Não copiou. Toque em “Ver prompt” e copie à mão.');
  if (ok) toast('Prompt copiado. Cole no chat e envie.');
  else if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Prompt copiado. Cole no chat e envie.'), bad);
  else bad();
}
const P = { src: 'duolingo', min: 20 };
const readTime = () => {
  const v = id => Math.max(0, Math.floor(+$('#' + id).value) || 0);
  P.min = v('ph') * 60 + v('pm');
};
const plusUrl = () => L.calendarUrl(L.nextAt(now(), S.plusTime), 20, LINK, true, 'Inglês: outros estudos');
const keepScroll = f => {
  const y = sheet.scrollTop;
  f();
  sheet.scrollTop = y;
};
// Voltou do Duolingo ou do curso: já abre com o tempo sugerido, e a pessoa confirma ou muda.
function welcomeBack() {
  if (!S.away || S.session) return;
  const m = L.awayMinutes(S, now()),
    src = S.away.src;
  save({ ...S, away: null });
  if (m) {
    P.src = src;
    P.min = m;
    DO.plus();
    toast(`Você ficou ${hm(m)} fora. Confira e some.`);
  }
}
const say = (text, rate = 0.9) => device.speak(text, rate).catch(() => toast('Não consegui ler em voz alta aqui.'));
function beep() {
  if (!audio) return;
  [0, 0.25, 0.5].forEach((t, i) => {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      at = audio.currentTime + t;
    o.frequency.value = 520 + i * 130;
    g.gain.setValueAtTime(0.2, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
    o.connect(g).connect(audio.destination);
    o.start(at);
    o.stop(at + 0.25);
  });
}
const talk = (i, own) => {
  const t = own
    ? {
        ...TALKS[0],
        level: level(),
        title: 'Sua situação',
        about: own,
        situation: `Role-play a situation from my life. I describe it in my own words: “${own}”. You are the other person.`,
        twist: 'Something unexpected happens and I must react.',
      }
    : TALKS[i % TALKS.length];
  return { ...t, i, focus: L.lessonAt(LESSONS, S.next).focus };
};
const level = () => L.lessonAt(LESSONS, S.next).level;
const ready = () => L.missingLines(S, L.lessonLines(S, LESSONS, STARTER)); // frases das lições que ainda não são cartões
const current = () =>
  S.session?.type === 'papo'
    ? talk(S.session.i, S.session.own)
    : S.session?.type === 'desafio'
      ? { ...CHALLENGE, n: L.lastLesson(S), about: L.lessonAt(LESSONS, L.lastLesson(S)).title }
      : L.lessonAt(LESSONS, S.session?.n ?? S.next);
const promptNow = () =>
  L.buildPrompt(
    current(),
    S.session?.minutes ?? S.minutes,
    S.phrases.filter(p => (S.session?.ids ?? L.talkPhrases(S, today()).map(x => x.id)).includes(p.id)),
  );
// O que as telas enxergam. Cada desenho recebe os valores do momento.
const view = () => ({
  S,
  draft,
  checked,
  today: today(),
  lesson: current(),
  saved: savedText(),
  update: seen.no === seen.tag ? '' : fresh(),
  mic: { can: voice.can(), on: voice.on(), has: voice.has() },
});
// Versão nova do APK: pergunta ao GitHub uma vez por dia, depois do começo. Sem internet, tenta outra hora.
const SEEN = 'ingles-versao';
let seen = {};
try {
  seen = JSON.parse(localStorage.getItem(SEEN)) ?? {};
} catch {}
const keepSeen = x => {
  seen = { ...seen, ...x };
  try {
    localStorage.setItem(SEEN, JSON.stringify(seen));
  } catch {}
};
const fresh = () => (device.NATIVE && L.newer(seen.tag, VERSION) ? seen.tag : '');
async function lookForUpdate() {
  if (!device.NATIVE || !S.ai || Math.abs(now() - (seen.at ?? 0)) < 20 * 3600e3) return;
  const tag = await device.newest().catch(() => null);
  if (!tag) return;
  keepSeen({ at: now(), tag });
  if (fresh() && ['home', 'done'].includes(shown) && !sheet.open) render(true);
}

function route() {
  if (!S.ai) return 'start';
  if (S.session && L.isStale(S.session, now())) save({ ...S, session: null });
  if (S.session) return S.session.phase;
  if (draft.echo) return 'echo';
  if (draft.train) return 'train';
  if (draft.cards) return 'quick';
  if (S.askCap) return 'done';
  if (!extra && (L.doneOn(S, today()) || S.quick.includes(today()))) return 'done';
  return 'home';
}
// Botão voltar do Android. Devolve false quando não há para onde voltar.
function goBack() {
  if (sheet.open) sheet.close();
  else if (shown === 'after') DO.back();
  else if (['quick', 'train', 'echo'].includes(shown)) DO.cancel();
  else if (shown === 'home' && extra) {
    extra = false;
    render();
  } else return false;
  return true;
}
let shown;
function render(keepScroll) {
  const r = route(),
    was = document.activeElement?.dataset,
    moved = shown && !keepScroll;
  shown = r;
  app.innerHTML = screens[r](view());
  keepDraft();
  if (moved) {
    const h = app.querySelector('h1') || app.querySelector('.flash');
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  } // leitor de tela acompanha a troca
  else if (was?.do)
    [...app.querySelectorAll(`[data-do="${was.do}"]`)]
      .find(e => e.dataset.i === was.i && e.dataset.id === was.id)
      ?.focus({ preventScroll: true });
  document.body.className = r === 'during' ? 'run-' + current().type : r === 'done' ? 'end' : '';
  if (!keepScroll) scrollTo(0, 0);
  clearInterval(tick);
  if (r === 'during') {
    paint();
    tick = setInterval(paint, 1000);
  }
}
function paint() {
  const c = L.clock(S.session, now());
  $('#left').textContent = c.left ? mmss(c.left) : c.over < 60 ? '00:00' : `+${Math.floor(c.over / 60)}`;
  $('#lefttext').textContent = c.left ? `de ${S.session.minutes} minutos` : c.over < 60 ? 'Pode parar' : 'min além do tempo';
  $('.fg').style.strokeDashoffset = c.ratio * 100;
  if (S.session.type === 'desafio') {
    const r = L.challengeRound(S.session, now());
    document.querySelectorAll('.step').forEach((e, i) => e.classList.toggle('now', i === r));
    if (draft.round !== undefined && r > draft.round) {
      beep();
      toast(`Agora de novo, em ${4 - r} minutos.`);
    }
    draft.round = r;
  }
  if (!c.left && !S.session.rang) {
    save({ ...S, session: { ...S.session, rang: true } });
    if (c.over < 5) beep();
    toast('Tempo completo. Pare quando quiser.');
  }
}
const field = id => $('#' + id)?.value.trim() || '';
const keep = () => {
  draft.en = field('en');
  draft.pt = field('pt');
  if ($('#paste')) draft.paste = $('#paste').value;
};
function finish(phrases) {
  const l = current(),
    before = S.minutes,
    mistakes = draft.fixes ?? [];
  const used = Object.fromEntries(S.session.ids.filter(id => draft.used?.[id] === true).map(id => [id, true])); // só o que a pessoa marcou
  if (l.extra) {
    save(L.finishTalk(S, { now: now(), title: l.title, phrases, mistakes, used }));
    draft = {};
    return render();
  }
  save(L.finishLesson(S, { n: l.n, now: now(), source: `${kind(l)}: ${l.title}`, phrases, mistakes, used }));
  draft = { up: S.minutes > before };
  extra = false;
  render();
}
function open(html) {
  sheet.innerHTML = `<div class="sheet">${html}</div>`;
  if (!sheet.open) sheet.showModal();
}
const file = (...a) => device.file(...a).catch(() => toast('Não consegui criar o arquivo.'));
const dailyUrl = () => L.calendarUrl(L.nextAt(now(), S.time), S.minutes, LINK);
const reminder = () =>
  sheets.reminder({ S, native: device.NATIVE, reminding: device.reminding(), url: dailyUrl(), local: location.hostname === 'localhost' });

function addCards(cards, source) {
  const had = S.phrases.length;
  save(L.addCards(S, { cards, now: now(), source }));
  const n = S.phrases.length - had;
  render(true);
  DO.phrases();
  toast(n ? `${n} ${n === 1 ? 'cartão guardado' : 'cartões guardados'}.` : 'Esses cartões você já tem.');
}

const DO = {
  noupdate: () => {
    keepSeen({ no: seen.tag });
    render(true);
  },
  recstart: async () => {
    device.hush();
    try {
      await voice.start(ok => {
        if (shown === 'echo') render(true);
        if (!ok) toast('Não consegui gravar. Tente de novo.');
      });
      if (shown === 'echo') render(true);
    } catch {
      toast('Libere o microfone para gravar. Sem ele, o treino continua igual.');
    }
  },
  recstop: () => voice.stop(),
  recplay: () => {
    device.hush();
    voice.play().catch(() => toast('Não consegui tocar a gravação.'));
  },
  ai: d => {
    draft.ai = d.k;
    document.querySelectorAll('[data-do=ai]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === d.k));
    if (sheet.open) {
      save({ ...S, ai: d.k });
      render();
    }
  },
  begin: () => {
    if (!draft.ai) return toast('Escolha uma IA para começar.');
    save({
      ...L.setMinutes(L.setLevel(S, LESSONS, draft.level ?? L.lessonAt(LESSONS, S.next).level), draft.min ?? S.minutes),
      ai: draft.ai,
    });
    store.protect();
    draft = {};
    render();
    open(head('Lembrete') + reminder() + '<button class="plain" data-do="close">Agora não</button>');
  },
  go: () => {
    const l = current(),
      ids = l.type === 'conversa' ? L.talkPhrases(S, today()).map(p => p.id) : [];
    if (l.type === 'conversa') copy(promptNow());
    try {
      audio ??= new AudioContext();
      audio.resume();
    } catch {}
    save({ ...S, session: { n: l.n, startedAt: now(), minutes: S.minutes, ids, phase: 'during' } });
    checked = new Set();
    draft = {};
    setTimeout(render, 60);
  },
  pace: d => {
    const m = +d.v;
    if (S.ai) {
      save(L.setMinutes(S, m, now()));
      render(true);
      DO.settings();
    } else {
      draft.min = m;
      document.querySelectorAll('[data-do=pace]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
    }
  },
  level: d => {
    if (S.ai) {
      const n = L.setLevel(S, LESSONS, d.v, now());
      if (n === S) return L.lessonAt(LESSONS, S.next).level === d.v || toast('Você já terminou as lições desse nível.');
      save(n);
      draft = {};
      render(true);
      DO.settings();
    } else {
      draft.level = d.v;
      document.querySelectorAll('[data-do=level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
    }
  },
  pass: () => {
    if (!confirm('Pular esta lição? Ela não conta como feita.')) return;
    save(L.skipLesson(S));
    draft = {};
    render();
  },
  notify: async () => {
    const on = await remind(!device.reminding());
    $('#reminder').outerHTML = reminder();
    toast(on ? `Aviso ligado para ${S.time}.` : 'Aviso desligado. Se você não desligou, libere as notificações do app no celular.');
  },
  when: d => {
    save({ ...S, time: d.v });
    $('#reminder').outerHTML = reminder();
  },
  later: () => {
    const t = now(),
      night = L.nextAt(t, '20:00'),
      opts = [
        ['Daqui a 1 hora', t + 3600e3],
        ['Daqui a 3 horas', t + 3 * 3600e3],
        ...(L.day(night) === today() ? [['Hoje à noite, 20:00', night]] : []),
      ];
    open(sheets.later({ options: opts, native: device.NATIVE, url: at => L.calendarUrl(at, S.minutes, LINK, false) }));
  },
  once: async d => {
    if (!device.NATIVE) return file('ingles-mais-tarde.ics', 'text/calendar', L.icsFile(now(), +d.at, S.minutes, LINK, false));
    const ok = await device.later(+d.at).catch(() => false);
    if (ok) sheet.close();
    toast(
      ok
        ? `Aviso marcado para ${new Date(+d.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`
        : 'Não consegui avisar. Libere as notificações do app no celular.',
    );
  },
  extra: d => {
    draft = {};
    if (d.v === 'revisao') draft = { review: true, cards: L.reviewCards(S, today()), at: 0, ratings: {}, startedAt: now() };
    else if (d.v === 'treino') draft = { train: L.training(S, LESSONS, now()), at: 0, startedAt: now() };
    else if (d.v === 'jogo') draft = { game: true, train: L.game(S, L.gameLines(S, LESSONS, STORIES, STARTER), now()), at: 0, right: 0, startedAt: now() };
    else if (d.v === 'eco') draft = { echo: L.nextStory(S, STORIES), at: 0, startedAt: now() };
    else if (d.v === 'desafio') {
      try {
        audio ??= new AudioContext();
        audio.resume();
      } catch {}
      checked = new Set();
      save({ ...S, session: { type: 'desafio', startedAt: now(), minutes: 9, ids: [], phase: 'during' } });
    } else extra = true;
    if (sheet.open) sheet.close();
    render();
  },
  more: () => open(sheets.more({ S, today: today() })),
  voice: () => open(sheets.voice({ S })),
  voicedone: d => {
    save(L.addVoice(S, { feel: +d.v, now: now() }));
    render(true);
    DO.voice();
    toast('Anotado. Guarde a gravação para comparar no mês que vem.');
  },
  talk: d => {
    const own = d.own && field('own').replace(/\s+/g, ' ').slice(0, 200),
      i = +d.i || 0,
      ids = L.talkPhrases(S, today()).map(p => p.id);
    copy(
      L.buildPrompt(
        talk(i, own),
        10,
        S.phrases.filter(p => ids.includes(p.id)),
      ),
    );
    try {
      audio ??= new AudioContext();
      audio.resume();
    } catch {}
    save({ ...S, session: { type: 'papo', i, ...(own ? { own } : {}), startedAt: now(), minutes: 10, ids, phase: 'during' } });
    checked = new Set();
    draft = {};
    sheet.close();
    setTimeout(render, 60);
  },
  check: () => {
    const v = field('dict');
    if (!v) return toast('Escreva o que você entendeu, mesmo que falte palavra.');
    draft.answer = v;
    render(true);
  },
  choose: d => {
    draft.answer = +d.i;
    const c = draft.train[draft.at];
    if (c.id) draft.ratings = { ...draft.ratings, [c.id]: c.opts[draft.answer] === c.en };
    if (draft.game && c.opts[draft.answer] === c.en) draft.right++;
    render(true);
  },
  pick: d => {
    draft.picked = [...(draft.picked ?? []), +d.i];
    render(true);
  },
  unpick: d => {
    draft.picked = draft.picked.filter(i => i !== +d.i);
    render(true);
  },
  built: () => {
    draft.answer = L.builtRight(draft.train[draft.at], draft.picked);
    if (draft.answer) draft.right++;
    render(true);
  },
  echonext: () => {
    const telling = draft.at === draft.echo.lines.length + 1; // o que a pessoa contou serve para conferir na tela seguinte
    if (telling && voice.on()) voice.stop();
    else if (!telling) voice.drop();
    draft.at++;
    render();
    const x = draft.echo.lines[draft.at - 1];
    if (x) say(x.en);
  },
  keepline: d => {
    const i = +d.i,
      k = draft.keep ?? [];
    draft.keep = k.includes(i) ? k.filter(x => x !== i) : [...k, i];
    render(true);
  },
  echodone: () => {
    voice.drop();
    const { echo, keep = [], startedAt } = draft,
      had = S.phrases.length;
    save(
      L.finishPractice(S, { type: 'eco', now: now(), startedAt, phrases: keep.map(i => echo.lines[i]), source: `História: ${echo.pt}`, h: echo.h }),
    );
    draft = {};
    render();
    const n = S.phrases.length - had;
    toast(n ? `História feita. ${n} ${n === 1 ? 'flashcard novo' : 'flashcards novos'} para amanhã.` : 'História feita. O tempo já foi somado.');
  },
  trainnext: () => {
    draft.at++;
    delete draft.picked;
    delete draft.answer;
    delete draft.dict;
    if (draft.at === draft.train.length && draft.game) {
      toast(`Você acertou ${draft.right} de ${draft.train.length}.`);
      save(L.finishPractice(S, { type: 'jogo', now: now(), startedAt: draft.startedAt }));
      draft = {};
    } else if (draft.at === draft.train.length) {
      save(L.finishTraining(S, { now: now(), startedAt: draft.startedAt, ratings: draft.ratings }));
      draft = {};
    }
    render();
  },
  slow: d => say(d.t, 0.6),
  plus: () => open(sheets.plus({ S, today: today(), ...P, url: plusUrl() })),
  src: d => {
    readTime();
    P.src = d.v;
    keepScroll(DO.plus);
  },
  away: d => {
    P.src = d.v;
    save({ ...S, away: { src: d.v, at: now() } });
  },
  add: () => {
    readTime();
    if (P.min < 1 || P.min > L.MAX_PLUS) return toast('Escolha de 1 minuto até 10 horas.');
    save(L.addStudy(S, { src: P.src, min: P.min, now: now() }));
    toast(`${hm(P.min)} somados. Hoje: ${hm(L.progress(S, today()).today)}.`);
    render(true);
    keepScroll(DO.plus);
  },
  unadd: d => {
    save(L.dropStudy(S, d.id));
    render(true);
    keepScroll(DO.plus);
  },
  course: () => {
    const u = L.httpsLink($('#course').value);
    if (!u) return toast('Use um link que comece com https://');
    save({ ...S, course: u });
    toast('Link salvo.');
    keepScroll(DO.plus);
  },
  progress: () => open(sheets.progress({ S, today: today() })),
  install: async () => {
    installer.prompt();
    await installer.userChoice;
    installer = null;
    sheet.close();
  },
  step: d => {
    const i = +d.i;
    checked.has(i) ? checked.delete(i) : checked.add(i);
    render(true);
  },
  recopy: () => copy(promptNow()),
  prompt: () => open(head('Prompt') + `<pre lang="en">${esc(promptNow())}</pre><button class="cta" data-do="recopy">Copiar</button>`),
  after: () => {
    if (S.session.type === 'desafio') {
      save(L.finishChallenge(S, now()));
      draft = {};
      return render();
    }
    save({ ...S, session: { ...S.session, phase: 'after' } });
    render();
  },
  back: () => {
    keep();
    save({ ...S, session: { ...S.session, phase: 'during' } });
    render();
  },
  cancel: () => {
    voice.drop();
    save({ ...S, session: null });
    draft = {};
    render();
  },
  manual: () => {
    keep();
    draft.manual = true;
    render(true);
    $('#en').focus();
  },
  drop: d => {
    keep();
    draft.found.splice(+d.i, 1);
    render(true);
  },
  dropfix: d => {
    keep();
    draft.fixes.splice(+d.i, 1);
    render(true);
  },
  used: d => {
    keep();
    draft.used = { ...draft.used, [d.id]: !draft.used?.[d.id] };
    render(true);
  },
  finish: () => {
    keep();
    const list = [...(draft.found || [])];
    if (draft.en) list.push({ en: draft.en, pt: draft.pt });
    if (!list.length && !draft.fixes?.length) {
      draft.err = draft.paste
        ? 'Não encontrei frases nesse texto. Escreva uma aqui embaixo.'
        : 'Guarde uma frase ou toque em “Pular frase por hoje”.';
      if (draft.paste) draft.manual = true;
      return render(true);
    }
    finish(list);
  },
  skip: () => finish([]),
  cap: d => {
    save(L.answerCap(S, !!d.yes, now()));
    render();
  },
  quick: () => {
    draft = { cards: L.quickCards(S, today(), STARTER), at: 0, ratings: {}, startedAt: now() };
    render();
  },
  reveal: () => {
    draft.open = true;
    render();
    say(draft.cards[draft.at].en);
  },
  card: d => {
    const c = draft.cards[draft.at];
    if (draft.review) {
      const g = +d.g;
      if (!Object.hasOwn(draft.ratings, c.id)) draft.ratings[c.id] = g; // vale a primeira resposta do dia
      if (g === 1) draft.cards.push({ ...c, again: true }); // errou: volta no fim, até lembrar
    } else if (c.id) draft.ratings[c.id] = !!d.ok;
    draft.at++;
    draft.open = false;
    if (draft.review && draft.at === draft.cards.length) {
      const all = Object.values(draft.ratings),
        hit = all.filter(g => g > 1).length;
      save(L.finishReview(S, { now: now(), startedAt: draft.startedAt, ratings: draft.ratings }));
      draft = {};
      toast(`Revisão feita: lembrou ${hit} de ${all.length}.`);
    }
    render();
  },
  quickdone: d => {
    const en = field('en');
    if (!en && !d.skip) return toast('Escreva uma frase ou toque em pular.');
    save(
      L.finishQuick(S, {
        now: now(),
        startedAt: draft.startedAt,
        ratings: draft.ratings,
        phrases: d.skip ? [] : [{ en, pt: field('pt') }],
      }),
    );
    draft = {};
    extra = false;
    render();
  },
  say: d => say(d.t),
  close: () => sheet.close(),
  remind: () => open(head('Lembrete') + reminder()),
  ics: () => file('ingles-de-hoje.ics', 'text/calendar', L.icsFile(now(), L.nextAt(now(), S.time), S.minutes, LINK)),
  phrases: () => open(sheets.phrases({ S, today: today(), ready: ready().length })),
  flash: () => (L.dueCount(S, today()) ? DO.extra({ v: 'revisao' }) : DO.phrases()),
  newcard: () => open(sheets.newcard()),
  starter: () => addCards(ready(), 'Frases das lições'),
  addcard: () => {
    const en = field('cen');
    if (!en) return toast('Escreva a frase em inglês.');
    addCards([{ en, pt: field('cpt') }]);
  },
  addmany: () => {
    const cards = L.parseCards($('#cmany').value);
    if (!cards.length) return toast('Não achei cartões. Use uma linha para cada: inglês = português.');
    addCards(cards);
  },
  delfix: d => {
    if (!confirm('Apagar este erro do treino?')) return;
    save(L.dropMistake(S, d.id));
    DO.phrases();
  },
  del: d => {
    const p = S.phrases.find(x => x.id === d.id);
    if (!confirm(`Apagar “${p.en}”?`)) return;
    save(L.dropPhrase(S, d.id));
    DO.phrases();
    render(true);
  },
  enter: async () => {
    try {
      toast('Abrindo o login do Google.');
      const u = await cloud.enter(() => confirm('Este aparelho já tem o progresso de outra conta. Juntar com esta?'));
      if (!u) return;
      const fresh = !S.ai,
        ok = await sync();
      if (fresh) {
        draft = {};
        if (sheet.open) sheet.close();
        render();
      } else if (sheet.open) DO.settings();
      if (ok === false) return toast(`Você entrou, mas nada foi salvo na nuvem. ${cloudNote}`, 8000);
      toast(S.ai ? 'Conta conectada.' : 'Conta conectada. Agora escolha a IA e comece.');
    } catch (e) {
      if (!/popup-closed|cancelled-popup/.test(e.code)) toast(WHY[e.code] ?? 'Não consegui entrar agora. Tente de novo.');
    }
  },
  syncnow: () => sync(),
  leave: async () => {
    if (!confirm('Sair da conta? Seu progresso continua neste aparelho.')) return;
    try {
      await cloud.leave();
      cloudNote = '';
      showSaved();
      DO.settings();
    } catch {
      toast('Não consegui sair agora.');
    }
  },
  erase: async () => {
    if (!confirm('Apagar seus dados e sua conta da nuvem? O progresso deste aparelho continua aqui.')) return;
    try {
      const all = await cloud.erase();
      cloudNote = '';
      showSaved();
      DO.settings();
      toast(all ? 'Dados e conta apagados da nuvem.' : 'Dados apagados. Para apagar também a conta, entre e apague de novo.');
    } catch {
      toast('Não consegui apagar agora.');
    }
  },
  settings: () => {
    cloud.warm().catch(() => {});
    open(
      sheets.settings({
        S,
        accountBox: account(),
        reminderBox: reminder(),
        install: !!installer,
        iPhoneWeb: iPhone && !device.NATIVE,
        link: LINK,
        update: fresh(),
      }),
    );
  },
  hold: () => {
    save(L.setHold(S, !S.hold, now()));
    render(true);
    $('[data-do=hold]').setAttribute('aria-checked', S.hold);
  },
  export: () => file(`ingles-${today()}.json`, 'application/json', JSON.stringify({ ...S, session: null }, null, 1)),
  import: () => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = '.json,application/json';
    i.onchange = async () => {
      try {
        if (i.files[0].size > 1e7) throw Error('grande demais');
        const d = L.readBackup(await i.files[0].text());
        if (
          !confirm(`Juntar a cópia com o que já está aqui? Ela está na lição ${d.next}, com ${d.phrases.length} frases. Nada será apagado.`)
        )
          return;
        adopt(L.merge(S, d));
        save(S);
        draft = {};
        sheet.close();
        render();
        toast('Pronto, tudo junto.');
      } catch {
        toast('Esse arquivo não é uma cópia do app.');
      }
    };
    i.click();
  },
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]');
  if (b) DO[b.dataset.do](b.dataset);
  else if (e.target === sheet) sheet.close();
});
document.addEventListener('input', e => {
  if (e.target.id === 'paste') {
    keep();
    draft.found = L.parsePhrases(draft.paste);
    draft.fixes = L.parseMistakes(draft.paste);
    draft.err = '';
    $('#found').innerHTML = foundCards(draft);
    $('#err').textContent = '';
    $('#manual').hidden = draft.found.length > 0;
  }
  if (e.target.id === 'own') $('#owngo').hidden = e.target.value.trim().length < 5;
  if (['en', 'pt'].includes(e.target.id)) keep();
  if (['en', 'pt', 'paste'].includes(e.target.id)) keepDraft();
  if (e.target.id === 'dict') {
    draft.dict = e.target.value;
    keepDraft();
  }
  if (e.target.id === 'ptime' && e.target.value) {
    save({ ...S, plusTime: e.target.value });
    $('#pcal').href = plusUrl();
  }
  if (e.target.id === 'rtime' && e.target.value) {
    save({ ...S, time: e.target.value });
    if ($('#gcal')) $('#gcal').href = dailyUrl();
    document.querySelectorAll('[data-do=when]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.time));
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return voice.stop();
  lookForUpdate();
  soon(300);
  rearm();
  welcomeBack();
  if (shown === 'during' && route() === 'during') paint();
  else if (route() !== shown) render();
});
addEventListener('storage', e => {
  if (store.isOurs(e))
    try {
      S = store.read() ?? S;
      render();
    } catch {}
}); // outra aba mudou
addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installer = e;
});
device.start(goBack);
rearm();
addEventListener('online', () => {
  soon(300);
  lookForUpdate();
});
addEventListener('offline', showSaved);
if (cloud.linked())
  cloud
    .resume()
    .then(u => {
      if (u) return sync();
      lost = true;
      showSaved();
      toast('Entre de novo na sua conta, em Ajustes.');
    })
    .catch(() => {
      failed = true;
      showSaved();
    });
else if (!S.ai) cloud.warm().catch(() => {});
if (S.ai) store.save(S); // cria a reserva de quem veio da versão 0.1
render();
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'dict') DO.check();
});
welcomeBack();
lookForUpdate();
