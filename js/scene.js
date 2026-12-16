// View model -> SVG scene. Pure string building; DOM only inside mount/show helpers.
import { formatGap } from './standings.js';

const C = {
  ivory: '#FFFDF6', parchment: '#F3ECDD', stone: '#C9BFA8', stoneLight: '#D9CFB8',
  capital: '#E8DFC9', flute: '#EDE5D2', gold: '#C9A34E', goldDark: '#B8A27A',
  ink: '#3A2F1E', inkSoft: '#8A7A5C', water: '#A9D6E5', waterLine: '#86BFD2',
  floor: '#E2D6BD', floorLine: '#D3C5A6', green: '#3B6D11', amber: '#854F0B',
  red: '#A32D2D', waterInk: '#0C447C', porcelain: '#FFFFFF', tank: '#FBFAF6',
};
const SERIF = "font-family:'Cinzel',Georgia,'Times New Roman',serif";
const BODY = "font-family:Georgia,'Times New Roman',serif";
const PILLAR_X = [24, 64, 130, 190, 256, 296];
const LID_ROWS_Y = [232, 258, 284, 310];
const WATER_ROWS_Y = [372, 400];

export function escapeXml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const text = (x, y, content, style, extra = '') =>
  `<text x="${x}" y="${y}" ${extra} style="${style}">${escapeXml(content)}</text>`;

export function sceneSvg(vm) {
  return [
    `<svg class="scene" viewBox="0 0 320 648" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(ariaSummary(vm))}">`,
    `<rect width="320" height="648" fill="${C.parchment}"/>`,
    temple(vm),
    floor(),
    toilet(vm),
    footer(vm),
    '</svg>',
  ].join('');
}

function ariaSummary(vm) {
  const water = vm.bowl.filter((b) => b.zone === 'water').map((b) => b.name);
  return `Toilet bowl standings. Below the rim: ${water.join(' and ') || 'nobody yet'}.`;
}

function temple(vm) {
  const pediment = [
    `<path d="M6 80 L160 28 L314 80 Z" fill="${C.ivory}" stroke="${C.stone}" stroke-width="1.5"/>`,
    text(160, 62, 'THE TOILET BOWL', `fill:${C.ink};${SERIF};font-size:15px;letter-spacing:2px;font-weight:600`, 'text-anchor="middle"'),
    vm.season ? text(160, 75, vm.season, `fill:${C.inkSoft};${BODY};font-size:9px;letter-spacing:3px`, 'text-anchor="middle"') : '',
    `<rect x="4" y="80" width="312" height="12" fill="${C.capital}" stroke="${C.stone}"/>`,
  ].join('');
  const pillars = vm.playoff.slice(0, 6).map((p, i) => pillar(PILLAR_X[i], p)).join('');
  return pediment + pillars;
}

function pillar(cx, team) {
  const x = cx - 13;
  return `<g class="pillar">`
    + `<rect x="${x}" y="128" width="26" height="218" fill="${C.ivory}" stroke="${C.stoneLight}"/>`
    + `<path d="M${cx - 6} 132 V342 M${cx} 132 V342 M${cx + 6} 132 V342" stroke="${C.flute}"/>`
    + `<rect x="${cx - 18}" y="120" width="36" height="9" fill="${C.capital}" stroke="${C.stoneLight}"/>`
    + `<rect x="${cx - 18}" y="344" width="36" height="8" fill="${C.capital}" stroke="${C.stoneLight}"/>`
    + `<circle cx="${cx}" cy="104" r="13" fill="${C.porcelain}" stroke="${C.goldDark}"/>`
    + text(cx, 108, clip(team.initials, 3), `fill:${C.ink};${BODY};font-size:10px;font-weight:600`, 'text-anchor="middle"')
    + text(0, 0, clip(team.name.toUpperCase(), 14), `fill:${C.inkSoft};${BODY};font-size:10px;letter-spacing:1px`,
      `transform="translate(${cx + 4},${330}) rotate(-90)"`)
    + `</g>`;
}

function floor() {
  return `<rect x="0" y="540" width="320" height="108" fill="${C.floor}"/>`
    + `<path d="M0 540 H320 M64 540 V648 M128 540 V648 M192 540 V648 M256 540 V648 M0 594 H320" stroke="${C.floorLine}"/>`;
}

function toilet(vm) {
  const lidTeams = vm.bowl.filter((b) => b.zone !== 'water');
  const flush = vm.mode === 'flush' && vm.matchup;
  const waterTeams = flush ? vm.matchup.teams : vm.bowl.filter((b) => b.zone === 'water');
  const lidTitle = flush ? 'Escaped' : vm.mode === 'kickoff' ? 'Awaiting kickoff' : 'Safe, for now';
  return [
    `<rect x="104" y="138" width="112" height="44" rx="8" fill="${C.tank}" stroke="${C.stone}" stroke-width="1.5"/>`,
    `<rect x="190" y="148" width="18" height="5" rx="2" fill="${C.gold}"/>`,
    `<rect x="84" y="164" width="152" height="190" rx="60" fill="${C.porcelain}" stroke="${C.stone}" stroke-width="2"/>`,
    text(160, 206, lidTitle, `fill:${C.inkSoft};${BODY};font-size:11px;font-style:italic`, 'text-anchor="middle"'),
    lidTeams.slice(0, 4).map((b, i) => teamRow(b, LID_ROWS_Y[i], 'lid', flush ? '' : null)).join(''),
    `<path d="M30 388 C34 452 98 472 118 494 L112 540 L208 540 L202 494 C222 472 286 452 290 388 Z" fill="${C.porcelain}" stroke="${C.stone}" stroke-width="2"/>`,
    `<path d="M60 436 C90 466 230 466 260 436" fill="none" stroke="#EFE9DC" stroke-width="6"/>`,
    `<ellipse cx="160" cy="382" rx="132" ry="54" fill="${C.porcelain}" stroke="${C.gold}" stroke-width="4"/>`,
    `<ellipse class="water" cx="160" cy="386" rx="106" ry="40" fill="${C.water}" stroke="${C.waterLine}"/>`,
    `<clipPath id="water-clip"><ellipse cx="160" cy="386" rx="106" ry="40"/></clipPath>`,
    `<g clip-path="url(#water-clip)"><g class="swirl"><path d="M96 386 C110 362 210 362 224 386 M116 396 C132 410 188 410 204 396 M70 380 C100 350 220 350 250 380" fill="none" stroke="${C.waterLine}" stroke-width="1.5"/></g></g>`,
    waterTeams.slice(0, 2).map((b, i) => teamRow(b, WATER_ROWS_Y[i], 'water', flush ? b.wk17.toFixed(1) : null)).join(''),
    rimTag(vm),
    flush && vm.matchup.loser ? plaque(vm) : '',
  ].join('');
}

// `value` overrides the gap text: '' hides it, a string shows it (week 17 score).
function teamRow(b, y, place, value = null) {
  const inWater = place === 'water';
  const gapColor = value !== null ? C.ink : b.zone === 'water' ? C.red : b.zone === 'warning' ? C.amber : C.green;
  const nameColor = inWater ? C.waterInk : C.ink;
  const [rankX, nameX, gapX, hitX, hitW] = inWater ? [86, 98, 224, 70, 180] : [98, 110, 226, 86, 148];
  return `<g class="team zone-${b.zone}" data-name="${escapeXml(b.name)}" role="button" tabindex="0">`
    + `<rect class="hit" x="${hitX}" y="${y - 18}" width="${hitW}" height="26" fill="transparent"/>`
    + text(rankX, y, b.gap === null && value === null ? '' : String(b.rank), `fill:${C.inkSoft};${BODY};font-size:11px`, 'text-anchor="middle"')
    + text(nameX, y, clip(b.name, 11), `fill:${nameColor};${BODY};font-size:14px`)
    + text(gapX, y, value ?? formatGap(b.gap, b.zone), `fill:${gapColor};${BODY};font-size:14px;font-variant-numeric:tabular-nums`, 'text-anchor="end"')
    + `</g>`;
}

const RIM_LABELS = { normal: 'the rim', tied: 'tied at the rim', kickoff: 'kickoff pending' };

function rimTag(vm) {
  const label = vm.mode === 'flush' ? 'head to head' : RIM_LABELS[vm.rim] ?? 'the rim';
  return `<g class="rim-tag"><rect x="105" y="446" width="110" height="20" rx="10" fill="${C.gold}"/>`
    + text(160, 460, label, `fill:#412402;${BODY};font-size:11px;letter-spacing:1px`, 'text-anchor="middle"')
    + `</g>`;
}

function plaque(vm) {
  return `<g class="plaque">`
    + `<rect x="60" y="476" width="200" height="56" rx="6" fill="${C.ivory}" stroke="${C.gold}" stroke-width="3"/>`
    + text(160, 496, `League loser, ${vm.season}`, `fill:${C.inkSoft};${SERIF};font-size:11px;letter-spacing:1px`, 'text-anchor="middle"')
    + text(160, 520, clip(vm.matchup.loser, 16), `fill:${C.red};${SERIF};font-size:18px;font-weight:600`, 'text-anchor="middle"')
    + `</g>`;
}

function footer(vm) {
  const steps = [[15, 'Wk 15', 88], [16, 'Wk 16', 160], [17, 'Flush', 232]];
  const dots = steps.map(([week, label, x]) => {
    const done = week < vm.currentWeek, now = week === vm.currentWeek;
    const fill = now ? C.ink : done ? C.gold : C.ivory;
    return `<circle cx="${x}" cy="578" r="6" fill="${fill}" stroke="${C.ink}" stroke-width="1.5"/>`
      + text(x, 600, label, `fill:${now ? C.ink : C.inkSoft};${BODY};font-size:11px;${now ? 'font-weight:600' : ''}`, 'text-anchor="middle"');
  }).join('');
  const lines = `<path d="M96 578 H152 M168 578 H224" stroke="${C.goldDark}" stroke-width="2" stroke-dasharray="4 3"/>`;
  const updated = vm.updated ? `Updated ${vm.updated} · changes can take ~5 min` : 'Changes can take ~5 min to appear';
  return lines + dots + text(160, 628, updated, `fill:${C.inkSoft};${BODY};font-size:11px`, 'text-anchor="middle"');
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

export function mountScene(container, vm, { onTeamTap } = {}) {
  container.innerHTML = sceneSvg(vm);
  if (container.dataset.wired) return;
  container.dataset.wired = '1';
  const fire = (e) => {
    const g = e.target.closest?.('.team');
    if (g && onTeamTap) onTeamTap(g.dataset.name);
  };
  container.addEventListener('click', fire);
  container.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fire(e); }
  });
}

export function showTeamCard(container, entry) {
  container.querySelector('.team-card')?.remove();
  const card = document.createElement('div');
  card.className = 'team-card';
  const title = document.createElement('p');
  title.className = 'team-card-title';
  title.textContent = `${entry.rank}. ${entry.name}`;
  const rows = [['Week 15', entry.wk15], ['Week 16', entry.wk16], ['Total', entry.total]];
  if (entry.wk17) rows.push(['Week 17', entry.wk17]);
  const dl = document.createElement('dl');
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = Number(v).toFixed(2);
    dl.append(dt, dd);
  }
  card.append(title, dl);
  container.append(card);
  const dismiss = (e) => {
    if (card.contains(e.target)) return;
    card.remove();
    document.removeEventListener('pointerdown', dismiss, true);
  };
  setTimeout(() => document.addEventListener('pointerdown', dismiss, true), 0);
}
