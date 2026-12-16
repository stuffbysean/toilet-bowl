import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toNumber, buildSettings, buildStandings, formatGap } from '../js/standings.js';
import { teamRows, settingsRows } from './fixtures.js';

const vmFor = (rows = teamRows(), s = {}) => buildStandings(rows, buildSettings(settingsRows(s)));
const gaps = (vm) => vm.bowl.map((b) => formatGap(b.gap, b.zone));

test('ranks bowl teams by wk15+wk16', () => {
  const vm = vmFor();
  assert.equal(vm.mode, 'race');
  assert.deepEqual(vm.bowl.map((b) => b.name), ['Tyler', 'Nate', 'Chris', 'Sean', 'Mike', 'Dave']);
  assert.deepEqual(vm.bowl.map((b) => b.rank), [7, 8, 9, 10, 11, 12]);
  assert.deepEqual(vm.bowl.map((b) => b.zone), ['safe', 'safe', 'safe', 'warning', 'water', 'water']);
  assert.equal(vm.playoff.length, 6);
  assert.deepEqual(vm.playoff[0], { name: 'Jake', initials: 'JK' });
});

test('computes rim gaps', () => {
  assert.deepEqual(gaps(vmFor()), ['+24.6', '+12.1', '+8.4', '+3.2', '−3.2', '−9.8']);
  assert.equal(vmFor().rim, 'normal');
});

test('breaks ties by wk16 then name', () => {
  const rows = teamRows();
  const set = (name, wk15, wk16) => Object.assign(rows.find((r) => r.name === name), { wk15, wk16 });
  set('Tyler', '100', '100');
  set('Nate', '110', '90');  // same total, lower wk16 -> after Tyler
  let vm = vmFor(rows);
  assert.deepEqual(vm.bowl.slice(0, 2).map((b) => b.name), ['Tyler', 'Nate']);
  set('Nate', '100', '100'); // fully equal -> alphabetical
  vm = vmFor(rows);
  assert.deepEqual(vm.bowl.slice(0, 2).map((b) => b.name), ['Nate', 'Tyler']);
});

test('flags a tie at the rim', () => {
  const rows = teamRows();
  Object.assign(rows.find((r) => r.name === 'Mike'), { wk15: '91.1', wk16: '92.1' });
  const vm = vmFor(rows);
  assert.equal(vm.rim, 'tied');
  assert.equal(formatGap(vm.bowl[3].gap, vm.bowl[3].zone), '±0.0');
  assert.equal(formatGap(vm.bowl[4].gap, vm.bowl[4].zone), '±0.0');
});

test('float noise does not break ties', () => {
  const rows = teamRows();
  Object.assign(rows.find((r) => r.name === 'Sean'), { wk15: '0.1', wk16: '0.2' });
  Object.assign(rows.find((r) => r.name === 'Mike'), { wk15: '0.3', wk16: '0' });
  Object.assign(rows.find((r) => r.name === 'Dave'), { wk15: '0', wk16: '0' });
  for (const n of ['Tyler', 'Nate', 'Chris']) Object.assign(rows.find((r) => r.name === n), { wk15: '50', wk16: '50' });
  const vm = vmFor(rows);
  assert.equal(vm.rim, 'tied');
});

test('treats blank and junk scores as 0', () => {
  assert.equal(toNumber(''), 0);
  assert.equal(toNumber('n/a'), 0);
  assert.equal(toNumber(undefined), 0);
  assert.equal(toNumber(' 98.5 '), 98.5);
});

test('kickoff when every bowl total is 0', () => {
  const rows = teamRows().map((r) => ({ ...r, wk15: '', wk16: '' }));
  const vm = vmFor(rows);
  assert.equal(vm.mode, 'kickoff');
  assert.equal(vm.rim, 'kickoff');
  assert.deepEqual(vm.bowl.map((b) => b.name), ['Dave', 'Sean', 'Tyler', 'Mike', 'Chris', 'Nate']);
  assert.ok(vm.bowl.every((b) => b.gap === null));
  assert.deepEqual(gaps(vm), ['', '', '', '', '', '']);
});

test('buildSettings defaults', () => {
  const s = buildSettings([]);
  assert.equal(s.currentWeek, 15);
  assert.equal(s.final, false);
  assert.equal(buildSettings(settingsRows({ final: 'YES' })).final, true);
  assert.equal(buildSettings(settingsRows({ current_week: '99' })).currentWeek, 15);
  assert.equal(buildSettings(settingsRows({ current_week: '17' })).currentWeek, 17);
});

// --- Task 3: week 17, rim crossings, bad data ---
import { rimCrossings, zonesByName } from '../js/standings.js';

const withWk17 = (mike, dave) => teamRows().map((r) =>
  r.name === 'Mike' ? { ...r, wk17: mike } : r.name === 'Dave' ? { ...r, wk17: dave } : r);

test('week 17 locks the bottom two', () => {
  const vm = vmFor(teamRows(), { current_week: '17' });
  assert.equal(vm.mode, 'flush');
  assert.deepEqual(vm.matchup.teams.map((t) => t.name).sort(), ['Dave', 'Mike']);
  assert.equal(vm.matchup.loser, null);
});

test('final crowns the lower wk17', () => {
  const vm = vmFor(withWk17('90', '101'), { current_week: '17', final: 'yes' });
  assert.equal(vm.matchup.loser, 'Mike');
  assert.equal(vm.matchup.teams[0].name, 'Dave'); // leader first
});

test('wk17 tie: 12th place loses', () => {
  const vm = vmFor(withWk17('95', '95'), { current_week: '17', final: 'yes' });
  assert.equal(vm.matchup.loser, 'Dave');
});

test('rimCrossings detects falls and climbs', () => {
  const { bowl } = vmFor();
  assert.deepEqual(rimCrossings({ Sean: 'water', Mike: 'lid' }, bowl), { fell: ['Mike'], climbed: ['Sean'] });
  assert.deepEqual(rimCrossings(null, bowl), { fell: [], climbed: [] });
  assert.deepEqual(rimCrossings({ Nobody: 'water' }, bowl), { fell: [], climbed: [] });
  assert.equal(zonesByName(bowl).Sean, 'lid');
  assert.equal(zonesByName(bowl).Dave, 'water');
});

test('wrong bowl count does not throw', () => {
  const four = teamRows().filter((r) => !['Mike', 'Dave'].includes(r.name));
  let vm = vmFor(four);
  assert.ok(vm.warnings.length > 0);
  assert.ok(vm.bowl.every((b) => b.gap === null));

  const seven = [...teamRows(), { name: 'Extra', initials: 'EX', group: 'bowl', wk15: '1', wk16: '1' }];
  vm = vmFor(seven);
  assert.ok(vm.warnings.some((w) => w.includes('7')));
  assert.deepEqual(vm.bowl.map((b) => b.rank), [7, 8, 9, 10, 11, 12, 13]);
  assert.deepEqual(vm.bowl.slice(4).map((b) => b.zone), ['water', 'water', 'water']);
});

test('missing group column warns', () => {
  const rows = teamRows().map(({ group, ...rest }) => rest);
  const vm = vmFor(rows);
  assert.ok(vm.warnings.some((w) => w.includes('group')));
  assert.deepEqual(vm.playoff, []);
  assert.deepEqual(vm.bowl, []);
});
