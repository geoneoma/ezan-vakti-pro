import assert from 'node:assert/strict';
import test from 'node:test';
import { NISAB_GOLD_GRAMS, calculateFitre, calculateZakat } from '../src/utils/zakatMath.ts';

test('calculateZakat returns 0 when below nisab threshold', () => {
  const res = calculateZakat({
    goldPricePerGram: 3000,
    cash: 100000,
    goldGrams: 10,
    silverValue: 0,
    investments: 0,
    receivables: 0,
    debts: 0,
  });
  assert.equal(res.nisabThreshold, 3000 * NISAB_GOLD_GRAMS);
  assert.equal(res.isEligible, false);
  assert.equal(res.zakatDue, 0);
});

test('calculateZakat computes 2.5% after subtracting debts when above nisab', () => {
  const res = calculateZakat({
    goldPricePerGram: 3000,
    cash: 300000,
    goldGrams: 20, // 60000
    silverValue: 0,
    investments: 100000,
    receivables: 40000,
    debts: 100000,
  });
  assert.equal(res.grossAssets, 500000);
  assert.equal(res.netZakatable, 400000);
  assert.equal(res.isEligible, true);
  assert.equal(res.zakatDue, 10000);
});

test('calculateFitre multiplies person count by amount safely', () => {
  assert.equal(calculateFitre(4, 180), 720);
  assert.equal(calculateFitre(-2, 180), 0);
});
