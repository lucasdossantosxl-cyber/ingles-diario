// As janelas que sobem por cima da tela. Só montam o HTML; as ações ficam em app.js.
import * as L from './logic.js';
import { LESSONS, TALKS, VOICE_TOPIC } from './lessons.js';
import { ICON } from './art.js';
import { AI, APK, LEVELS, VERSION, LISTEN, PACE, TIMES, aiPick, chips, deletable, esc, head, hm, shortDay } from './ui.js';

const level = S => L.lessonAt(LESSONS, S.next).level;
const outside = 'target="_blank" rel="noopener"';

export const account = (email, note) => `<div class="block" id="account"><label>Sua conta <small>Leva o progresso sozinho entre celular e computador.</small></label>${email
  ? `<p><b>${esc(email)}</b></p><p class="note" id="cloudnote" role="status">${esc(note || 'Conectando.')}</p>
    <div class="two"><button class="ghost" data-do="syncnow">Sincronizar</button><button class="ghost" data-do="leave">Sair</button></div>
    <button class="plain" data-do="erase">Apagar minha conta e dados da nuvem</button>`
  : '<button class="ghost" data-do="enter">Entrar com Google</button>'}</div>`;

export function reminder({ S, native, reminding, url, local }) {
  const phone = `<button class="row" role="switch" aria-checked="${reminding}" data-do="notify"><span>Avisar neste celular</span><span class="switch"></span></button>
    <p class="note">Se você já estudou no dia, o aviso não toca.</p>`;
  const web = `<div class="two"><a class="ghost" id="gcal" href="${esc(url)}" ${outside}>Google Agenda</a><button class="ghost" data-do="ics">Outra agenda</button></div>
    <p class="note">Antes de salvar, confira se aparece “Todos os dias”. Se não aparecer, mude a repetição ali mesmo. Um segundo aviso, para outros estudos, fica em “Outros estudos”.${local ? ' Este é um teste no computador: crie o lembrete só depois que o app estiver publicado.' : ''}</p>`;
  return `<div class="block" id="reminder"><label for="rtime">Quando você quer estudar?</label>${chips(TIMES, S.time, 'when')}
    <input type="time" id="rtime" aria-label="Outro horário" value="${esc(S.time)}">${native ? phone : web}</div>`;
}

// options: [nome, hora]. No celular é um aviso do próprio app; no site, vai para a agenda.
export const later = ({ options, native, url }) => head('Estudar mais tarde')
  + `<p class="note">Cria um aviso só para hoje. Seu lembrete diário não muda.</p><div class="block">${options.map(([name, at]) => native
    ? `<button class="pickrow" data-do="once" data-at="${at}"><b>${name}</b><span>Avisar</span></button>`
    : `<div class="phrase"><div><b>${name}</b></div><a class="ghost" href="${esc(url(at))}" ${outside}>Google</a><button class="ghost" data-do="once" data-at="${at}">Outra</button></div>`).join('')}</div>
    <button class="plain" data-do="remind">Mudar o lembrete diário</button>`;

export function more({ S, today }) {
  const due = L.dueCount(S, today);
  const quick = [S.phrases.length ? ['revisao', 'Flashcards', due ? `${due} para hoje` : 'em dia'] : 0, ['eco', 'Ouvir, repetir e contar', '5 min'], ['jogo', 'Jogo de palavras', '3 min'], ['treino', 'Ouvido e gramática', '5 min'], Object.keys(S.done).length ? ['desafio', 'Desafio de fala', '9 min'] : 0].filter(Boolean);
  const talks = TALKS.map((t, i) => ({ ...t, i })).filter(t => t.level === level(S));
  return head('Escolher treino')
    + `<div class="block"><label>Rápidos</label>${quick.map(([v, n, m]) => `<button class="pickrow" data-do="extra" data-v="${v}"><b>${n}</b><span>${m}</span></button>`).join('')}
      <button class="pickrow" data-do="voice"><b>Gravar a fala do mês</b><span>1 min</span></button></div>
    <div class="block"><label for="own">Treinar a sua situação <small>Vira uma conversa com a IA.</small></label>
      <input type="text" id="own" maxlength="200" placeholder="Ex.: explicar um atraso ao cliente"><a class="cta" id="owngo" hidden data-do="talk" data-own="1" href="${AI[S.ai][1]}" ${outside}>Copiar e abrir${ICON.out}</a>
      <p class="note">Pode escrever em português. Não coloque nomes nem dados da empresa.</p></div>
    <div class="block"><label>Falar mais, por voz <small>O prompt vai copiado.</small></label>${talks.map(t => `<a class="pickrow" data-do="talk" data-i="${t.i}" href="${AI[S.ai][1]}" ${outside}><b>${esc(t.title)}</b><span>10 min</span></a>`).join('')}</div>
    <button class="ghost" data-do="plus">Outros estudos</button>`;
}

export function plus({ S, today, src, min, url }) {
  const list = S.log.filter(x => x.type === 'complemento' && x.date === today), listen = LISTEN[level(S)];
  const links = { duolingo: 'https://www.duolingo.com/learn', curso: S.course, ouvir: listen[1] }, sub = { duolingo: 'Vocabulário rápido', curso: 'Udemy', ouvir: listen[0], outro: 'Filme, música, livro' };
  const source = ([k, n]) => `<div class="phrase src"><button data-do="src" data-v="${k}" aria-pressed="${src === k}"><b>${n}</b><span>${sub[k]}</span></button>${links[k] ? `<a class="ghost" data-do="away" data-v="${k}" href="${esc(links[k])}" ${outside}>Abrir${ICON.out}</a>` : ''}</div>`;
  const added = x => `<div class="phrase"><div><b>${L.SOURCES[x.src] ?? 'Outro estudo'}</b><span>${hm(x.min)}</span></div><button class="ico" data-do="unadd" data-id="${esc(x.id)}" aria-label="Apagar ${hm(x.min)}">${ICON.close}</button></div>`;
  return head('Outros estudos') + `<p class="note">Somam no seu total de horas. A lição do dia e as 7 lições continuam iguais.</p>
    <div class="block">${Object.entries(L.SOURCES).map(source).join('')}</div>
    <div class="block"><label id="howlong">Quanto tempo você estudou?</label>
      <div class="hm" role="group" aria-labelledby="howlong"><label>Horas<input type="number" id="ph" inputmode="numeric" min="0" max="10" value="${Math.floor(min / 60)}"></label><label>Minutos<input type="number" id="pm" inputmode="numeric" min="0" max="59" value="${min % 60}"></label></div>
      <button class="cta" data-do="add">Somar em ${L.SOURCES[src]}</button></div>
    ${list.length ? `<div class="block"><label>Somado hoje</label>${list.map(added).join('')}</div>` : ''}
    <div class="block"><label for="ptime">Lembrete para outros estudos</label><input type="time" id="ptime" value="${esc(S.plusTime)}">
      <a class="ghost" id="pcal" href="${esc(url)}" ${outside}>Criar na Google Agenda</a><p class="note">Na agenda você escolhe os dias em que ele se repete.</p></div>
    <div class="block"><label for="course">Link do seu curso</label><input type="url" id="course" inputmode="url" value="${esc(S.course)}"><button class="ghost" data-do="course">Salvar link</button></div>`;
}

const DAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
function weekBlock(S, today) {
  const w = L.weekSummary(S, today), top = Math.max(30, ...w.days.map(d => d.min)), did = w.days.filter(d => d.min).length;
  const name = d => DAYS[new Date(d.date + 'T12:00').getDay()];
  return `<div class="block"><label>Sua semana <small>Últimos 7 dias.</small></label>
    <div class="days" role="img" aria-label="Estudou em ${did} de 7 dias">${w.days.map(d => `<div><i style="height:${d.min ? Math.max(12, Math.round(d.min / top * 64)) : 4}px" class="${d.min ? 'on' : ''}"></i><span>${name(d)}</span></div>`).join('')}</div>
    <p><b>${did} ${did === 1 ? 'dia' : 'dias'}, ${hm(w.min)}</b>${w.lessons ? ` e ${w.lessons} ${w.lessons === 1 ? 'lição' : 'lições'}` : ''}.${w.last ? ` Na semana anterior foram ${hm(w.last)}.` : ''}</p>
    ${w.of ? `<p>Nos flashcards, você lembrou <b>${w.hit} de ${w.of}</b>.</p>` : ''}
    ${w.repeated.length ? `<label>Erros que mais se repetem</label>${w.repeated.map(m => `<div class="phrase fix"><div><s lang="en">${esc(m.wrong)}</s><b lang="en">${esc(m.right)}</b><span>${m.times} vezes</span></div></div>`).join('')}<button class="ghost" data-do="extra" data-v="treino">Treinar esses erros</button>` : ''}</div>`;
}

export function progress({ S, today }) {
  const p = L.progress(S, today), hours = L.goalHours(S), pct = Math.min(100, p.total / (hours * 60) * 100), last = S.voice.at(-1);
  const forecast = p.total >= hours * 60 ? 'Você passou das horas médias. Faça um teste de nível para confirmar.'
    : p.months ? `No ritmo das últimas duas semanas, faltam cerca de ${p.months} ${p.months === 1 ? 'mês' : 'meses'}.` : 'A previsão aparece depois de uma semana de uso.';
  return head('Minha evolução') + `<div class="stats"><div class="wide"><b>${hm(p.total)}</b><span>de estudo${p.plus ? `, ${hm(p.plus)} fora das lições` : ' no app'}</span></div>
      <div><b>${p.lessons}</b><span>lições</span></div><div><b>${S.phrases.length}</b><span>frases, ${p.mastered} dominadas</span></div></div>
    ${weekBlock(S, today)}
    <div class="block"><label>Caminho do ${S.from === 'B1' ? 'B1 ao B2' : 'A2 ao B1'}</label><div class="road"><i style="width:${Math.max(2, pct)}%"></i></div>
      <p class="note">${forecast} É uma estimativa: em média são ${hours} horas de estudo, contando também os outros estudos que você somar aqui.</p></div>
    <div class="block"><label>Sua fala</label><p class="note">${last ? `Última gravação em ${shortDay(last.date)}: ${L.FEEL[last.feel].toLowerCase()}.` : 'Horas não mostram se você fala melhor. Uma gravação por mês mostra.'}</p>
      <button class="ghost" data-do="voice">${last ? 'Ver ou gravar de novo' : 'Gravar a fala do mês'}</button></div>
    <button class="ghost" data-do="plus">Somar outros estudos</button>`;
}

export function voice({ S }) {
  return head('Fala do mês') + `<div class="block"><label>Grave 1 minuto, sempre com o mesmo assunto</label>
      <p class="heard" lang="en">${VOICE_TOPIC.en}</p><p class="note">${VOICE_TOPIC.pt}</p><button class="ghost" data-do="say" data-t="${esc(VOICE_TOPIC.en)}">${ICON.play}Ouvir o assunto</button></div>
    <div class="panel"><div class="step"><span class="n">1</span>Abra o gravador do seu celular</div><div class="step"><span class="n">2</span>Fale por 1 minuto, sem ler e sem recomeçar</div><div class="step"><span class="n">3</span>Ouça a gravação do mês passado e compare</div></div>
    <p class="note">O áudio fica no seu gravador. Aqui fica só a data e como foi.</p>
    <div class="block"><label>Já gravou? Como foi?</label>${L.FEEL.map((n, i) => `<button class="pickrow" data-do="voicedone" data-v="${i}"><b>${n}</b></button>`).join('')}</div>
    ${S.voice.length ? `<div class="block"><label>Suas gravações</label>${[...S.voice].reverse().slice(0, 12).map(x => `<div class="pickrow"><b>${L.FEEL[x.feel]}</b><span>${shortDay(x.date)}</span></div>`).join('')}</div>` : ''}`;
}

export function phrases({ S, today, ready }) {
  const due = L.dueCount(S, today), start = `<p class="note">Cada frase que você guarda vira um flashcard. Quer começar agora?</p><button class="cta" data-do="starter">Começar com ${ready} frases das lições</button>`;
  const review = `<button class="cta" data-do="extra" data-v="revisao">${due ? `Revisar ${due} de hoje` : 'Treinar mesmo assim'}</button>${due ? '' : '<p class="note">Nada para hoje. Cada cartão volta perto do dia em que você iria esquecer.</p>'}`;
  const list = [...S.phrases].reverse().sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
  return head('Flashcards') + (S.phrases.length ? review : start) + '<button class="ghost" data-do="newcard">Criar cartões</button>' + (S.phrases.length && ready ? `<button class="plain" data-do="starter">Trazer ${ready} ${ready === 1 ? 'frase' : 'frases'} das suas lições</button>` : '')
    + (list.length ? `<div class="group">${list.map(p => deletable.phrase(p, today)).join('')}</div>` : '')
    + (S.mistakes.length ? `<div class="group"><label>Erros para treinar <small>Vêm das suas conversas.</small></label>${[...S.mistakes].reverse().map(deletable.mistake).join('')}</div>` : '');
}

export const newcard = () => head('Criar cartões') + `<div class="block"><div><label for="cen">Frase em inglês</label><input type="text" id="cen" lang="en" autocapitalize="sentences"></div>
      <div><label for="cpt">Em português</label><input type="text" id="cpt"></div><button class="cta" data-do="addcard">Guardar cartão</button></div>
    <div class="block"><label for="cmany">Ou cole vários <small>Um por linha: inglês = português.</small></label><textarea id="cmany" placeholder="I’m on it. = Pode deixar comigo."></textarea>
      <button class="ghost" data-do="addmany">Guardar todos</button><p class="note">Também aceita o texto exportado do Anki. Entram ${L.NEW_A_DAY} cartões novos por dia, para não pesar.</p></div>`;

export const settings = ({ S, accountBox, reminderBox, install, iPhoneWeb, link, update }) => head('Ajustes') + accountBox + reminderBox
  + `<div class="block"><label>IA para conversar</label><div class="pick">${aiPick(S.ai)}</div></div>
    <div class="block"><label>Nível das lições</label>${chips(LEVELS, level(S), 'level', 'min')}</div>
    <div class="block"><label>Minutos por dia</label>${chips([...PACE, [45, 'Máximo']], S.minutes, 'pace', 'min')}</div>
    <button class="row" role="switch" aria-checked="${S.hold}" data-do="hold"><span>Ficar em ${S.minutes} minutos</span><span class="switch"></span></button>
    <div class="block"><label>Cópia de segurança <small>Um arquivo seu, para guardar ou levar sem conta.</small></label>
      <div class="two"><button class="ghost" data-do="export">Salvar cópia</button><button class="ghost" data-do="import">Trazer cópia</button></div></div>
    ${install ? '<button class="cta" data-do="install">Instalar como app</button>' : iPhoneWeb ? '<p class="note">No iPhone, continue usando pelo navegador por enquanto. O ícone na tela inicial guarda um progresso separado, a menos que você entre na conta.</p>' : ''}
    ${update ? `<a class="cta" href="${APK}" ${outside}>Baixar a versão ${esc(update.replace('v', ''))}</a>` : ''}
    <p class="note">Versão ${VERSION} · <a href="${link}privacidade.html" ${outside}>Privacidade</a></p>`;
