// Off-the-road corner HUD canvas overlays + interactive Title/Garage and Finish Podium DOM panels.

import { CARS, CAR_BY_ID } from './cars.js';
import { TOTAL_LAPS, TRACKS } from './tracks.js';
import { drawCarPreview } from './car-sprites.js';

export function formatRaceTime(seconds) {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const hundredths = Math.floor((safe - Math.floor(safe)) * 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
}

function drawRoundedBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderLapPositionBadge(ctx, playerRank, player, raceClock) {
  ctx.save();
  drawRoundedBox(ctx, 24, 20, 268, 86, 12);
  ctx.fillStyle = 'rgba(10, 15, 25, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Position badge
  ctx.fillStyle = '#ff6a38';
  drawRoundedBox(ctx, 34, 30, 80, 66, 9);
  ctx.fill();
  ctx.fillStyle = '#090d14';
  ctx.font = '900 30px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`P${playerRank}`, 74, 54);
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('OF 6', 74, 79);

  // Lap counter + race clock
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8effc';
  ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 128, 46);

  ctx.fillStyle = '#9bb0d0';
  ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(formatRaceTime(raceClock), 128, 76);
  ctx.restore();
}

export function renderTrackMinimap(ctx, world, player, rivals) {
  const { minimap, totalLength, track } = world;
  const boxX = 1094;
  const boxY = 20;
  const boxW = 162;
  const boxH = 128;

  ctx.save();
  drawRoundedBox(ctx, boxX, boxY, boxW, boxH, 12);
  ctx.fillStyle = 'rgba(10, 15, 25, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const pad = 16;
  const mapX = (pt) => boxX + pad + pt.x * (boxW - pad * 2);
  const mapY = (pt) => boxY + pad + pt.y * (boxH - pad * 2 - 10);

  // Circuit outline
  ctx.beginPath();
  minimap.sampled.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(mapX(pt), mapY(pt));
    else ctx.lineTo(mapX(pt), mapY(pt));
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = track.minimapColor;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Start/finish tick
  const sf = minimap.points[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mapX(sf) - 4, mapY(sf) - 2, 8, 4);

  // Rivals
  for (const r of rivals) {
    const idx = Math.floor((r.z / totalLength) * minimap.points.length) % minimap.points.length;
    const pt = minimap.points[idx];
    ctx.fillStyle = r.spec.accentColor;
    ctx.beginPath();
    ctx.arc(mapX(pt), mapY(pt), 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  const pIdx = Math.floor((player.z / totalLength) * minimap.points.length) % minimap.points.length;
  const pPt = minimap.points[pIdx];
  ctx.fillStyle = '#ff5c33';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(mapX(pPt), mapY(pPt), 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#b4c5e0';
  ctx.font = '800 10px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(track.name.toUpperCase(), boxX + boxW * 0.5, boxY + boxH - 9);
  ctx.restore();
}

export function renderSpeedTachometer(ctx, player, startState) {
  const cx = 1172;
  const cy = 626;
  const radius = 78;
  const startAngle = Math.PI * 0.82;
  const endAngle = Math.PI * 2.18;
  const kmh = Math.round(player.speed / 100);

  ctx.save();
  drawRoundedBox(ctx, 1068, 534, 188, 166, 14);
  ctx.fillStyle = 'rgba(10, 15, 25, 0.84)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Base tach arc
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, endAngle);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Optional green launch zone band on grid countdown
  if (startState && !startState.lightsGo) {
    const lzStart = startAngle + (endAngle - startAngle) * 0.64;
    const lzEnd = startAngle + (endAngle - startAngle) * 0.86;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, lzStart, lzEnd);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 11;
    ctx.stroke();
  }

  // Active RPM arc
  const rpmRatio = Math.max(0.06, Math.min(1, player.rpm));
  const curAngle = startAngle + (endAngle - startAngle) * rpmRatio;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, curAngle);
  ctx.strokeStyle = player.apexBoostTimer > 0 ? '#3ce3ff' : rpmRatio > 0.84 ? '#ff493c' : '#ff9838';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Big speed readout + KM/H + Gear
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 40px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`${kmh}`, cx, cy - 6);

  ctx.fillStyle = '#9bb0d0';
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('KM/H', cx, cy + 20);

  // Gear pill
  drawRoundedBox(ctx, cx - 20, cy + 34, 40, 24, 6);
  ctx.fillStyle = player.apexBoostTimer > 0 ? '#3ce3ff' : '#ff6a38';
  ctx.fill();
  ctx.fillStyle = '#090d14';
  ctx.font = '900 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(`G${player.gear}`, cx, cy + 46);
  ctx.restore();
}

export function renderCountdownGantryHud(ctx, startState, player) {
  if (!startState || startState.dismissed) return;
  ctx.save();
  if (!startState.lightsGo) {
    const inZone = player.rpm >= 0.64 && player.rpm <= 0.86;
    drawRoundedBox(ctx, 24, 598, 250, 96, 12);
    ctx.fillStyle = 'rgba(10, 15, 25, 0.86)';
    ctx.fill();
    ctx.strokeStyle = inZone ? '#34d399' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = inZone ? '#34d399' : '#ffd24c';
    ctx.font = '900 15px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(inZone ? 'LAUNCH ZONE READY' : 'HOLD W/UP FOR LAUNCH RPM', 38, 626);
    ctx.fillStyle = '#c4d2e8';
    ctx.font = '600 12px "Segoe UI", Arial, sans-serif';
    ctx.fillText('Release lights inside green RPM band', 38, 650);
    ctx.fillText(`Grid P4 • ${player.spec.name}`, 38, 672);
  }
  ctx.restore();
}

export function renderDiegeticCallout(ctx, player) {
  ctx.save();
  // Bottom-left Apex Charge & Drift indicator (never over road)
  drawRoundedBox(ctx, 24, 616, 224, 80, 12);
  ctx.fillStyle = 'rgba(10, 15, 25, 0.82)';
  ctx.fill();
  ctx.strokeStyle = player.apexBoostTimer > 0 ? '#3ce3ff' : 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#b4c5e0';
  ctx.font = '800 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(player.apexBoostTimer > 0 ? 'APEX EXIT BOOST ACTIVE' : 'APEX EXIT CHARGE', 38, 638);

  drawRoundedBox(ctx, 38, 648, 196, 12, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fill();
  const fillRatio = player.apexBoostTimer > 0 ? player.apexBoostTimer / 1.45 : player.apexCharge;
  if (fillRatio > 0.02) {
    drawRoundedBox(ctx, 38, 648, 196 * Math.min(1, fillRatio), 12, 5);
    ctx.fillStyle = player.apexBoostTimer > 0 ? '#3ce3ff' : '#ffb703';
    ctx.fill();
  }

  ctx.fillStyle = Math.abs(player.driftAngle) > 0.16 ? '#ffd24c' : '#8da2c4';
  ctx.font = '700 11px "Segoe UI", Arial, sans-serif';
  const statusText =
    Math.abs(player.driftAngle) > 0.16
      ? 'DRIFT SLIDE • COUNTERSTEER'
      : player.slipstreamFactor > 0.18
        ? 'SLIPSTREAM DRAFTING'
        : 'WASD/Arrows Steer • Space Drift';
  ctx.fillText(statusText, 38, 678);

  if (player.callout && player.calloutTimer > 0) {
    ctx.textAlign = 'center';
    ctx.font = '900 22px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
    drawRoundedBox(ctx, 490, 110, 300, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#53f3ff';
    ctx.fillText(player.callout, 640, 134);
  }
  ctx.restore();
}

export function renderCornerHud(ctx, world, player, rivals, standings, raceClock, startState) {
  const playerEntry = standings.find((s) => s.isPlayer);
  const rank = playerEntry ? playerEntry.rank : 1;

  renderLapPositionBadge(ctx, rank, player, raceClock);
  renderTrackMinimap(ctx, world, player, rivals);
  renderSpeedTachometer(ctx, player, startState);

  if (startState && !startState.lightsGo) {
    renderCountdownGantryHud(ctx, startState, player);
  } else {
    renderDiegeticCallout(ctx, player);
  }
}

function drawMinimapThumb(canvas, trackWorld) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, w, h);

  const pts = trackWorld.minimap.sampled;
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const x = 10 + pt.x * (w - 20);
    const y = 8 + pt.y * (h - 16);
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.strokeStyle = trackWorld.track.minimapColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  const sf = trackWorld.minimap.points[0];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10 + sf.x * (w - 20) - 3, 8 + sf.y * (h - 16) - 3, 6, 6);
}

export function buildTitleGarageOverlay(uiLayer, state, callbacks) {
  uiLayer.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'title-overlay';

  root.innerHTML = `
    <div class="brand-header">
      <div>
        <div class="brand-title">CRESTLINE <span class="brand-accent">GP</span></div>
        <div class="brand-sub">3-Lap Apex Circuit Championship • Brake Early, Hit The Curb, Hold The Draft</div>
      </div>
      <div class="controls-pill">WASD / Arrows: Drive • Space: Drift • Mouse Drag: Steer • P: Pause • R: Restart</div>
    </div>
    <div>
      <div class="garage-grid">
        <div class="panel-card garage-section">
          <div class="section-label">1. Select Circuit</div>
          <div class="track-cards" id="track-card-list"></div>
        </div>
        <div class="panel-card garage-section">
          <div class="section-label">2. Select Machine</div>
          <div class="car-cards" id="car-card-list"></div>
        </div>
      </div>
      <div class="launch-bar">
        <div class="controls-pill" id="selected-summary"></div>
        <button class="btn-primary" id="start-race-btn">Start 3-Lap Race</button>
      </div>
    </div>
  `;

  uiLayer.appendChild(root);

  const trackList = root.querySelector('#track-card-list');
  const carList = root.querySelector('#car-card-list');
  const summaryEl = root.querySelector('#selected-summary');

  const updateSummary = () => {
    const tr = TRACKS.find((t) => t.id === state.selectedTrackId) || TRACKS[0];
    const cr = CAR_BY_ID[state.selectedCarId] || CARS[0];
    summaryEl.textContent = `${tr.name} (${tr.lengthKm}, Grip ${Math.round(tr.surfaceGrip * 100)}%) • ${cr.name} (${cr.topSpeedKmh} km/h)`;
  };

  for (const trackWorld of state.trackWorlds) {
    const tr = trackWorld.track;
    const btn = document.createElement('button');
    btn.className = `select-card ${tr.id === state.selectedTrackId ? 'active' : ''}`;
    btn.innerHTML = `
      <canvas class="preview-canvas" width="140" height="78"></canvas>
      <div class="card-title">${tr.name}</div>
      <div class="card-meta">${tr.region} • ${tr.difficulty}</div>
    `;
    drawMinimapThumb(btn.querySelector('canvas'), trackWorld);
    btn.addEventListener('click', () => {
      callbacks.onSelectTrack(tr.id);
    });
    trackList.appendChild(btn);
  }

  for (const car of CARS) {
    const btn = document.createElement('button');
    btn.className = `select-card ${car.id === state.selectedCarId ? 'active' : ''}`;
    btn.innerHTML = `
      <canvas class="preview-canvas" width="140" height="78"></canvas>
      <div class="card-title">${car.name}</div>
      <div class="card-meta">${car.classLabel}</div>
      <div class="stat-bars">
        <div class="stat-row"><span>SPD</span><div class="stat-track"><div class="stat-fill" style="width:${car.stats.speed}%"></div></div></div>
        <div class="stat-row"><span>HAND</span><div class="stat-track"><div class="stat-fill" style="width:${car.stats.handling}%"></div></div></div>
        <div class="stat-row"><span>DIRT</span><div class="stat-track"><div class="stat-fill" style="width:${car.stats.gravel}%"></div></div></div>
      </div>
    `;
    drawCarPreview(btn.querySelector('canvas'), car);
    btn.addEventListener('click', () => {
      callbacks.onSelectCar(car.id);
    });
    carList.appendChild(btn);
  }

  updateSummary();
  root.querySelector('#start-race-btn').addEventListener('click', () => {
    callbacks.onStartRace();
  });
}

function ordinalLabel(rank) {
  if (rank === 1) return '1ST PLACE';
  if (rank === 2) return '2ND PLACE';
  if (rank === 3) return '3RD PLACE';
  return `${rank}TH PLACE`;
}

export function buildFinishPodiumOverlay(uiLayer, summary, callbacks) {
  uiLayer.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'podium-overlay';

  const rowsHtml = summary.standings
    .map(
      (entry) => `
      <div class="standing-row ${entry.isPlayer ? 'hero' : ''}">
        <span class="standing-pos">P${entry.rank}</span>
        <span>${entry.name}</span>
        <span class="standing-car">${entry.carName}</span>
        <span class="standing-gap">${entry.rank === 1 ? 'LEADER' : `+${entry.gapSec.toFixed(2)}s`}</span>
      </div>`,
    )
    .join('');

  root.innerHTML = `
    <div class="panel-card podium-card">
      <div class="podium-banner">
        <div>
          <div class="podium-place">${ordinalLabel(summary.playerRank)}</div>
          <div class="podium-track">${summary.trackName} • ${TOTAL_LAPS} Laps Complete</div>
        </div>
        <div class="controls-pill">CHECKERED FLAG</div>
      </div>
      <div class="podium-metrics">
        <div class="metric-box">
          <div class="metric-label">Race Time</div>
          <div class="metric-val">${formatRaceTime(summary.totalTime)}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Best Lap</div>
          <div class="metric-val">${formatRaceTime(summary.bestLapTime || summary.totalTime / TOTAL_LAPS)}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Apex Boosts</div>
          <div class="metric-val">${summary.apexBoosts}x</div>
        </div>
      </div>
      <div class="standings-list">${rowsHtml}</div>
      <div class="podium-actions">
        <button class="btn-primary" id="btn-next-track">Next Track</button>
        <button class="btn-secondary" id="btn-race-again">Race Again</button>
        <button class="btn-secondary" id="btn-garage">Garage</button>
      </div>
    </div>
  `;

  uiLayer.appendChild(root);
  root.querySelector('#btn-next-track').addEventListener('click', () => callbacks.onNextTrack());
  root.querySelector('#btn-race-again').addEventListener('click', () => callbacks.onRaceAgain());
  root.querySelector('#btn-garage').addEventListener('click', () => callbacks.onGarage());
}
