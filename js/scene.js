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
const SIGN = { x: 345, y: 688, w: 390, h: 404 };
const SIGN_ROW = { top: 770, h: 78 };
const WATER = { cx: 540, cy: 1222, rx: 195, ry: 58 };
const WATERLINE = 1250;
const DUCK = { w: 140, h: 162, xs: [442, 640] };
const TAG = { y: 1366, w: 214, h: 112, xs: [428, 652] };

export function escapeXml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

// Split a team name into at most `maxLines` lines of about `perLine` characters, on word breaks.
// A single word longer than a line stays whole (it is squeezed when drawn); overflow ends in "…".
export function wrapName(name, perLine, maxLines = 2) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= perLine) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return lines.length ? lines : [''];
  const kept = lines.slice(0, maxLines);
  const rest = lines.slice(maxLines - 1).join(' ');
  kept[maxLines - 1] = rest.length > perLine ? `${rest.slice(0, perLine - 1).trimEnd()}…` : rest;
  return kept;
}

const text = (x, y, content, style, extra = '') =>
  `<text x="${x}" y="${y}" ${extra} style="${style}">${escapeXml(content)}</text>`;
// Squeeze a line into maxWidth only when it would not fit at its font size.
const squeeze = (line, fontSize, maxWidth) =>
  line.length * fontSize * 0.5 > maxWidth ? `textLength="${maxWidth}" lengthAdjust="spacingAndGlyphs"` : '';
// Draw wrapped name lines centred on (cy) vertically.
function nameLines(lines, x, cy, { size, gap, maxWidth, anchor = 'middle', style }) {
  const first = cy - ((lines.length - 1) * gap) / 2 + size * 0.35;
  return lines.map((line, i) => text(x, first + i * gap, line, `${style};font-size:${size}px`,
    `text-anchor="${anchor}" ${squeeze(line, size, maxWidth)}`)).join('');
}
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
  const w = 168, h = 80, x = cx - w / 2, y = PLATE_Y - h / 2;
  const lines = wrapName(team.name, 12);
  return `<g class="plate" filter="url(#soft)">`
    + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#brass)" stroke="#6B4A16" stroke-width="2.5"/>`
    + [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]
      .map(([rx, ry]) => `<circle cx="${rx}" cy="${ry}" r="3" fill="#6B4A16"/>`).join('')
    + nameLines(lines, cx, PLATE_Y, { size: 24, gap: 27, maxWidth: 136, style: `fill:${INK};${BODY};font-weight:700` })
    + `</g>`;
}

function sign(vm) {
  const flush = vm.mode === 'flush';
  const title = flush ? 'ESCAPED' : vm.mode === 'kickoff' ? 'AWAITING KICKOFF' : 'SAFE, FOR NOW';
  const rows = vm.bowl.filter((b) => b.zone !== 'water').slice(0, 4);
  const { x, y, w, h } = SIGN;
  return `<g class="sign">`
    + `<path d="M383 762 L${x + 50} ${y + 6} M697 762 L${x + w - 50} ${y + 6}" stroke="#6B4A16" stroke-width="3"/>`
    + `<g filter="url(#drop)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="24" fill="url(#enamel)" stroke="${NAVY}" stroke-width="5"/></g>`
    + `<rect x="${x + 10}" y="${y + 10}" width="${w - 20}" height="${h - 20}" rx="17" fill="none" stroke="${NAVY}" stroke-width="1.5" opacity=".5"/>`
    + `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`
    + text(540, y + 46, title, `fill:${NAVY};${SERIF};font-size:24px;font-weight:600;letter-spacing:3px`, 'text-anchor="middle"')
    + `<path d="M${x + 40} ${y + 62} H${x + w - 40}" stroke="${NAVY}" stroke-width="1.5" opacity=".4"/>`
    + rows.map((b, i) => signRow(b, SIGN_ROW.top + i * SIGN_ROW.h, flush, i < rows.length - 1)).join('')
    + `</g>`;
}

function signRow(b, top, flush, divider) {
  const cy = top + SIGN_ROW.h / 2;
  const gapColor = b.zone === 'warning' ? AMBER : GREEN;
  const rank = b.gap === null && !flush ? '' : String(b.rank);
  const nameRight = flush ? 715 : 606;
  const lines = wrapName(b.name, flush ? 19 : 14);
  return `<g class="team zone-${b.zone}" data-name="${escapeXml(b.name)}" role="button" tabindex="0">`
    + text(376, cy + 8, rank, `fill:#8A7A5C;${BODY};font-size:24px`, 'text-anchor="middle"')
    + nameLines(lines, 398, cy, { size: 28, gap: 30, maxWidth: nameRight - 398, anchor: 'start', style: `fill:${INK};${BODY}` })
    + (flush ? '' : text(718, cy + 11, formatGap(b.gap, b.zone), `fill:${gapColor};${BODY};font-size:31px;font-weight:700;font-variant-numeric:tabular-nums`, 'text-anchor="end"'))
    + (divider ? `<path d="M${SIGN.x + 26} ${top + SIGN_ROW.h} H${SIGN.x + SIGN.w - 26}" stroke="#D9CBA8" stroke-width="1.5"/>` : '')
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
  const tx = TAG.xs[i];
  const lines = wrapName(b.name, 14);
  return `<g class="team duck zone-water" data-name="${escapeXml(b.name)}" role="button" tabindex="0">`
    + `<rect class="hit" x="${tx - TAG.w / 2}" y="${top}" width="${TAG.w}" height="${TAG.y + TAG.h - top}" fill="transparent"/>`
    + `<g class="bob"><g clip-path="url(#above-water)"><image href="assets/duck.png" x="${cx - DUCK.w / 2}" y="${top}" width="${DUCK.w}" height="${DUCK.h}"${mirror}/></g>`
    + `<ellipse cx="${cx}" cy="${WATERLINE + 2}" rx="68" ry="9" fill="rgba(255,255,255,.5)"/></g>`
    + `<g filter="url(#soft)"><rect x="${tx - TAG.w / 2}" y="${TAG.y}" width="${TAG.w}" height="${TAG.h}" rx="20" fill="url(#enamel)" stroke="${RED}" stroke-width="3"/></g>`
    + nameLines(lines, tx, TAG.y + 36, { size: 25, gap: 28, maxWidth: TAG.w - 24, style: `fill:${INK};${BODY};font-weight:700` })
    + text(tx, TAG.y + TAG.h - 16, value, `fill:${flush ? INK : RED};${BODY};font-size:28px;font-weight:700;font-variant-numeric:tabular-nums`, 'text-anchor="middle"')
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
    + `<rect x="345" y="1505" width="390" height="130" rx="16" fill="url(#brass)" stroke="#6B4A16" stroke-width="3"/>`
    + text(540, 1550, `League loser, ${vm.season}`, `fill:${INK};${SERIF};font-size:26px;letter-spacing:2px`, 'text-anchor="middle"')
    + text(540, 1607, wrapName(vm.matchup.loser, 16, 1)[0], `fill:${RED};${SERIF};font-size:46px;font-weight:600`, 'text-anchor="middle"')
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
