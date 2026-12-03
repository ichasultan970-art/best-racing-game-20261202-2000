// 2.5D projected track renderer: parallax sky/horizon, road strips, curbs, racing line, gantry, props, rivals, and particles.

import { ROAD_HALF_WIDTH, SEGMENT_LENGTH } from './tracks.js';
import { drawCarSilhouette } from './car-sprites.js';

const CANVAS_W = 1280;
const CANVAS_H = 720;
const HALF_W = CANVAS_W * 0.5;
const HALF_H = CANVAS_H * 0.5;
const HORIZON_Y = 318;
const CAMERA_HEIGHT = 1000;
const CAMERA_DEPTH = 0.84;
const PLAYER_REL_Z = 1050;
const DRAW_DISTANCE = 195;

function projectPoint(worldX, worldY, relZ, camX, camY) {
  const safeZ = Math.max(20, relZ);
  const scale = CAMERA_DEPTH / safeZ;
  return {
    x: HALF_W + scale * (worldX - camX) * HALF_W,
    y: HORIZON_Y + scale * (camY - worldY) * HALF_H,
    w: scale * ROAD_HALF_WIDTH * HALF_W,
    scale,
  };
}

function drawPolygon(ctx, x1, y1, w1, x2, y2, w2, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1 - w1, y1 + 0.75);
  ctx.lineTo(x2 - w2, y2);
  ctx.lineTo(x2 + w2, y2);
  ctx.lineTo(x1 + w1, y1 + 0.75);
  ctx.closePath();
  ctx.fill();
}

function drawStripQuad(ctx, x1a, x1b, y1, x2a, x2b, y2, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1a, y1 + 0.75);
  ctx.lineTo(x2a, y2);
  ctx.lineTo(x2b, y2);
  ctx.lineTo(x1b, y1 + 0.75);
  ctx.closePath();
  ctx.fill();
}

export function renderSkyAndHorizon(ctx, track, steerShift, horizonFloorY) {
  const skyH = Math.max(HORIZON_Y + 40, horizonFloorY + 12);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, skyH);
  skyGrad.addColorStop(0, track.skyTop);
  skyGrad.addColorStop(0.58, track.skyMid);
  skyGrad.addColorStop(1, track.skyHorizon);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_W, skyH);

  const shift = steerShift * 180;

  if (track.id === 'solstice') {
    // Glowing morning sun + coastal ocean horizon + terraced mountain silhouette
    const sunX = 960 - shift * 0.25;
    const sunY = HORIZON_Y - 92;
    const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 170);
    glow.addColorStop(0, '#fff7cf');
    glow.addColorStop(0.25, 'rgba(255, 224, 146, 0.72)');
    glow.addColorStop(1, 'rgba(255, 180, 100, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 170, 0, Math.PI * 2);
    ctx.fill();

    // Distant coastal mountains on right
    ctx.fillStyle = '#254a6c';
    ctx.beginPath();
    ctx.moveTo(420, HORIZON_Y + 18);
    ctx.lineTo(580 - shift * 0.3, HORIZON_Y - 58);
    ctx.lineTo(740 - shift * 0.3, HORIZON_Y - 22);
    ctx.lineTo(930 - shift * 0.3, HORIZON_Y - 84);
    ctx.lineTo(1140 - shift * 0.3, HORIZON_Y - 38);
    ctx.lineTo(CANVAS_W + 60, HORIZON_Y - 64);
    ctx.lineTo(CANVAS_W + 60, HORIZON_Y + 28);
    ctx.closePath();
    ctx.fill();

    // Turquoise bay water on left + subtle sunlight shimmer streaks
    const seaGrad = ctx.createLinearGradient(0, HORIZON_Y - 6, 0, skyH);
    seaGrad.addColorStop(0, '#1e6e8c');
    seaGrad.addColorStop(1, '#124a68');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, HORIZON_Y - 4, 620, skyH - HORIZON_Y + 12);

    ctx.fillStyle = 'rgba(255, 232, 168, 0.28)';
    for (let i = 0; i < 14; i += 1) {
      const wx = 40 + ((i * 73) % 420);
      const wy = HORIZON_Y + 10 + i * 11;
      ctx.fillRect(wx, wy, 28 + (i % 3) * 14, 2);
    }
  } else if (track.id === 'caldera') {
    // Volcanic sun + jagged basalt caldera peaks + glowing magma horizon band
    const sunX = 340 - shift * 0.22;
    const sunY = HORIZON_Y - 76;
    const glow = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 190);
    glow.addColorStop(0, '#ffd980');
    glow.addColorStop(0.35, 'rgba(255, 118, 42, 0.55)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#24141d';
    ctx.beginPath();
    ctx.moveTo(-40, HORIZON_Y + 26);
    const peaks = [
      [110, -82],
      [250, -34],
      [410, -104],
      [560, -48],
      [740, -96],
      [900, -42],
      [1080, -112],
      [1240, -52],
    ];
    for (const [px, py] of peaks) {
      ctx.lineTo(px - shift * 0.35, HORIZON_Y + py);
    }
    ctx.lineTo(CANVAS_W + 60, HORIZON_Y + 26);
    ctx.closePath();
    ctx.fill();

    // Warm magma glow rim
    ctx.fillStyle = 'rgba(255, 112, 36, 0.38)';
    ctx.fillRect(0, HORIZON_Y - 6, CANVAS_W, 18);
  } else {
    // Kuroshio Viaduct: starry night + neon harbor towers + bay bridge silhouettes
    ctx.fillStyle = 'rgba(210, 240, 255, 0.65)';
    for (let i = 0; i < 36; i += 1) {
      const sx = ((i * 197 + 41) % CANVAS_W);
      const sy = ((i * 89 + 19) % (HORIZON_Y - 95));
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Harbor skyline towers
    for (let i = 0; i < 16; i += 1) {
      const bx = i * 92 - (shift * 0.4) % 92 - 40;
      const bh = 46 + ((i * 37) % 88);
      ctx.fillStyle = '#0c162b';
      ctx.fillRect(bx, HORIZON_Y - bh + 10, 62, bh + 18);
      ctx.fillStyle = i % 3 === 0 ? '#2ae8ff' : '#ff4c8b';
      ctx.fillRect(bx + 10, HORIZON_Y - bh + 20, 42, 3);
      ctx.fillStyle = 'rgba(130, 220, 255, 0.35)';
      for (let wy = HORIZON_Y - bh + 32; wy < HORIZON_Y - 6; wy += 12) {
        ctx.fillRect(bx + 12, wy, 10, 4);
        ctx.fillRect(bx + 36, wy, 10, 4);
      }
    }
  }
}

export function renderStartFinishGantry(ctx, p, scale, track, startState) {
  const spanW = p.w * 2.48;
  const xLeft = p.x - spanW * 0.5;
  const xRight = p.x + spanW * 0.5;
  const pillarW = Math.max(4, p.w * 0.085);
  const gantryH = Math.max(18, p.w * 0.92);
  const deckH = Math.max(10, p.w * 0.24);
  const topY = p.y - gantryH;

  // Steel pillars
  ctx.fillStyle = '#1b2232';
  ctx.fillRect(xLeft - pillarW * 0.5, topY, pillarW, gantryH);
  ctx.fillRect(xRight - pillarW * 0.5, topY, pillarW, gantryH);

  // Overhead truss beam
  ctx.fillStyle = '#111723';
  ctx.fillRect(xLeft - pillarW * 0.6, topY, spanW + pillarW * 1.2, deckH);
  ctx.strokeStyle = track.minimapColor;
  ctx.lineWidth = Math.max(1.5, scale * 1600);
  ctx.strokeRect(xLeft - pillarW * 0.6, topY, spanW + pillarW * 1.2, deckH);

  if (spanW > 90) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(10, Math.round(deckH * 0.52))}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CRESTLINE GP', p.x, topY + deckH * 0.48);
  }

  // 5 Start/Finish Light Pods suspended underneath truss
  const lightsLit = startState ? startState.lightsLit : 0;
  const lightsGo = startState ? startState.lightsGo : false;
  const podCount = 5;
  const podSpan = spanW * 0.52;
  const podR = Math.max(2.5, deckH * 0.24);
  const podY = topY + deckH + podR * 1.45;

  if (spanW > 75) {
    ctx.fillStyle = '#090d14';
    ctx.fillRect(p.x - podSpan * 0.58, topY + deckH, podSpan * 1.16, podR * 2.9);

    for (let i = 0; i < podCount; i += 1) {
      const lx = p.x - podSpan * 0.5 + (podSpan * i) / (podCount - 1);
      const isLitRed = !lightsGo && i < lightsLit;
      const isLitGreen = lightsGo;

      if (isLitRed || isLitGreen) {
        const glow = ctx.createRadialGradient(lx, podY, 1, lx, podY, podR * 2.4);
        glow.addColorStop(0, isLitGreen ? 'rgba(68, 255, 136, 0.95)' : 'rgba(255, 52, 42, 0.95)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(lx, podY, podR * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isLitGreen ? '#38ff7a' : isLitRed ? '#ff382e' : '#2a2f3d';
      ctx.beginPath();
      ctx.arc(lx, podY, podR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function renderTracksideProps(ctx, seg, p, track) {
  if (seg.brakeBoard) {
    const side = seg.brakeBoard.side;
    const bx = p.x + side * p.w * 1.24;
    const bw = Math.max(6, p.w * 0.22);
    const bh = bw * 0.85;
    const postH = bh * 0.7;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(bx - bw * 0.08, p.y - postH, bw * 0.16, postH);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(bx - bw * 0.5, p.y - postH - bh, bw, bh);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = Math.max(1.5, bw * 0.1);
    ctx.strokeRect(bx - bw * 0.5, p.y - postH - bh, bw, bh);
    if (bw > 22) {
      ctx.fillStyle = '#111827';
      ctx.font = `900 ${Math.max(8, Math.round(bh * 0.52))}px "Segoe UI", Arial, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(seg.brakeBoard.label, bx, p.y - postH - bh * 0.5);
    }
  }

  if (seg.chevronDir !== 0) {
    const side = -seg.chevronDir;
    const cx = p.x + side * p.w * 1.24;
    const cw = Math.max(6, p.w * 0.22);
    const ch = cw * 0.72;
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cx - cw * 0.5, p.y - ch * 1.35, cw, ch);
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    const arrowDir = seg.chevronDir;
    ctx.moveTo(cx - arrowDir * cw * 0.22, p.y - ch * 1.2);
    ctx.lineTo(cx + arrowDir * cw * 0.22, p.y - ch * 0.85);
    ctx.lineTo(cx - arrowDir * cw * 0.22, p.y - ch * 0.5);
    ctx.lineTo(cx - arrowDir * cw * 0.04, p.y - ch * 0.85);
    ctx.closePath();
    ctx.fill();
  }

  for (const prop of seg.props) {
    const px = p.x + prop.side * p.w * prop.offset;
    const unit = p.w * 0.24;
    if (unit < 2.2) continue;

    if (prop.kind === 'cypress') {
      ctx.fillStyle = '#5c4028';
      ctx.fillRect(px - unit * 0.1, p.y - unit * 0.5, unit * 0.2, unit * 0.5);
      ctx.fillStyle = '#1b4332';
      ctx.beginPath();
      ctx.ellipse(px, p.y - unit * 1.4, unit * 0.36, unit * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'palm') {
      ctx.strokeStyle = '#6f4e37';
      ctx.lineWidth = Math.max(2, unit * 0.16);
      ctx.beginPath();
      ctx.moveTo(px, p.y);
      ctx.quadraticCurveTo(px - unit * 0.2, p.y - unit * 1.2, px + unit * 0.15, p.y - unit * 2.1);
      ctx.stroke();
      ctx.fillStyle = '#2d6a4f';
      for (let a = -2; a <= 2; a += 1) {
        ctx.beginPath();
        ctx.ellipse(px + unit * 0.15 + a * unit * 0.35, p.y - unit * 2.05, unit * 0.45, unit * 0.14, a * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (prop.kind === 'basalt') {
      ctx.fillStyle = '#2d1c1b';
      ctx.beginPath();
      ctx.moveTo(px - unit * 0.8, p.y);
      ctx.lineTo(px - unit * 0.35, p.y - unit * 2.0);
      ctx.lineTo(px + unit * 0.25, p.y - unit * 1.6);
      ctx.lineTo(px + unit * 0.75, p.y);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'lamp') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(px - unit * 0.06, p.y - unit * 2.2, unit * 0.12, unit * 2.2);
      const armDir = -prop.side;
      ctx.fillRect(px, p.y - unit * 2.2, armDir * unit * 0.65, unit * 0.1);
      const lx = px + armDir * unit * 0.6;
      const ly = p.y - unit * 2.12;
      ctx.fillStyle = '#9ef7ff';
      ctx.beginPath();
      ctx.arc(lx, ly, Math.max(2, unit * 0.14), 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'pylon') {
      const pylonW = Math.max(3, unit * 0.24);
      const pylonH = unit * 3.6;
      const topY = p.y - pylonH;
      ctx.fillStyle = track.id === 'viaduct' ? '#1e3a5f' : '#94a3b8';
      ctx.fillRect(px - pylonW * 0.5, topY, pylonW, pylonH);
      ctx.fillStyle = track.minimapColor;
      ctx.fillRect(px - pylonW * 0.5, topY + unit * 0.15, pylonW, unit * 0.26);
      if (track.id === 'viaduct' && unit > 5) {
        const deckEdgeX = p.x + prop.side * p.w * 1.05;
        ctx.strokeStyle = 'rgba(110, 236, 255, 0.34)';
        ctx.lineWidth = Math.max(1, unit * 0.05);
        ctx.beginPath();
        ctx.moveTo(px, topY + unit * 0.25);
        ctx.lineTo(deckEdgeX, p.y);
        ctx.moveTo(px, topY + unit * 0.85);
        ctx.lineTo(px + prop.side * p.w * 0.25, p.y);
        ctx.stroke();
      }
    } else if (prop.kind === 'grandstand') {
      const gw = unit * 2.8;
      const gh = unit * 1.7;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(px - gw * 0.4, p.y - gh, gw, gh);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(px - gw * 0.4, p.y - gh, gw, gh * 0.18);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px - gw * 0.35, p.y - gh * 0.68, gw * 0.9, gh * 0.16);
      ctx.fillRect(px - gw * 0.35, p.y - gh * 0.38, gw * 0.9, gh * 0.16);
    } else if (prop.kind === 'banner') {
      const bw = unit * 1.8;
      const bh = unit * 0.72;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - bw * 0.5, p.y - bh * 1.4, bw, bh);
      ctx.fillStyle = track.minimapColor;
      ctx.fillRect(px - bw * 0.5, p.y - bh * 1.4, bw, bh * 0.22);
    } else if (prop.kind === 'beacon') {
      ctx.fillStyle = '#ff6d2e';
      ctx.fillRect(px - unit * 0.08, p.y - unit * 1.6, unit * 0.16, unit * 1.6);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(px, p.y - unit * 1.65, Math.max(2, unit * 0.18), 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'tower') {
      ctx.fillStyle = '#0f1d38';
      ctx.fillRect(px - unit * 0.7, p.y - unit * 4.4, unit * 1.4, unit * 4.4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(px - unit * 0.5, p.y - unit * 4.0, unit * 1.0, unit * 0.14);
    }
  }
}

export function renderSpeedLines(ctx, speedRatio, boostActive) {
  if (speedRatio < 0.58 && !boostActive) return;
  const intensity = boostActive ? 0.42 : (speedRatio - 0.58) * 0.85;
  ctx.save();
  ctx.strokeStyle = boostActive ? `rgba(110, 236, 255, ${intensity * 0.6})` : `rgba(255, 255, 255, ${intensity * 0.45})`;
  ctx.lineWidth = boostActive ? 2.4 : 1.6;
  const count = boostActive ? 34 : 24;

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + (speedRatio * 0.7);
    const innerR = 390 + (i % 4) * 45;
    const outerR = innerR + 130 + intensity * 120;
    ctx.beginPath();
    ctx.moveTo(HALF_W + Math.cos(angle) * innerR, HALF_H + Math.sin(angle) * innerR * 0.65);
    ctx.lineTo(HALF_W + Math.cos(angle) * outerR, HALF_H + Math.sin(angle) * outerR * 0.65);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderRoadSegments(ctx, world, player, rivals, particles, startState, cameraOffsetX = 0) {
  const { segments, segmentCount, totalLength, track } = world;
  const camZ = (player.z - PLAYER_REL_Z + totalLength) % totalLength;
  const baseIdx = Math.floor(camZ / SEGMENT_LENGTH) % segmentCount;
  const basePercent = (camZ % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  const baseSeg = segments[baseIdx];
  const baseHeight = baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePercent;
  const camY = baseHeight + CAMERA_HEIGHT;

  // Pre-integrate curve offsets so camX aligns smoothly with player car plane.
  let x = 0;
  let dx = -(baseSeg.curve * basePercent);
  const rawSteps = [];
  const playerStepIdx = Math.round(PLAYER_REL_Z / SEGMENT_LENGTH);
  let roadXAtPlayer = 0;

  for (let n = 0; n < DRAW_DISTANCE; n += 1) {
    const segIdx = (baseIdx + n) % segmentCount;
    const seg = segments[segIdx];
    const x1 = x;
    const x2 = x + dx;
    if (n === playerStepIdx) {
      roadXAtPlayer = x1;
    }
    rawSteps.push({
      n,
      segIdx,
      seg,
      x1,
      x2,
      relZ1: (n - basePercent) * SEGMENT_LENGTH,
      relZ2: (n + 1 - basePercent) * SEGMENT_LENGTH,
    });
    x += dx;
    dx += seg.curve;
  }

  const camX = roadXAtPlayer * 0.74 + player.x * ROAD_HALF_WIDTH * 0.86 + cameraOffsetX * ROAD_HALF_WIDTH;

  // Forward projection pass + hill occlusion clip tracking.
  let clipBottom = CANVAS_H;
  let highestRoadY = HORIZON_Y;
  const projected = [];

  for (let i = 0; i < rawSteps.length; i += 1) {
    const s = rawSteps[i];
    if (s.relZ2 <= 25) continue;

    let z1 = s.relZ1;
    let x1 = s.x1;
    let y1 = s.seg.y1;
    if (z1 < 25) {
      const t = (25 - z1) / (s.relZ2 - z1);
      z1 = 25;
      x1 = s.x1 + (s.x2 - s.x1) * t;
      y1 = s.seg.y1 + (s.seg.y2 - s.seg.y1) * t;
    }

    const p1 = projectPoint(x1, y1, z1, camX, camY);
    const p2 = projectPoint(s.x2, s.seg.y2, s.relZ2, camX, camY);
    if (p2.y < highestRoadY) highestRoadY = p2.y;

    const visible = p2.y < clipBottom && p1.y > p2.y;
    projected.push({
      ...s,
      p1,
      p2,
      visible,
      clipBottom,
    });
    if (p2.y < clipBottom) clipBottom = p2.y;
  }

  renderSkyAndHorizon(ctx, track, player.steerInput * 0.35 + baseSeg.curve * 0.08, highestRoadY);

  // Build map from segment index to rivals currently on that segment.
  const rivalsBySeg = new Map();
  for (const rival of rivals) {
    const rSegIdx = Math.floor(rival.z / SEGMENT_LENGTH) % segmentCount;
    if (!rivalsBySeg.has(rSegIdx)) rivalsBySeg.set(rSegIdx, []);
    rivalsBySeg.get(rSegIdx).push(rival);
  }

  // Build map from segment index to tire skid marks.
  const skidsBySeg = new Map();
  for (const mark of particles.skidMarks) {
    const mSegIdx = Math.floor(mark.z / SEGMENT_LENGTH) % segmentCount;
    if (!skidsBySeg.has(mSegIdx)) skidsBySeg.set(mSegIdx, []);
    skidsBySeg.get(mSegIdx).push(mark);
  }

  let playerProjected = {
    x: HALF_W + (CAMERA_DEPTH / PLAYER_REL_Z) * (roadXAtPlayer + player.x * ROAD_HALF_WIDTH - camX) * HALF_W,
    y: 618,
    scale: CAMERA_DEPTH / PLAYER_REL_Z,
  };

  // Back-to-front painter's pass.
  for (let i = projected.length - 1; i >= 0; i -= 1) {
    const item = projected[i];
    const { seg, p1, p2, visible } = item;

    if (item.n === playerStepIdx) {
      const segT = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
      playerProjected = {
        x: HALF_W + (CAMERA_DEPTH / PLAYER_REL_Z) * (roadXAtPlayer + player.x * ROAD_HALF_WIDTH - camX) * HALF_W,
        y: p1.y + (p2.y - p1.y) * segT,
        scale: p1.scale,
      };
    }

    if (visible) {
      const alt = Math.floor(seg.index / 3) % 2 === 0;
      const grassColor = seg.isBridge ? (alt ? '#0a1628' : '#081222') : (alt ? track.grassA : track.grassB);
      if (track.id === 'solstice' && !seg.isBridge) {
        // Coastal ocean left of the highway embankment, lush grassy cliffs on the right
        const seaEdge = Math.max(0, p1.x - p1.w * 1.62);
        ctx.fillStyle = alt ? '#185e7c' : '#14526e';
        ctx.fillRect(0, p2.y, seaEdge, p1.y - p2.y + 1.5);
        ctx.fillStyle = alt ? '#64748b' : '#475569';
        ctx.fillRect(seaEdge, p2.y, Math.max(2, p1.w * 0.08), p1.y - p2.y + 1.5);
        ctx.fillStyle = grassColor;
        ctx.fillRect(Math.max(0, p1.x - p1.w * 1.54), p2.y, CANVAS_W, p1.y - p2.y + 1.5);
      } else {
        ctx.fillStyle = grassColor;
        ctx.fillRect(0, p2.y, CANVAS_W, p1.y - p2.y + 1.5);
        if (track.id === 'caldera' && seg.index % 9 === 0) {
          ctx.fillStyle = 'rgba(255, 96, 28, 0.24)';
          ctx.fillRect(0, p2.y, Math.max(0, p1.x - p1.w * 1.85), Math.max(1.5, (p1.y - p2.y) * 0.65));
          ctx.fillRect(Math.min(CANVAS_W, p1.x + p1.w * 1.85), p2.y, CANVAS_W, Math.max(1.5, (p1.y - p2.y) * 0.65));
        }
      }

      // Gravel shoulders & Guardrails
      drawPolygon(ctx, p1.x, p1.y, p1.w * 1.56, p2.x, p2.y, p2.w * 1.56, alt ? track.shoulderA : track.shoulderB);
      drawStripQuad(ctx, p1.x - p1.w * 1.62, p1.x - p1.w * 1.54, p1.y, p2.x - p2.w * 1.62, p2.x - p2.w * 1.54, p2.y, track.railColor);
      drawStripQuad(ctx, p1.x + p1.w * 1.54, p1.x + p1.w * 1.62, p1.y, p2.x + p2.w * 1.54, p2.x + p2.w * 1.62, p2.y, track.railColor);

      // Asphalt carriageway
      const roadColor = alt ? track.asphaltA : track.asphaltB;
      drawPolygon(ctx, p1.x, p1.y, p1.w, p2.x, p2.y, p2.w, roadColor);

      // Subtle darkened rubber racing line guiding into corners
      const lineX1 = p1.x + seg.racingLineX * p1.w;
      const lineX2 = p2.x + seg.racingLineX * p2.w;
      drawPolygon(ctx, lineX1, p1.y, p1.w * 0.14, lineX2, p2.y, p2.w * 0.14, 'rgba(12, 16, 24, 0.28)');

      // Raised apex curbs (always visible on corners, alternating red/white or biome color)
      const curbColor = alt ? track.curbA : track.curbB;
      drawPolygon(ctx, p1.x - p1.w * 1.03, p1.y, p1.w * 0.08, p2.x - p2.w * 1.03, p2.y, p2.w * 0.08, curbColor);
      drawPolygon(ctx, p1.x + p1.w * 1.03, p1.y, p1.w * 0.08, p2.x + p2.w * 1.03, p2.y, p2.w * 0.08, curbColor);

      // Center dashed markings
      if (alt && !seg.isFinish) {
        drawPolygon(ctx, p1.x, p1.y, p1.w * 0.022, p2.x, p2.y, p2.w * 0.022, 'rgba(241, 245, 249, 0.65)');
      }

      // Checkered Start/Finish Line strip
      if (seg.isFinish) {
        const cols = 12;
        for (let c = 0; c < cols; c += 1) {
          const t0 = -1 + (2 * c) / cols;
          const t1 = -1 + (2 * (c + 1)) / cols;
          const cellColor = (c + seg.index) % 2 === 0 ? '#f8fafc' : '#111827';
          drawStripQuad(
            ctx,
            p1.x + p1.w * t0,
            p1.x + p1.w * t1,
            p1.y,
            p2.x + p2.w * t0,
            p2.x + p2.w * t1,
            p2.y,
            cellColor,
          );
        }
      }

      // Staggered starting grid boxes behind finish line
      if (seg.isGrid && seg.index % 6 === 0) {
        const boxSide = (seg.index / 6) % 2 === 0 ? -0.36 : 0.36;
        const bx1 = p1.x + p1.w * boxSide;
        const bx2 = p2.x + p2.w * boxSide;
        drawStripQuad(ctx, bx1 - p1.w * 0.16, bx1 + p1.w * 0.16, p1.y, bx2 - p2.w * 0.16, bx2 + p2.w * 0.16, p2.y, 'rgba(248, 250, 252, 0.58)');
        drawStripQuad(ctx, bx1 - p1.w * 0.12, bx1 + p1.w * 0.12, p1.y, bx2 - p2.w * 0.12, bx2 + p2.w * 0.12, p2.y, roadColor);
      }

      // Persistent road-anchored drift skid marks
      const segSkids = skidsBySeg.get(seg.index);
      if (segSkids) {
        for (const mark of segSkids) {
          const skColor = `rgba(10, 12, 16, ${mark.alpha})`;
          drawPolygon(ctx, p1.x + p1.w * mark.leftX, p1.y, p1.w * 0.036, p2.x + p2.w * mark.leftX, p2.y, p2.w * 0.036, skColor);
          drawPolygon(ctx, p1.x + p1.w * mark.rightX, p1.y, p1.w * 0.036, p2.x + p2.w * mark.rightX, p2.y, p2.w * 0.036, skColor);
        }
      }
    }

    // Clipped sprites, props, gantry, and rival cars for this segment
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, CANVAS_W, item.clipBottom);
    ctx.clip();

    renderTracksideProps(ctx, seg, p1, track);
    if (seg.index === 1) {
      renderStartFinishGantry(ctx, p1, p1.scale, track, startState);
    }

    const segRivals = rivalsBySeg.get(seg.index);
    if (segRivals && item.n >= 2) {
      for (const rival of segRivals) {
        const segT = (rival.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
        const rx = p1.x + (p2.x - p1.x) * segT + (p1.w + (p2.w - p1.w) * segT) * rival.x;
        const ry = p1.y + (p2.y - p1.y) * segT;
        const rw = (p1.w + (p2.w - p1.w) * segT) * 0.52;
        if (rw >= 14 && rw <= 240) {
          drawCarSilhouette(ctx, rival.spec, {
            cx: rx,
            baseY: ry,
            width: rw,
            driftAngle: rival.driftAngle,
            braking: rival.braking,
            speedRatio: rival.speed / rival.spec.maxSpeed,
            tag: rw > 42 && ry < CANVAS_H - 40 ? rival.tag : null,
          });
        }
      }
    }
    ctx.restore();
  }

  return playerProjected;
}

export class RaceRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  drawParticleBatch(ctx, particles, layer) {
    for (const p of particles.particles) {
      if ((p.layer || 'front') !== layer) continue;
      const t = p.age / p.life;
      const alpha = Math.max(0, 1 - t);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(1.8, p.size);
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.lineTo(p.sx - p.vx * 0.055, p.sy - p.vy * 0.055);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(1.2, p.size * 0.55), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'flame') {
        const r = Math.max(2, p.size);
        const grad = ctx.createLinearGradient(p.sx, p.sy - r * 0.4, p.sx, p.sy + r * 2.4);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, p.color);
        grad.addColorStop(1, 'rgba(255, 140, 30, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(p.sx - r * 0.65, p.sy);
        ctx.lineTo(p.sx + r * 0.65, p.sy);
        ctx.lineTo(p.sx, p.sy + r * 2.5);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'smoke' || p.kind === 'dust') {
        const rad = Math.max(3, p.size);
        const puff = ctx.createRadialGradient(p.sx, p.sy, rad * 0.15, p.sx, p.sy, rad);
        puff.addColorStop(0, p.color);
        puff.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = puff;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.translate(p.sx, p.sy);
        ctx.rotate(p.age * 8 + p.sx * 0.02);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(1.5, p.size), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  renderFrame(world, player, rivals, particles, startState, hideHeroCar = false, cameraOffsetX = 0) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    const heroPos = renderRoadSegments(ctx, world, player, rivals, particles, startState, cameraOffsetX);
    player.screenX = heroPos.x;
    player.screenY = heroPos.y;

    this.drawParticleBatch(ctx, particles, 'behind');

    // Draw hero car unless title camera intentionally shows grid/pack cleanly
    if (!hideHeroCar) {
      const heroW = Math.max(150, heroPos.scale * ROAD_HALF_WIDTH * HALF_W * 0.52);
      drawCarSilhouette(ctx, player.spec, {
        cx: heroPos.x,
        baseY: heroPos.y,
        width: heroW,
        driftAngle: player.driftAngle,
        steerInput: player.steerInput,
        braking: player.braking,
        speedRatio: player.speed / player.spec.maxSpeed,
        roll: player.steerInput * (player.speed / player.spec.maxSpeed),
      });
    }

    this.drawParticleBatch(ctx, particles, 'front');

    renderSpeedLines(ctx, player.speed / player.spec.maxSpeed, player.apexBoostTimer > 0);
  }
}
