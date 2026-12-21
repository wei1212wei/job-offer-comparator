// 2027 Job Offer & Total Compensation Comparator — pure, deterministic, 100% client-side.

export const CURRENCIES = {
  USD: { symbol: '$', decimals: 0 },
  TWD: { symbol: 'NT$', decimals: 0 },
  EUR: { symbol: '€', decimals: 0 },
  GBP: { symbol: '£', decimals: 0 },
  CAD: { symbol: 'CA$', decimals: 0 },
  AUD: { symbol: 'A$', decimals: 0 },
  JPY: { symbol: '¥', decimals: 0 }
};

function nonNeg(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function formatMoney(amount, currency = 'USD', decimals = null) {
  const cfg = CURRENCIES[currency] || CURRENCIES.USD;
  const d = decimals === null ? cfg.decimals : decimals;
  return `${cfg.symbol}${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d
  })}`;
}

export function evaluateOffer({
  label = 'Offer',
  baseSalary = 0,
  bonusPct = 0,
  annualEquity = 0,
  signOnBonus = 0,
  taxPct = 25,
  workHoursPerWeek = 40,
  paidDaysOff = 15,
  commuteDaysPerWeek = 3,
  commuteMinsRoundTrip = 60,
  commuteCostPerDay = 10
} = {}) {
  const base = nonNeg(baseSalary);
  const bonus = base * (Math.min(nonNeg(bonusPct), 200) / 100);
  const equity = nonNeg(annualEquity);
  const signOnYear1 = nonNeg(signOnBonus);
  const taxRate = Math.min(nonNeg(taxPct), 75) / 100;

  const grossRecurring = base + bonus + equity;
  const grossYear1 = grossRecurring + signOnYear1;

  const netRecurring = grossRecurring * (1 - taxRate);
  const netYear1 = grossYear1 * (1 - taxRate);

  // Working weeks after paid days off (capped cleanly)
  const ptoWeeks = Math.min(nonNeg(paidDaysOff), 60) / 5;
  const workingWeeks = Math.max(52 - ptoWeeks, 1);

  const workHoursAnnual = workingWeeks * Math.max(nonNeg(workHoursPerWeek, 40), 1);
  const commuteDaysAnnual = workingWeeks * Math.min(nonNeg(commuteDaysPerWeek), 7);
  const commuteHoursAnnual = (commuteDaysAnnual * nonNeg(commuteMinsRoundTrip)) / 60;
  const commuteCostAnnual = commuteDaysAnnual * nonNeg(commuteCostPerDay);

  const totalCommittedHours = Math.max(workHoursAnnual + commuteHoursAnnual, 1);
  const netAfterCommute = netRecurring - commuteCostAnnual;
  const trueNetHourly = netAfterCommute / totalCommittedHours;

  return {
    label: String(label || 'Offer').trim(),
    base: round2(base),
    bonus: round2(bonus),
    equity: round2(equity),
    grossRecurring: round2(grossRecurring),
    grossYear1: round2(grossYear1),
    netRecurring: round2(netRecurring),
    netYear1: round2(netYear1),
    workHoursAnnual: Math.round(workHoursAnnual),
    commuteHoursAnnual: Math.round(commuteHoursAnnual),
    commuteCostAnnual: round2(commuteCostAnnual),
    netAfterCommute: round2(netAfterCommute),
    trueNetHourly: round2(trueNetHourly)
  };
}

export function compareOffers(offers = []) {
  const results = offers.map(evaluateOffer);
  let bestIdx = 0;
  for (let i = 1; i < results.length; i++) {
    if (results[i].trueNetHourly > results[bestIdx].trueNetHourly) {
      bestIdx = i;
    }
  }
  return { results, bestIndex: bestIdx };
}

export function buildCounterEmail({
  recruiterName = 'Hiring Team',
  companyName = 'Acme Corp',
  roleTitle = 'Senior Engineer',
  currentOfferBase = 110000,
  targetBase = 122000,
  currency = 'USD'
} = {}) {
  const currStr = formatMoney(currentOfferBase, currency, 0);
  const targetStr = formatMoney(targetBase, currency, 0);
  return [
    `Subject: Thank you & Compensation Discussion — ${roleTitle} Offer`,
    '',
    `Hi ${recruiterName},`,
    '',
    `Thank you so much for sending over the formal offer for the ${roleTitle} role at ${companyName}. I really enjoyed meeting the team and am genuinely excited about the roadmap ahead.`,
    '',
    `Before signing, I ran the full numbers on total compensation (including commute and benefits transition from my current role). Given my background and the scope we discussed, is there room to adjust the base salary from ${currStr} to ${targetStr} (or bridge the gap with an equivalent sign-on bonus)?`,
    '',
    `If we can get close to ${targetStr}, I am ready to sign immediately and lock in our start date.`,
    '',
    'Thank you again for your time and consideration!',
    '',
    'Best regards,',
    '[Your Name]'
  ].join('\n');
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
