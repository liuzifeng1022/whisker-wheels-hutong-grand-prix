// Whisker Wheels — the world renderer. The ground, track ribbon, roofs,
// trees and lanterns are pre-rendered once into an offscreen layer (so the
// race runs at full frame rate); item boxes, traps, skid marks, particles
// and karts are drawn live on top.
'use strict';

class World {
  constructor(track) {
    this.track = track;
    this.palette = track.def.palette;
    this.originX = track.minX;
    this.originY = track.minY;
    this.staticLayer = document.createElement('canvas');
    this.staticLayer.width = Math.ceil(track.maxX - track.minX);
    this.staticLayer.height = Math.ceil(track.maxY - track.minY);
    this.renderStatic();
  }

  renderStatic() {
    const ctx = this.staticLayer.getContext('2d');
    const track = this.track, pal = this.palette;
    const rand = seededRandom(track.def.id.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    ctx.save();
    ctx.translate(-this.originX, -this.originY);

    // Ground with soft mown patches
    ctx.fillStyle = pal.ground;
    ctx.fillRect(this.originX, this.originY, this.staticLayer.width, this.staticLayer.height);
    for (let i = 0; i < 260; i++) {
      const x = this.originX + rand() * this.staticLayer.width;
      const y = this.originY + rand() * this.staticLayer.height;
      ctx.fillStyle = rand() > .5 ? pal.groundPatch : pal.groundPatch2;
      ctx.globalAlpha = .5;
      ctx.beginPath();
      ctx.ellipse(x, y, 60 + rand() * 190, 40 + rand() * 120, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Grass speckles
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 2400; i++) {
      const x = this.originX + rand() * this.staticLayer.width;
      const y = this.originY + rand() * this.staticLayer.height;
      ctx.fillRect(x, y, 3, 3);
    }

    this.drawScenery(ctx, rand);
    this.drawTrackRibbon(ctx, rand);
    this.drawLanterns(ctx);
    this.drawStartLine(ctx);
    ctx.restore();
  }

  drawScenery(ctx, rand) {
    const track = this.track, pal = this.palette, kind = track.def.decor;
    const placed = [];
    const farEnough = (x, y, gap) => placed.every(p => Math.hypot(p[0] - x, p[1] - y) > gap);
    // Ponds for the canal circuit, tucked into the infield and outfield.
    if (kind === 'canal') {
      let ponds = 0, guard = 0;
      while (ponds < 7 && guard++ < 300) {
        const x = this.originX + rand() * this.staticLayer.width;
        const y = this.originY + rand() * this.staticLayer.height;
        if (track.coarseDist(x, y) < track.halfWidth + 150 || !farEnough(x, y, 330)) continue;
        placed.push([x, y]); ponds++;
        const rx = 130 + rand() * 150, ry = rx * (.5 + rand() * .3), rot = rand() * Math.PI;
        const grad = ctx.createRadialGradient(x, y, 10, x, y, rx);
        grad.addColorStop(0, '#3d7fa8'); grad.addColorStop(1, '#275d80');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(220,240,255,.5)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = 'rgba(255,243,196,.75)';
        ctx.beginPath(); ctx.ellipse(x - rx * .25, y - ry * .2, rx * .3, 5, rot, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + rx * .18, y + ry * .25, rx * .2, 4, rot, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Houses / market stalls / trees, kept clear of the asphalt.
    let count = 0, guard = 0;
    while (count < 118 && guard++ < 2600) {
      const x = this.originX + 60 + rand() * (this.staticLayer.width - 120);
      const y = this.originY + 60 + rand() * (this.staticLayer.height - 120);
      if (track.coarseDist(x, y) < track.halfWidth + 84 || !farEnough(x, y, 156)) continue;
      placed.push([x, y]); count++;
      const roll = rand();
      if (roll < .34) this.drawHouse(ctx, x, y, rand);
      else if (roll < .58 && kind === 'market') this.drawStall(ctx, x, y, rand);
      else this.drawTree(ctx, x, y, rand);
    }
  }

  drawHouse(ctx, x, y, rand) {
    const pal = this.palette;
    const w = 78 + rand() * 58, h = 54 + rand() * 40, rot = (rand() - .5) * .9;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(8,10,24,.35)';
    ctx.fillRect(-w / 2 + 7, -h / 2 + 10, w, h);
    ctx.fillStyle = pal.roof;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    // Grey-tile roof ridges
    ctx.strokeStyle = pal.roofDark; ctx.lineWidth = 3;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + (h / 5) * i); ctx.lineTo(w / 2, -h / 2 + (h / 5) * i); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(10,12,26,.4)'; ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    // Warm lit windows peeking at the eaves
    ctx.fillStyle = 'rgba(255,205,110,.9)';
    for (let i = 0; i < 3; i++) if (rand() > .35) ctx.fillRect(-w / 2 + 10 + rand() * (w - 26), h / 2 - 9, 12, 6);
    ctx.restore();
  }

  drawStall(ctx, x, y, rand) {
    const awnings = ['#d64541', '#ffb020', '#2ea8a0', '#d6538a', '#3d7bd6'];
    const color = awnings[Math.floor(rand() * awnings.length)];
    const w = 84 + rand() * 40, h = 58 + rand() * 26, rot = (rand() - .5) * 1.1;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = 'rgba(8,10,24,.35)'; ctx.fillRect(-w / 2 + 6, -h / 2 + 9, w, h);
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff6e8' : color;
      ctx.fillRect(-w / 2 + (w / 6) * i, -h / 2, w / 6, h);
    }
    ctx.strokeStyle = 'rgba(10,12,26,.4)'; ctx.lineWidth = 3;
    ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }

  drawTree(ctx, x, y, rand) {
    const pal = this.palette;
    const r = 30 + rand() * 30;
    ctx.fillStyle = 'rgba(8,10,24,.3)';
    ctx.beginPath(); ctx.ellipse(x + 6, y + 9, r, r * .82, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = rand() * Math.PI * 2, d = rand() * r * .45;
      ctx.fillStyle = i % 2 ? pal.tree : pal.treeDark;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * .8, r * (.55 + rand() * .3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,.14)';
    ctx.beginPath(); ctx.arc(x - r * .3, y - r * .34, r * .34, 0, Math.PI * 2); ctx.fill();
    if (rand() > .72) { // blossom dots
      ctx.fillStyle = 'rgba(255,183,205,.9)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(x + (rand() - .5) * r * 1.5, y + (rand() - .5) * r * 1.2, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ribbonPath(ctx, lateral) {
    const samples = this.track.samples;
    ctx.beginPath();
    for (let i = 0; i < samples.length; i += 3) {
      const s = samples[i];
      const x = s.x + s.nx * lateral, y = s.y + s.ny * lateral;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  drawTrackRibbon(ctx, rand) {
    const track = this.track, pal = this.palette, half = track.halfWidth;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // Shoulder shadow, then striped kerbs, then asphalt.
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = 'rgba(8,10,24,.42)'; ctx.lineWidth = half * 2 + 44; ctx.stroke();
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = pal.kerbB; ctx.lineWidth = half * 2 + 30; ctx.stroke();
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = pal.kerbA; ctx.lineWidth = half * 2 + 30;
    ctx.setLineDash([52, 52]); ctx.stroke(); ctx.setLineDash([]);
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = pal.asphalt; ctx.lineWidth = half * 2; ctx.stroke();
    // Asphalt speckle and tyre-polished racing line
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (let i = 0; i < 1500; i++) {
      const p = track.pointAt(rand() * track.length, (rand() * 2 - 1) * (half - 8));
      ctx.fillRect(p.x, p.y, 3.4, 3.4);
    }
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = 'rgba(0,0,0,.13)'; ctx.lineWidth = 74; ctx.stroke();
    // Edge lines and centre dashes
    for (const side of [-1, 1]) {
      this.ribbonPath(ctx, side * (half - 7));
      ctx.strokeStyle = pal.asphaltEdge; ctx.lineWidth = 5; ctx.globalAlpha = .85; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    this.ribbonPath(ctx, 0);
    ctx.strokeStyle = 'rgba(255,250,235,.5)'; ctx.lineWidth = 6;
    ctx.setLineDash([38, 46]); ctx.stroke(); ctx.setLineDash([]);
    // Direction chevrons before the bends
    ctx.fillStyle = 'rgba(255,209,102,.75)';
    for (let s = 420; s < track.length; s += 780) {
      const p = track.pointAt(s, 0);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
      for (const off of [-26, 0, 26]) {
        ctx.beginPath();
        ctx.moveTo(off + 16, 0); ctx.lineTo(off - 8, -17); ctx.lineTo(off - 2, 0); ctx.lineTo(off - 8, 17);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }

  drawLanterns(ctx) {
    const track = this.track, pal = this.palette;
    let side = 1;
    for (let s = 130; s < track.length; s += 215) {
      side = -side;
      const p = track.pointAt(s, side * (track.halfWidth + 34));
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 74);
      glow.addColorStop(0, pal.glow); glow.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y, 74, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y + 16); ctx.lineTo(p.x, p.y - 4); ctx.stroke();
      ctx.fillStyle = pal.lantern;
      ctx.beginPath(); ctx.ellipse(p.x, p.y - 12, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,30,10,.55)'; ctx.lineWidth = 2;
      for (const off of [-7, 0, 7]) {
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 12, Math.max(2, 13 - Math.abs(off) * 1.1), 16, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(p.x - 5, p.y - 30, 10, 4);
      ctx.fillRect(p.x - 5, p.y + 2, 10, 4);
    }
  }

  drawStartLine(ctx) {
    const track = this.track, half = track.halfWidth;
    const p = track.pointAt(0, 0);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    const cols = 8, rows = 3, cw = (half * 2) / cols, ch = 15;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#20222e' : '#f7f2e2';
      ctx.fillRect(-ch * rows / 2 + r * ch, -half + c * cw, ch, cw);
    }
    ctx.restore();
    // Grid slots painted behind the line, following the circuit's curve
    ctx.strokeStyle = 'rgba(255,250,235,.6)'; ctx.lineWidth = 4;
    for (let row = 0; row < 4; row++) for (const side of [-1, 1]) {
      const slot = track.pointAt(-88 - row * 86, side * 46);
      ctx.save(); ctx.translate(slot.x, slot.y); ctx.rotate(slot.angle);
      ctx.strokeRect(-32, -25, 64, 50);
      ctx.restore();
    }
    // Two banner posts with pennant flags
    for (const side of [-1, 1]) {
      const post = track.pointAt(0, side * (half + 26));
      ctx.strokeStyle = '#4a3524'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(post.x, post.y + 20); ctx.lineTo(post.x, post.y - 26); ctx.stroke();
      ctx.fillStyle = side < 0 ? '#d64541' : '#ffb020';
      ctx.beginPath();
      ctx.moveTo(post.x, post.y - 26);
      ctx.lineTo(post.x + 42, post.y - 16);
      ctx.lineTo(post.x, post.y - 5);
      ctx.closePath(); ctx.fill();
    }
  }

  // ---- live drawing -------------------------------------------------------
  draw(ctx, view, state, time) {
    const pal = this.palette;
    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.translate(view.w / 2, view.h / 2);
    ctx.scale(view.zoom, view.zoom);
    ctx.translate(-view.cx, -view.cy);
    // Visible slice of the pre-rendered ground
    const vw = view.w / view.zoom, vh = view.h / view.zoom;
    const sx = clamp(view.cx - vw / 2 - this.originX, 0, this.staticLayer.width);
    const sy = clamp(view.cy - vh / 2 - this.originY, 0, this.staticLayer.height);
    const sw = Math.min(vw + 4, this.staticLayer.width - sx);
    const sh = Math.min(vh + 4, this.staticLayer.height - sy);
    if (sw > 0 && sh > 0) {
      ctx.drawImage(this.staticLayer, sx, sy, sw, sh,
        sx + this.originX, sy + this.originY, sw, sh);
    }
    // Skid marks
    ctx.strokeStyle = 'rgba(18,18,28,.4)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (const mark of state.skids) {
      ctx.globalAlpha = clamp(mark.life, 0, 1) * .8;
      ctx.beginPath(); ctx.moveTo(mark.x1, mark.y1); ctx.lineTo(mark.x2, mark.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Dropped yarn traps
    for (const trap of state.traps) this.drawTrap(ctx, trap, time);
    // Item boxes
    for (const box of state.boxes) if (box.active) this.drawItemBox(ctx, box, time);
    // Karts, far-to-near so overlaps read correctly
    const order = [...state.karts].sort((a, b) => a.y - b.y);
    for (const kart of order) {
      ctx.save();
      ctx.translate(kart.x, kart.y);
      ctx.rotate(kart.heading + (kart.spinTime > 0 ? kart.spinAngle : 0));
      drawKart(ctx, kart.driver, {
        steer: kart.steerVis, spin: kart.wheelSpin, time,
        boost: kart.boostTime > 0, shield: kart.shieldTime > 0,
        number: kart.number, tailPhase: kart.number * 1.7,
      });
      ctx.restore();
      if (kart.isPlayer && (state.phase === 'race' || state.phase === 'countdown')) this.drawPlayerMarker(ctx, kart, time);
    }
    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    // Gentle vignette
    const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, Math.min(view.w, view.h) * .42,
      view.w / 2, view.h / 2, Math.max(view.w, view.h) * .78);
    vg.addColorStop(0, 'rgba(8,10,26,0)');
    vg.addColorStop(1, 'rgba(8,10,26,.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  drawPlayerMarker(ctx, kart, time) {
    const bob = Math.sin(time * 5) * 5;
    ctx.save(); ctx.translate(kart.x, kart.y - 58 + bob);
    ctx.fillStyle = '#ffd166';
    ctx.strokeStyle = 'rgba(90,32,8,.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 14); ctx.lineTo(-13, -6); ctx.lineTo(13, -6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.font = '900 15px "Avenir Next", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff7e8';
    ctx.strokeStyle = 'rgba(10,12,26,.75)'; ctx.lineWidth = 4;
    ctx.strokeText('YOU 你', 0, -14);
    ctx.fillText('YOU 你', 0, -14);
    ctx.restore();
  }

  drawItemBox(ctx, box, time) {
    const bob = Math.sin(time * 3.2 + box.phase) * 5;
    const glow = ctx.createRadialGradient(box.x, box.y, 2, box.x, box.y, 56);
    glow.addColorStop(0, 'rgba(255,209,102,.5)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(box.x, box.y, 56, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(box.x, box.y + bob);
    ctx.rotate(Math.sin(time * 2.1 + box.phase) * .22);
    const grad = ctx.createLinearGradient(0, -24, 0, 24);
    grad.addColorStop(0, '#ffe9a8'); grad.addColorStop(1, '#ff9e3d');
    ctx.fillStyle = grad;
    roundRectPath(ctx, -23, -23, 46, 46, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
    // Paw print
    ctx.fillStyle = '#8a4a12';
    ctx.beginPath(); ctx.ellipse(0, 7, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    for (const [x, y] of [[-13, -4], [-4.5, -10], [4.5, -10], [13, -4]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 4.4, 5.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  drawTrap(ctx, trap, time) {
    ctx.save(); ctx.translate(trap.x, trap.y);
    ctx.fillStyle = 'rgba(10,12,26,.35)';
    ctx.beginPath(); ctx.ellipse(2, 5, 17, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d6538a';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,25,70,.6)'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.ellipse(0, 0, 16, 6 + i * 2.2, i * .63 + time * .4, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.strokeStyle = '#d6538a'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(12, 10); ctx.quadraticCurveTo(26, 18, 20, 28); ctx.stroke();
    ctx.restore();
  }
}
