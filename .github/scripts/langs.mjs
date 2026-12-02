// Tarjeta "Lenguajes · Languages" con la paleta del portafolio (Sotobosque).
// Suma los bytes por lenguaje de los repos públicos propios (sin forks) usando la API de GitHub.
// Uso: GITHUB_TOKEN=... node .github/scripts/langs.mjs <usuario> <salida.svg>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [user = 'AndresMorenoS', out = 'dist/langs.svg'] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const headers = { 'User-Agent': 'profile-langs-card', Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const get = async (url) => {
  const r = await fetch(url, { headers });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
};

const repos = (await get(`https://api.github.com/users/${user}/repos?per_page=100&type=owner`)).filter((r) => !r.fork);
const totals = {};
for (const r of repos) {
  const langs = await get(r.languages_url);
  for (const [k, v] of Object.entries(langs)) totals[k] = (totals[k] || 0) + v;
}
const sum = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 6);

const COLORS = ['#29E6FF', '#B6FFB0', '#B98CFF', '#FFC46E', '#FF8AC8', '#C9D3E6'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const font = (f) => readFileSync(`${here}/fonts/${f}`).toString('base64');

const W = 400, H = 195, BX = 26, BW = W - 52;
let x = BX, bar = '', legend = '';
top.forEach(([name, bytes], i) => {
  const pct = (bytes / sum) * 100;
  const w = (pct / 100) * BW;
  bar += `<rect x="${x.toFixed(1)}" y="66" width="${Math.max(w - 2, 1).toFixed(1)}" height="10" fill="${COLORS[i]}"/>`;
  x += w;
  const col = i % 2, row = Math.floor(i / 2);
  const lx = BX + col * 180, ly = 110 + row * 26;
  legend += `<circle cx="${lx + 5}" cy="${ly - 4}" r="4.5" fill="${COLORS[i]}"/><text x="${lx + 18}" y="${ly}" class="s" font-size="13" fill="#E6EDF7">${esc(name)} <tspan fill="#8D9AAD">${pct.toFixed(1)}%</tspan></text>`;
});
if (!top.length) legend = `<text x="${BX}" y="114" class="s" font-size="13" fill="#8D9AAD">Sin datos todavía · No data yet</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Lenguajes más usados / Top languages: ${esc(top.map(([n, b]) => `${n} ${((b / sum) * 100).toFixed(1)}%`).join(', '))}">
<defs><style>
@font-face{font-family:J;font-weight:100;src:url(data:font/woff2;base64,${font('josefin-sans-latin-100-normal.woff2')}) format('woff2')}
@font-face{font-family:S;font-weight:300;src:url(data:font/woff2;base64,${font('sora-latin-300-normal.woff2')}) format('woff2')}
.j{font-family:J,'Josefin Sans',sans-serif;font-weight:100}.s{font-family:S,Sora,sans-serif;font-weight:300}
@keyframes grow{from{transform:scaleX(0)}}.bar{transform-origin:${BX}px 71px;animation:grow 1.2s cubic-bezier(.16,1,.3,1) both}
@media (prefers-reduced-motion: reduce){.bar{animation:none}}
</style><clipPath id="c"><rect x="${BX}" y="66" width="${BW}" height="10" rx="5"/></clipPath></defs>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="20" fill="#0B0C0F" stroke="#2A313D"/>
<text x="${BX}" y="44" class="j" font-size="24" fill="#F6F8FA">Lenguajes · <tspan fill="#7EF0FF">Languages</tspan></text>
<g clip-path="url(#c)"><rect x="${BX}" y="66" width="${BW}" height="10" fill="#1A1D23"/><g class="bar">${bar}</g></g>
${legend}
</svg>`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, svg);
console.log(`langs.svg: ${top.map(([n]) => n).join(', ')} (${repos.length} repos)`);
