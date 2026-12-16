// Pure standings logic: sheet rows in, view model out. No DOM, no network.

const WEEKS = [15, 16, 17];
const round2 = (n) => Math.round(n * 100) / 100;

export function toNumber(v) {
  const n = Number(String(v ?? '').trim());
  return String(v ?? '').trim() !== '' && Number.isFinite(n) ? n : 0;
}

export function buildSettings(rows) {
  const map = Object.fromEntries((rows ?? []).map((r) => [String(r.key ?? '').trim(), String(r.value ?? '').trim()]));
  const week = Number(map.current_week);
  return {
    season: map.season ?? '',
    currentWeek: WEEKS.includes(week) ? week : 15,
    updated: map.updated ?? '',
    final: (map.final ?? '').toLowerCase() === 'yes',
  };
}

export function buildStandings(teamRows, settings) {
  const warnings = [];
  const rows = teamRows ?? [];
  if (rows.length && !rows.some((r) => 'group' in r)) warnings.push('Missing "group" column in teams tab');

  const group = (r) => String(r.group ?? '').trim().toLowerCase();
  const playoff = rows.filter((r) => group(r) === 'playoff')
    .map((r) => ({ name: str(r.name), initials: str(r.initials) }));
  let bowl = rows.filter((r) => group(r) === 'bowl').map((r) => {
    const wk15 = toNumber(r.wk15), wk16 = toNumber(r.wk16), wk17 = toNumber(r.wk17);
    return { name: str(r.name), initials: str(r.initials), wk15, wk16, wk17, total: round2(wk15 + wk16) };
  });
  if (playoff.length !== 6) warnings.push(`Expected 6 playoff teams, found ${playoff.length}`);
  if (bowl.length !== 6) warnings.push(`Expected 6 bowl teams, found ${bowl.length}`);

  const kickoff = bowl.length > 0 && bowl.every((b) => b.total === 0);
  if (!kickoff) bowl.sort(compareTeams);

  const tenth = bowl[3], eleventh = bowl[4];
  const hasRim = !kickoff && tenth && eleventh;
  bowl = bowl.map((b, i) => {
    const zone = i >= 4 ? 'water' : i === 3 ? 'warning' : 'safe';
    let gap = null;
    if (hasRim) gap = round2(zone === 'water' ? b.total - tenth.total : b.total - eleventh.total);
    return { ...b, rank: i + 7, gap, zone };
  });

  const rim = kickoff ? 'kickoff' : hasRim && tenth.total === eleventh.total ? 'tied' : 'normal';
  const flush = settings.currentWeek === 17;
  return {
    mode: flush ? 'flush' : kickoff ? 'kickoff' : 'race',
    season: settings.season,
    currentWeek: settings.currentWeek,
    updated: settings.updated,
    final: settings.final,
    playoff,
    bowl,
    rim,
    matchup: flush ? buildMatchup(bowl, settings.final) : null,
    warnings,
  };
}

function compareTeams(a, b) {
  return b.total - a.total || round2(b.wk16 - a.wk16) || a.name.localeCompare(b.name);
}

function buildMatchup(bowl, final) {
  const pair = bowl.filter((b) => b.rank === 11 || b.rank === 12);
  if (pair.length < 2) return null;
  // On a wk17 tie, the team ranked 12th after wk15+wk16 loses.
  const ordered = [...pair].sort((a, b) => b.wk17 - a.wk17 || a.rank - b.rank);
  return { teams: ordered, loser: final ? ordered[1].name : null };
}

export function formatGap(gap, zone) {
  if (gap === null || gap === undefined) return '';
  const abs = Math.abs(gap).toFixed(1);
  if (abs === '0.0') return '±0.0';
  return zone === 'water' ? `−${abs}` : `+${abs}`;
}

export function zonesByName(bowl) {
  return Object.fromEntries(bowl.map((b) => [b.name, b.zone === 'water' ? 'water' : 'lid']));
}

export function rimCrossings(prev, bowl) {
  const fell = [], climbed = [];
  if (!prev) return { fell, climbed };
  const now = zonesByName(bowl);
  for (const [name, zone] of Object.entries(now)) {
    if (!(name in prev) || prev[name] === zone) continue;
    (zone === 'water' ? fell : climbed).push(name);
  }
  return { fell, climbed };
}

function str(v) {
  return String(v ?? '').trim();
}
