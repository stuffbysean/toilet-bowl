import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../js/csv.js';

test('parses header-keyed rows', () => {
  assert.deepEqual(parseCsv('name,group\nTyler,bowl\n'), [{ name: 'Tyler', group: 'bowl' }]);
});

test('handles quotes, commas, escaped quotes, CRLF and BOM', () => {
  const rows = parseCsv('﻿name,wk15\r\n"Smith & Sons, LLC",1\r\n"""Big"" Mike",2\r\n');
  assert.equal(rows[0].name, 'Smith & Sons, LLC');
  assert.equal(rows[1].name, '"Big" Mike');
  assert.equal(rows[1].wk15, '2');
});

test('drops all-blank rows', () => {
  assert.equal(parseCsv('name,group\nA,bowl\n,\n,\n').length, 1);
});

test('missing trailing cells become empty strings', () => {
  assert.deepEqual(parseCsv('name,wk15,wk16\nA,1\n')[0], { name: 'A', wk15: '1', wk16: '' });
});

test('quoted field may contain a newline', () => {
  assert.equal(parseCsv('name,x\n"a\nb",1')[0].name, 'a\nb');
});
