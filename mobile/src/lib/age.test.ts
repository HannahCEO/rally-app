/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, formatDobInput, parseDob } from './age.ts';
import { checkDob, cleanHandle, emptyDraft, stepValid } from './application.ts';

const today = new Date(2026, 11, 13); // 13 Dec 2026

test('parseDob accepts real dates and rejects impossible ones', () => {
  assert.equal(parseDob('01/03/1990'), '1990-03-01');
  assert.equal(parseDob('31/02/1990'), null);
  assert.equal(parseDob('1990-03-01'), null);
  assert.equal(parseDob('00/01/1990'), null);
});

test('ageOn counts birthdays correctly', () => {
  assert.equal(ageOn('2005-12-13', today), 21); // birthday today
  assert.equal(ageOn('2005-12-14', today), 20); // birthday tomorrow
  assert.equal(ageOn('1985-06-01', today), 41);
});

test('21+ rule', () => {
  assert.equal(checkDob('13/12/2005', today).ok, true);
  const young = checkDob('14/12/2005', today);
  assert.equal(young.ok, false);
  assert.equal(!young.ok && young.error, 'Rally members must be 21 or older.');
  assert.deepEqual(checkDob('01/0', today), { ok: false, error: null }); // still typing
});

test('formatDobInput inserts slashes', () => {
  assert.equal(formatDobInput('0103'), '01/03');
  assert.equal(formatDobInput('01031990'), '01/03/1990');
  assert.equal(formatDobInput('01/03/19901'), '01/03/1990');
});

test('step validation', () => {
  const d = { ...emptyDraft, first: 'Luca', last: 'Moretti', role: 'Partner, Moretti', city: 'Milan', dob: '01/06/1985', li: 'lucam' };
  assert.equal(stepValid(1, d, today), true);
  assert.equal(stepValid(1, { ...d, dob: '01/06/2010' }, today), false);
  assert.equal(stepValid(1, { ...d, li: ' ' }, today), false);
  assert.equal(stepValid(2, { ...d, interests: ['Padel'] }, today), false);
  assert.equal(stepValid(2, { ...d, interests: ['Padel', 'Golf'] }, today), true);
  const full = { ...d, interests: ['Padel', 'Golf'], note: 'I host a good table.' };
  assert.equal(stepValid(4, { ...full, agreeRules: true }, today), false); // terms switch is separate
  assert.equal(stepValid(4, { ...full, agreeRules: true, agreeTerms: true }, today), true);
});

test('cleanHandle strips URLs', () => {
  assert.equal(cleanHandle('https://www.linkedin.com/in/luca-m/?utm=x'), 'luca-m');
  assert.equal(cleanHandle('@luca'), 'luca');
});
