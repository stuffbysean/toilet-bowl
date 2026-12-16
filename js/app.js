// Wiring: fetch the sheet, cache it, render, refresh, and handle failures.
import { parseCsv } from './csv.js';
import { buildSettings, buildStandings, rimCrossings, zonesByName } from './standings.js';
import { mountScene, showTeamCard, playEffects } from './scene.js';
import { createStore, looksLikeTeamsCsv } from './storage.js';
import { REFRESH_MS, sources } from './config.js';

const params = new URLSearchParams(location.search);
const stage = document.getElementById('stage');
const banner = document.getElementById('banner');
const clogged = document.getElementById('clogged');
const store = createStore();
let current = null; // the view model on screen
let shownKey = null; // raw data behind what's on screen; unchanged data is not re-rendered
let inFlight = null;
let lastLoadAt = 0;
const MIN_GAP_MS = 15000;

async function fetchText(url) {
  const sep = url.includes('?') ? '&' : '?';
  const res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

async function fetchSheet() {
  if (params.get('dev')) {
    const { devData } = await import('./dev-fixture.js');
    return { rows: devData(params), csv: null };
  }
  const src = sources(params);
  const [teamsCsv, settingsCsv] = await Promise.all([fetchText(src.teams), fetchText(src.settings)]);
  if (!looksLikeTeamsCsv(teamsCsv)) throw new Error('Teams tab is not CSV (is the sheet published?)');
  return { rows: { teamRows: parseCsv(teamsCsv), settingsRows: parseCsv(settingsCsv) }, csv: { teamsCsv, settingsCsv } };
}

function render({ teamRows, settingsRows }, { effects }) {
  const vm = buildStandings(teamRows, buildSettings(settingsRows));
  vm.warnings.forEach((w) => console.warn(`[toilet bowl] ${w}`));
  current = vm;
  clogged.hidden = true;
  mountScene(stage, vm, {
    onTeamTap: (name) => {
      const entry = current.bowl.find((b) => b.name === name);
      if (entry) showTeamCard(stage, entry);
    },
  });
  if (!effects) return;
  const crossings = rimCrossings(store.loadSeenZones(), vm.bowl);
  const flush = Boolean(vm.matchup?.loser) && !store.hasSeenFlush(vm.season);
  playEffects(stage, { ...crossings, flush });
  if (flush) store.markFlushSeen(vm.season);
  if (vm.mode !== 'kickoff') store.saveSeenZones(zonesByName(vm.bowl));
}

function showBanner(text) {
  banner.textContent = text;
  banner.hidden = !text;
}

function load() {
  if (!inFlight) inFlight = doLoad().finally(() => { inFlight = null; });
  return inFlight;
}

// Visibility and timer refreshes skip if we loaded very recently.
function refresh() {
  if (document.visibilityState === 'visible' && Date.now() - lastLoadAt > MIN_GAP_MS) load();
}

async function doLoad() {
  lastLoadAt = Date.now();
  try {
    const { rows, csv } = await fetchSheet();
    if (csv) store.saveLastGood(csv);
    showBanner('');
    const key = JSON.stringify(rows);
    if (key === shownKey) return;
    shownKey = key;
    render(rows, { effects: true });
  } catch (err) {
    console.warn('[toilet bowl] refresh failed:', err);
    const cached = store.loadLastGood();
    if (cached) {
      const rows = { teamRows: parseCsv(cached.teamsCsv), settingsRows: parseCsv(cached.settingsCsv) };
      const key = JSON.stringify(rows);
      if (key !== shownKey) { shownKey = key; render(rows, { effects: false }); }
      showBanner(`Couldn't refresh. Showing scores from ${current.updated || 'your last visit'}.`);
    } else if (!current) {
      showBanner('');
      shownKey = null;
      mountScene(stage, buildStandings([], buildSettings([])));
      clogged.hidden = false;
    } else {
      showBanner(`Couldn't refresh. Showing scores from ${current.updated || 'your last visit'}.`);
    }
  }
}

document.getElementById('retry').addEventListener('click', load);
document.addEventListener('visibilitychange', refresh);
setInterval(refresh, REFRESH_MS);
load();
