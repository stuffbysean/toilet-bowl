import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore, looksLikeTeamsCsv } from '../js/storage.js';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), _m: m };
}

test('round-trips last good data, seen zones and flush flag', () => {
  const s = createStore(fakeStorage());
  assert.equal(s.loadLastGood(), null);
  s.saveLastGood({ teamsCsv: 'a', settingsCsv: 'b' });
  assert.deepEqual(s.loadLastGood(), { teamsCsv: 'a', settingsCsv: 'b' });
  s.saveSeenZones({ Mike: 'water' });
  assert.deepEqual(s.loadSeenZones(), { Mike: 'water' });
  assert.equal(s.hasSeenFlush('2026'), false);
  s.markFlushSeen('2026');
  assert.equal(s.hasSeenFlush('2026'), true);
  assert.equal(s.hasSeenFlush('2027'), false);
});

test('keys are prefixed tb:', () => {
  const raw = fakeStorage();
  createStore(raw).saveSeenZones({});
  assert.ok([...raw._m.keys()].every((k) => k.startsWith('tb:')));
});

test('corrupted JSON loads as null', () => {
  const raw = fakeStorage();
  raw.setItem('tb:lastGood', '{not json');
  raw.setItem('tb:seenZones', '{not json');
  const s = createStore(raw);
  assert.equal(s.loadLastGood(), null);
  assert.equal(s.loadSeenZones(), null);
});

test('storage that throws never throws out', () => {
  const boom = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } };
  const s = createStore(boom);
  assert.doesNotThrow(() => s.saveLastGood({ teamsCsv: 'a', settingsCsv: 'b' }));
  assert.doesNotThrow(() => s.markFlushSeen('2026'));
  assert.equal(s.loadLastGood(), null);
  assert.equal(s.hasSeenFlush('2026'), false);
  assert.doesNotThrow(() => createStore(undefined).loadLastGood());
});

test('looksLikeTeamsCsv tells data from an HTML page', () => {
  assert.equal(looksLikeTeamsCsv('<!DOCTYPE html><html>…'), false);
  assert.equal(looksLikeTeamsCsv('name,initials,group\nA,B,bowl'), true);
  assert.equal(looksLikeTeamsCsv('﻿"name","initials","group"\r\n'), true);
  assert.equal(looksLikeTeamsCsv(''), false);
});

// --- Final review fixes ---
import { looksLikeSettingsCsv } from '../js/storage.js';
test('looksLikeSettingsCsv rejects HTML and accepts key/value CSV', () => {
  assert.equal(looksLikeSettingsCsv('<html><body>Sign in</body></html>'), false);
  assert.equal(looksLikeSettingsCsv('key,value,notes\nseason,2026,'), true);
  assert.equal(looksLikeSettingsCsv(''), false);
});
