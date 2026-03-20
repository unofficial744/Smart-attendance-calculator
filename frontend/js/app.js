/* ============================================================
   js/app.js  —  Entry Point & Bootstrap
   Patches calculate() to also refresh charts.
   showToast() is defined here so all modules can use it.
   ============================================================ */

/* ── Toast ────────────────────────────────────────────────── */
function showToast(msg) {
  const toast = document.getElementById('copyToast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toast.classList.remove('show'), 2600);
}

/* ── Patch calculate() ────────────────────────────────────── */
(function patchCalculate() {
  const original = window.calculate;
  window.calculate = function () {
    original();
    if (typeof updateCharts === 'function') updateCharts();
  };
})();

/* ── Boot ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initCharts();
  calculate();

  // Animate ring on first load
  setTimeout(() => {
    const ring = document.getElementById('ringEl');
    if (ring) ring.style.strokeDasharray = '0 565';
    calculate();
  }, 80);

  console.log('Smart Attendance Calculator — ready ✓');
});
