import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeXml, sceneSvg } from '../js/scene.js';
import { buildSettings, buildStandings } from '../js/standings.js';
import { teamRows, settingsRows } from './fixtures.js';

const vmFor = (rows = teamRows(), s = {}) => buildStandings(rows, buildSettings(settingsRows(s)));

test('escapeXml escapes markup characters', () => {
  assert.equal(escapeXml('<b>"&\''), '&lt;b&gt;&quot;&amp;&#39;');
});

test('race scene shows gaps, rim and footer', () => {
  const svg = sceneSvg(vmFor());
  assert.ok(svg.startsWith('<svg'));
  assert.ok(svg.includes('viewBox="0 0 320 648"'));
  assert.ok(svg.includes('+24.6'));
  assert.ok(svg.includes('−9.8'));
  assert.ok(svg.includes('the rim'));
  assert.ok(svg.includes('Updated Tue 9:14 PM'));
  for (const n of ['Tyler', 'Nate', 'Chris', 'Sean', 'Mike', 'Dave', 'JK', 'PW']) assert.ok(svg.includes(n), n);
  assert.equal((svg.match(/class="team /g) || []).length, 6);
});

test('team names are escaped', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, name: '<script>' } : r));
  const svg = sceneSvg(vmFor(rows));
  assert.ok(svg.includes('&lt;script&gt;'));
  assert.ok(!svg.includes('<script>'));
});

// --- Task 6: kickoff, tie, flush ---
test('kickoff scene shows the pending tag and no gaps', () => {
  const rows = teamRows().map((r) => ({ ...r, wk15: '', wk16: '' }));
  const svg = sceneSvg(vmFor(rows));
  assert.ok(svg.includes('kickoff pending'));
  assert.ok(!/[+−]\d/.test(svg));
});

test('tied rim shows its tag', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, wk15: '91.1', wk16: '92.1' } : r));
  assert.ok(sceneSvg(vmFor(rows)).includes('tied at the rim'));
});

test('flush scene: matchup with wk17, escaped teams, plaque only when final', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, wk17: '90.5' } : r.name === 'Dave' ? { ...r, wk17: '101.2' } : r));
  const live = sceneSvg(vmFor(rows, { current_week: '17' }));
  assert.ok(live.includes('101.2') && live.includes('90.5'));
  assert.ok(live.includes('Escaped'));
  assert.ok(!live.includes('League loser'));
  const done = sceneSvg(vmFor(rows, { current_week: '17', final: 'yes' }));
  assert.ok(done.includes('League loser, 2026'));
  assert.ok(done.includes('class="plaque"'));
  assert.ok(/class="plaque"[\s\S]*Mike/.test(done));
});

test('kickoff hides ranks', () => {
  const rows = teamRows().map((r) => ({ ...r, wk15: '', wk16: '' }));
  const svg = sceneSvg(vmFor(rows));
  assert.ok(svg.includes('Awaiting kickoff'));
  assert.ok(!/>(7|8|9|10|11|12)<\/text>/.test(svg));
});

test('team tap targets are at least 39 viewBox units tall (44px at 360px wide)', () => {
  const svg = sceneSvg(vmFor());
  const heights = [...svg.matchAll(/class="hit"[^>]*height="(\d+)"/g)].map((m) => Number(m[1]));
  assert.equal(heights.length, 6);
  assert.ok(heights.every((h) => h >= 39), heights.join(','));
  const ys = [...svg.matchAll(/class="hit"[^>]*y="([\d.]+)"/g)].map((m) => Number(m[1]));
  const lid = ys.slice(0, 4);
  for (let i = 1; i < lid.length; i++) assert.ok(lid[i] - lid[i - 1] >= 39, 'lid rows overlap');
});
