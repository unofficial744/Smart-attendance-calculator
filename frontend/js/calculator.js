/* ============================================================
   calculator.js — Core Attendance Logic
   All pure calculation functions. No DOM manipulation here
   except what's called from calculate() and helpers.
   ============================================================ */

const CIRCUMFERENCE = 2 * Math.PI * 58; // ring radius = 58

/* ── Helpers ──────────────────────────────────────────────── */

/**
 * Read a numeric value from an input element by ID.
 * Returns 0 if the element is empty or non-numeric.
 */
function val(id) {
  return parseFloat(document.getElementById(id).value) || 0;
}

/**
 * Increment or decrement a number input by `dir` (±1).
 * @param {'total'|'attended'} field
 * @param {number} dir  +1 or -1
 */
function stepInput(field, dir) {
  const id = field === 'total' ? 'totalInput' : 'attendedInput';
  const el = document.getElementById(id);
  el.value = Math.max(0, (parseFloat(el.value) || 0) + dir);
  calculate();
}

/* ── Ring Rendering ───────────────────────────────────────── */

/**
 * Update the SVG ring progress arc and its colour/glow.
 * @param {number} pct  Current attendance percentage (0–100)
 */
function setRing(pct) {
  const ring     = document.getElementById('ringEl');
  const target   = parseFloat(document.getElementById('targetInput').value);
  const fraction = Math.min(pct / 100, 1);
  const dash     = fraction * CIRCUMFERENCE;

  ring.style.strokeDasharray = `${dash} ${CIRCUMFERENCE}`;

  if (pct < 60) {
    ring.setAttribute('stroke', 'url(#ringDanger)');
    ring.style.filter = 'drop-shadow(0 0 8px rgba(239,68,68,0.6))';
  } else if (pct < target) {
    ring.setAttribute('stroke', 'url(#ringWarn)');
    ring.style.filter = 'drop-shadow(0 0 8px rgba(234,179,8,0.6))';
  } else {
    ring.setAttribute('stroke', 'url(#ringGrad)');
    ring.style.filter = 'drop-shadow(0 0 8px rgba(59,130,246,0.5))';
  }
}

/* ── Status Chip ──────────────────────────────────────────── */

/**
 * Update the status badge class and label text.
 * Also updates the CSS variable used by the insight card accent line.
 * @param {'safe'|'warning'|'danger'} cls
 * @param {string} [label]
 */
function setStatus(cls, label) {
  const chip = document.getElementById('statusChip');
  chip.className = 'status-chip ' + cls;
  if (label) document.getElementById('statusText').textContent = label;

  const colorMap = {
    safe:    'var(--safe)',
    warning: 'var(--warning)',
    danger:  'var(--danger)',
  };
  document.getElementById('insightMsg').style.setProperty('--status-color', colorMap[cls]);
}

/* ── Insight Messages ─────────────────────────────────────── */

/**
 * Generate smart, context-aware insight messages.
 * @param {number} pct           Current attendance %
 * @param {number} target        Target attendance %
 * @param {number} attended      Clamped attended count
 * @param {number} total         Total classes
 * @param {number} classesNeeded Classes needed to reach target
 * @param {number} canSkip       Classes safely skippable
 */
function generateInsight(pct, target, attended, total, classesNeeded, canSkip) {
  const box = document.getElementById('insightMsg');
  let html  = '';

  if (pct >= target) {
    const skip = Math.max(0, canSkip);
    if (skip === 0) {
      html = `<p>🎯 You're exactly at your target of <strong>${target}%</strong>. Don't miss another class to stay safe!</p>`;
    } else if (skip <= 2) {
      html = `<p>✅ Great job! You're at <strong>${pct.toFixed(1)}%</strong>, above your ${target}% target.</p>
              <p>⚠️ You can skip <strong>${skip}</strong> more class${skip > 1 ? 'es' : ''} before falling below target — use wisely.</p>`;
    } else {
      html = `<p>🔥 You're comfortably above target! You can skip up to <strong>${skip} classes</strong> safely.</p>
              <p>💡 Maintain this momentum — every extra class attended gives you more flexibility.</p>`;
    }
  } else if (pct >= 60) {
    const need = Math.max(0, classesNeeded);
    html = `<p>⚠️ You're in the <strong>Warning Zone</strong> at ${pct.toFixed(1)}%. Your target is ${target}%.</p>
            <p>🚨 Attend the next <strong>${need} class${need !== 1 ? 'es' : ''} continuously</strong> to recover and reach your goal.</p>`;
  } else {
    const need = Math.max(0, classesNeeded);
    if (pct === 0) {
      html = `<p>📋 No attendance recorded yet. Start attending and your stats will update instantly.</p>`;
    } else {
      html = `<p>🚨 <strong>Danger Zone!</strong> Your attendance is critically low at ${pct.toFixed(1)}%.</p>
              <p>🏃 You need to attend <strong>${need} consecutive classes</strong> to reach the ${target}% target. Act now!</p>
              <p>💬 Consider speaking to your professor about your situation.</p>`;
    }
  }

  // Perfect attendance easter egg
  if (pct === 100) {
    html = `<p>🏆 <strong>Perfect Attendance!</strong> 100% — you haven't missed a single class. Legendary!</p>`;
  }

  // Validation warning
  const rawAttended = parseFloat(document.getElementById('attendedInput').value) || 0;
  const rawTotal    = parseFloat(document.getElementById('totalInput').value)    || 0;
  if (rawAttended > rawTotal && rawTotal > 0) {
    html = `<p>⚠️ Attended classes can't exceed total classes. Please check your inputs.</p>`;
  }

  box.innerHTML = html;
}

/* ── Prediction ───────────────────────────────────────────── */

/**
 * Update the future-prediction panel based on the slider value.
 * Called from oninput on the range slider, and at the end of calculate().
 */
function updatePrediction() {
  const future   = val('futureSlider');
  const total    = val('totalInput');
  const attended = Math.min(val('attendedInput'), total);
  const target   = val('targetInput');

  document.getElementById('sliderVal').textContent = '+' + future;

  if (!total || total <= 0) {
    document.getElementById('predPct').textContent  = '—%';
    document.getElementById('predInfo').textContent = 'Enter class data above to enable prediction.';
    return;
  }

  const newTotal    = total + future;
  const newAttended = attended + future;
  const newPct      = (newAttended / newTotal) * 100;
  const current     = (attended / total) * 100;
  const diff        = newPct - current;
  const arrow       = diff >= 0 ? '↑' : '↓';
  const change      = Math.abs(diff).toFixed(1);

  document.getElementById('predPct').textContent = newPct.toFixed(1) + '%';

  let info = `After attending ${future} more class${future !== 1 ? 'es' : ''}: <strong>${newAttended}/${newTotal}</strong>`;
  if (future > 0) info += ` · ${arrow} ${change}% from current`;
  info += newPct >= target
    ? ` · ✅ Above ${target}% target`
    : ` · Still ${(target - newPct).toFixed(1)}% below target`;

  document.getElementById('predInfo').innerHTML = info;
}

/* ── Main Calculator ──────────────────────────────────────── */

/**
 * Central calculation function.
 * Called on every input/change event across the form.
 * Reads inputs → computes → updates all DOM panels.
 */
function calculate() {
  const total    = val('totalInput');
  const attended = val('attendedInput');
  const target   = val('targetInput');

  // Clamp attended to total
  const safeAttended = Math.min(attended, total);

  // ── Stat Cards ──
  document.getElementById('totalClasses').textContent    = total    || '—';
  document.getElementById('attendedClasses').textContent = attended || '—';
  document.getElementById('missedClasses').textContent   = total ? (total - safeAttended) : '—';
  document.getElementById('targetDisplay').textContent   = target + '%';

  if (!total || total <= 0) {
    setRing(0);
    setStatus('safe');
    document.getElementById('ringPct').textContent    = '0%';
    document.getElementById('insightMsg').innerHTML   = '<p>Enter your class details to get started. Fill in the total and attended classes above.</p>';
    document.getElementById('extraStatVal').textContent = '—';
    document.getElementById('predPct').textContent    = '—%';
    document.getElementById('predInfo').textContent   = 'Enter data above to enable prediction.';
    return;
  }

  const pct = (safeAttended / total) * 100;
  document.getElementById('ringPct').textContent = pct.toFixed(1) + '%';
  setRing(pct);

  // ── Status ──
  let statusClass = 'safe';
  let statusLabel = 'Safe Zone';
  if (pct < 60)          { statusClass = 'danger';  statusLabel = 'Danger Zone'; }
  else if (pct < target) { statusClass = 'warning'; statusLabel = 'Warning'; }
  setStatus(statusClass, statusLabel);

  // ── Classes Needed / Can Skip ──
  // Formula to reach target t: (attended + x) / (total + x) = t
  // → x = (t·total − attended) / (1 − t)
  const t             = target / 100;
  const classesNeeded = Math.ceil((t * total - safeAttended) / (1 - t));
  // Formula for skippable: attended / (total + x) ≥ t
  // → x ≤ attended/t − total
  const canSkip       = Math.floor(safeAttended / t - total);

  const extraEl   = document.getElementById('extraStatVal');
  const extraDesc = document.getElementById('extraStatDesc');

  if (pct >= target) {
    extraEl.className   = 'stat-val positive';
    extraEl.textContent = Math.max(0, canSkip);
    extraDesc.textContent = 'Classes you can skip';
  } else {
    extraEl.className   = 'stat-val negative';
    extraEl.textContent = Math.max(0, classesNeeded);
    extraDesc.textContent = 'Classes to attend';
  }

  // ── Insight & Prediction ──
  generateInsight(pct, target, safeAttended, total, classesNeeded, canSkip);
  updatePrediction();
}

/* ── Reset ────────────────────────────────────────────────── */

/**
 * Reset all inputs to defaults and re-run calculations.
 */
function resetAll() {
  document.getElementById('totalInput').value    = '';
  document.getElementById('attendedInput').value = '';
  document.getElementById('targetInput').value   = '80';
  document.getElementById('futureSlider').value  = '0';
  calculate();

  // Brief fade-out / fade-in animation on cards
  document.querySelectorAll('.card').forEach(card => {
    card.style.opacity = '0';
    setTimeout(() => { card.style.opacity = '1'; }, 200);
  });
}

/* ── Copy Result ──────────────────────────────────────────── */

/**
 * Copy a formatted attendance report to the clipboard.
 */
function copyResult() {
  const total    = val('totalInput');
  const attended = val('attendedInput');
  const target   = val('targetInput');

  if (!total) { showToast('Enter data first!'); return; }

  const pct          = Math.min(attended, total) / total * 100;
  const safeAttended = Math.min(attended, total);
  const t            = target / 100;
  const classesNeeded = Math.ceil((t * total - safeAttended) / (1 - t));
  const canSkip       = Math.floor(safeAttended / t - total);

  let text = '📊 Attendance Report\n';
  text    += '────────────────────\n';
  text    += `Total Classes : ${total}\n`;
  text    += `Attended      : ${attended}\n`;
  text    += `Attendance    : ${pct.toFixed(1)}%\n`;
  text    += `Target        : ${target}%\n`;
  text    += pct >= target
    ? `Can Skip      : ${Math.max(0, canSkip)} classes safely\n`
    : `Need to Attend: ${Math.max(0, classesNeeded)} more classes\n`;
  text    += '────────────────────\n';
  text    += 'Generated via Smart Attendance Calculator';

  navigator.clipboard.writeText(text)
    .then(()  => showToast('✓ Copied to clipboard'))
    .catch(()  => showToast('⚠ Copy manually'));
}

/* ── Toast ────────────────────────────────────────────────── */

/**
 * Show a brief status toast at the bottom-right of the screen.
 * @param {string} msg
 */
function showToast(msg) {
  const toast = document.getElementById('copyToast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}
