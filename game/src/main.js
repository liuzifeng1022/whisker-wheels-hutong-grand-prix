// Whisker Wheels — Hutong Grand Prix.
// A complete original kart racer: sliding flip-card driver/track selection,
// an 8-kart grid, 3 laps, pick-up items, live standings and a finish line
// you can cross first. Keyboard + mouse, fully offline, no libraries.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const view = { w: 1280, h: 800, cx: 1400, cy: 1000, zoom: .6 };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  view.w = window.innerWidth; view.h = window.innerHeight;
  canvas.width = Math.round(view.w * dpr);
  canvas.height = Math.round(view.h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

/* ================= sliding flip-card strips ================= */
// A horizontal rail of long cards. Drag, wheel or arrow keys slide it with
// inertia; cards flip in 3D and shrink as they leave the centre, and the
// rail springs the nearest card into the middle when you let go.
class FlipStrip {
  constructor(viewport, items, buildCard, onChoose) {
    this.viewport = viewport;
    this.trackEl = viewport.querySelector('.strip-track');
    this.items = items;
    this.onChoose = onChoose;
    this.pos = 0;            // fractional card index at the centre
    this.target = 0;
    this.velocity = 0;
    this.dragging = false;
    this.spacing = 478;
    this.cards = items.map((item, i) => {
      const el = buildCard(item, i);
      el.classList.add('flip-card');
      el.addEventListener('click', () => {
        if (Math.abs(this.dragDistance) < 6) this.goTo(i);
      });
      this.trackEl.appendChild(el);
      return el;
    });
    this.dragDistance = 0;
    let startX = 0, startPos = 0, lastX = 0, lastT = 0;
    viewport.addEventListener('pointerdown', e => {
      this.dragging = true; this.dragDistance = 0;
      startX = lastX = e.clientX; startPos = this.pos; lastT = performance.now();
      this.velocity = 0;
      viewport.classList.add('dragging');
      viewport.setPointerCapture(e.pointerId);
      Sound.ensure();
    });
    viewport.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      const dx = e.clientX - startX;
      this.dragDistance = dx;
      const now = performance.now();
      const dt = Math.max(1, now - lastT) / 1000;
      this.velocity = -((e.clientX - lastX) / this.spacing) / dt;
      lastX = e.clientX; lastT = now;
      this.pos = this.rubber(startPos - dx / this.spacing);
      this.target = this.pos;
    });
    const release = () => {
      if (!this.dragging) return;
      this.dragging = false;
      viewport.classList.remove('dragging');
      // Flick: carry the momentum, then snap to the nearest card.
      const projected = this.pos + clamp(this.velocity, -3.2, 3.2) * .22;
      this.goTo(Math.round(projected));
      if (Math.abs(this.dragDistance) > 24) Sound.slide();
    };
    viewport.addEventListener('pointerup', release);
    viewport.addEventListener('pointercancel', release);
    viewport.addEventListener('wheel', e => {
      e.preventDefault();
      Sound.ensure();
      const delta = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY);
      this.wheelAcc = (this.wheelAcc || 0) + delta;
      if (Math.abs(this.wheelAcc) > 42) {
        this.goTo(Math.round(this.target) + Math.sign(this.wheelAcc));
        this.wheelAcc = 0;
      }
    }, { passive: false });
    this.render();
  }
  rubber(p) {
    const max = this.items.length - 1;
    if (p < 0) return p * .32;
    if (p > max) return max + (p - max) * .32;
    return p;
  }
  goTo(i) {
    this.target = clamp(i, 0, this.items.length - 1);
    if (this.target !== this.chosen) { this.chosen = this.target; this.onChoose(this.target); }
  }
  get chosenIndex() { return clamp(Math.round(this.target), 0, this.items.length - 1); }
  update(dt) {
    if (!this.dragging) {
      // Spring toward the snapped card with a soft overshoot-free ease.
      const diff = this.target - this.pos;
      this.pos += diff * (1 - Math.exp(-9 * dt));
      if (Math.abs(diff) < .0008) this.pos = this.target;
    }
    this.render();
  }
  render() {
    const chosen = this.chosenIndex;
    this.cards.forEach((el, i) => {
      const off = i - this.pos;
      const abs = Math.abs(off);
      const x = off * this.spacing;
      const rotY = clamp(-off * 26, -54, 54);
      const scale = 1 - Math.min(abs * .085, .30);
      const y = Math.min(abs * 10, 34);
      el.style.transform =
        `translateX(${x.toFixed(1)}px) translateY(${y.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      el.style.zIndex = String(100 - Math.round(abs * 10));
      el.style.opacity = abs > 2.6 ? '0' : String(1 - Math.max(0, abs - 1.7) * .55);
      el.style.pointerEvents = abs > 2.6 ? 'none' : 'auto';
      el.classList.toggle('chosen', i === chosen && abs < .55);
    });
  }
}

function statRow(label, value) {
  return `<div class="stat-row"><span class="stat-label">${label}</span>` +
    `<span class="stat-bar"><span class="stat-fill" style="display:block;width:${Math.round(value * 100)}%"></span></span></div>`;
}
function driverCard(driver) {
  const el = document.createElement('div');
  el.style.background = `linear-gradient(115deg, ${driver.kart} 0%, #232a4d 78%)`;
  el.innerHTML =
    `<div class="card-inner"><div class="card-art"><canvas width="392" height="372"></canvas></div>` +
    `<div class="card-body"><div class="card-name">${driver.name} <span style="font-size:.62em;color:#ffd9a0">${driver.zh}</span></div>` +
    `<div class="card-tag">${driver.tag}</div>` +
    statRow('SPEED', driver.speed) + statRow('ACCEL', driver.accel) + statRow('GRIP', driver.grip) +
    `</div></div>`;
  drawDriverPortrait(el.querySelector('canvas').getContext('2d'), 392, 372, driver);
  return el;
}
function trackCard(def) {
  const el = document.createElement('div');
  const pal = def.palette;
  el.style.background = `linear-gradient(115deg, ${pal.ground} 0%, #1d2447 82%)`;
  const probe = new Track(def);
  const km = (probe.length / 1000).toFixed(1);
  el.innerHTML =
    `<div class="card-inner"><div class="card-art"><canvas width="392" height="372"></canvas></div>` +
    `<div class="card-body"><div class="card-name" style="font-size:20px;white-space:nowrap">${def.name}</div>` +
    `<div class="card-tag">${def.zh} · ${def.tag}</div>` +
    statRow('LENGTH', clamp(probe.length / 8200, .2, 1)) +
    statRow('CORNERS', clamp(def.points.length / 16, .2, 1)) +
    `<div class="stat-row"><span class="stat-label">LEVEL</span><span style="font-size:13px;color:#ffd9a0;white-space:nowrap">${def.difficulty} · ${km} km</span></div>` +
    `</div></div>`;
  // Mini circuit map on the card art
  const c = el.querySelector('canvas').getContext('2d');
  const grad = c.createLinearGradient(0, 0, 0, 372);
  grad.addColorStop(0, pal.sky); grad.addColorStop(1, pal.ground);
  c.fillStyle = grad; c.fillRect(0, 0, 392, 372);
  const xs = probe.samples.map(s => s.x), ys = probe.samples.map(s => s.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min(330 / (maxX - minX), 300 / (maxY - minY));
  const ox = 196 - ((minX + maxX) / 2) * scale, oy = 186 - ((minY + maxY) / 2) * scale;
  const path = () => {
    c.beginPath();
    probe.samples.forEach((s, i) => {
      const x = s.x * scale + ox, y = s.y * scale + oy;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    });
    c.closePath();
  };
  c.lineJoin = 'round';
  path(); c.strokeStyle = pal.kerbA; c.lineWidth = 17; c.stroke();
  path(); c.strokeStyle = pal.asphalt; c.lineWidth = 12; c.stroke();
  path(); c.strokeStyle = 'rgba(255,250,235,.75)'; c.lineWidth = 2;
  c.setLineDash([7, 8]); c.stroke(); c.setLineDash([]);
  const start = probe.pointAt(0, 0);
  c.fillStyle = '#ffd166';
  c.beginPath(); c.arc(start.x * scale + ox, start.y * scale + oy, 8, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
  return el;
}

/* ================= game state ================= */
const game = {
  phase: 'select',          // select | countdown | race | finished
  paused: false,
  driverIndex: 0,
  trackIndex: 0,
  track: null,
  world: null,
  karts: [],
  boxes: [],
  traps: [],
  particles: [],
  skids: [],
  raceTime: 0,
  countdown: 0,
  countdownStep: -1,
  time: 0,
  toastUntil: 0,
  wrongWayAt: 0,
  shake: 0,
};
const keys = {};
let driverStrip, trackStrip;

function buildWorldForSelection() {
  const def = TRACKS[game.trackIndex];
  if (game.track && game.track.def === def && game.world) return;
  game.track = new Track(def);
  game.world = new World(game.track);
  placeItemBoxes();
  game.karts = [];
  game.traps = []; game.particles = []; game.skids = [];
}
function placeItemBoxes() {
  game.boxes = [];
  const track = game.track;
  const rows = [0.08, 0.28, 0.48, 0.68, 0.86];
  rows.forEach((f, r) => {
    for (const lane of [-52, 0, 52]) {
      const p = track.pointAt(f * track.length + (r % 2) * 60, lane);
      game.boxes.push({ x: p.x, y: p.y, s: f * track.length, active: true, respawn: 0, phase: r * 1.3 + lane * .02 });
    }
  });
}

function makeKart(driver, isPlayer, gridSlot) {
  const track = game.track;
  const row = Math.floor(gridSlot / 2), side = gridSlot % 2 ? 1 : -1;
  const s = -88 - row * 86;
  const p = track.pointAt(s, side * 46);
  return {
    driver, isPlayer, number: gridSlot + 1,
    x: p.x, y: p.y, heading: p.angle, vx: 0, vy: 0,
    steerVis: 0, wheelSpin: 0,
    sampleIndex: p.index, s: track.wrapS(s), lateral: side * 46,
    crossings: 0, total: s, lapStart: 0, bestLap: null, lastLap: null,
    item: null, rolling: 0, rollIcon: null,
    boostTime: 0, shieldTime: 0, invulnTime: 0, spinTime: 0, spinAngle: 0,
    driftCharge: 0, drifting: false,
    aiLane: side * 40, aiLaneTimer: 2 + Math.random() * 3,
    aiSkill: .90 + Math.random() * .13,
    aiItemTimer: 0, finished: false, finishTime: null,
    rank: gridSlot + 1, bumpCooldown: 0, offTrack: false,
  };
}

function startRace() {
  buildWorldForSelection();
  const playerDriver = DRIVERS[game.driverIndex];
  const rivals = ALL_DRIVERS.filter(d => d !== playerDriver);
  // Shuffle rivals; player starts 5th so there is a pack to chase.
  for (let i = rivals.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rivals[i], rivals[j]] = [rivals[j], rivals[i]];
  }
  game.karts = [];
  let rivalIdx = 0;
  for (let slot = 0; slot < RACE.racers; slot++) {
    if (slot === 4) game.karts.push(makeKart(playerDriver, true, slot));
    else game.karts.push(makeKart(rivals[rivalIdx++], false, slot));
  }
  game.traps = []; game.particles = []; game.skids = [];
  placeItemBoxes();
  game.raceTime = 0;
  game.phase = 'countdown';
  game.countdown = 3.6;
  game.countdownStep = -1;
  game.paused = false;
  $('select-screen').classList.add('hidden');
  $('results').classList.add('hidden');
  $('hud').classList.remove('hidden');
  $('best-lap').textContent = '';
  updateItemSlot(true);
  Sound.ensure(); Sound.startEngine();
  const grid = game.track.pointAt(-230, 0);
  view.cx = grid.x; view.cy = grid.y; view.zoom = .58;
}
function player() { return game.karts.find(k => k.isPlayer); }

function backToSelect() {
  game.phase = 'select';
  game.paused = false;
  $('hud').classList.add('hidden');
  $('results').classList.add('hidden');
  $('pause-overlay').classList.add('hidden');
  $('select-screen').classList.remove('hidden');
  buildWorldForSelection();
  Sound.stopEngine();
}

/* ================= input ================= */
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys[k] = true;
  Sound.ensure();
  if (game.phase === 'select') {
    if (k === 'arrowleft' || k === 'a') driverStrip.goTo(driverStrip.chosenIndex - 1);
    if (k === 'arrowright' || k === 'd') driverStrip.goTo(driverStrip.chosenIndex + 1);
    if (k === 'arrowup' || k === 'w') trackStrip.goTo(trackStrip.chosenIndex - 1);
    if (k === 'arrowdown' || k === 's') trackStrip.goTo(trackStrip.chosenIndex + 1);
    if (k === 'enter' || k === ' ') startRace();
    return;
  }
  if (k === ' ') useItem(player());
  if (k === 'r') resetKartToTrack(player());
  if (k === 'p' && (game.phase === 'race' || game.phase === 'countdown')) {
    game.paused = !game.paused;
    $('pause-overlay').classList.toggle('hidden', !game.paused);
  }
  if (k === 'm') showToast(Sound.toggleMute() ? 'Muted 静音' : 'Sound on 声音开');
  if (k === 'escape') backToSelect();
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
$('start-btn').addEventListener('click', () => { Sound.ensure(); Sound.click(); startRace(); });
$('again-btn').addEventListener('click', () => { Sound.click(); startRace(); });
$('change-btn').addEventListener('click', () => { Sound.click(); backToSelect(); });

function inputAxis() {
  const up = keys['w'] || keys['arrowup'];
  const down = keys['s'] || keys['arrowdown'];
  const left = keys['a'] || keys['arrowleft'];
  const right = keys['d'] || keys['arrowright'];
  return {
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    drift: !!(keys['shift']),
  };
}

/* ================= items ================= */
function drawWeightedItem(rank) {
  const table = rank <= 2
    ? [['bubble', .42], ['yarn', .34], ['chili', .18], ['catnip', .06]]
    : rank <= 5
      ? [['chili', .34], ['bubble', .26], ['yarn', .24], ['catnip', .16]]
      : [['chili', .40], ['catnip', .30], ['bubble', .16], ['yarn', .14]];
  let roll = Math.random();
  for (const [key, weight] of table) { if ((roll -= weight) <= 0) return key; }
  return 'chili';
}
function giveItem(kart) {
  if (kart.isPlayer) {
    kart.rolling = .78;
    Sound.pickup();
  } else {
    kart.item = drawWeightedItem(kart.rank);
    kart.aiItemTimer = 1.2 + Math.random() * 3.4;
  }
}
function useItem(kart) {
  if (!kart || !kart.item || game.phase !== 'race' || kart.spinTime > 0) return;
  const key = kart.item;
  kart.item = null;
  if (key === 'chili') {
    kart.boostTime = Math.max(kart.boostTime, 2.1);
    if (kart.isPlayer) { Sound.boost(); showToast('Turbo Chili! 辣椒涡轮'); }
  } else if (key === 'catnip') {
    kart.boostTime = Math.max(kart.boostTime, 1.7);
    kart.invulnTime = Math.max(kart.invulnTime, 2.6);
    if (kart.isPlayer) { Sound.boost(); showToast('Moon Catnip! 月光猫薄荷'); }
  } else if (key === 'bubble') {
    kart.shieldTime = Math.max(kart.shieldTime, 9);
    if (kart.isPlayer) { Sound.shield(); showToast('Bubble Shield 泡泡护盾'); }
  } else if (key === 'yarn') {
    const backX = kart.x - Math.cos(kart.heading) * 58;
    const backY = kart.y - Math.sin(kart.heading) * 58;
    game.traps.push({ x: backX, y: backY, owner: kart, armTime: 1.1, life: 26 });
    if (kart.isPlayer) { Sound.drop(); showToast('Yarn Snare dropped 毛线陷阱'); }
  }
  if (kart.isPlayer) updateItemSlot(true);
}
function updateItemSlot(force) {
  const kart = player();
  const slot = $('item-slot'), icon = $('item-icon').getContext('2d');
  icon.clearRect(0, 0, 72, 72);
  if (!kart) return;
  slot.classList.toggle('rolling', kart.rolling > 0);
  slot.classList.toggle('empty', !kart.item && kart.rolling <= 0);
  if (kart.rolling > 0) {
    drawItemIcon(icon, kart.rollIcon || 'chili', 72);
    $('item-name').textContent = '···';
  } else if (kart.item) {
    drawItemIcon(icon, kart.item, 72);
    $('item-name').textContent = ITEMS[kart.item].name;
  } else {
    icon.globalAlpha = .28;
    drawItemIcon(icon, 'bubble', 72);
    icon.globalAlpha = 1;
    $('item-name').textContent = 'No item 没道具';
  }
}

/* ================= kart physics ================= */
function maxSpeedOf(kart) {
  let max = 492 + kart.driver.speed * 92;
  if (kart.boostTime > 0) max += 188;
  if (kart.offTrack) max = Math.min(max, 252);
  if (kart.spinTime > 0) max = 90;
  return max;
}
function stepKart(kart, control, dt) {
  const fx = Math.cos(kart.heading), fy = Math.sin(kart.heading);
  let vf = kart.vx * fx + kart.vy * fy;
  let vl = -kart.vx * fy + kart.vy * fx;
  kart.steerVis = lerp(kart.steerVis, control.steer, 1 - Math.exp(-10 * dt));

  const wantDrift = control.drift && Math.abs(control.steer) > .25 && vf > 270 && kart.spinTime <= 0;
  if (wantDrift) {
    kart.drifting = true;
    kart.driftCharge += dt;
    if (kart.driftCharge > .35 && Math.random() < .75) {
      spawnParticles(kart.x - fx * 26, kart.y - fy * 26, 2,
        kart.driftCharge > .9 ? '#ffd166' : '#9fd8ff', 90, .4, 3.4);
    }
  } else {
    if (kart.drifting && kart.driftCharge > .55 && kart.spinTime <= 0) {
      kart.boostTime = Math.max(kart.boostTime, .55 + Math.min(kart.driftCharge, 1.4) * .55);
      if (kart.isPlayer) { Sound.boost(); showToast('Drift boost! 漂移加速'); }
    }
    kart.drifting = false;
    kart.driftCharge = 0;
  }

  if (kart.spinTime > 0) {
    kart.spinTime -= dt;
    kart.spinAngle += dt * 11;
    vf *= Math.exp(-2.6 * dt);
  } else {
    const steerRate = (2.28 + kart.driver.grip * .5) * (kart.drifting ? 1.5 : 1);
    const speedFactor = clamp(vf / 210, -1, 1);
    kart.heading += control.steer * steerRate * speedFactor * dt;
    const max = maxSpeedOf(kart);
    if (control.throttle) {
      const accel = (400 + kart.driver.accel * 190) * (kart.boostTime > 0 ? 1.5 : 1);
      if (vf < max) vf = Math.min(max, vf + accel * dt * (1 - Math.max(0, vf) / (max * 1.35)));
    }
    if (control.brake) {
      if (vf > 46) vf -= 640 * dt;
      else vf = Math.max(-178, vf - 300 * dt);
    }
    if (kart.boostTime > 0 && vf < max) vf = Math.min(max, vf + 520 * dt);
  }
  // Drag and lateral grip (drift keeps the slide, grip kills it)
  vf *= Math.exp(-(kart.offTrack ? .85 : .30) * dt);
  if (!control.throttle && kart.boostTime <= 0) vf *= Math.exp(-.55 * dt);
  const gripRate = kart.drifting ? 2.1 : 6.4 + kart.driver.grip * 4.6;
  vl *= Math.exp(-gripRate * dt);

  const nfx = Math.cos(kart.heading), nfy = Math.sin(kart.heading);
  kart.vx = nfx * vf - nfy * vl;
  kart.vy = nfy * vf + nfx * vl;
  kart.x += kart.vx * dt;
  kart.y += kart.vy * dt;
  kart.wheelSpin += vf * dt * .045;
  kart.speed = vf;

  // Skid marks while drifting or sliding hard
  if ((kart.drifting || Math.abs(vl) > 150) && Math.abs(vf) > 200) {
    for (const side of [-17, 17]) {
      const wx = kart.x - nfx * 20 - nfy * side;
      const wy = kart.y - nfy * 20 + nfx * side;
      game.skids.push({ x1: wx, y1: wy, x2: wx - kart.vx * dt, y2: wy - kart.vy * dt, life: 1 });
    }
    if (game.skids.length > 900) game.skids.splice(0, game.skids.length - 900);
  }
  if (kart.offTrack && Math.abs(vf) > 190 && Math.random() < .6) {
    spawnParticles(kart.x - nfx * 24, kart.y - nfy * 24, 2, 'rgba(214,196,160,.85)', 70, .55, 4.4);
  }
  if (kart.boostTime > 0) {
    kart.boostTime -= dt;
    spawnParticles(kart.x - nfx * 38, kart.y - nfy * 38, 2, 'rgba(255,170,70,.8)', 60, .3, 4);
  }
  kart.shieldTime = Math.max(0, kart.shieldTime - dt);
  kart.invulnTime = Math.max(0, kart.invulnTime - dt);
  kart.bumpCooldown = Math.max(0, kart.bumpCooldown - dt);
}

function aiControl(kart, dt) {
  const track = game.track;
  kart.aiLaneTimer -= dt;
  if (kart.aiLaneTimer <= 0) {
    kart.aiLaneTimer = 2.4 + Math.random() * 3.6;
    kart.aiLane = (Math.random() * 2 - 1) * (track.halfWidth - 38);
  }
  // Do not drive through the kart ahead: shift lane and ease off.
  let ease = 1;
  for (const other of game.karts) {
    if (other === kart) continue;
    const ahead = other.total - kart.total;
    if (ahead > 6 && ahead < 92 && Math.abs(other.lateral - kart.lateral) < 44) {
      kart.aiLane = clamp(kart.aiLane + (kart.lateral <= other.lateral ? -46 : 46),
        -(track.halfWidth - 34), track.halfWidth - 34);
      ease = .86;
    }
  }
  const speed = Math.hypot(kart.vx, kart.vy);
  const target = track.pointAt(kart.s + 150 + speed * .34, kart.aiLane);
  const desired = Math.atan2(target.y - kart.y, target.x - kart.x);
  const steer = clamp(angleDiff(desired, kart.heading) * 1.75, -1, 1);
  const curveAhead = track.pointAt(kart.s + 260 + speed * .4, 0).curve;
  let targetSpeed = (492 + kart.driver.speed * 92) * kart.aiSkill;
  targetSpeed *= clamp(1.07 - curveAhead * .52, .50, 1);
  targetSpeed *= ease;
  // Gentle rubber-banding keeps the pack — and the finish — honest but close.
  const me = player();
  if (me && !kart.finished) {
    targetSpeed *= 1 + clamp((me.total - kart.total) / 3000, -.055, .075);
  }
  if (kart.boostTime > 0) targetSpeed += 188;
  if (kart.offTrack) targetSpeed = Math.min(targetSpeed, 240);
  return {
    steer,
    throttle: speed < targetSpeed ? 1 : 0,
    brake: speed > targetSpeed + 95 ? 1 : 0,
    drift: Math.abs(steer) > .82 && speed > 380,
  };
}

function resetKartToTrack(kart) {
  if (!kart || game.phase !== 'race') return;
  const p = game.track.pointAt(kart.s, 0);
  kart.x = p.x; kart.y = p.y; kart.heading = p.angle;
  kart.vx = p.tx * 130; kart.vy = p.ty * 130;
  kart.spinTime = 0; kart.invulnTime = Math.max(kart.invulnTime, 1);
  if (kart.isPlayer) showToast('Back on track 回到赛道');
}

function spawnParticles(x, y, count, color, spread, life, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = Math.random() * spread;
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26,
      life: life * (.6 + Math.random() * .7), maxLife: life, color,
      size: size * (.6 + Math.random() * .8),
    });
  }
  if (game.particles.length > 700) game.particles.splice(0, game.particles.length - 700);
}

/* ================= race bookkeeping ================= */
function updateProgress(kart) {
  const track = game.track;
  const near = track.nearestIndex(kart.x, kart.y, kart.sampleIndex);
  const prev = kart.sampleIndex;
  kart.sampleIndex = near.index;
  kart.s = (near.index / track.count) * track.length;
  const sample = track.samples[near.index];
  kart.lateral = (kart.x - sample.x) * sample.nx + (kart.y - sample.y) * sample.ny;
  kart.offTrack = near.dist > track.halfWidth - 6;
  if (prev > track.count * .72 && near.index < track.count * .28) {
    kart.crossings++;
    onCrossing(kart);
  } else if (prev < track.count * .28 && near.index > track.count * .72) {
    kart.crossings = Math.max(0, kart.crossings - 1);
  }
  kart.total = kart.crossings === 0
    ? kart.s - track.length
    : (kart.crossings - 1) * track.length + kart.s;
}
function lapOf(kart) { return clamp(Math.max(kart.crossings, 1), 1, RACE.laps); }

function onCrossing(kart) {
  if (game.phase !== 'race') return;
  if (kart.crossings >= 2 && kart.crossings <= RACE.laps + 1) {
    const lapTime = game.raceTime - kart.lapStart;
    kart.lastLap = lapTime;
    if (!kart.bestLap || lapTime < kart.bestLap) kart.bestLap = lapTime;
  }
  kart.lapStart = game.raceTime;
  if (kart.isPlayer) {
    if (kart.crossings === RACE.laps) { showToast('FINAL LAP! 最后一圈'); Sound.lap(); }
    else if (kart.crossings > 1 && kart.crossings < RACE.laps) {
      showToast(`Lap ${kart.crossings}/${RACE.laps} · ${formatTime(kart.lastLap)}`);
      Sound.lap();
    }
    if (kart.bestLap) $('best-lap').textContent = 'best ' + formatTime(kart.bestLap);
  }
  if (kart.crossings === RACE.laps + 1 && !kart.finished) {
    kart.finished = true;
    kart.finishTime = game.raceTime;
    if (kart.isPlayer) finishRace();
  }
}

function updateRankings() {
  const sorted = [...game.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.total - a.total;
  });
  sorted.forEach((kart, i) => { kart.rank = i + 1; });
  return sorted;
}

function formatTime(t) {
  if (t == null || !isFinite(t)) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}
function ordinal(n) { return ['1st', '2nd', '3rd'][n - 1] || n + 'th'; }

function showToast(text) {
  const toast = $('toast');
  toast.textContent = text;
  toast.classList.remove('hidden');
  game.toastUntil = game.time + 2.1;
}
function showCenter(text) {
  const el = $('center-msg');
  if (!text) { el.classList.add('hidden'); return; }
  el.textContent = text;
  el.classList.remove('hidden');
}

function finishRace() {
  game.phase = 'finished';
  Sound.finish();
  Sound.stopEngine();
  showCenter('FINISH!');
  const me = player();
  for (let i = 0; i < 5; i++) {
    spawnParticles(me.x + (Math.random() - .5) * 260, me.y + (Math.random() - .5) * 200,
      26, ['#ffd166', '#ff8c42', '#57b6e6', '#d6538a', '#57b96a'][i], 240, 1.5, 5);
  }
  setTimeout(() => { if (game.phase === 'finished') showResults(); }, 1700);
}
function showResults() {
  showCenter(null);
  const sorted = updateRankings();
  const me = player();
  $('results-title').textContent =
    me.rank === 1 ? 'CHAMPION! 冠军' : me.rank <= 3 ? `PODIUM ${ordinal(me.rank)}!` : `FINISHED ${ordinal(me.rank)}`;
  $('results-sub').textContent =
    `${game.track.def.name} · your time ${formatTime(me.finishTime)} · best lap ${formatTime(me.bestLap)}`;
  $('results-list').innerHTML = sorted.map(kart => {
    const when = kart.finished
      ? (kart === me ? formatTime(kart.finishTime) : '+' + (kart.finishTime - me.finishTime).toFixed(1) + 's')
      : 'still racing…';
    return `<li class="${kart.isPlayer ? 'me' : ''}"><span class="rank">${ordinal(kart.rank)}</span>` +
      `<span class="dot" style="background:${kart.driver.kart}"></span>${kart.driver.name}` +
      `${kart.isPlayer ? ' (you 你)' : ''}<span class="rtime">${when}</span></li>`;
  }).join('');
  $('results').classList.remove('hidden');
}

/* ================= HUD ================= */
let hudTimer = 0;
function updateHud(dt) {
  const me = player();
  if (!me) return;
  $('lap-num').textContent = `${lapOf(me)}/${RACE.laps}`;
  $('race-time').textContent = formatTime(game.raceTime);
  $('pos-num').textContent = me.rank;
  $('pos-suffix').textContent = ordinal(me.rank).slice(String(me.rank).length);
  $('speed-num').textContent = Math.round(Math.abs(me.speed || 0) * .24);
  if (me.rolling > 0) updateItemSlot();
  hudTimer -= dt;
  if (hudTimer <= 0) {
    hudTimer = .22;
    const sorted = updateRankings();
    $('standings').innerHTML = sorted.map(kart =>
      `<li class="${kart.isPlayer ? 'me' : ''}"><span class="rank">${kart.rank}</span>` +
      `<span class="dot" style="background:${kart.driver.kart}"></span>${kart.driver.name}</li>`).join('');
  }
  drawMinimap();
}
function drawMinimap() {
  const c = $('minimap').getContext('2d');
  const track = game.track;
  c.clearRect(0, 0, 220, 160);
  const xs = track.samples.map(s => s.x), ys = track.samples.map(s => s.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min(196 / (maxX - minX), 136 / (maxY - minY));
  const ox = 110 - ((minX + maxX) / 2) * scale, oy = 80 - ((minY + maxY) / 2) * scale;
  c.beginPath();
  track.samples.forEach((s, i) => {
    const x = s.x * scale + ox, y = s.y * scale + oy;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  });
  c.closePath();
  c.strokeStyle = 'rgba(255,250,235,.85)'; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke();
  c.strokeStyle = 'rgba(70,76,105,.9)'; c.lineWidth = 2.6; c.stroke();
  for (const kart of game.karts) {
    c.fillStyle = kart.driver.kart;
    c.strokeStyle = kart.isPlayer ? '#ffd166' : 'rgba(255,255,255,.85)';
    c.lineWidth = kart.isPlayer ? 3 : 1.6;
    c.beginPath();
    c.arc(kart.x * scale + ox, kart.y * scale + oy, kart.isPlayer ? 6 : 4.4, 0, Math.PI * 2);
    c.fill(); c.stroke();
  }
}

/* ================= world interactions ================= */
function updateInteractions(dt) {
  // Kart-to-kart bumps
  for (let i = 0; i < game.karts.length; i++) for (let j = i + 1; j < game.karts.length; j++) {
    const a = game.karts[i], b = game.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 54 || dist === 0) continue;
    const nx = dx / dist, ny = dy / dist, push = (54 - dist) / 2;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel < 0) {
      const shieldBoost = (a.shieldTime > 0 || a.invulnTime > 0) ? .35 : 1;
      a.vx += nx * rel * .42 * shieldBoost; a.vy += ny * rel * .42 * shieldBoost;
      b.vx -= nx * rel * .42; b.vy -= ny * rel * .42;
      if ((a.isPlayer || b.isPlayer) && Math.abs(rel) > 90 && player().bumpCooldown <= 0) {
        Sound.bump();
        game.shake = Math.min(9, Math.abs(rel) * .03);
        player().bumpCooldown = .4;
      }
      spawnParticles((a.x + b.x) / 2, (a.y + b.y) / 2, 5, 'rgba(255,240,200,.9)', 120, .35, 3.4);
    }
  }
  // Item boxes
  for (const box of game.boxes) {
    if (!box.active) {
      box.respawn -= dt;
      if (box.respawn <= 0) box.active = true;
      continue;
    }
    for (const kart of game.karts) {
      if (kart.item || kart.rolling > 0 || kart.spinTime > 0) continue;
      if (Math.hypot(kart.x - box.x, kart.y - box.y) < 42) {
        box.active = false;
        box.respawn = 6;
        giveItem(kart);
        spawnParticles(box.x, box.y, 12, '#ffd166', 150, .6, 4);
        break;
      }
    }
  }
  // Yarn traps
  game.traps = game.traps.filter(trap => {
    trap.life -= dt;
    trap.armTime -= dt;
    if (trap.life <= 0) return false;
    for (const kart of game.karts) {
      if (kart === trap.owner && trap.armTime > 0) continue;
      if (Math.hypot(kart.x - trap.x, kart.y - trap.y) > 36) continue;
      if (kart.invulnTime > 0) return false;
      if (kart.shieldTime > 0) {
        kart.shieldTime = 0;
        spawnParticles(kart.x, kart.y, 16, '#9fd8ff', 180, .7, 4.4);
        if (kart.isPlayer) { Sound.shield(); showToast('Shield blocked it! 护盾挡下了'); }
        return false;
      }
      kart.spinTime = 1.55;
      kart.spinAngle = 0;
      kart.vx *= .22; kart.vy *= .22;
      kart.boostTime = 0;
      spawnParticles(kart.x, kart.y, 18, '#d6538a', 200, .8, 4.6);
      if (kart.isPlayer) { Sound.spin(); game.shake = 7; showToast('Yarn snare! 被毛线缠住了'); }
      return false;
    }
    return true;
  });
}

/* ================= main update ================= */
const urlParams = new URLSearchParams(location.search);
const AUTOPILOT = urlParams.has('autopilot');
const FROZEN_SHOT = urlParams.has('shot');
function update(dt) {
  if (FROZEN_SHOT) { if (driverStrip) driverStrip.update(dt); if (trackStrip) trackStrip.update(dt); return; }
  game.time += dt;
  if (driverStrip) driverStrip.update(dt);
  if (trackStrip) trackStrip.update(dt);
  if (game.toastUntil && game.time > game.toastUntil) {
    $('toast').classList.add('hidden');
    game.toastUntil = 0;
  }
  // Particles and skid marks always settle
  for (const p of game.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-2.2 * dt); p.vy *= Math.exp(-2.2 * dt);
  }
  game.particles = game.particles.filter(p => p.life > 0);
  for (const mark of game.skids) mark.life -= dt * .16;
  game.skids = game.skids.filter(m => m.life > 0);
  game.shake = Math.max(0, game.shake - dt * 26);

  if (game.phase === 'select') {
    // Slow aerial tour of the chosen circuit behind the flip-cards.
    const tour = game.track.pointAt((game.time * 230) % game.track.length, 0);
    view.cx = lerp(view.cx, tour.x, 1 - Math.exp(-1.6 * dt));
    view.cy = lerp(view.cy, tour.y, 1 - Math.exp(-1.6 * dt));
    view.zoom = lerp(view.zoom, Math.min(view.w / 1750, view.h / 1150), 1 - Math.exp(-2 * dt));
    return;
  }
  if (game.paused) return;

  if (game.phase === 'countdown') {
    game.countdown -= dt;
    const step = Math.ceil(game.countdown - .6);
    if (step !== game.countdownStep && step >= 0) {
      game.countdownStep = step;
      if (step > 0) { showCenter(String(step)); Sound.countBeep(false); }
      else {
        showCenter('GO!');
        Sound.countBeep(true);
        game.phase = 'race';
        game.raceTime = 0;
        game.karts.forEach(k => { k.lapStart = 0; });
        setTimeout(() => { if (game.phase === 'race') showCenter(null); }, 750);
      }
    }
    // Revving on the grid
    const me = player();
    if (me && inputAxis().throttle && Math.random() < .5) {
      spawnParticles(me.x - Math.cos(me.heading) * 36, me.y - Math.sin(me.heading) * 36,
        2, 'rgba(220,225,240,.7)', 60, .45, 4);
    }
    updateCamera(dt, true);
    updateHud(dt);
    return;
  }

  if (game.phase === 'race' || game.phase === 'finished') {
    if (game.phase === 'race') game.raceTime += dt;
    const me = player();
    for (const kart of game.karts) {
      let control;
      if (kart.isPlayer && game.phase === 'race') control = AUTOPILOT ? aiControl(kart, dt) : inputAxis();
      else if (kart.isPlayer) control = { steer: 0, throttle: 0, brake: 1, drift: false };
      else control = aiControl(kart, dt);
      stepKart(kart, control, dt);
      updateProgress(kart);
      if (kart.rolling > 0) {
        kart.rolling -= dt;
        if (Math.random() < .55) {
          kart.rollIcon = ITEM_KEYS[Math.floor(Math.random() * ITEM_KEYS.length)];
          Sound.roulette();
        }
        if (kart.rolling <= 0) {
          kart.item = drawWeightedItem(kart.rank);
          kart.rollIcon = null;
          showToast(`${ITEMS[kart.item].name} ${ITEMS[kart.item].zh} — SPACE!`);
          Sound.pickup();
          updateItemSlot(true);
        }
      }
      if (!kart.isPlayer && kart.item) {
        kart.aiItemTimer -= dt;
        if (kart.aiItemTimer <= 0) useItem(kart);
      }
    }
    updateInteractions(dt);
    updateRankings();
    // Wrong-way nudge
    if (me && game.phase === 'race' && Math.abs(me.speed || 0) > 150) {
      const sample = game.track.samples[me.sampleIndex];
      const facing = Math.cos(me.heading) * sample.tx + Math.sin(me.heading) * sample.ty;
      if (facing < -.45 && game.time > game.wrongWayAt) {
        game.wrongWayAt = game.time + 3.2;
        showToast('Wrong way! 方向反了');
      }
    }
    updateCamera(dt, false);
    updateHud(dt);
    if (me) Sound.setEngine(clamp(Math.abs(me.speed || 0) / 700, 0, 1), me.boostTime > 0);
  }
}

function updateCamera(dt, gridView) {
  const me = player();
  if (!me) return;
  let tx, ty, tz;
  if (gridView) {
    const grid = game.track.pointAt(-230, 0);
    tx = grid.x; ty = grid.y;
    tz = Math.min(view.w / 1500, view.h / 980);
  } else {
    tx = me.x + me.vx * .30;
    ty = me.y + me.vy * .30;
    const speedRatio = clamp(Math.abs(me.speed || 0) / 720, 0, 1);
    tz = Math.min(view.w / 1240, view.h / 800) * (1 - speedRatio * .13);
  }
  const ease = 1 - Math.exp(-(gridView ? 2.2 : 4.4) * dt);
  view.cx = lerp(view.cx, tx, ease);
  view.cy = lerp(view.cy, ty, ease);
  view.zoom = lerp(view.zoom, tz, 1 - Math.exp(-2.6 * dt));
  if (game.shake > 0) {
    view.cx += (Math.random() - .5) * game.shake * 2;
    view.cy += (Math.random() - .5) * game.shake * 2;
  }
}

function render() {
  if (!game.world) return;
  const state = {
    karts: game.karts, boxes: game.boxes, traps: game.traps,
    particles: game.particles, skids: game.skids, phase: game.phase,
  };
  game.world.draw(ctx, view, state, game.time);
}

/* ================= staged screenshots ================= */
// ?shot=select|grid|race|finish parks the game in a representative state so
// screenshots/ are real renders of this code, taken the same way every time.
function stageShot(name) {
  if (name === 'select') {
    driverStrip.pos = driverStrip.target = 2; driverStrip.chosen = 2;
    game.driverIndex = 2;
    trackStrip.pos = trackStrip.target = 0; trackStrip.chosen = 0;
    const tour = game.track.pointAt(game.track.length * .30, 0);
    view.cx = tour.x; view.cy = tour.y;
    view.zoom = Math.min(view.w / 1750, view.h / 1150);
    return;
  }
  startRace();
  if (name === 'grid') {
    game.phase = 'countdown';
    game.countdown = 2.4; game.countdownStep = 2;
    showCenter('2');
    const grid = game.track.pointAt(-230, 0);
    view.cx = grid.x; view.cy = grid.y;
    view.zoom = Math.min(view.w / 1500, view.h / 980);
    updateHud(1);
    return;
  }
  // Race / finish: scatter the pack mid-circuit with items in play.
  game.phase = 'race';
  game.raceTime = 27.4;
  const track = game.track;
  const baseS = track.length * .46;
  game.karts.forEach((kart, i) => {
    const s = baseS + (7 - i) * 74 - 190;
    const lane = [-46, 30, -14, 52, 0, -58, 18, -30][i];
    const p = track.pointAt(s, lane);
    kart.x = p.x; kart.y = p.y; kart.heading = p.angle;
    kart.sampleIndex = p.index;
    kart.vx = p.tx * 470; kart.vy = p.ty * 470;
    kart.speed = 470; kart.wheelSpin = i * 2.3;
    kart.crossings = 2; kart.lapStart = 14.3; kart.bestLap = 13.1;
    updateProgress(kart);
  });
  const me = player();
  me.item = 'chili';
  me.boostTime = 1.6;
  me.shieldTime = 0;
  const rival = game.karts[1];
  rival.shieldTime = 6;
  const trapP = track.pointAt(baseS + 330, -20);
  game.traps.push({ x: trapP.x, y: trapP.y, owner: rival, armTime: 0, life: 20 });
  for (let i = 0; i < 26; i++) {
    spawnParticles(me.x - Math.cos(me.heading) * (40 + i * 4), me.y - Math.sin(me.heading) * (40 + i * 4),
      1, 'rgba(255,170,70,.85)', 40, .8, 4.6);
  }
  updateRankings();
  view.cx = me.x + me.vx * .3; view.cy = me.y + me.vy * .3;
  view.zoom = Math.min(view.w / 1240, view.h / 800) * .9;
  updateItemSlot(true);
  updateHud(1);
  if (name === 'finish') {
    // Park the player just past the line in first place, results on screen.
    game.karts.forEach((kart, i) => {
      const s = (kart.isPlayer ? 130 : -60 - i * 86);
      const p = track.pointAt(s, kart.isPlayer ? 0 : (i % 2 ? 44 : -44));
      kart.x = p.x; kart.y = p.y; kart.heading = p.angle;
      kart.sampleIndex = p.index;
      kart.crossings = kart.isPlayer ? RACE.laps + 1 : RACE.laps;
      kart.vx = p.tx * 300; kart.vy = p.ty * 300; kart.speed = 300;
      updateProgress(kart);
    });
    me.finished = true; me.finishTime = 41.8; me.bestLap = 13.1;
    game.phase = 'finished';
    game.raceTime = 41.8;
    for (let i = 0; i < 90; i++) {
      spawnParticles(me.x + (Math.random() - .5) * 620, me.y + (Math.random() - .5) * 420,
        1, ['#ffd166', '#ff8c42', '#57b6e6', '#d6538a', '#57b96a'][i % 5], 90, 2.2, 5);
    }
    view.cx = me.x; view.cy = me.y;
    view.zoom = Math.min(view.w / 1400, view.h / 900);
    updateRankings();
    updateHud(1);
    showResults();
  }
}

/* ================= boot ================= */
buildWorldForSelection();
driverStrip = new FlipStrip($('driver-strip'), DRIVERS, driverCard, i => {
  game.driverIndex = i;
});
trackStrip = new FlipStrip($('track-strip'), TRACKS, trackCard, i => {
  game.trackIndex = i;
  buildWorldForSelection();
});
driverStrip.chosen = 0; trackStrip.chosen = 0;

const shotName = urlParams.get('shot');
if (shotName) stageShot(shotName);
if (AUTOPILOT) { startRace(); game.phase = 'race'; showCenter(null); }
window.WHISKER = game;

let lastTimestamp = performance.now();
function frame(now) {
  const dt = clamp((now - lastTimestamp) / 1000, 0, .033);
  lastTimestamp = now;
  update(dt);
  render();
  if (AUTOPILOT) document.body.dataset.state = JSON.stringify({ phase: game.phase, t: Math.round(game.raceTime), lap: player() ? lapOf(player()) : 0, rank: player() ? player().rank : 0, total: player() ? Math.round(player().total) : 0, trackLength: Math.round(game.track.length), finished: game.karts.filter(k => k.finished).length });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
