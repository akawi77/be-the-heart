// Be the heart: an explorable about how CPR keeps blood reaching the brain.
// Plain JavaScript, no libraries. The numbers are a simplified teaching
// model, not a physiology simulation.
{

const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const now = () => performance.now() / 1000;          // time in seconds
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- The model ----------
// P is the pressure built up, from 0 (nothing) to 1 (the best CPR can do).
// Each push moves P part of the way toward how good that push was, so it
// takes many pushes in a row to build up. When pushing stops, P drains
// away within a few seconds.
const BUILD = 0.15;          // share of the gap closed by each push
const DRAIN_AFTER = 1.0;     // seconds without a push before it drains
const DRAIN_TIME = 1.0;      // seconds for it to fall to about a third
const BEST_FLOW = 30;        // good CPR: about 20 to 30% of normal flow

let P = 0;
let pressed = false;
let lastPush = -Infinity;
let gaps = [];               // seconds between recent pushes
let rate = 0;                // pushes per minute
let pushes = 0;

// How good a push is, from the pace it was done at.
// 100 to 120 a minute is the target. Too slow moves less blood. Too fast
// doesn't give the heart time to refill.
function quality(perMin) {
  if (perMin < 40) return 0.25;
  if (perMin < 100) return 0.25 + 0.75 * (perMin - 40) / 60;
  if (perMin <= 120) return 1;
  if (perMin <= 160) return 1 - 0.4 * (perMin - 120) / 40;
  return 0.6;
}

function pushDown() {
  if (pressed) return;
  pressed = true;
  pushes++;
  const t = now();
  const gap = t - lastPush;
  let q = 0.6;                       // first push after a break
  if (gap < 3) {
    gaps.push(gap);
    if (gaps.length > 4) gaps.shift();
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    rate = Math.round(60 / avg);
    q = quality(rate);
  }
  P += (q - P) * BUILD;
  lastPush = t;
  $("press").classList.add("pressed");
}

function letGo() {
  if (!pressed) return;
  pressed = false;
  $("press").classList.remove("pressed");
}

function drain(dt, t) {
  const since = t - lastPush;
  if (since > DRAIN_AFTER) P -= P * (1 - Math.exp(-dt / DRAIN_TIME));
  if (since > 2.5) { rate = 0; gaps = []; }
}


// ---------- Pressing the chest ----------
const btn = $("press");
btn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  btn.setPointerCapture(e.pointerId);
  stopAuto();
  pushDown();
});
for (const ev of ["pointerup", "pointercancel"]) btn.addEventListener(ev, letGo);
btn.addEventListener("keydown", (e) => {
  if (e.key !== " " && e.key !== "Enter") return;
  e.preventDefault();
  if (e.repeat) return;              // holding the key isn't a new push
  stopAuto();
  pushDown();
});
btn.addEventListener("keyup", (e) => {
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); letGo(); }
});
btn.addEventListener("click", (e) => e.preventDefault());


// ---------- "Do it for me" and the 10 second stop ----------
const AUTO_EVERY = 60 / 110;          // 110 pushes a minute
let auto = false;
let nextAutoPush = 0;
let pausedUntil = 0;

function startAuto() {
  auto = true;
  nextAutoPush = now();
  $("auto").setAttribute("aria-pressed", "true");
  $("auto").textContent = "Stop helping";
  $("pause").disabled = false;
}
function stopAuto() {
  if (!auto) return;
  auto = false;
  pausedUntil = 0;
  letGo();
  $("auto").setAttribute("aria-pressed", "false");
  $("auto").textContent = "Do it for me";
  $("pause").disabled = true;
  $("pause").textContent = "Stop for 10 seconds";
}
$("auto").addEventListener("click", () => (auto ? stopAuto() : startAuto()));
$("pause").addEventListener("click", () => {
  if (!auto) return;
  pausedUntil = now() + 10;
  letGo();
});

function runAuto(t) {
  if (!auto) return;
  if (t < pausedUntil) {
    $("pause").textContent = `Starting again in ${Math.ceil(pausedUntil - t)} s`;
    nextAutoPush = pausedUntil;
    return;
  }
  $("pause").textContent = "Stop for 10 seconds";
  if (t >= nextAutoPush) {
    pushDown();
    nextAutoPush += AUTO_EVERY;
    if (nextAutoPush < t) nextAutoPush = t + AUTO_EVERY;   // after a hidden tab
  }
  if (pressed && t - lastPush > AUTO_EVERY * 0.45) letGo();
}


// ---------- Readouts ----------
const svg = $("body");
const flow = $("flow");
let dashOffset = 0;

// Brain colour: greyish lilac when starved, pink when blood arrives.
function brainColour(p) {
  const a = [185, 179, 201], b = [240, 128, 128];
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * p));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

function coachText(t) {
  if (pushes === 0) return "Start pressing.";
  if (auto && t < pausedUntil) return "Paused. Watch the pressure drain away.";
  if (t - lastPush > 1.5) return P > 0.05 ? "Paused. The pressure is draining away." : "Start pressing.";
  if (!rate) return "Keep going.";
  if (rate < 100) return "Faster. At least 100 a minute.";
  if (rate > 120) return "A little slower, so the heart can refill.";
  if (P < 0.6) return "Good pace. Keep going, it's building.";
  return "That's it. Blood is reaching the brain.";
}

let lastCoach = "";
function updateReadouts(t) {
  $("rate").textContent = rate;
  $("pace-dot").style.left = `${clamp(rate / 200, 0, 1) * 100}%`;
  $("tank-fill").style.width = `${(P * 100).toFixed(1)}%`;
  $("press-pct").textContent = Math.round(P * 100);
  $("brain-pct").textContent = Math.round(P * BEST_FLOW);
  svg.style.setProperty("--brain", brainColour(P));
  const c = coachText(t);
  if (c !== lastCoach) { $("coach").textContent = c; lastCoach = c; }
}


// ---------- The pressure trace ----------
// Like a hospital monitor: a pen sweeps left to right and draws only the
// newest bit each frame. Old line is never redrawn, so it can't shimmer.
const cv = $("trace");
const g = cv.getContext("2d");
const SWEEP = 6;             // seconds to cross the strip
let cw = 0, ch = 0, dpr = 1;
let pen = null;              // last point drawn
let traceV = 0;              // what the line shows, eased so it looks smooth

function sizeTrace() {
  dpr = window.devicePixelRatio || 1;
  cw = cv.clientWidth; ch = cv.clientHeight;
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, cw, ch);
  pen = null;
}

function drawTrace(t, dt) {
  if (!cw) return;
  // Pressing pushes the line up as far as the built-up pressure allows.
  const target = pressed ? 0.15 + 0.85 * P : 0.06 * P;
  traceV += (target - traceV) * Math.min(1, dt * 22);

  const x = ((t % SWEEP) / SWEEP) * cw;
  const y = ch - 10 - traceV * (ch - 20);
  if (pen && x < pen.x) pen = null;             // wrapped to the left edge

  // Clear a gap just ahead of the pen, snapped to whole device pixels.
  const gx = Math.floor(x * dpr) / dpr;
  g.clearRect(gx + 2, 0, 18, ch);

  if (pen) {
    g.strokeStyle = "#d42a1f";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(pen.x, pen.y);
    g.lineTo(x, y);
    g.stroke();
  }
  pen = { x, y };
}


// ---------- Animation loop ----------
let last = 0, running = false;
function frame(ms) {
  if (!running) return;
  const t = ms / 1000;
  const dt = last ? Math.min(t - last, 1 / 20) : 1 / 60;
  last = t;

  runAuto(t);
  drain(dt, t);
  updateReadouts(t);
  drawTrace(t, dt);

  // Blood dots slide along the artery at a speed set by the pressure.
  if (!reduceMotion) {
    dashOffset -= P * 60 * dt;
    flow.style.strokeDashoffset = dashOffset.toFixed(2);
  }
  requestAnimationFrame(frame);
}

const watcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!e.isIntersecting) running = false;
  }
});
watcher.observe(document.querySelector(".rig"));
const traceSizer = new ResizeObserver(sizeTrace);
traceSizer.observe(cv);


// ---------- The clock: when CPR starts ----------
function updateClock() {
  const m = Number($("mins").value);
  $("mins-out").textContent = m === 1 ? "1 minute" : `${m} minutes`;
  $("t-mark").style.left = `${(m / 12) * 100}%`;
  if (m <= 2) {
    $("gain").textContent = "81%";
    $("gain-text").textContent = "better chance of surviving to leave hospital than with no CPR.";
  } else if (m <= 10) {
    $("gain").textContent = "19%";
    $("gain-text").textContent = "better chance of surviving than with no CPR, for CPR started within 10 minutes.";
  } else {
    $("gain").textContent = "None";
    $("gain-text").textContent = "In this registry, CPR started after 10 minutes gave no survival advantage over no CPR.";
  }
  $("brain-text").textContent = m < 5
    ? `By then the brain has gone ${m === 1 ? "1 minute" : m + " minutes"} without blood flow.`
    : "Past about 5 minutes without blood flow, brain damage becomes likely.";
}
$("mins").addEventListener("input", updateClock);
updateClock();

}
