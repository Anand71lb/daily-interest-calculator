/* ============================================
   VOLUNTARY UPI QR SUPPORT — support-qr.js
   Keep qrImagePath configurable here in one place.
   ============================================ */
'use strict';

const SUPPORT_QR_CONFIG = {
  // Replace this path (relative to site root) with your uploaded UPI QR image
  qrImagePath: 'assets/upi-qr.png?v=2',
  supportPagePath: 'support-us.html',
  altText: 'Personal UPI QR Code for supporting DailyCalculators.in'
};

document.addEventListener('DOMContentLoaded', () => {
  const section = document.querySelector('.support-card');

  // 1. On the dedicated Support Us page (where .support-card exists)
  if (section) {
    const basePrefix = section.dataset.rootPrefix || '';
    const qrImg = section.querySelector('.support-qr-img');
    const missingBox = section.querySelector('.support-qr-missing');
    const scanNote = section.querySelector('.support-scan-note');
    const amtButtons = section.querySelectorAll('.support-amt-btn');

    if (qrImg) {
      qrImg.alt = SUPPORT_QR_CONFIG.altText;
      qrImg.addEventListener('error', () => {
        qrImg.classList.add('hidden');
        if (missingBox) missingBox.classList.remove('hidden');
      });
      qrImg.addEventListener('load', () => {
        qrImg.classList.remove('hidden');
        if (missingBox) missingBox.classList.add('hidden');
      });
      qrImg.src = basePrefix + SUPPORT_QR_CONFIG.qrImagePath;
    }

    amtButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        amtButtons.forEach(b => b.classList.toggle('active', b === btn));
        const amt = btn.dataset.amount;
        if (scanNote && amt) {
          scanNote.textContent = `Scan & Pay: Open any UPI app, scan the QR code above, and enter ₹${amt} to contribute.`;
        }
      });
    });
  }

  // 2. On calculator pages: floating Support Us button after calculation results -> opens support.html
  const resultsEl = document.getElementById('results');
  if (!resultsEl || section) return;

  const rootPrefix = document.body.dataset.rootPrefix || '';
  const floatBtn = document.createElement('button');
  floatBtn.type = 'button';
  floatBtn.id = 'floating-support-btn';
  floatBtn.className = 'floating-support-btn hidden';
  floatBtn.setAttribute('aria-label', 'Support DailyCalculators.in');
  floatBtn.textContent = '❤️ Support Us';
  document.body.appendChild(floatBtn);

  const syncFloatingVisibility = () => {
    const hasResults = !resultsEl.classList.contains('hidden');
    floatBtn.classList.toggle('hidden', !hasResults);
  };

  const resultsObserver = new MutationObserver(syncFloatingVisibility);
  resultsObserver.observe(resultsEl, { attributes: true, attributeFilter: ['class'] });

  floatBtn.addEventListener('click', () => {
    window.location.href = rootPrefix + SUPPORT_QR_CONFIG.supportPagePath;
  });

  syncFloatingVisibility();
});
