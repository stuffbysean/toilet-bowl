// View model -> SVG scene over the rendered bathroom art (assets/bathroom.jpg, 1080x1920).
// Pure string building; DOM only inside the mount/show helpers at the bottom.
import { formatGap } from './standings.js';

const W = 1080, ART_H = 1920, H = 2150; // the art plus a strip of floor for the footer
const SERIF = "font-family:'Cinzel',Georgia,'Times New Roman',serif";
const BODY = "font-family:Georgia,'Times New Roman',serif";
const INK = '#3A2608', NAVY = '#1F3557', RED = '#B0302B', GREEN = '#2F6B1A', AMBER = '#9A5B0C';

// Measured from the art.
const COLUMN_X = [88, 264, 448, 637, 818, 993];
const PLATE_Y = 545;
const SIGN = { x: 362, y: 770, w: 356, h: 268 };
const SIGN_ROWS_Y = [862, 910, 958, 1006];
const WATER = { cx: 540, cy: 1222, rx: 195, ry: 58 };
const WATERLINE = 1250;
const DUCK = { w: 140, h: 162, xs: [442, 640] };

export function escapeXml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
// Squeeze long names into a fixed width instead of overflowing their plate.
const fit = (name, max) => (name.length > 7 ? `textLength="${max}" lengthAdjust="spacingAndGlyphs"` : '');
const text = (x, y, content, style, extra = '') =>
  `<text x="${x}" y="${y}" ${extra} style="${style}">${escapeXml(content)}</text>`;
// Carved-into-marble text: a light highlight under a dark fill.
const engraved = (x, y, content, style) =>
  text(x, y + 2, content, `${style};fill:rgba(255,248,230,.85)`, 'text-anchor="middle"')
  + text(x, y, content, `${style};fill:#6B4A16`, 'text-anchor="middle"');

export function sceneSvg(vm) {
  return [
    `<svg class="scene" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="${escapeXml(ariaSummary(vm))}">`,
    defs(),
    `<image href="assets/bathroom.jpg" x="0" y="0" width="${W}" height="${ART_H}"/>`,
    `<rect x="0" y="1640" width="${W}" height="${ART_H - 1640 + 2}" fill="url(#floor-fade)"/><rect x="0" y="${ART_H}" width="${W}" height="${H - ART_H}" fill="#E7D7B6"/>`,
    temple(vm),
    sign(vm),
    water(vm),
    rimTag(vm),
    vm.mode === 'flush' && vm.matchup?.loser ? plaque(vm) : '',
    footer(vm),
    '</svg>',
  ].join('');
}

function ariaSummary(vm) {
  const water = vm.bowl.filter((b) => b.zone === 'water').map((b) => b.name);
  return `Toilet bowl standings. Below the rim: ${water.join(' and ') || 'nobody yet'}.`;
}

function defs() {
  return `<defs>
    <linearGradient id="brass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FBE7A1"/><stop offset=".45" stop-color="#D9AE4E"/><stop offset="1" stop-color="#8E6620"/>
    </linearGradient>
    <linearGradient id="enamel" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFDF5"/><stop offset="1" stop-color="#F1E7CF"/>
    </linearGradient>
    <linearGradient id="floor-fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E7D7B6" stop-opacity="0"/><stop offset="1" stop-color="#E7D7B6"/>
    </linearGradient>
    <linearGradient id="frost" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgba(255,251,240,.88)"/><stop offset="1" stop-color="rgba(250,240,218,.92)"/>
    </linearGradient>
    <filter id="drop" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#3A2608" flood-opacity=".35"/>
    </filter>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="160%">
      <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#3A2608" flood-opacity=".3"/>
    </filter>
    <clipPath id="water-clip"><ellipse cx="${WATER.cx}" cy="${WATER.cy}" rx="${WATER.rx}" ry="${WATER.ry}"/></clipPath>
    <clipPath id="above-water"><rect x="0" y="0" width="${W}" height="${WATERLINE + 6}"/></clipPath>
  </defs>`;
}

function temple(vm) {
  const title = engraved(540, 238, 'THE TOILET BOWL', `${SERIF};font-size:66px;font-weight:600;letter-spacing:6px`);
  const season = vm.season ? engraved(540, 112, vm.season, `${SERIF};font-size:34px;letter-spacing:10px`) : '';
  const plates = vm.playoff.slice(0, 6).map((p, i) => nameplate(COLUMN_X[i], p)).join('');
  return title + season + plates;
}

function nameplate(cx, team) {
  const w = 150, h = 60, x = cx - w / 2, y = PLATE_Y - h / 2;
  return `<g class="plate" filter="url(#soft)">`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#brass)" stroke="#6B4A16" stroke-width="2.5"/>`
    + `<circle cx="${x + 12}" cy="${PLATE_Y}" r="3.5" fill="#6B4A16"/><circle cx="${x + w - 12}" cy="${PLATE_Y}" r="3.5" fill="#6B4A16"/>`
    + text(cx, PLATE_Y + 10, clip(team.name, 14), `fill:${INK};${BODY};font-size:28px;font-weight:700`, `text-anchor="middle" ${fit(team.name, 118)}`)
    + `</g>`;
}

function sign(vm) {
  const flush = vm.mode === 'flush';
  const title = flush ? 'ESCAPED' : vm.mode === 'kickoff' ? 'AWAITING KICKOFF' : 'SAFE, FOR NOW';
  const rows = vm.bowl.filter((b) => b.zone !== 'water').slice(0, 4);
  const { x, y, w, h } = SIGN;
  return `<g class="sign">`
    + `<path d="M383 762 L${x + 40} ${y + 6} M697 762 L${x + w - 40} ${y + 6}" stroke="#6B4A16" stroke-width="3"/>`
    + `<g filter="url(#drop)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="url(#enamel)" stroke="${NAVY}" stroke-width="5"/></g>`
    + `<rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="15" fill="none" stroke="${NAVY}" stroke-width="1.5" opacity=".5"/>`
    + `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`
    + text(540, y + 44, title, `fill:${NAVY};${SERIF};font-size:24px;font-weight:600;letter-spacing:3px`, 'text-anchor="middle"')
    + `<path d="M${x + 40} ${y + 58} H${x + w - 40}" stroke="${NAVY}" stroke-width="1.5" opacity=".4"/>`
    + rows.map((b, i) => signRow(b, SIGN_ROWS_Y[i], flush)).join('')
    + `</g>`;
}

function signRow(b, y, flush) {
  const gapColor = b.zone === 'warning' ? AMBER : GREEN;
  const rank = b.gap === null && !flush ? '' : String(b.rank);
  return `<g class="team zone-${b.zone}" data-name="${escapeXml(b.name)}" role="button" tabindex="0">`
    + text(392, y, rank, `fill:#8A7A5C;${BODY};font-size:24px`, 'text-anchor="middle"')
    + text(414, y, clip(b.name, 11), `fill:${INK};${BODY};font-size:34px`)
    + (flush ? '' : text(698, y, formatGap(b.gap, b.zone), `fill:${gapColor};${BODY};font-size:32px;font-weight:700;font-variant-numeric:tabular-nums`, 'text-anchor="end"'))
    + `</g>`;
}

function water(vm) {
  const flush = vm.mode === 'flush' && vm.matchup;
  const teams = flush ? vm.matchup.teams : vm.bowl.filter((b) => b.zone === 'water');
  const shimmer = `<g clip-path="url(#water-clip)"><g class="swirl">`
    + `<ellipse cx="${WATER.cx}" cy="${WATER.cy}" rx="150" ry="40" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-dasharray="60 90"/>`
    + `<ellipse cx="${WATER.cx}" cy="${WATER.cy}" rx="95" ry="24" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="3" stroke-dasharray="40 70"/>`
    + `</g></g>`;
  const ducks = teams.slice(0, 2).map((b, i) => duck(b, i, flush, flush && i === 0 && teams.length > 1)).join('');
  return shimmer + ducks;
}

function duck(b, i, flush, leading) {
  const cx = DUCK.xs[i];
  const lift = leading ? -26 : 0;
  const top = WATERLINE - DUCK.h * 0.86 + lift;
  const mirror = i === 1 ? ` transform="translate(${cx * 2} 0) scale(-1 1)"` : '';
  const value = flush ? b.wk17.toFixed(1) : formatGap(b.gap, b.zone);
  const labelY = top - 48;
  const w = 190, h = 72;
  return `<g class="team duck zone-water" data-name="${escapeXml(b.name)}" role="button" tabindex="0">`
    + `<rect class="hit" x="${cx - 100}" y="${labelY - 4}" width="200" height="${WATERLINE - labelY + 14}" fill="transparent"/>`
    + `<g class="bob"><g clip-path="url(#above-water)"><image href="assets/duck.png" x="${cx - DUCK.w / 2}" y="${top}" width="${DUCK.w}" height="${DUCK.h}"${mirror}/></g>`
    + `<ellipse cx="${cx}" cy="${WATERLINE + 2}" rx="68" ry="9" fill="rgba(255,255,255,.5)"/></g>`
    + `<g filter="url(#soft)"><rect x="${cx - w / 2}" y="${labelY}" width="${w}" height="${h}" rx="18" fill="url(#enamel)" stroke="${RED}" stroke-width="3"/></g>`
    + text(cx, labelY + 30, clip(b.name, 14), `fill:${INK};${BODY};font-size:28px;font-weight:700`, `text-anchor="middle" ${fit(b.name, 160)}`)
    + text(cx, labelY + 61, value, `fill:${flush ? INK : RED};${BODY};font-size:26px;font-weight:700;font-variant-numeric:tabular-nums`, 'text-anchor="middle"')
    + `</g>`;
}

const RIM_LABELS = { normal: 'the rim', tied: 'tied at the rim', kickoff: 'kickoff pending' };

function rimTag(vm) {
  const label = vm.mode === 'flush' ? 'head to head' : RIM_LABELS[vm.rim] ?? 'the rim';
  const w = Math.max(170, label.length * 19 + 40);
  return `<g class="rim-tag" filter="url(#soft)">`
    + `<rect x="${540 - w / 2}" y="1302" width="${w}" height="44" rx="22" fill="${NAVY}" stroke="#F3D98C" stroke-width="3"/>`
    + text(540, 1333, label.toUpperCase(), `fill:#FBE7A1;${SERIF};font-size:22px;font-weight:600;letter-spacing:3px`, 'text-anchor="middle"')
    + `</g>`;
}

function plaque(vm) {
  return `<g class="plaque" filter="url(#drop)">`
    + `<rect x="345" y="1420" width="390" height="130" rx="16" fill="url(#brass)" stroke="#6B4A16" stroke-width="3"/>`
    + text(540, 1465, `League loser, ${vm.season}`, `fill:${INK};${SERIF};font-size:26px;letter-spacing:2px`, 'text-anchor="middle"')
    + text(540, 1522, clip(vm.matchup.loser, 14), `fill:${RED};${SERIF};font-size:46px;font-weight:600`, 'text-anchor="middle"')
    + `</g>`;
}

function footer(vm) {
  const steps = [[15, 'Wk 15', 360], [16, 'Wk 16', 540], [17, 'Flush', 720]];
  const dots = steps.map(([week, label, x]) => {
    const done = week < vm.currentWeek, now = week === vm.currentWeek;
    const fill = now ? INK : done ? '#C9A34E' : '#FFFDF6';
    return `<circle cx="${x}" cy="2016" r="15" fill="${fill}" stroke="${INK}" stroke-width="4"/>`
      + text(x, 2068, label, `fill:${now ? INK : '#7A6A4C'};${BODY};font-size:28px;${now ? 'font-weight:700' : ''}`, 'text-anchor="middle"');
  }).join('');
  const updated = vm.updated ? `Updated ${vm.updated} · changes can take ~5 min` : 'Changes can take ~5 min to appear';
  return `<g filter="url(#drop)"><rect x="150" y="1966" width="780" height="164" rx="34" fill="url(#frost)" stroke="#C9A34E" stroke-width="2"/></g>`
    + `<path d="M378 2016 H522 M558 2016 H702" stroke="#B8A27A" stroke-width="4" stroke-dasharray="10 8"/>`
    + dots
    + text(540, 2110, updated, `fill:#6B5B3E;${BODY};font-size:24px`, 'text-anchor="middle"');
}

// ---- DOM helpers (browser only) ----

// Adds one-shot animation classes; CSS decides whether they move (reduced motion).
export function playEffects(container, { fell = [], climbed = [], flush = false } = {}) {
  const once = (el, cls) => {
    if (!el) return;
    el.classList.remove(cls);
    el.getBoundingClientRect(); // restart the animation if it is already set
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  };
  const team = (name) => container.querySelector(`.team[data-name="${CSS.escape(name)}"]`);
  fell.forEach((n) => once(team(n), 'splash'));
  climbed.forEach((n) => once(team(n), 'hop'));
  if (flush) once(container.querySelector('.scene'), 'flushing');
}

// onTeamTap(name | null): a duck or sign row gives its team; the sign's blank area gives null.
export function mountScene(container, vm, { onTeamTap } = {}) {
  container.innerHTML = sceneSvg(vm);
  if (container.dataset.wired) return;
  container.dataset.wired = '1';
  const fire = (e) => {
    const g = e.target.closest?.('.team, .sign');
    if (g && onTeamTap) onTeamTap(g.classList.contains('team') ? g.dataset.name : null);
  };
  container.addEventListener('click', fire);
  container.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(e); }
  });
}

// Bottom sheet with the full bowl table; the tapped team is highlighted.
export function showStandings(container, vm, highlight = null) {
  container.querySelector('.sheet-backdrop')?.remove();
  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';
  const sheet = document.createElement('section');
  sheet.className = 'sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-label', 'Toilet bowl standings');

  const head = document.createElement('div');
  head.className = 'sheet-head';
  const h = document.createElement('h2');
  h.textContent = vm.mode === 'flush' ? 'Week 17 head to head' : 'Toilet bowl standings';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'sheet-close';
  close.textContent = 'Close';
  head.append(h, close);

  const table = document.createElement('table');
  const cols = vm.mode === 'flush' ? ['', 'Team', 'Wk 15+16', 'Wk 17'] : ['', 'Team', 'Wk 15', 'Wk 16', 'Total', 'Rim'];
  const thead = table.createTHead().insertRow();
  cols.forEach((c) => { const th = document.createElement('th'); th.textContent = c; thead.append(th); });
  const tbody = table.createTBody();
  for (const b of vm.bowl) {
    const tr = tbody.insertRow();
    tr.className = `zone-${b.zone}${b.name === highlight ? ' is-highlight' : ''}`;
    const cells = vm.mode === 'flush'
      ? [b.rank, b.name, b.total.toFixed(2), b.zone === 'water' ? b.wk17.toFixed(2) : '–']
      : [vm.mode === 'kickoff' ? '' : b.rank, b.name, b.wk15.toFixed(2), b.wk16.toFixed(2), b.total.toFixed(2), formatGap(b.gap, b.zone)];
    cells.forEach((v) => { tr.insertCell().textContent = String(v); });
    if (b.rank === 10 && vm.mode !== 'kickoff') tr.classList.add('rim-above');
  }
  sheet.append(head, table);
  backdrop.append(sheet);
  container.append(backdrop);

  const dismiss = () => backdrop.remove();
  close.addEventListener('click', dismiss);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) dismiss(); });
  close.focus();
}
