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
