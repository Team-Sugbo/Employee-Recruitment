// hero.js: the animated "AI screen" on the home page. It is decorative (hidden from screen readers);
// the caption under it says what it shows. It does not use the model: its numbers are for the picture only.
// Each dot is an applicant drifting slowly to the right. At the gate line the screen shortlists it (cobalt)
// or rejects it (vermilion). Ringed dots stand for one group of applicants, and the same rule rejects them more often.
// Motion is kept calm on purpose: every change of colour, position or speed eases in over a second or more.

// Chance that the screen rejects a dot, by group (illustration only, not model data)
const REJECT_CHANCE = { filled: 0.2, ringed: 0.62 };
const RINGED_SHARE = 0.3;  // share of dots that belong to the ringed group
const SPEED = 14;          // pixels per second; each dot is up to 30% faster than this
const DENSITY = 2600;      // one dot for every this many square pixels of picture
const LANE_GAP = 18;       // shortlisted dots settle into tidy rows this many pixels apart
const EDGE = 48;           // keep dots this far from the top and bottom, clear of the labels
const FADE_IN = 60;        // new dots fade in over their first this-many pixels
const FADE_OUT = 90;       // shortlisted dots fade out over the last this-many pixels (less on narrow screens)

const fieldCanvas = document.getElementById('field-canvas');
const fieldStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let fieldStage = null;     // the box around the canvas
let fieldContext = null;   // the canvas drawing tool
let field = { width: 0, height: 0, gateX: 0 };
let palette = {};          // colours read from css/style.css, as [red, green, blue]
let dots = [];
let ripples = [];          // soft rings where a dot was just screened
let pointer = null;        // mouse position over the picture, or null
let clock = 0;             // seconds the picture has been running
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

  // Light/dark switch (js/theme.js): pick up the new colours and repaint, keeping the dots where they are
  document.addEventListener('themechange', function () {
    readPalette();
    drawField();
  });
}

// readPalette(): reads the colours from css/style.css, so they follow light or dark mode
function readPalette() {
  const style = getComputedStyle(document.documentElement);
  palette = {
    ink: rgb(style.getPropertyValue('--ink')),
    gain: rgb(style.getPropertyValue('--gain')),
    loss: rgb(style.getPropertyValue('--loss')),
    highlight: rgb(style.getPropertyValue('--highlight'))
  };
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

  readPalette();

  const count = Math.round(field.width * field.height / DENSITY);
  dots = [];
  for (let i = 0; i < count; i++) {
    dots.push(newDot(Math.random() * field.width * 1.15 - field.width * 0.15));
  }
  // Run the picture a minute ahead, so it starts full and settled instead of empty
  for (let i = 0; i < 900; i++) {
    stepField(1 / 15);
  }
  ripples = [];
  drawField();
}

// newDot(x) → one applicant dot entering at horizontal position x
function newDot(x) {
  const homeY = EDGE + Math.random() * (field.height - 2 * EDGE);
  const phase = Math.random() * Math.PI * 2;
  const sway = 1.5 + Math.random() * 2.5;
  return {
    x: x,
    y: swayY(homeY, phase, sway),
    homeY: homeY,                      // the height it sways around while waiting
    speed: SPEED * (1 + Math.random() * 0.3),
    size: 2.4 + Math.random() * 1.4,   // radius in pixels
    ringed: Math.random() < RINGED_SHARE,
    state: 'waiting',                  // 'waiting', 'shortlisted' or 'rejected'
    phase: phase,
    sway: sway,                        // how far it sways up and down while waiting, in pixels
    mix: 0,                            // 0 = ink, 1 = fully blue or red
    drift: 1,                          // share of its speed it keeps; a rejected dot slows to a stop
    fromY: 0,                          // where a rejected dot starts its slow sink...
    toY: 0,                            // ...where it comes to rest (or a shortlisted dot's row)
    since: 0,                          // seconds since it was screened
    sink: 0,                           // how many seconds the sink takes
    fade: 1,                           // 1 = fully visible, 0 = gone
    zoom: 1                            // grows near the mouse
  };
}

// screenDot(dot): the screen decides a dot's fate the moment it reaches the gate line
function screenDot(dot) {
  const rejected = Math.random() < (dot.ringed ? REJECT_CHANCE.ringed : REJECT_CHANCE.filled);
  dot.state = rejected ? 'rejected' : 'shortlisted';
  dot.since = 0;
  if (rejected) {
    dot.fromY = dot.y;
    dot.toY = field.height - 24 - Math.random() * 26;  // a resting place in the band at the bottom
    dot.sink = 3.5 + Math.abs(dot.toY - dot.y) / 90;   // longer drops take longer, so none is fast
  } else {
    dot.toY = Math.round(dot.y / LANE_GAP) * LANE_GAP;
  }
  ripples.push({ y: dot.y, life: 1, rejected: rejected });
}

// stepField(dt): moves every dot forward by dt seconds
function stepField(dt) {
  clock += dt;

  for (const dot of dots) {
    if (dot.state === 'waiting') {
      dot.x += dot.speed * dt;
      dot.y = swayY(dot.homeY, dot.phase, dot.sway);
      if (dot.x >= field.gateX) screenDot(dot);
    } else {
      dot.since += dt;
      dot.mix += (1 - dot.mix) * ease(1.8, dt);  // the colour changes over about a second

      if (dot.state === 'shortlisted') {
        dot.y += (dot.toY - dot.y) * ease(1.2, dt);  // drift into a tidy row
      } else {
        // Rejected: sink smoothly to the bottom band, slow to a stop there, then fade away
        dot.y = dot.fromY + (dot.toY - dot.fromY) * easeInOut(Math.min(1, dot.since / dot.sink));
        dot.drift += (0.12 - dot.drift) * ease(0.7, dt);
        if (dot.since > dot.sink) dot.fade -= 0.12 * dt;  // lingers about 8 seconds, so the pile stays visible
      }
      dot.x += dot.speed * dot.drift * dt;
    }

    // Zoom up to 1.8× near the mouse, back to 1× elsewhere
    let target = 1;
    if (pointer) {
      const distance = Math.hypot(dot.x - pointer.x, dot.y - pointer.y);
      if (distance < 80) target = 1 + 0.8 * (1 - distance / 80);
    }
    dot.zoom += (target - dot.zoom) * ease(6, dt);

    // A dot that has left the picture comes back on the left as a new applicant
    if (dot.fade <= 0 || dot.x > field.width + 10) {
      Object.assign(dot, newDot(-10 - Math.random() * 70));
    }
  }

  for (const ripple of ripples) {
    ripple.life -= 0.6 * dt;
  }
  ripples = ripples.filter(function (ripple) { return ripple.life > 0; });
}

// drawField(): paints the gate line, its scan highlight, the ripples and every dot
function drawField() {
  const ctx = fieldContext;
  ctx.clearRect(0, 0, field.width, field.height);

  // A soft highlighter band that glides up and down the gate line, like a slow scan
  const scanY = field.height * (0.5 + 0.38 * Math.sin(clock * 0.32));
  const band = ctx.createLinearGradient(0, scanY - 60, 0, scanY + 60);
  band.addColorStop(0, tint(palette.highlight, 0));
  band.addColorStop(0.5, tint(palette.highlight, 0.85));
  band.addColorStop(1, tint(palette.highlight, 0));
  ctx.fillStyle = band;
  ctx.fillRect(field.gateX - 5, scanY - 60, 10, 120);

  // The gate line: a thin black line, fading out at the top and bottom
  const line = ctx.createLinearGradient(0, 0, 0, field.height);
  line.addColorStop(0, tint(palette.ink, 0));
  line.addColorStop(0.5, tint(palette.ink, 0.9));
  line.addColorStop(1, tint(palette.ink, 0));
  ctx.fillStyle = line;
  ctx.fillRect(field.gateX - 0.75, 0, 1.5, field.height);

  // A ring that opens and fades where a dot was just shortlisted or rejected
  for (const ripple of ripples) {
    const grown = 1 - ripple.life * ripple.life;  // opens quickly, then settles
    ctx.beginPath();
    ctx.arc(field.gateX, ripple.y, 4 + grown * 14, 0, Math.PI * 2);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = tint(ripple.rejected ? palette.loss : palette.gain, ripple.life * 0.45);
    ctx.stroke();
  }

  // Dots: dark while waiting, easing to blue once shortlisted or red once rejected
  const fadeOut = Math.min(FADE_OUT, (field.width - field.gateX) * 0.4);  // shorter on narrow screens
  for (const dot of dots) {
    const goal = dot.state === 'rejected' ? palette.loss : palette.gain;
    const color = blend(palette.ink, goal, dot.mix);
    let alpha = (0.78 + 0.22 * dot.mix) * Math.max(0, dot.fade);
    alpha *= clamp(dot.x / FADE_IN);                    // fade in on the left
    if (dot.state === 'shortlisted') {
      alpha *= clamp((field.width - dot.x) / fadeOut);   // fade out on the right
    }
    if (alpha <= 0) continue;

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

// swayY(homeY, phase, sway) → a waiting dot's height right now: a slow, gentle sway around homeY
function swayY(homeY, phase, sway) {
  return homeY + Math.sin(clock * 0.6 + phase) * sway;
}

// ease(rate, dt) → the share of the remaining distance to cover this frame, the same at any frame rate
function ease(rate, dt) {
  return 1 - Math.exp(-rate * dt);
}

// easeInOut(t) → t eased so a move starts and ends at rest (t from 0 to 1)
function easeInOut(t) {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

// clamp(value) → value kept between 0 and 1
function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

// rgb('#1e4fa3') → [30, 79, 163]
function rgb(hex) {
  hex = hex.trim();
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

// blend(a, b, t) → the colour t of the way from a to b
function blend(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// tint([30, 79, 163], 0.5) → 'rgba(30, 79, 163, 0.5)': a colour with transparency
function tint(color, alpha) {
  return 'rgba(' + Math.round(color[0]) + ', ' + Math.round(color[1]) + ', ' + Math.round(color[2]) + ', ' + alpha + ')';
}

initField();
