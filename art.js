// Ilustrações próprias, em SVG.
const bars = [40, 84, 128, 72, 150, 96, 56, 112, 44];
export const ART = {
  aula: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="340" cy="40" r="110" fill="#5670FF"/><circle cx="40" cy="250" r="90" fill="#2A43DB"/>
  <path d="M102 176v-22a98 98 0 0 1 196 0v22" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/><rect x="78" y="160" width="50" height="92" rx="25" fill="#FFCB45"/><rect x="272" y="160" width="50" height="92" rx="25" fill="#FFCB45"/>
  ${bars.map((h, i) => `<rect x="${148 + i * 12}" y="${190 - h / 3}" width="7" height="${h / 1.5}" rx="3.5" fill="${i % 3 === 1 ? '#FF7D5C' : '#fff'}"/>`).join('')}</svg>`,
  conversa: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="50" cy="50" r="110" fill="#FF9478"/><circle cx="370" cy="260" r="90" fill="#F0643F"/>
  <path d="M70 92a34 34 0 0 1 34-34h118a34 34 0 0 1 34 34v52a34 34 0 0 1-34 34h-76l-40 34v-34h-2a34 34 0 0 1-34-34z" fill="#fff"/><circle cx="130" cy="112" r="8" fill="#15162B"/><circle cx="196" cy="112" r="8" fill="#15162B"/><path d="M142 134q21 20 42 0" fill="none" stroke="#15162B" stroke-width="7" stroke-linecap="round"/>
  <path d="M190 178a30 30 0 0 1 30-30h82a30 30 0 0 1 30 30v40a30 30 0 0 1-30 30v30l-34-30h-48a30 30 0 0 1-30-30z" fill="#15162B"/>${[26, 48, 66, 38, 54, 24].map((h, i) => `<rect x="${216 + i * 16}" y="${198 - h / 2}" width="8" height="${h}" rx="4" fill="#FFCB45"/>`).join('')}</svg>`,
  desafio: '',
  feito: `<svg viewBox="0 0 400 300" aria-hidden="true"><circle cx="200" cy="160" r="104" fill="#15162B"/><path d="m152 162 34 34 64-70" fill="none" stroke="#BDF0DC" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="44" y="60" width="40" height="40" rx="12" fill="#3654FF" transform="rotate(18 64 80)"/><circle cx="336" cy="70" r="24" fill="#FF7D5C"/><path d="M60 230q24-34 48 0" fill="none" stroke="#FF7D5C" stroke-width="13" stroke-linecap="round"/><rect x="316" y="212" width="50" height="20" rx="10" fill="#FFCB45" transform="rotate(-24 340 222)"/><circle cx="190" cy="26" r="11" fill="#3654FF"/></svg>`,
};
const i = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  gear: i('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>'),
  book: i('<path d="M6 4h12v16l-6-4-6 4z"/>'), play: i('<path d="M5 9v6h4l5 4V5L9 9z"/><path d="M18 9a4 4 0 0 1 0 6"/>'),
  chart: i('<path d="M5 20v-6M12 20V9M19 20V4"/>'),
  check: i('<path d="m5 13 4 4L19 7"/>'), close: i('<path d="M6 6l12 12M18 6 6 18"/>'), out: i('<path d="M7 17 17 7M9 7h8v8"/>'), copy: i('<rect x="9" y="9" width="11" height="11" rx="3"/><path d="M5 15V7a3 3 0 0 1 3-3h7"/>'),
};
