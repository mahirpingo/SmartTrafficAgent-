/**
 * simulation.js
 * Smart Traffic Light Agent – Browser Simulation Engine
 *
 * Implements:
 *   - Intersection environment (vehicle queues, arrivals, service)
 *   - Simple Reflex Agent (dynamic green selection)
 *   - Fixed Timer baseline
 *   - Animated dashboard updates
 */

// ── Constants ──────────────────────────────────────────────
const DIRS = ["North", "South", "East", "West"];
const ARRIVAL_RATES = { North: 2.0, South: 1.5, East: 3.0, West: 1.0 };
const SERVICE_RATE = 3;
const MAX_LOG_ENTRIES = 60;
const MAX_QUEUE_DISPLAY = 20; // cap for bar width %

// ── Color map for each direction ───────────────────────────
const DIR_COLORS = {
  North: "#4f9cf9",
  South: "#a78bfa",
  East:  "#f59e0b",
  West:  "#22c55e",
};

// ── State ──────────────────────────────────────────────────
let simRunning = false;
let simInterval = null;
let stepCount = 0;
let currentMode = "agent"; // "agent" | "fixed"
let speed = 400;

// Environment state
let queues = { North: 0, South: 0, East: 0, West: 0 };
let totalWait = { North: 0, South: 0, East: 0, West: 0 };
let totalServed = { North: 0, South: 0, East: 0, West: 0 };
let totalCarsServed = 0;

// Parallel fixed-timer tracking (to compute comparison)
let fixedQueues  = { North: 0, South: 0, East: 0, West: 0 };
let fixedWait    = { North: 0, South: 0, East: 0, West: 0 };
let fixedServed  = { North: 0, South: 0, East: 0, West: 0 };
let fixedDirIdx  = 0;
let fixedStepCount = 0;
const FIXED_GREEN_STEPS = 4;

// Agent state
let agentCurrentGreen = "North";
let agentStepsOnCurrent = 0;
const MIN_GREEN_STEPS = 2;

let logEntries = [];

// ── Utility ────────────────────────────────────────────────
function randPoisson(lambda) {
  // Simple Poisson random var approximation
  let L = Math.exp(-lambda), k = 0, p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
}

function avgWait(wait, served) {
  const tServed = Object.values(served).reduce((a, b) => a + b, 0);
  const tWait   = Object.values(wait).reduce((a, b) => a + b, 0);
  return tServed > 0 ? (tWait / tServed).toFixed(2) : "—";
}

// ── Agent Logic ────────────────────────────────────────────
function agentDecide() {
  agentStepsOnCurrent++;
  if (agentStepsOnCurrent < MIN_GREEN_STEPS) return agentCurrentGreen;
  const busiest = DIRS.reduce((a, b) => queues[a] >= queues[b] ? a : b);
  if (busiest !== agentCurrentGreen) {
    agentCurrentGreen = busiest;
    agentStepsOnCurrent = 0;
  }
  return agentCurrentGreen;
}

// Fixed-timer baseline (runs in parallel for comparison)
function fixedDecide() {
  fixedStepCount++;
  if (fixedStepCount >= FIXED_GREEN_STEPS) {
    fixedDirIdx = (fixedDirIdx + 1) % DIRS.length;
    fixedStepCount = 0;
  }
  return DIRS[fixedDirIdx];
}

// ── Simulation Step ────────────────────────────────────────
function tick() {
  stepCount++;

  // ── Arrivals (same seed-less random for both) ──
  const arrivals = {};
  DIRS.forEach(d => {
    arrivals[d] = randPoisson(ARRIVAL_RATES[d]);
    queues[d] += arrivals[d];
    fixedQueues[d] += arrivals[d]; // fixed gets same arrivals
  });

  // ── Agent decision ─────────────────────────────
  const greenDir = agentDecide();

  // ── Fixed timer decision (parallel) ───────────
  const fixedGreen = fixedDecide();

  // ── Wait accumulation ──────────────────────────
  DIRS.forEach(d => {
    if (d !== greenDir) totalWait[d] += queues[d];
    if (d !== fixedGreen) fixedWait[d] += fixedQueues[d];
  });

  // ── Service ────────────────────────────────────
  const served = Math.min(queues[greenDir], SERVICE_RATE);
  queues[greenDir] -= served;
  totalServed[greenDir] += served;
  totalCarsServed += served;

  const fixedServedN = Math.min(fixedQueues[fixedGreen], SERVICE_RATE);
  fixedQueues[fixedGreen] -= fixedServedN;
  fixedServed[fixedGreen] += fixedServedN;

  // ── Log entry ──────────────────────────────────
  const qSnapshot = DIRS.map(d => `${d[0]}:${queues[d]}`).join(" ");
  addLog(`Step ${stepCount} → 🟢 ${greenDir} | ${qSnapshot}`);

  // ── Update UI ──────────────────────────────────
  updateIntersection(greenDir, arrivals, served);
  updateQueueBars();
  updateMetrics();
  updateStepInfo(greenDir);
}

// ── UI Updates ─────────────────────────────────────────────
function updateIntersection(greenDir, arrivals, served) {
  DIRS.forEach(d => {
    const isGreen = d === greenDir;

    // Traffic lights
    ["red", "yellow", "green"].forEach(c => {
      document.getElementById(`${c}-${d}`)?.classList.remove("active");
    });
    if (isGreen) {
      document.getElementById(`green-${d}`)?.classList.add("active");
    } else {
      document.getElementById(`red-${d}`)?.classList.add("active");
    }

    // Lane label highlight
    const lane = document.getElementById(`lane-${d}`);
    if (lane) lane.classList.toggle("lane-active", isGreen);

    // Car dots
    renderCarDots(d, queues[d]);
  });
}

function renderCarDots(dir, count) {
  const isHorizontal = dir === "East" || dir === "West";
  const containerId = isHorizontal ? `queue-${dir}` : `queue-${dir}`;
  const el = document.getElementById(containerId);
  if (!el) return;

  const displayCount = Math.min(count, 8);
  el.innerHTML = "";
  for (let i = 0; i < displayCount; i++) {
    const dot = document.createElement("div");
    dot.className = "car-dot";
    dot.style.background = DIR_COLORS[dir];
    el.appendChild(dot);
  }
}

function updateQueueBars() {
  const maxQ = Math.max(...DIRS.map(d => queues[d]), 1);
  DIRS.forEach(d => {
    const bar = document.getElementById(`qbar-${d}`);
    const cnt = document.getElementById(`qcount-${d}`);
    if (bar) {
      const pct = Math.min((queues[d] / Math.max(maxQ, MAX_QUEUE_DISPLAY)) * 100, 100);
      bar.style.width = pct + "%";
      bar.style.background = `linear-gradient(90deg, ${DIR_COLORS[d]}, ${DIR_COLORS[d]}99)`;
    }
    if (cnt) cnt.textContent = queues[d];
  });
}

function updateMetrics() {
  const agentAvg = avgWait(totalWait, totalServed);
  const fixedAvg = avgWait(fixedWait, fixedServed);

  document.getElementById("metric-served").textContent = totalCarsServed;
  document.getElementById("metric-wait").textContent = agentAvg;
  document.getElementById("metric-agent-wait").textContent = agentAvg;
  document.getElementById("metric-fixed-wait").textContent = fixedAvg;

  // Improvement bar
  if (agentAvg !== "—" && fixedAvg !== "—") {
    const a = parseFloat(agentAvg), f = parseFloat(fixedAvg);
    if (f > 0) {
      const impPct = ((f - a) / f) * 100;
      const section = document.getElementById("improvement-section");
      const bar     = document.getElementById("imp-bar");
      const label   = document.getElementById("imp-percent");
      if (section) section.style.display = "block";
      if (bar) bar.style.width = Math.max(0, Math.min(impPct, 100)) + "%";
      if (label) {
        label.textContent = impPct.toFixed(1) + "% better";
        label.style.color = impPct >= 0 ? "var(--green)" : "var(--red)";
      }
    }
  }
}

function updateStepInfo(greenDir) {
  const el = document.getElementById("step-counter");
  const gl = document.getElementById("green-lane-display");
  if (el) el.textContent = stepCount;
  if (gl) {
    gl.textContent = greenDir;
    gl.style.color = DIR_COLORS[greenDir];
  }
}

function addLog(msg) {
  logEntries.unshift(msg);
  if (logEntries.length > MAX_LOG_ENTRIES) logEntries.pop();

  const list = document.getElementById("log-list");
  if (!list) return;
  list.innerHTML = "";
  logEntries.forEach((entry, i) => {
    const div = document.createElement("div");
    div.className = "log-entry" + (i === 0 ? " green" : "");
    div.textContent = entry;
    list.appendChild(div);
  });
}

// ── Controls ───────────────────────────────────────────────
function toggleSimulation() {
  simRunning = !simRunning;
  const btn = document.getElementById("btn-start");
  if (simRunning) {
    btn.textContent = "⏸ Pause";
    simInterval = setInterval(tick, speed);
  } else {
    btn.textContent = "▶ Resume";
    clearInterval(simInterval);
  }
}

function resetSimulation() {
  clearInterval(simInterval);
  simRunning = false;
  stepCount = 0;
  totalCarsServed = 0;
  queues      = { North: 0, South: 0, East: 0, West: 0 };
  totalWait   = { North: 0, South: 0, East: 0, West: 0 };
  totalServed = { North: 0, South: 0, East: 0, West: 0 };
  fixedQueues = { North: 0, South: 0, East: 0, West: 0 };
  fixedWait   = { North: 0, South: 0, East: 0, West: 0 };
  fixedServed = { North: 0, South: 0, East: 0, West: 0 };
  fixedDirIdx = 0; fixedStepCount = 0;
  agentCurrentGreen = "North"; agentStepsOnCurrent = 0;
  logEntries = [];

  document.getElementById("btn-start").textContent = "▶ Start";
  document.getElementById("step-counter").textContent = "0";
  document.getElementById("green-lane-display").textContent = "—";
  document.getElementById("metric-served").textContent = "0";
  document.getElementById("metric-wait").textContent = "—";
  document.getElementById("metric-agent-wait").textContent = "—";
  document.getElementById("metric-fixed-wait").textContent = "—";
  document.getElementById("improvement-section").style.display = "none";
  document.getElementById("log-list").innerHTML =
    '<div class="log-entry placeholder">Simulation reset. Click Start to begin.</div>';

  // Reset lights and queues
  DIRS.forEach(d => {
    ["red","yellow","green"].forEach(c =>
      document.getElementById(`${c}-${d}`)?.classList.remove("active"));
    const el = document.getElementById(`queue-${d}`);
    if (el) el.innerHTML = "";
    const bar = document.getElementById(`qbar-${d}`);
    if (bar) bar.style.width = "0%";
    const cnt = document.getElementById(`qcount-${d}`);
    if (cnt) cnt.textContent = "0";
  });
}

function setMode(mode) {
  currentMode = mode;
  document.getElementById("btn-agent").classList.toggle("active", mode === "agent");
  document.getElementById("btn-fixed").classList.toggle("active", mode === "fixed");
  if (simRunning) resetSimulation();
}

function updateSpeed() {
  speed = parseInt(document.getElementById("speed-select").value, 10);
  if (simRunning) {
    clearInterval(simInterval);
    simInterval = setInterval(tick, speed);
  }
}

// ── Init ───────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  // Set all lights to red initially
  DIRS.forEach(d => document.getElementById(`red-${d}`)?.classList.add("active"));
});
