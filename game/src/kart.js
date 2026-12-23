// Whisker Wheels — every kart and cat is drawn with canvas paths at runtime:
// body shell, spinning wheels, ears, tail, shield bubble, boost flames.
// A kart faces +x; callers rotate the context to its heading.
'use strict';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWheel(ctx, x, y, steer, spin) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(steer);
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  roundRectPath(ctx, -11, -6.5, 22, 15, 6); ctx.fill();
  ctx.fillStyle = '#22242e';
  roundRectPath(ctx, -11, -7.5, 22, 15, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    const off = ((spin * 14 + i * 8) % 20 + 20) % 20 - 10;
    ctx.beginPath(); ctx.moveTo(off, -6); ctx.lineTo(off, 6); ctx.stroke();
  }
  ctx.fillStyle = '#cfd6e4';
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawKart(ctx, driver, opts = {}) {
  const steer = opts.steer || 0, spin = opts.spin || 0, t = opts.time || 0;
  // Soft shadow
  ctx.fillStyle = 'rgba(10,12,26,.38)';
  ctx.beginPath(); ctx.ellipse(2, 7, 34, 21, 0, 0, Math.PI * 2); ctx.fill();

  // Boost flames behind the exhausts
  if (opts.boost) {
    for (const side of [-9, 9]) {
      const flick = 26 + Math.sin(t * 46 + side) * 9 + Math.random() * 7;
      const grad = ctx.createLinearGradient(-30, side, -30 - flick, side);
      grad.addColorStop(0, 'rgba(255,240,180,.95)');
      grad.addColorStop(.45, 'rgba(255,150,50,.85)');
      grad.addColorStop(1, 'rgba(255,70,30,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-29, side - 6); ctx.lineTo(-30 - flick, side); ctx.lineTo(-29, side + 6);
      ctx.closePath(); ctx.fill();
    }
  }

  // Tail, wagging out the back-left
  ctx.strokeStyle = driver.furDark; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.quadraticCurveTo(-40, 16 + Math.sin(t * 6 + (opts.tailPhase || 0)) * 5, -46, 4 + Math.sin(t * 6 + 1) * 7);
  ctx.stroke();
  ctx.strokeStyle = driver.fur; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-24, 8);
  ctx.quadraticCurveTo(-40, 16 + Math.sin(t * 6 + (opts.tailPhase || 0)) * 5, -46, 4 + Math.sin(t * 6 + 1) * 7);
  ctx.stroke();

  // Wheels (front pair steers)
  drawWheel(ctx, 21, -19, steer * .55, spin);
  drawWheel(ctx, 21, 19, steer * .55, spin);
  drawWheel(ctx, -21, -20, 0, spin);
  drawWheel(ctx, -21, 20, 0, spin);

  // Body shell: rounded nose, wide rear haunches, accent stripe
  const bodyGrad = ctx.createLinearGradient(0, -22, 0, 22);
  bodyGrad.addColorStop(0, driver.accent);
  bodyGrad.addColorStop(.28, driver.kart);
  bodyGrad.addColorStop(1, driver.kart);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.quadraticCurveTo(36, -13, 22, -16);
  ctx.lineTo(-6, -19);
  ctx.quadraticCurveTo(-30, -21, -32, -10);
  ctx.lineTo(-32, 10);
  ctx.quadraticCurveTo(-30, 21, -6, 19);
  ctx.lineTo(22, 16);
  ctx.quadraticCurveTo(36, 13, 36, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,40,.35)'; ctx.lineWidth = 2; ctx.stroke();
  // Nose stripe + headlights
  ctx.fillStyle = driver.accent;
  ctx.beginPath();
  ctx.moveTo(36, -4.5); ctx.lineTo(12, -6.5); ctx.lineTo(12, 6.5); ctx.lineTo(36, 4.5);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6cf';
  for (const side of [-10.5, 10.5]) {
    ctx.beginPath(); ctx.ellipse(31, side, 4.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Rear spoiler
  ctx.fillStyle = driver.kart;
  roundRectPath(ctx, -38, -21, 9, 42, 4); ctx.fill();
  ctx.fillStyle = driver.accent;
  roundRectPath(ctx, -38, -21, 4, 42, 2); ctx.fill();

  // Seat and driver
  ctx.fillStyle = '#2c2f42';
  ctx.beginPath(); ctx.ellipse(-9, 0, 15, 13.5, 0, 0, Math.PI * 2); ctx.fill();
  // Body (fur) leaning into the turn
  ctx.save();
  ctx.translate(-8, 0); ctx.rotate(steer * .16);
  ctx.fillStyle = driver.fur;
  ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = driver.belly;
  ctx.beginPath(); ctx.ellipse(4, 0, 7.5, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Paws reaching for the wheel
  ctx.strokeStyle = driver.fur; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -8); ctx.lineTo(15, -6 + steer * 3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 8); ctx.lineTo(15, 6 + steer * 3); ctx.stroke();
  // Head with ears — the part everyone screenshots
  const headX = 3, headR = 10.5;
  for (const side of [-1, 1]) {
    ctx.fillStyle = driver.fur;
    ctx.beginPath();
    ctx.moveTo(headX - 7, side * 6);
    ctx.lineTo(headX - 11, side * 13.5);
    ctx.lineTo(headX + 1, side * 10);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb3c2';
    ctx.beginPath();
    ctx.moveTo(headX - 6.4, side * 7.4);
    ctx.lineTo(headX - 8.8, side * 11.6);
    ctx.lineTo(headX - .6, side * 9.4);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = driver.fur;
  ctx.beginPath(); ctx.arc(headX, 0, headR, 0, Math.PI * 2); ctx.fill();
  // Tabby forehead stripes
  ctx.strokeStyle = driver.furDark; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const off of [-4.5, 0, 4.5]) {
    ctx.beginPath(); ctx.moveTo(headX + 3, off); ctx.lineTo(headX + 8.5, off * .8); ctx.stroke();
  }
  // Muzzle + nose (facing forward, +x)
  ctx.fillStyle = driver.belly;
  ctx.beginPath(); ctx.ellipse(headX + 7.5, 0, 4.6, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e56b8a';
  ctx.beginPath(); ctx.ellipse(headX + 11, 0, 2, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Steering wheel
  ctx.strokeStyle = '#22242e'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(9, 0, 4.4, 8.5, 0, 0, Math.PI * 2); ctx.stroke();

  // Number roundel on the rear
  ctx.fillStyle = 'rgba(255,250,238,.94)';
  ctx.beginPath(); ctx.arc(-24, 0, 7.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2f42';
  ctx.font = '900 10px "Avenir Next", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number || 1), -24, .5);

  // Bubble shield
  if (opts.shield) {
    const pulse = 1 + Math.sin(t * 5) * .03;
    const grad = ctx.createRadialGradient(-8, -14, 6, 0, 0, 52 * pulse);
    grad.addColorStop(0, 'rgba(190,235,255,.10)');
    grad.addColorStop(.75, 'rgba(110,200,255,.16)');
    grad.addColorStop(1, 'rgba(110,200,255,.5)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 50 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(180,230,255,.85)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.ellipse(-18, -26, 12, 5.5, -.7, 0, Math.PI * 2); ctx.fill();
  }
}

// Big portrait for the selection flip-cards: sunset stripes, giant cat head,
// and the kart underneath at a jaunty angle.
function drawDriverPortrait(ctx, w, h, driver, time = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, driver.kart);
  grad.addColorStop(1, '#1d2447');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.13)';
  for (let i = -2; i < 8; i++) {
    ctx.save(); ctx.translate(w / 2, h * .42); ctx.rotate(i * .42 + .2);
    ctx.fillRect(0, -7, w, 14); ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,246,207,.92)';
  ctx.beginPath(); ctx.arc(w * .5, h * .42, h * .30, 0, Math.PI * 2); ctx.fill();
  // Head
  const cx = w * .5, cy = h * .42, r = h * .255;
  for (const side of [-1, 1]) {
    ctx.fillStyle = driver.fur;
    ctx.beginPath();
    ctx.moveTo(cx + side * r * .72, cy - r * .55);
    ctx.lineTo(cx + side * r * 1.02, cy - r * 1.28);
    ctx.lineTo(cx + side * r * .12, cy - r * .92);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb3c2';
    ctx.beginPath();
    ctx.moveTo(cx + side * r * .66, cy - r * .66);
    ctx.lineTo(cx + side * r * .86, cy - r * 1.08);
    ctx.lineTo(cx + side * r * .28, cy - r * .86);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = driver.fur;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = driver.furDark; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (const off of [-.34, 0, .34]) {
    ctx.beginPath(); ctx.moveTo(cx + off * r, cy - r * .96); ctx.lineTo(cx + off * r * .8, cy - r * .62); ctx.stroke();
  }
  // Eyes (happy closed arcs), nose, whiskers
  ctx.strokeStyle = '#2c2f42'; ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.arc(cx + side * r * .38, cy - r * .05, r * .17, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  }
  ctx.fillStyle = driver.belly;
  ctx.beginPath(); ctx.ellipse(cx, cy + r * .42, r * .42, r * .34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e56b8a';
  ctx.beginPath(); ctx.ellipse(cx, cy + r * .30, r * .11, r * .085, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(44,47,66,.65)'; ctx.lineWidth = 2.2;
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + side * r * .34, cy + r * (.34 + i * .13));
    ctx.lineTo(cx + side * r * 1.06, cy + r * (.20 + i * .20));
    ctx.stroke();
  }
  // Kart underneath
  ctx.save();
  ctx.translate(w * .5, h * .845); ctx.rotate(-.10 + Math.sin(time * 2) * .015); ctx.scale(2.25, 2.25);
  drawKart(ctx, driver, { number: 1, time, tailPhase: 2 });
  ctx.restore();
}

// Item icons, drawn the same way in the HUD slot and above the paw boxes.
function drawItemIcon(ctx, key, size) {
  const s = size / 72;
  ctx.save(); ctx.scale(s, s); ctx.translate(36, 36);
  if (key === 'chili') {
    ctx.fillStyle = '#e64533';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.quadraticCurveTo(22, -8, 16, 14);
    ctx.quadraticCurveTo(12, 28, -8, 26);
    ctx.quadraticCurveTo(-24, 22, -20, 2);
    ctx.quadraticCurveTo(-17, -14, -4, -18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    ctx.beginPath(); ctx.ellipse(-9, 2, 4.5, 11, .35, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-4, -17); ctx.quadraticCurveTo(2, -27, 12, -28); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(14, -24); ctx.lineTo(24, -12); ctx.lineTo(16, -12); ctx.lineTo(24, 0); ctx.lineTo(8, -6); ctx.lineTo(15, -8); ctx.closePath(); ctx.fill();
  } else if (key === 'catnip') {
    ctx.strokeStyle = '#3f8f4f'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(-2, 4, 0, -14); ctx.stroke();
    for (const [x, y, rot] of [[-14, 6, -.8], [14, 2, .8], [-12, -12, -.6], [12, -16, .6], [0, -24, 0]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = '#57b96a';
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#fff3c4';
    for (const [x, y] of [[-24, -20], [24, -26], [26, 14]]) {
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (key === 'bubble') {
    const grad = ctx.createRadialGradient(-12, -14, 4, 0, 0, 30);
    grad.addColorStop(0, 'rgba(220,245,255,.25)');
    grad.addColorStop(.8, 'rgba(110,200,255,.35)');
    grad.addColorStop(1, 'rgba(110,200,255,.75)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(190,235,255,.95)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.ellipse(-11, -15, 9, 4.6, -.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.arc(13, 12, 4, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'yarn') {
    ctx.fillStyle = '#d6538a';
    ctx.beginPath(); ctx.arc(-4, 2, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,25,70,.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(-4, 2, 24, 9 + i * 2.6, i * .52, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#d6538a'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, 16); ctx.quadraticCurveTo(30, 24, 24, 32); ctx.stroke();
    ctx.strokeStyle = '#cfd6e4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, -24); ctx.lineTo(8, 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -28); ctx.lineTo(14, 0); ctx.stroke();
  }
  ctx.restore();
}
