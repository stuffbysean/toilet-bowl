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
  assert.ok(svg.includes('viewBox="0 0 1080 2150"'));
  assert.ok(svg.includes('assets/bathroom.jpg'));
  assert.equal((svg.match(/assets\/duck\.png/g) || []).length, 2);
  assert.ok(svg.includes('+24.6'));
  assert.ok(svg.includes('−9.8'));
  assert.ok(svg.includes('THE RIM'));
  assert.ok(svg.includes('Updated Tue 9:14 PM'));
  for (const n of ['Tyler', 'Nate', 'Chris', 'Sean', 'Mike', 'Dave', 'Jake', 'Paul']) assert.ok(svg.includes(n), n);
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
  assert.ok(svg.includes('KICKOFF PENDING'));
  assert.ok(!/[+−]\d/.test(svg));
});

test('tied rim shows its tag', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, wk15: '91.1', wk16: '92.1' } : r));
  assert.ok(sceneSvg(vmFor(rows)).includes('TIED AT THE RIM'));
});

test('flush scene: matchup with wk17, escaped teams, plaque only when final', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, wk17: '90.5' } : r.name === 'Dave' ? { ...r, wk17: '101.2' } : r));
  const live = sceneSvg(vmFor(rows, { current_week: '17' }));
  assert.ok(live.includes('101.2') && live.includes('90.5'));
  assert.ok(live.includes('ESCAPED'));
  assert.ok(!live.includes('League loser'));
  const done = sceneSvg(vmFor(rows, { current_week: '17', final: 'yes' }));
  assert.ok(done.includes('League loser, 2026'));
  assert.ok(done.includes('class="plaque"'));
  assert.ok(/class="plaque"[\s\S]*Mike/.test(done));
});

test('kickoff hides ranks', () => {
  const rows = teamRows().map((r) => ({ ...r, wk15: '', wk16: '' }));
  const svg = sceneSvg(vmFor(rows));
  assert.ok(svg.includes('AWAITING KICKOFF'));
  assert.ok(!/>(7|8|9|10|11|12)<\/text>/.test(svg));
});

test('tap targets are at least 127 viewBox units tall (44px at 375px wide)', () => {
  const svg = sceneSvg(vmFor());
  const heights = [...svg.matchAll(/class="hit"[^>]*height="([\d.]+)"/g)].map((m) => Number(m[1]));
  assert.equal(heights.length, 3); // the sign and two ducks
  assert.ok(heights.every((h) => h >= 127), heights.join(','));
});

test('week 17 ducks show week 17 scores, not gaps', () => {
  const rows = teamRows().map((r) => (r.name === 'Mike' ? { ...r, wk17: '90.5' } : r.name === 'Dave' ? { ...r, wk17: '101.2' } : r));
  const svg = sceneSvg(vmFor(rows, { current_week: '17' }));
  assert.ok(svg.includes('ESCAPED'));
  assert.ok(!svg.includes('−3.2'));
});

// --- Long real-world names ---
import { wrapName } from '../js/scene.js';
test('wrapName splits on words into at most two lines', () => {
  assert.deepEqual(wrapName('Darn Tuten', 13), ['Darn Tuten']);
  assert.deepEqual(wrapName('Beast of Burden', 13), ['Beast of', 'Burden']);
  assert.deepEqual(wrapName("Don't Fear the Reaper", 13), ["Don't Fear", 'the Reaper']);
  const three = wrapName('One Two Three Four Five Six Seven', 13);
  assert.equal(three.length, 2);
  assert.ok(three[1].endsWith('…'));
  assert.deepEqual(wrapName('Supercalifragilistic', 13), ['Supercalifragilistic']); // one long word stays whole (squeezed when drawn)
});

test('long names never share a line with the gap on the sign', () => {
  const rows = teamRows().map((r) => (r.name === 'Nate' ? { ...r, name: 'Bo Bonhomme Extraordinaire' } : r));
  const svg = sceneSvg(vmFor(rows));
  assert.ok(svg.includes('>Bo Bonhomme<'));
  assert.ok(svg.includes('>Extraordinaire<'));
  assert.ok(svg.includes('+12.1'));
});
