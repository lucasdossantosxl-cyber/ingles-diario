// Pedaços de tela usados em mais de um lugar. Só devolvem texto HTML; não mudam nada.
import * as L from './logic.js';
import { ICON } from './art.js';

export const VERSION = '0.9.1';
export const APK = 'https://github.com/lucasdossantosxl-cyber/ingles-diario/releases/latest/download/ingles-de-hoje.apk';
export const AI = {
  chatgpt: ['ChatGPT', 'https://chatgpt.com/'],
  gemini: ['Gemini', 'https://gemini.google.com/app'],
  claude: ['Claude', 'https://claude.ai/new'],
};
export const PACE = [[10, 'Leve'], [15, 'Firme'], [20, 'Forte'], [30, 'Intenso']];
export const LEVELS = [['A2', 'Básico'], ['B1', 'Médio'], ['B2', 'Alto']];
export const TIMES = [['07:30', 'Manhã'], ['12:30', 'Almoço'], ['20:00', 'Noite'], ['22:00', 'Mais tarde']];
const BBC = ['BBC, 6 Minute English', 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english'];
export const LISTEN = {
  A2: ['British Council, nível A2', 'https://learnenglish.britishcouncil.org/free-resources/listening/a2'],
  B1: BBC,
  B2: BBC,
};

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); // todo texto de fora passa por aqui
export const hm = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
export const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
export const shortDay = iso => iso.split('-').reverse().join('/');

export const kind = l => ({ aula: 'Aula', conversa: 'Conversa', desafio: 'Desafio' })[l.type];
export const label = l => l.type === 'desafio' ? 'Desafio de fala' : l.extra ? 'Conversa extra' : `${kind(l)}, lição ${l.n}`;
export const head = t => `<header class="top"><h2>${t}</h2><button class="ico" data-do="close" aria-label="Fechar">${ICON.close}</button></header>`;

export const chips = (list, on, act, key) => `<div class="opts" role="group">${list.map(([v, n]) =>
  `<button data-do="${act}" data-v="${v}" aria-pressed="${v === on}"><b>${key === 'min' ? v : n}</b><span>${key === 'min' ? n : v}</span></button>`).join('')}</div>`;

export const aiPick = on => Object.entries(AI).map(([k, [n]]) =>
  `<button data-do="ai" data-k="${k}" aria-pressed="${on === k}">${n}<span class="dot"></span></button>`).join('');

// Título da tela com o aviso de onde o progresso está salvo. Tocar abre Ajustes, onde fica a conta.
export const title = (name, saved) => `<button class="who" data-do="settings"><strong>${name}</strong><small id="saved">${esc(saved)}</small></button>`;
export const updateBar = v => v ? `<section class="update"><p><b>Versão ${esc(v.replace('v', ''))} disponível</b><span>Instale por cima desta.</span></p><a class="ghost" href="${APK}" target="_blank" rel="noopener">Baixar</a><button class="ico" data-do="noupdate" aria-label="Agora não">${ICON.close}</button></section>` : '';

export const icons = (S, due) => `<div class="icons">
  <button class="ico" data-do="progress" aria-label="Minha evolução">${ICON.chart}</button>
  <button class="ico" data-do="phrases" aria-label="Meus flashcards${due ? `: ${due} para hoje` : ''}">${ICON.book}${due ? `<span class="badge">${due}</span>` : ''}</button>
  <button class="ico" data-do="settings" aria-label="Ajustes">${ICON.gear}</button></div>`;

export function week(S) {
  const next = S.hold || S.minutes >= L.MAX_CAP ? `${S.minutes} min por dia` : S.minutes >= S.cap ? 'depois, você escolhe' : `depois, ${S.minutes + 5} min`;
  return `<section class="week"><p><b>${S.toward} de 7 lições</b><span>${next}</span></p>
    <div class="bar" aria-hidden="true">${[...Array(7)].map((_, i) => `<i class="${i < S.toward ? 'on' : ''}"></i>`).join('')}</div></section>`;
}

// Com `checked`, os passos viram botões para marcar.
export const stepList = (l, minutes, checked) => L.steps(l, minutes).map((s, i) => {
  const done = checked?.has(i), inside = `<span class="n">${done ? ICON.check : i + 1}</span>${esc(s.t)}<span class="m">${s.m} min</span>`;
  return checked ? `<button data-do="step" data-i="${i}" aria-pressed="${done}" class="step">${inside}</button>` : `<div class="step">${inside}</div>`;
}).join('');

export const focusCard = f => f ? `<section class="focus"><p><b>Foco: ${esc(f.name)}</b></p><p>${esc(f.tip)}</p>
  <p class="no" lang="en"><span>Evite</span>${esc(f.wrong)}</p>
  <p class="yes" lang="en"><span>Diga</span>${esc(f.right)}</p>
  <button class="ghost" data-do="say" data-t="${esc(f.good)}">${ICON.play}<span lang="en">${esc(f.good)}</span></button></section>` : '';

const closeIcon = (act, name, attr) => `<button class="ico" data-do="${act}" ${attr} aria-label="${name}">${ICON.close}</button>`;
export const phraseCard = (p, action = '') => `<div class="phrase"><div><b lang="en">${esc(p.en)}</b>${p.pt ? `<span>${esc(p.pt)}</span>` : ''}${p.from ? `<span>${esc(p.from)}</span>` : ''}${p.box ? `<span class="tag">${L.status(p)}</span>` : ''}</div>
  <button class="ico" data-do="say" data-t="${esc(p.en)}" aria-label="Ouvir">${ICON.play}</button>${action}</div>`;
export const mistakeCard = (m, action = '') => `<div class="phrase fix"><div><span>Você disse: <s lang="en">${esc(m.wrong)}</s></span><b lang="en">${esc(m.right)}</b>${m.tip ? `<span>${esc(m.tip)}</span>` : ''}</div>${action}</div>`;

// O que o app achou no texto colado, antes de guardar.
export function foundCards({ found = [], fixes = [] }) {
  return found.map((p, i) => phraseCard(p, closeIcon('drop', 'Não guardar', `data-i="${i}"`))).join('')
    + (fixes.length ? `<label>Erros para treinar <small>Aparecem no treino de gramática.</small></label>${fixes.map((m, i) => mistakeCard(m, closeIcon('dropfix', 'Não guardar', `data-i="${i}"`))).join('')}` : '');
}
const back = (due, today) => due <= today ? 'para hoje' : due === L.addDays(today, 1) ? 'volta amanhã' : `volta em ${shortDay(due).slice(0, 5)}`;
export const deletable = {
  phrase: (p, today) => phraseCard({ ...p, from: `${p.source ? p.source + ', ' : ''}${back(p.due, today)}` }, closeIcon('del', 'Apagar', `data-id="${esc(p.id)}"`)),
  mistake: m => mistakeCard(m, closeIcon('delfix', 'Apagar', `data-id="${esc(m.id)}"`)),
};
