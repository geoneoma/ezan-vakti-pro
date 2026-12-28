import assert from 'node:assert/strict';
import test from 'node:test';
import { ESMAUL_HUSNA } from '../src/data/esmaulHusna.ts';
import { PRAYERS_AND_DUAS } from '../src/data/prayersAndDuas.ts';
import { SURAH_METADATA } from '../src/data/surahMetadata.ts';

test('SURAH_METADATA contains all 114 surahs summing to 6236 ayahs', () => {
  assert.equal(SURAH_METADATA.length, 114);
  const totalAyahs = SURAH_METADATA.reduce((sum, s) => sum + s.ayahCount, 0);
  assert.equal(totalAyahs, 6236);
  for (let i = 0; i < 114; i++) {
    assert.equal(SURAH_METADATA[i].number, i + 1);
  }
});

test('ESMAUL_HUSNA contains all 99 unique names', () => {
  assert.equal(ESMAUL_HUSNA.length, 99);
  for (let i = 0; i < 99; i++) {
    assert.equal(ESMAUL_HUSNA[i].number, i + 1);
    assert.ok(ESMAUL_HUSNA[i].arabic.length > 0);
    assert.ok(ESMAUL_HUSNA[i].meaning.length > 0);
  }
});

test('PRAYERS_AND_DUAS includes both duas and short surahs with full fields', () => {
  const duas = PRAYERS_AND_DUAS.filter((x) => x.category === 'dua');
  const sures = PRAYERS_AND_DUAS.filter((x) => x.category === 'sure');
  assert.ok(duas.length >= 8);
  assert.ok(sures.length >= 10);
  for (const item of PRAYERS_AND_DUAS) {
    assert.ok(item.arabic.length > 0);
    assert.ok(item.reading.length > 0);
    assert.ok(item.meaning.length > 0);
  }
});
