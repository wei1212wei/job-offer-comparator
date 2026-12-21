import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateOffer, compareOffers, buildCounterEmail, formatMoney } from './calc.js';

test('evaluateOffer computes recurring gross, year-1 comp, commute drag, and true net hourly', () => {
  const res = evaluateOffer({
    label: 'Office Offer',
    baseSalary: 100000,
    bonusPct: 10,
    annualEquity: 10000,
    signOnBonus: 5000,
    taxPct: 25,
    workHoursPerWeek: 40,
    paidDaysOff: 10, // 50 working weeks
    commuteDaysPerWeek: 5,
    commuteMinsRoundTrip: 90, // 1.5h * 250 days = 375h
    commuteCostPerDay: 12 // $3,000/yr
  });

  assert.equal(res.grossRecurring, 120000);
  assert.equal(res.grossYear1, 125000);
  assert.equal(res.netRecurring, 90000);
  assert.equal(res.workHoursAnnual, 2000);
  assert.equal(res.commuteHoursAnnual, 375);
  assert.equal(res.commuteCostAnnual, 3000);
  assert.equal(res.netAfterCommute, 87000);
  // 87000 / 2375 = 36.63
  assert.equal(res.trueNetHourly, 36.63);
});

test('compareOffers correctly identifies higher true-hourly remote offer over higher nominal office offer', () => {
  const { results, bestIndex } = compareOffers([
    {
      label: 'On-Site $115k',
      baseSalary: 115000,
      taxPct: 25,
      workHoursPerWeek: 45,
      paidDaysOff: 10,
      commuteDaysPerWeek: 5,
      commuteMinsRoundTrip: 90,
      commuteCostPerDay: 15
    },
    {
      label: 'Remote $105k',
      baseSalary: 105000,
      taxPct: 25,
      workHoursPerWeek: 40,
      paidDaysOff: 15,
      commuteDaysPerWeek: 0,
      commuteMinsRoundTrip: 0,
      commuteCostPerDay: 0
    }
  ]);

  assert.equal(bestIndex, 1);
  assert.ok(results[1].trueNetHourly > results[0].trueNetHourly);
});

test('buildCounterEmail and formatMoney format currency cleanly', () => {
  assert.equal(formatMoney(1200000, 'TWD'), 'NT$1,200,000');
  const email = buildCounterEmail({
    recruiterName: 'Sarah',
    companyName: 'Orbit Labs',
    roleTitle: 'Frontend Lead',
    currentOfferBase: 120000,
    targetBase: 135000,
    currency: 'USD'
  });
  assert.ok(email.includes('Hi Sarah,'));
  assert.ok(email.includes('$120,000'));
  assert.ok(email.includes('$135,000'));
});
