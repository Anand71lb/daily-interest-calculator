/* ============================================
   BYAJ CALCULATOR (VILLAGE INTEREST) — byaj.js
   Supports Saikda (₹/100/mo), Hafta (₹/100/wk),
   Annual %, Weeks / Months / Years,
   Sadharan & Chakravridhi Byaj
   ============================================ */
'use strict';

const State = {
  lastResult: null
};

const DOM = {};

function initDOM() {
  DOM.principal = document.getElementById('principal');
  DOM.byajType = document.getElementById('byaj-type');
  DOM.rateUnit = document.getElementById('rate-unit');
  DOM.duration = document.getElementById('duration');
  DOM.durationUnit = document.getElementById('duration-unit');

  DOM.rateLabel = document.getElementById('rate-label');
  DOM.rateSuffix = document.getElementById('rate-suffix');
  DOM.rate = document.getElementById('rate');
  DOM.ratePresets = document.getElementById('rate-presets');
  DOM.rateHint = document.getElementById('rate-hint');

  DOM.calcBtn = document.getElementById('calc-btn');
  DOM.resetBtn = document.getElementById('reset-btn');
  DOM.resultsEl = document.getElementById('results');

  DOM.resPrincipal = document.getElementById('res-principal');
  DOM.resInterest = document.getElementById('res-interest');
  DOM.resTotal = document.getElementById('res-total');
  DOM.resDuration = document.getElementById('res-duration');
  DOM.resRateLabel = document.getElementById('res-rate-label');
  DOM.resRate = document.getElementById('res-rate');

  DOM.barPrincipal = document.getElementById('bar-principal');
  DOM.barInterest = document.getElementById('bar-interest');
  DOM.pctPrincipal = document.getElementById('pct-principal');
  DOM.pctInterest = document.getElementById('pct-interest');

  DOM.shareWhatsapp = document.getElementById('share-whatsapp');
  DOM.copySlip = document.getElementById('copy-slip');
  DOM.downloadCsv = document.getElementById('download-csv');

  DOM.scheduleContainer = document.getElementById('detailed-schedule-container');
  DOM.scheduleMeta = document.getElementById('schedule-meta');
  DOM.scheduleBody = document.getElementById('schedule-body');
}

const Formatters = {
  currency(val, decimals = 2) {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }
};

function syncDurationWithRateFormat() {
  const unit = DOM.rateUnit.value;
  if (unit === 'weekly-rupee') {
    DOM.durationUnit.value = 'weeks';
    DOM.duration.placeholder = '10';
  } else if (unit === 'monthly-rupee') {
    DOM.durationUnit.value = 'months';
    DOM.duration.placeholder = '6';
  } else {
    DOM.durationUnit.value = 'years';
    DOM.duration.placeholder = '1';
  }
}

function updateRateUI() {
  const unit = DOM.rateUnit.value;

  if (unit === 'monthly-rupee') {
    DOM.rateLabel.textContent = 'Interest Rate (₹ per ₹100 per month)';
    DOM.rateSuffix.textContent = '₹ / 100 / mo';
    DOM.rate.placeholder = '2';
    DOM.ratePresets.style.display = 'flex';
  } else if (unit === 'weekly-rupee') {
    DOM.rateLabel.textContent = 'Interest Rate (₹ per ₹100 per week)';
    DOM.rateSuffix.textContent = '₹ / 100 / wk';
    DOM.rate.placeholder = '1';
    DOM.ratePresets.style.display = 'none';
  } else {
    DOM.rateLabel.textContent = 'Annual Interest Rate (% per annum)';
    DOM.rateSuffix.textContent = '% p.a.';
    DOM.rate.placeholder = '24';
    DOM.ratePresets.style.display = 'none';
  }

  const val = parseFloat(DOM.rate.value);
  if (!isNaN(val) && val > 0) {
    if (unit === 'monthly-rupee') {
      DOM.rateHint.textContent = `= ${(val * 12).toFixed(2)}% per annum (Bank equivalent)`;
    } else if (unit === 'weekly-rupee') {
      DOM.rateHint.textContent = `= ${(val * 52).toFixed(2)}% p.a. • ₹${((val * 52) / 12).toFixed(2)} per ₹100 / month`;
    } else {
      DOM.rateHint.textContent = `= ₹${(val / 12).toFixed(2)} per ₹100 / month (Saikda)`;
    }
  } else {
    DOM.rateHint.textContent = '';
  }
}

function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

function clearErrors() {
  ['principal-error', 'rate-error', 'duration-error'].forEach(id => setError(id, ''));
}

function calculateByaj(principal, annualRatePct, durationVal, durationUnit, type) {
  const rows = [];
  const annualRate = annualRatePct / 100;
  const monthlyInterest = principal * (annualRate / 12);
  const weeklyInterest = principal * (annualRate / 52);

  const periodsPerYear = durationUnit === 'weeks' ? 52 : durationUnit === 'months' ? 12 : 1;
  const yearsFloat = durationVal / periodsPerYear;
  const unitLabel = durationUnit === 'weeks' ? 'Week' : durationUnit === 'months' ? 'Month' : 'Year';

  if (type === 'simple') {
    const totalInterest = principal * annualRate * yearsFloat;
    const totalAmount = principal + totalInterest;
    const periodInterest = principal * (annualRate / periodsPerYear);

    const wholePeriods = Math.floor(durationVal);
    const fracPeriod = durationVal - wholePeriods;
    let cumInterest = 0;

    if (wholePeriods <= 60) {
      for (let i = 1; i <= wholePeriods; i++) {
        cumInterest += periodInterest;
        rows.push({
          period: `${unitLabel} ${i}`,
          interest: periodInterest,
          cumInterest,
          balance: principal + cumInterest
        });
      }
    } else {
      const wholeYears = Math.floor(yearsFloat);
      const remPeriods = wholePeriods - wholeYears * periodsPerYear;
      for (let y = 1; y <= wholeYears; y++) {
        const yInt = principal * annualRate;
        cumInterest += yInt;
        rows.push({
          period: `Year ${y}`,
          interest: yInt,
          cumInterest,
          balance: principal + cumInterest
        });
      }
      if (remPeriods > 0) {
        const remInt = periodInterest * remPeriods;
        cumInterest += remInt;
        rows.push({
          period: `${remPeriods} ${unitLabel}${remPeriods > 1 ? 's' : ''}`,
          interest: remInt,
          cumInterest,
          balance: principal + cumInterest
        });
      }
    }

    if (fracPeriod > 1e-6) {
      const fracInt = periodInterest * fracPeriod;
      cumInterest += fracInt;
      rows.push({
        period: `${fracPeriod.toFixed(2)} ${unitLabel}`,
        interest: fracInt,
        cumInterest,
        balance: principal + cumInterest
      });
    }

    return { totalInterest, totalAmount, monthlyInterest, weeklyInterest, rows };
  }

  // Yearly Compound (Chakravridhi Byaj)
  const fullYears = Math.floor(yearsFloat);
  const remYears = yearsFloat - fullYears;

  let balance = principal;
  let cumInterest = 0;

  for (let y = 1; y <= fullYears; y++) {
    const yInt = balance * annualRate;
    balance += yInt;
    cumInterest += yInt;
    rows.push({
      period: `Year ${y} (Compounded)`,
      interest: yInt,
      cumInterest,
      balance
    });
  }

  if (remYears > 1e-6) {
    const remInt = balance * annualRate * remYears;
    balance += remInt;
    cumInterest += remInt;
    const remInUnit = remYears * periodsPerYear;
    const remLabel = Number.isInteger(remInUnit) ? remInUnit : remInUnit.toFixed(2);
    rows.push({
      period: `Remaining (${remLabel} ${unitLabel}${remInUnit > 1 ? 's' : ''})`,
      interest: remInt,
      cumInterest,
      balance
    });
  }

  return {
    totalInterest: cumInterest,
    totalAmount: balance,
    monthlyInterest,
    weeklyInterest,
    rows
  };
}

function renderResults(res) {
  DOM.resPrincipal.textContent = Formatters.currency(res.principal);
  DOM.resInterest.textContent = Formatters.currency(res.totalInterest);
  DOM.resTotal.textContent = Formatters.currency(res.totalAmount);
  DOM.resDuration.textContent = res.durationText;

  if (res.rateUnit === 'weekly-rupee') {
    DOM.resRateLabel.textContent = 'Weekly / Monthly Byaj';
    DOM.resRate.textContent = `${Formatters.currency(res.weeklyInterest)}/wk • ${Formatters.currency(res.monthlyInterest)}/mo`;
  } else {
    DOM.resRateLabel.textContent = 'Monthly / Weekly Byaj';
    DOM.resRate.textContent = `${Formatters.currency(res.monthlyInterest)}/mo • ${Formatters.currency(res.weeklyInterest)}/wk`;
  }

  const pPct = (res.principal / res.totalAmount) * 100;
  const iPct = (res.totalInterest / res.totalAmount) * 100;
  DOM.barPrincipal.style.width = `${pPct.toFixed(1)}%`;
  DOM.barInterest.style.width = `${iPct.toFixed(1)}%`;
  DOM.pctPrincipal.textContent = `${pPct.toFixed(1)}%`;
  DOM.pctInterest.textContent = `${iPct.toFixed(1)}%`;

  DOM.scheduleBody.innerHTML = res.rows.map(r => `
    <tr>
      <td>${r.period}</td>
      <td>${Formatters.currency(r.interest)}</td>
      <td>${Formatters.currency(r.cumInterest)}</td>
      <td>${Formatters.currency(r.balance)}</td>
    </tr>
  `).join('');

  DOM.scheduleMeta.textContent = `${res.typeLabel} • ${res.rateText} • ${res.durationText}`;
  DOM.scheduleContainer.classList.toggle('hidden', res.rows.length === 0);
  DOM.resultsEl.classList.remove('hidden');
  DOM.resultsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function runCalculation() {
  clearErrors();

  const principal = parseFloat(DOM.principal.value);
  if (isNaN(principal) || principal <= 0) {
    setError('principal-error', 'Please enter a valid principal amount greater than 0.');
    return;
  }

  const rawDuration = parseFloat(DOM.duration.value);
  const durationUnit = DOM.durationUnit.value;
  if (isNaN(rawDuration) || rawDuration <= 0) {
    setError('duration-error', `Please enter a valid number of ${durationUnit} greater than 0.`);
    return;
  }

  const rawRate = parseFloat(DOM.rate.value);
  if (isNaN(rawRate) || rawRate <= 0) {
    setError('rate-error', 'Please enter a valid interest rate greater than 0.');
    return;
  }

  const rateUnit = DOM.rateUnit.value;
  const annualRatePct = rateUnit === 'monthly-rupee'
    ? rawRate * 12
    : rateUnit === 'weekly-rupee'
      ? rawRate * 52
      : rawRate;

  const byajType = DOM.byajType.value;
  const calc = calculateByaj(principal, annualRatePct, rawDuration, durationUnit, byajType);

  const unitSingular = durationUnit.slice(0, -1);
  const unitName = rawDuration === 1 ? unitSingular : durationUnit;
  const durationText = `${rawDuration} ${unitName.charAt(0).toUpperCase() + unitName.slice(1)}`;

  const rateText = rateUnit === 'monthly-rupee'
    ? `₹${rawRate} per 100/mo (${annualRatePct.toFixed(2)}% p.a.)`
    : rateUnit === 'weekly-rupee'
      ? `₹${rawRate} per 100/wk (${annualRatePct.toFixed(2)}% p.a.)`
      : `${rawRate}% p.a. (₹${(rawRate / 12).toFixed(2)}/100/mo)`;

  const result = {
    principal,
    rateUnit,
    durationText,
    byajType,
    typeLabel: byajType === 'simple' ? 'Sadharan Byaj (Simple)' : 'Chakravridhi Byaj (Yearly Compound)',
    rateText,
    ...calc
  };

  State.lastResult = result;
  renderResults(result);
}

function buildSlipText(res) {
  return [
    `*Byaj Calculation Slip*`,
    `Type: ${res.typeLabel}`,
    `Principal: ${Formatters.currency(res.principal)}`,
    `Rate: ${res.rateText}`,
    `Duration: ${res.durationText}`,
    `Total Byaj: ${Formatters.currency(res.totalInterest)}`,
    `Total Payable: ${Formatters.currency(res.totalAmount)}`,
    `Calculated on: https://dailyinterestcalculator.in/byaj-calculator/`
  ].join('\n');
}

function bindEvents() {
  DOM.rateUnit.addEventListener('change', () => {
    syncDurationWithRateFormat();
    updateRateUI();
  });

  DOM.rate.addEventListener('input', () => {
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.remove('active'));
    updateRateUI();
  });

  DOM.ratePresets.addEventListener('click', e => {
    const btn = e.target.closest('.preset-chip');
    if (!btn) return;
    DOM.rate.value = btn.dataset.rate;
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.toggle('active', c === btn));
    updateRateUI();
  });

  DOM.calcBtn.addEventListener('click', runCalculation);

  DOM.resetBtn.addEventListener('click', () => {
    DOM.principal.value = '';
    DOM.rate.value = '';
    DOM.duration.value = '';
    document.querySelectorAll('.preset-chip').forEach(c => c.classList.remove('active'));
    clearErrors();
    syncDurationWithRateFormat();
    updateRateUI();
    DOM.resultsEl.classList.add('hidden');
    State.lastResult = null;
  });

  DOM.shareWhatsapp.addEventListener('click', () => {
    if (!State.lastResult) return;
    const text = encodeURIComponent(buildSlipText(State.lastResult));
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener');
  });

  DOM.copySlip.addEventListener('click', async () => {
    if (!State.lastResult) return;
    try {
      await navigator.clipboard.writeText(buildSlipText(State.lastResult));
      const orig = DOM.copySlip.textContent;
      DOM.copySlip.textContent = '✓ Copied!';
      setTimeout(() => { DOM.copySlip.textContent = orig; }, 2000);
    } catch {
      alert(buildSlipText(State.lastResult));
    }
  });

  DOM.downloadCsv.addEventListener('click', () => {
    if (!State.lastResult) return;
    const rows = [['Period', 'Byaj', 'Total Byaj', 'Balance']];
    State.lastResult.rows.forEach(r => {
      rows.push([r.period, r.interest.toFixed(2), r.cumInterest.toFixed(2), r.balance.toFixed(2)]);
    });
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'byaj-calculation-schedule.csv';
    a.click();
    URL.revokeObjectURL(url);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initDOM();
  syncDurationWithRateFormat();
  updateRateUI();
  bindEvents();
});
