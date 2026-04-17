/* SmartPark Pro — script.js */
const API = 'http://localhost:5000';
let currentBooking = null;
let selectedGate = 'A';
let gridData = {};
let pollInterval = null;
let isOnline = false;

/* ─── Clock ─── */
function updateClock() {
  const now = new Date();
  document.getElementById('clock').textContent =
    now.toLocaleTimeString('en-IN', { hour12: false });
}
setInterval(updateClock, 1000);
updateClock();

/* ─── Connection ─── */
async function checkConnection() {
  try {
    const r = await fetch(`${API}/ping`, { signal: AbortSignal.timeout(2000) });
    if (r.ok) {
      setOnline(true);
      return true;
    }
  } catch {}
  setOnline(false);
  return false;
}

function setOnline(online) {
  isOnline = online;
  const pill = document.getElementById('conn-status');
  if (online) {
    pill.className = 'status-pill online';
    pill.innerHTML = '<span class="dot"></span><span>LIVE</span>';
  } else {
    pill.className = 'status-pill';
    pill.innerHTML = '<span class="dot"></span><span>OFFLINE</span>';
  }
}

/* ─── Gate selection ─── */
document.querySelectorAll('.gate-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.gate-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedGate = btn.dataset.gate;
    updateGateIndicators();
  });
});

function updateGateIndicators() {
  document.getElementById('gate-a-ind').classList.toggle('active', selectedGate === 'A');
  document.getElementById('gate-b-ind').classList.toggle('active', selectedGate === 'B');
}
updateGateIndicators();

/* ─── Nav tabs ─── */
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

/* ─── Grid ─── */
async function updateGrid() {
  try {
    const r = await fetch(`${API}/status`, { signal: AbortSignal.timeout(3000) });
    gridData = await r.json();
    renderGrid(gridData);
    await updateStats();
    setOnline(true);
  } catch (e) {
    setOnline(false);
  }
}

function renderGrid(data) {
  const grid = document.getElementById('parking-grid');
  grid.innerHTML = '';

  Object.entries(data).forEach(([slot, free]) => {
    const num = parseInt(slot.replace('P', ''));
    const id = num + 3; // internal id
    const isSelected = currentBooking && currentBooking.id === id;

    const div = document.createElement('div');
    let cls = free ? 'vacant' : 'occupied';
    if (isSelected) cls = 'selected';
    div.className = `slot ${cls}`;

    div.innerHTML = `
      <span class="slot-icon">${free ? '○' : '●'}</span>
      <span class="slot-num">${slot}</span>
      <span class="slot-status">${free ? 'FREE' : 'FULL'}</span>
    `;
    grid.appendChild(div);
  });
}

/* ─── Stats ─── */
async function updateStats() {
  try {
    const r = await fetch(`${API}/stats`, { signal: AbortSignal.timeout(3000) });
    const s = await r.json();

    document.getElementById('stat-free').textContent = s.free;
    document.getElementById('stat-occ').textContent = s.occupied;
    document.getElementById('stat-pct').textContent = s.pct + '%';

    const bar = document.getElementById('occ-bar');
    bar.style.width = s.pct + '%';
    document.getElementById('occ-pct-label').textContent = s.pct + '%';

    bar.classList.toggle('danger', s.pct > 75);
  } catch {}
}

/* ─── Find slot ─── */
async function findSlot() {
  const btn = document.getElementById('find-btn');
  btn.classList.add('loading');
  btn.querySelector('span:last-child').textContent = 'SEARCHING...';

  try {
    const r = await fetch(`${API}/find?gate=${selectedGate}`, { signal: AbortSignal.timeout(5000) });
    const data = await r.json();

    if (data.error) {
      showToast('All slots are occupied!', 'error');
      logActivity('No slots available.', 'error');
      return;
    }

    currentBooking = data;
    showBookingPanel(data);
    renderGrid(gridData); // Re-render to show selection
    showToast(`Slot ${data.name} found!`, 'success');
    logActivity(`Slot ${data.name} assigned via Gate ${selectedGate}`, 'success');

  } catch (e) {
    showToast('Server unreachable. Is it running?', 'error');
    logActivity('Server connection failed.', 'error');
  } finally {
    btn.classList.remove('loading');
    btn.querySelector('span:last-child').textContent = 'FIND NEAREST SLOT';
  }
}

function showBookingPanel(data) {
  document.getElementById('booking-panel').classList.remove('hidden');
  document.getElementById('assigned-badge').textContent = data.name;
  document.getElementById('b-zone').textContent = data.zone || '—';
  document.getElementById('b-dist').textContent = data.dist + ' units';
  document.getElementById('b-floor').textContent = 'L' + (data.floor || 1);
  document.getElementById('route-path').textContent = data.path || '—';
}

function cancelBooking() {
  currentBooking = null;
  document.getElementById('booking-panel').classList.add('hidden');
  renderGrid(gridData);
  logActivity('Booking cancelled.', 'warn');
}

/* ─── Pay & Park ─── */
async function payAndPark() {
  if (!currentBooking) return;

  try {
    const r = await fetch(`${API}/book?id=${currentBooking.id}`, { signal: AbortSignal.timeout(5000) });
    const data = await r.json();

    if (data.error) {
      showToast(data.error, 'error');
      return;
    }

    // Flash the slot
    flashBookedSlot(currentBooking.name);

    // Show receipt
    document.getElementById('r-ref').textContent = data.ref || 'SP00000';
    document.getElementById('r-slot').textContent = data.slot;
    document.getElementById('r-amount').textContent = '₹ ' + (data.amount || 20) + '.00';
    document.getElementById('r-time').textContent = new Date().toLocaleTimeString('en-IN');
    document.getElementById('receipt-modal').classList.remove('hidden');

    logActivity(`Paid ₹20 • Slot ${data.slot} booked [${data.ref}]`, 'success');
    document.getElementById('booking-panel').classList.add('hidden');
    currentBooking = null;
    await updateGrid();

  } catch (e) {
    showToast('Payment failed. Try again.', 'error');
  }
}

function flashBookedSlot(slotName) {
  const slots = document.querySelectorAll('.slot');
  slots.forEach(s => {
    if (s.querySelector('.slot-num')?.textContent === slotName) {
      s.classList.add('just-booked');
    }
  });
}

function closeReceipt() {
  document.getElementById('receipt-modal').classList.add('hidden');
}

/* ─── Release ─── */
async function release() {
  const val = document.getElementById('exit-num').value.trim();
  const num = parseInt(val);

  if (!val || isNaN(num) || num < 1 || num > 20) {
    showToast('Enter a valid slot number (1–20)', 'error');
    return;
  }

  try {
    const r = await fetch(`${API}/release?num=${num}`, { signal: AbortSignal.timeout(5000) });
    const data = await r.json();

    if (data.error) { showToast(data.error, 'error'); return; }

    showToast(`Slot P${num} released`, 'success');
    logActivity(`Slot P${num} vacated.`, 'warn');
    document.getElementById('exit-num').value = '';
    await updateGrid();

  } catch (e) {
    showToast('Server unreachable.', 'error');
  }
}

/* ─── Activity log ─── */
const MAX_LOG = 8;
function logActivity(msg, type = '') {
  const log = document.getElementById('activity-log');
  const empty = log.querySelector('.log-empty');
  if (empty) empty.remove();

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  const time = new Date().toLocaleTimeString('en-IN', { hour12: false });
  entry.innerHTML = `
    <span class="log-time">${time}</span>
    <span class="log-msg ${type}">${msg}</span>
  `;
  log.insertBefore(entry, log.firstChild);

  // Limit entries
  const entries = log.querySelectorAll('.log-entry');
  if (entries.length > MAX_LOG) entries[entries.length - 1].remove();
}

/* ─── Toast ─── */
let toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = 'toast'; }, 3500);
}

/* ─── Init ─── */
async function init() {
  const online = await checkConnection();
  if (online) {
    await updateGrid();
    logActivity('System online.', 'success');
  } else {
    showToast('Server offline — start Server.java first', 'error');
    logActivity('Server not reachable on :5000', 'error');
  }

  // Poll every 3 seconds
  pollInterval = setInterval(async () => {
    await updateGrid();
    await checkConnection();
  }, 3000);
}

// Close modal on overlay click
document.getElementById('receipt-modal').addEventListener('click', function(e) {
  if (e.target === this) closeReceipt();
});

// Keyboard shortcut: Enter on exit input
document.getElementById('exit-num').addEventListener('keydown', e => {
  if (e.key === 'Enter') release();
});

init();
