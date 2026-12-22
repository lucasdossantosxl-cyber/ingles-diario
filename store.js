// Guarda em dois lugares: localStorage (rápido) e IndexedDB (reserva, caso o primeiro suma ou quebre).
import { newState, readSaved } from './logic.js';
const KEY = 'ingles-diario';
const db = () => new Promise((ok, no) => { const r = indexedDB.open(KEY, 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('s', mode), r = f(t.objectStore('s')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };

export const isOurs = e => e.key === KEY;
export function read() {
  const raw = localStorage.getItem(KEY);
  return raw ? readSaved(raw) : null;
}
export async function load() {
  try { const s = read(); if (s) return s; } catch { try { localStorage.setItem(KEY + '-quebrado', localStorage.getItem(KEY)); } catch {} }
  try { return readSaved(await tx('readonly', o => o.get('atual'))); } catch { return newState(); }
}
export function save(s) {
  const text = JSON.stringify(s); let ok = true;
  try { localStorage.setItem(KEY, text); } catch { ok = false; }
  const spare = tx('readwrite', o => o.put(text, 'atual'));
  return ok ? (spare.catch(() => {}), Promise.resolve(true)) : spare.then(() => true, () => false);
}
export const protect = () => navigator.storage?.persist?.().catch(() => {}); // pede ao navegador para não limpar
