import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../src/lib/escapeHtml.js';
import { cleanMoney } from '../src/lib/money.js';

test('escapeHtml neutralises markup in exported sport names', () => {
  assert.equal(escapeHtml('<b>Run & "Swim"</b>'), '&lt;b&gt;Run &amp; &quot;Swim&quot;&lt;/b&gt;');
  assert.equal(escapeHtml(null), '');
});

test('cleanMoney keeps digits and a single decimal point', () => {
  assert.equal(cleanMoney('1.2.3'), '1.23');
  assert.equal(cleanMoney('AED 45.50'), '45.50');
  assert.equal(cleanMoney('12.'), '12.');
  assert.equal(cleanMoney(''), '');
});
