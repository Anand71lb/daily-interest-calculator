/* ============================================
   GST CALCULATOR (EXCLUSIVE & INCLUSIVE) — gst.js
   Supports India GST slabs (3%, 5%, 12%, 18%, 28%
   or custom %), Intra-State (CGST+SGST) & IGST
   ============================================ */
'use strict';

const State = {
  mode: 'exclusive',
  lastResult: null
};

const DOM = {};

function initDOM() {
  const mainEl = document.querySelector('main[data-gst-mode]');
  State.mode = mainEl ? mainEl.dataset.gstMode : 'exclusive';

  DOM.amount = document.getElementById('gst-amount');
  DOM.taxType = document.getElementById('tax-type');
  DOM.rate = document.getElementById('gst-rate');
  DOM.presets = document.getElementById('gst-presets');

  DOM.calcBtn = document.getElementById('calc-btn');
  DOM.resetBtn = document.getElementById('reset-btn');
  DOM.resultsEl = document.getElementById('results');

  DOM.resBase = document.getElementById('res-base');
  DOM.resGst = document.getElementById('res-gst');
  DOM.resTotal = document.getElementById('res-total');
  DOM.resSplitLabel = document.getElementById('res-split-label');
  DOM.resSplit = document.getElementById('res-split');
  DOM.resRate = document.getElementById('res-rate');

  DOM.barBase = document.getElementById('bar-base');
  DOM.barGst = document.getElementById('bar-gst');
  DOM.pctBase = document.getElementById('pct-base');
  DOM.pctGst = document.getElementById('pct-gst');

  DOM.shareWhatsapp = document.getElementById('share-whatsapp');
  DOM.copySlip = document.getElementById('copy-slip');
  DOM.downloadCsv = document.getElementById('download-csv');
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

function setError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}

function clearErrors() {
  ['amount-error', 'rate-error'].forEach(id => setError(id, ''));
}

function calculateGST(amount, ratePct, mode, taxType) {
  let baseAmount, gstAmount, totalAmount;

  if (mode === 'exclusive') {
    baseAmount = amount;
    gstAmount = amount * (ratePct / 100);
    totalAmount = baseAmount + gstAmount;
  } else {
    totalAmount = amount;
    baseAmount = amount / (1 + ratePct / 100);
    gstAmount = totalAmount - baseAmount;
  }

  const halfGst = gstAmount / 2;
  const halfRate = ratePct / 2;

  return {
    mode,
    taxType,
    ratePct,
    baseAmount,
    gstAmount,
    totalAmount,
    cgst: taxType === 'intra' ? halfGst : 0,
    sgst: taxType === 'intra' ? halfGst : 0,
    igst: taxType === 'inter' ? gstAmount : 0,
    halfRate
  };
}

function renderResults(res) {
  DOM.resBase.textContent = Formatters.currency(res.baseAmount);
  DOM.resGst.textContent = Formatters.currency(res.gstAmount);
  DOM.resTotal.textContent = Formatters.currency(res.totalAmount);

  if (res.taxType === 'intra') {
    DOM.resSplitLabel.textContent = `CGST (${res.halfRate}%) + SGST (${res.halfRate}%)`;
    DOM.resSplit.textContent = `${Formatters.currency(res.cgst)} + ${Formatters.currency(res.sgst)}`;
  } else {
    DOM.resSplitLabel.textContent = `IGST (${res.ratePct}%)`;
    DOM.resSplit.textContent = Formatters.currency(res.igst);
  }

  DOM.resRate.textContent = `${res.ratePct}% (${res.mode === 'exclusive' ? 'Exclusive' : 'Inclusive'})`;

  const basePct = (res.baseAmount / res.totalAmount) * 100;
  const gstPct = (res.gstAmount / res.totalAmount) * 100;
  DOM.barBase.style.width = `${basePct.toFixed(1)}%`;
  DOM.barGst.style.width = `${gstPct.toFixed(1)}%`;
  DOM.pctBase.textContent = `${basePct.toFixed(1)}%`;
  DOM.pctGst.textContent = `${gstPct.toFixed(1)}%`;

  DOM.resultsEl.classList.remove('hidden');
  DOM.resultsEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function runCalculation() {
  clearErrors();

  const amount = parseFloat(DOM.amount.value);
  if (isNaN(amount) || amount <= 0) {
    setError('amount-error', 'Please enter a valid amount greater than 0.');
    return;
  }

  const ratePct = parseFloat(DOM.rate.value);
  if (isNaN(ratePct) || ratePct < 0 || ratePct > 100) {
    setError('rate-error', 'Please enter a valid GST rate between 0% and 100%.');
    return;
  }

  const taxType = DOM.taxType.value;
  const res = calculateGST(amount, ratePct, State.mode, taxType);
  State.lastResult = res;
  renderResults(res);
}

function buildSlipText(res) {
  const modeLabel = res.mode === 'exclusive' ? 'Exclusive GST (Add GST)' : 'Inclusive GST (Remove GST)';
  const taxLine = res.taxType === 'intra'
    ? `CGST (${res.halfRate}%): ${Formatters.currency(res.cgst)} | SGST (${res.halfRate}%): ${Formatters.currency(res.sgst)}`
    : `IGST (${res.ratePct}%): ${Formatters.currency(res.igst)}`;

  return [
    `*GST Calculation Slip*`,
    `Mode: ${modeLabel}`,
    `Base Amount (Pre-GST): ${Formatters.currency(res.baseAmount)}`,
    `Total GST (${res.ratePct}%): ${Formatters.currency(res.gstAmount)}`,
    taxLine,
    `Total Amount (Post-GST): ${Formatters.currency(res.totalAmount)}`,
    `Calculated on: https://dailyinterestcalculator.in/gst-calculator/${res.mode === 'exclusive' ? 'exclusive' : 'inclusive'}/`
  ].join('\n');
}

function bindEvents() {
  DOM.presets.addEventListener('click', e => {
    const btn = e.target.closest('.preset-chip');
    if (!btn) return;
    DOM.rate.value = btn.dataset.rate;
    document.querySelectorAll('#gst-presets .preset-chip').forEach(c => c.classList.toggle('active', c === btn));
  });

  DOM.rate.addEventListener('input', () => {
    const val = DOM.rate.value.trim();
    document.querySelectorAll('#gst-presets .preset-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.rate === val);
    });
  });

  DOM.calcBtn.addEventListener('click', runCalculation);

  DOM.resetBtn.addEventListener('click', () => {
    DOM.amount.value = '';
    DOM.rate.value = '18';
    document.querySelectorAll('#gst-presets .preset-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.rate === '18');
    });
    clearErrors();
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
    const r = State.lastResult;
    const rows = [
      ['Mode', 'GST Rate (%)', 'Base Amount', 'Total GST', 'CGST', 'SGST', 'IGST', 'Total Amount'],
      [
        r.mode === 'exclusive' ? 'Exclusive' : 'Inclusive',
        r.ratePct.toFixed(2),
        r.baseAmount.toFixed(2),
        r.gstAmount.toFixed(2),
        r.cgst.toFixed(2),
        r.sgst.toFixed(2),
        r.igst.toFixed(2),
        r.totalAmount.toFixed(2)
      ]
    ];
    const csv = rows.map(row => row.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gst-${r.mode}-calculation.csv`;
    a.click();
    URL.revokeObjectURL(url);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initDOM();
  bindEvents();
});
