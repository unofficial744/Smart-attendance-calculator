/* ============================================================
   charts.js — Analytics Charts (Chart.js 4)
   Three chart types: Breakdown Bar, Trend Line, Target Gap.
   All charts share a common config base and are updated via
   the single exported updateCharts() function.
   ============================================================ */

/* ── Shared instances ─────────────────────────────────────── */
let breakdownChart = null;
let trendChart     = null;
let targetChart    = null;
let activeTab      = 'breakdown';

/* ── Tab Switching ────────────────────────────────────────── */

/**
 * Switch the visible analytics panel and highlight the correct tab.
 * @param {'breakdown'|'trend'|'target'} tab
 */
function switchChartTab(tab) {
  activeTab = tab;

  const tabOrder = ['breakdown', 'trend', 'target'];
  document.querySelectorAll('.chart-tab').forEach((btn, i) => {
    btn.classList.toggle('active', tabOrder[i] === tab);
  });
  document.querySelectorAll('.chart-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === 'panel-' + tab);
  });

  updateCharts();
}

/* ── Shared Chart.js Config ───────────────────────────────── */

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 500, easing: 'easeInOutQuart' },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(10, 14, 28, 0.92)',
      borderColor:     'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      titleColor:  '#e8eaf0',
      bodyColor:   '#8899aa',
      titleFont: { family: "'DM Mono', monospace", size: 12 },
      bodyFont:  { family: "'DM Mono', monospace", size: 11 },
      padding: 12,
      cornerRadius: 8,
    },
  },
};

/** Shared grid style for chart axes */
function gridOpts() {
  return { color: 'rgba(255,255,255,0.05)', drawBorder: false };
}

/** Shared tick style for chart axes */
function tickOpts() {
  return { color: '#5a6070', font: { family: "'DM Mono', monospace", size: 10 } };
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   BREAKDOWN CHART — Weekly attended vs missed (grouped bar)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function initBreakdownChart() {
  const ctx = document.getElementById('breakdownChart').getContext('2d');
  breakdownChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Attended',
          data: [],
          backgroundColor: 'rgba(59, 130, 246, 0.75)',
          borderRadius: 6,
          borderSkipped: false,
        },
        {
          label: 'Missed',
          data: [],
          backgroundColor: 'rgba(239, 68, 68, 0.65)',
          borderRadius: 6,
          borderSkipped: false,
        },
      ],
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid: gridOpts(), ticks: tickOpts(), border: { display: false } },
        y: {
          grid: gridOpts(),
          ticks: { ...tickOpts(), callback: v => v + ' cls' },
          border: { display: false },
          beginAtZero: true,
        },
      },
      plugins: {
        ...CHART_DEFAULTS.plugins,
        tooltip: {
          ...CHART_DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y} classes` },
        },
      },
    },
  });
}

/**
 * Re-populate the breakdown chart.
 * Distributes classes into weekly buckets (5 classes/week) and
 * applies the same attended/total ratio to each bucket.
 */
function updateBreakdown(total, attended) {
  if (!breakdownChart) return;

  if (!total) {
    breakdownChart.data.labels                = [];
    breakdownChart.data.datasets[0].data      = [];
    breakdownChart.data.datasets[1].data      = [];
    breakdownChart.update('none');
    return;
  }

  const weeks    = Math.max(1, Math.ceil(total / 5));
  const fraction = attended / total;
  const labels   = [];
  const attData  = [];
  const missData = [];

  for (let w = 1; w <= weeks; w++) {
    const classesThisWeek = Math.min(5, total - (w - 1) * 5);
    const attThisWeek     = Math.round(classesThisWeek * fraction);
    const missThisWeek    = classesThisWeek - attThisWeek;
    labels.push('Wk ' + w);
    attData.push(attThisWeek);
    missData.push(missThisWeek);
  }

  // Cap at 20 weeks to keep the chart readable
  const cap = Math.min(weeks, 20);
  breakdownChart.data.labels           = labels.slice(0, cap);
  breakdownChart.data.datasets[0].data = attData.slice(0, cap);
  breakdownChart.data.datasets[1].data = missData.slice(0, cap);
  breakdownChart.update();
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   TREND CHART — Cumulative attendance % over time (line)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function initTrendChart() {
  const ctx  = document.getElementById('trendChart').getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 240);
  grad.addColorStop(0, 'rgba(6, 182, 212, 0.25)');
  grad.addColorStop(1, 'rgba(6, 182, 212, 0)');

  trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'Attendance %',
          data: [],
          fill: true,
          backgroundColor: grad,
          borderColor: '#06b6d4',
          borderWidth: 2,
          pointBackgroundColor: '#06b6d4',
          pointRadius: 3,
          pointHoverRadius: 6,
          tension: 0.4,
        },
        {
          label: 'Target %',
          data: [],
          borderColor: 'rgba(139, 92, 246, 0.7)',
          borderWidth: 1.5,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
          tension: 0,
        },
      ],
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid: gridOpts(), ticks: tickOpts(), border: { display: false } },
        y: {
          grid: gridOpts(),
          ticks: { ...tickOpts(), callback: v => v + '%' },
          border: { display: false },
          min: 0,
          max: 100,
        },
      },
      plugins: {
        ...CHART_DEFAULTS.plugins,
        tooltip: {
          ...CHART_DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%` },
        },
      },
    },
  });
}

/**
 * Re-populate the trend chart.
 * Simulates cumulative attendance % at up to 30 evenly-spaced
 * checkpoints across the semester.
 */
function updateTrend(total, attended, target) {
  if (!trendChart) return;

  if (!total) {
    trendChart.data.labels           = [];
    trendChart.data.datasets[0].data = [];
    trendChart.data.datasets[1].data = [];
    trendChart.update('none');
    return;
  }

  const points     = Math.min(total, 30);
  const labels     = [];
  const attPct     = [];
  const targetLine = [];

  for (let i = 1; i <= points; i++) {
    const classesSoFar  = Math.round((i / points) * total);
    const attendedSoFar = Math.round((attended / total) * classesSoFar);
    const pct           = classesSoFar > 0 ? (attendedSoFar / classesSoFar) * 100 : 0;
    labels.push('C' + classesSoFar);
    attPct.push(parseFloat(pct.toFixed(1)));
    targetLine.push(target);
  }

  trendChart.data.labels           = labels;
  trendChart.data.datasets[0].data = attPct;
  trendChart.data.datasets[1].data = targetLine;
  trendChart.update();
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   TARGET GAP CHART — Attendance at 5 semester milestones (h-bar)
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

function initTargetChart() {
  const ctx = document.getElementById('targetChart').getContext('2d');
  targetChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Attendance %',
        data: [],
        backgroundColor: [],
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      ...CHART_DEFAULTS,
      indexAxis: 'y',
      scales: {
        x: {
          grid: gridOpts(),
          ticks: { ...tickOpts(), callback: v => v + '%' },
          border: { display: false },
          min: 0,
          max: 100,
        },
        y: { grid: { display: false }, ticks: tickOpts(), border: { display: false } },
      },
      plugins: {
        ...CHART_DEFAULTS.plugins,
        tooltip: {
          ...CHART_DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${ctx.parsed.x.toFixed(1)}%` },
        },
      },
    },
  });
}

/**
 * Re-populate the target gap chart.
 * Shows attendance % at 5 key milestones (20 / 40 / 60 / 80 / 100 %)
 * colour-coded by zone (green / yellow / red).
 */
function updateTargetGap(total, attended, target) {
  if (!targetChart) return;

  if (!total) {
    targetChart.data.labels                        = [];
    targetChart.data.datasets[0].data              = [];
    targetChart.data.datasets[0].backgroundColor   = [];
    targetChart.update('none');
    return;
  }

  const milestones = [0.2, 0.4, 0.6, 0.8, 1.0];
  const labels     = [];
  const data       = [];
  const colors     = [];

  milestones.forEach(m => {
    const classes = Math.round(m * total);
    const att     = Math.round(m * attended);
    const pct     = classes > 0 ? (att / classes) * 100 : 0;
    labels.push(Math.round(m * 100) + '% through');
    data.push(parseFloat(pct.toFixed(1)));
    colors.push(
      pct >= target ? 'rgba(34,  197, 94,  0.75)' :
      pct >= 60     ? 'rgba(234, 179, 8,   0.75)' :
                      'rgba(239, 68,  68,  0.75)'
    );
  });

  targetChart.data.labels                      = labels;
  targetChart.data.datasets[0].data            = data;
  targetChart.data.datasets[0].backgroundColor = colors;
  targetChart.update();
}

/* ── Master Update ────────────────────────────────────────── */

/**
 * Read current inputs and refresh all three charts.
 * Called by app.js after each calculate() cycle.
 */
function updateCharts() {
  const total    = parseFloat(document.getElementById('totalInput').value)    || 0;
  const attended = Math.min(parseFloat(document.getElementById('attendedInput').value) || 0, total);
  const target   = parseFloat(document.getElementById('targetInput').value)   || 80;

  updateBreakdown(total, attended);
  updateTrend(total, attended, target);
  updateTargetGap(total, attended, target);
}

/* ── Initialisation ───────────────────────────────────────── */

/**
 * Create all Chart.js instances.
 * Must be called after the DOM is fully loaded.
 */
function initCharts() {
  initBreakdownChart();
  initTrendChart();
  initTargetChart();
  updateCharts();
}
