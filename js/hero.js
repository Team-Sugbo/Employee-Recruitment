// hero.js: the animated "AI screen" on the home page. It is decorative (hidden from screen readers);
// the caption under it says what it shows. It does not use the model: its numbers are for the picture only.
// Each dot is an applicant moving right. At the gate line the screen shortlists it (cobalt) or rejects it (vermilion).
// Ringed dots stand for one group of applicants, and the same rule rejects them more often.

// Chance that the screen rejects a dot, by group (illustration only, not model data)
const REJECT_CHANCE = { filled: 0.2, ringed: 0.62 };
const RINGED_SHARE = 0.3;  // share of dots that belong to the ringed group
const LANE_GAP = 16;       // shortlisted dots line up in tidy rows this many pixels apart
const EDGE = 44;           // keep dots this far from the top and bottom, clear of the labels

const fieldCanvas = document.getElementById('field-canvas');
const fieldStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let fieldStage = null;     // the box around the canvas
let fieldContext = null;   // the canvas drawing tool
let field = { width: 0, height: 0, gateX: 0 };
let palette = {};          // colours read from css/style.css
let dots = [];
let flashes = [];          // short marks on the gate line where a dot was just screened
let pointer = null;        // mouse position over the picture, or null
let running = false;
let inView = false;
let lastTime = 0;

// initField(): starts the picture once; it only runs while it is on screen and the tab is visible
function initField() {
  if (!fieldCanvas) return;
  fieldStage = fieldCanvas.parentElement;
  fieldContext = fieldCanvas.getContext('2d');

  new ResizeObserver(setupField).observe(fieldStage);  // also runs once straight away
  new IntersectionObserver(function (entries) {
    inView = entries[0].isIntersecting;
    if (inView) startField(); else stopField();
  }).observe(fieldStage);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopField(); else startField();
  });

  // Dots near the mouse grow a little, like a magnifier
  fieldStage.addEventListener('pointermove', function (event) {
    const box = fieldStage.getBoundingClientRect();
    pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
  });
  fieldStage.addEventListener('pointerleave', function () { pointer = null; });
}

// setupField(): sizes the canvas (sharp on high-density screens) and fills it with dots
function setupField() {
  const box = fieldStage.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  field.width = box.width;
  field.height = box.height;
  field.gateX = box.width * parseFloat(getComputedStyle(fieldStage).getPropertyValue('--gate')) / 100;
  fieldCanvas.width = Math.round(box.width * ratio);
  fieldCanvas.height = Math.round(box.height * ratio);
  fieldContext.setTransform(ratio, 0, 0, ratio, 0, 0);

  const style = getComputedStyle(document.documentElement);
  palette = {
    ink: style.getPropertyValue('--ink').trim(),
    gain: style.getPropertyValue('--gain').trim(),
    loss: style.getPropertyValue('--loss').trim()
  };

  const count = Math.round(field.width * field.height / 1500);
  dots = [];
  for (let i = 0; i < count; i++) {
    dots.push(newDot(Math.random() * field.width * 1.6 - field.width * 0.6));
  }
  // Run the picture 15 seconds ahead, so it starts full instead of empty
  for (let i = 0; i < 900; i++) {
    stepField(1 / 60);
  }
  flashes = [];
  drawField();
}

// newDot(x) → one applicant dot entering at horizontal position x
function newDot(x) {
  return {
    x: x,
    y: EDGE + Math.random() * (field.height - 2 * EDGE),
    speed: 24 + Math.random() * 26,   // pixels per second
    size: 2.6 + Math.random() * 1.6,  // radius in pixels
    ringed: Math.random() < RINGED_SHARE,
    state: 'waiting',                 // 'waiting', 'shortlisted' or 'rejected'
    fall: 0,                          // downward speed once rejected
    floor: 0,                         // the height a rejected dot falls to
    fade: 1,                          // 1 = fully visible, 0 = gone
    lane: 0,                          // the row a shortlisted dot moves into
    zoom: 1                           // grows near the mouse
  };
}

// stepField(dt): moves every dot forward by dt seconds
function stepField(dt) {
  for (const dot of dots) {
    if (dot.state === 'rejected') {
      if (dot.y < dot.floor) {
        dot.fall += 260 * dt;  // gravity: a rejected dot drops to the pile at the bottom...
        dot.y = Math.min(dot.floor, dot.y + dot.fall * dt);
        dot.x += dot.speed * 1.2 * dt;
      } else {
        dot.fade -= 0.2 * dt;  // ...and slowly fades out there
      }
    } else {
      dot.x += dot.speed * dt;
    }

    if (dot.state === 'shortlisted') {
      dot.y += (dot.lane - dot.y) * Math.min(1, 3 * dt);  // ease into a tidy row
      if (dot.x > field.width - 40) dot.fade -= 1.5 * dt;
    }

    // The screen: each dot's fate is decided the moment it reaches the gate line
    if (dot.state === 'waiting' && dot.x >= field.gateX) {
      const rejected = Math.random() < (dot.ringed ? REJECT_CHANCE.ringed : REJECT_CHANCE.filled);
      dot.state = rejected ? 'rejected' : 'shortlisted';
      dot.fall = rejected ? -40 : 0;  // a small hop before it drops
      dot.floor = field.height - 22 - Math.random() * 22;  // where it lands in the rejected pile
      dot.lane = Math.round(dot.y / LANE_GAP) * LANE_GAP;
      flashes.push({ y: dot.y, life: 1, rejected: rejected });
    }

    // Zoom up to 1.9× near the mouse, back to 1× elsewhere
    let target = 1;
    if (pointer) {
      const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
      if (distance < 80) target = 1 + 0.9 * (1 - distance / 80);
    }
    dot.zoom += (target - dot.zoom) * Math.min(1, 10 * dt);

    // A dot that has left the picture comes back on the left as a new applicant
    if (dot.fade <= 0 || dot.x > field.width + 10 || dot.y > field.height + 10) {
      Object.assign(dot, newDot(-10 - Math.random() * 80));
    }
  }

  for (const flash of flashes) {
    flash.life -= 2.2 * dt;
  }
  flashes = flashes.filter(function (flash) { return flash.life > 0; });
}

// drawField(): paints the gate line, the flashes and every dot
function drawField() {
  const ctx = fieldContext;
  ctx.clearRect(0, 0, field.width, field.height);

  // The gate line: a thin black line, fading out at the top and bottom
  const line = ctx.createLinearGradient(0, 0, 0, field.height);
  line.addColorStop(0, tint(palette.ink, 0));
  line.addColorStop(0.5, tint(palette.ink, 1));
  line.addColorStop(1, tint(palette.ink, 0));
  ctx.fillStyle = line;
  ctx.fillRect(field.gateX - 0.75, 0, 1.5, field.height);

  // A short blue or red mark where a dot was just shortlisted or rejected
  for (const flash of flashes) {
    ctx.fillStyle = tint(flash.rejected ? palette.loss : palette.gain, flash.life * 0.9);
    ctx.fillRect(field.gateX - 14, flash.y - 1, 28, 2);
  }

  // Dots: dark while waiting, blue once shortlisted, red once rejected
  for (const dot of dots) {
    let color = palette.ink;
    if (dot.state === 'shortlisted') color = palette.gain;
    if (dot.state === 'rejected') color = palette.loss;
    const alpha = Math.max(0, dot.fade) * (dot.state === 'waiting' ? 0.8 : 1);

    ctx.beginPath();
    if (dot.ringed) {
      ctx.arc(dot.x, dot.y, (dot.size + 0.8) * dot.zoom, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = tint(color, alpha);
      ctx.stroke();
    } else {
      ctx.arc(dot.x, dot.y, dot.size * dot.zoom, 0, Math.PI * 2);
      ctx.fillStyle = tint(color, alpha);
      ctx.fill();
    }
  }
}

// frame(time): one animation frame; keeps going while running is true
function frame(time) {
  if (!running) return;
  const dt = Math.min(0.05, (time - lastTime) / 1000);  // seconds since the last frame, capped after a pause
  lastTime = time;
  stepField(dt);
  drawField();
  requestAnimationFrame(frame);
}

// startField() / stopField(): animate only when the picture can be seen (with reduced motion it stays still)
function startField() {
  if (running || fieldStill || !inView || document.hidden) return;
  running = true;
  lastTime = performance.now();
  requestAnimationFrame(frame);
}

function stopField() {
  running = false;
}

// tint('#1e4fa3', 0.5) → 'rgba(30, 79, 163, 0.5)': a CSS colour with transparency
function tint(hex, alpha) {
  const red = parseInt(hex.slice(1, 3), 16);
  const green = parseInt(hex.slice(3, 5), 16);
  const blue = parseInt(hex.slice(5, 7), 16);
  return 'rgba(' + red + ', ' + green + ', ' + blue + ', ' + alpha + ')';
}

initField();
