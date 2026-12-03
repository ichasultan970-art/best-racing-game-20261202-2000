// Game loop, state machine (title, countdown, racing, paused, finished), UI wiring, and ?shot= entry point.

import { CAR_BY_ID } from './cars.js';
import { TRACKS, TRACK_BY_ID, buildTrackGeometry } from './tracks.js';
import { createPlayerCar, stepPlayerPhysics } from './physics.js';
import { computeStandings, createRivalField, stepRivalAI } from './ai.js';
import { ParticleSystem, emitFinishConfetti } from './particles.js';
import { RaceRenderer } from './renderer.js';
import {
  buildFinishPodiumOverlay,
  buildTitleGarageOverlay,
  formatRaceTime,
  renderCornerHud,
} from './hud.js';
import { InputController } from './input.js';
import { RaceAudioEngine } from './audio.js';
import { stageScreenshotScene } from './shots.js';

const FIXED_DT = 1 / 60;

const canvas = document.getElementById('race-canvas');
const uiLayer = document.getElementById('ui-layer');
const renderer = new RaceRenderer(canvas);
const input = new InputController(canvas);
const audio = new RaceAudioEngine();
const particles = new ParticleSystem();

const trackWorlds = TRACKS.map((tr) => buildTrackGeometry(tr));

const app = {
  mode: 'title',
  selectedTrackId: TRACKS[0].id,
  selectedCarId: 'kestrel-gt',
  trackWorlds,
  world: trackWorlds[0],
  player: null,
  rivals: [],
  standings: [],
  raceClock: 0,
  countdownTimer: 0,
  startState: { lightsLit: 0, lightsGo: false, dismissed: false },
  cameraOffsetX: 0,
  finishSummary: null,
  prevBoostCount: 0,
  lastBeepLights: 0,
};

function setupRace(trackId, carId) {
  app.selectedTrackId = trackId;
  app.selectedCarId = carId;
  app.world = app.trackWorlds.find((w) => w.track.id === trackId) || buildTrackGeometry(TRACK_BY_ID[trackId] || TRACKS[0]);
  app.player = createPlayerCar(CAR_BY_ID[carId], 4);
  app.rivals = createRivalField(app.world, 4);
  particles.reset(42);

  app.player.z = app.world.totalLength - 980;
  app.player.totalProgress = app.player.z - app.world.totalLength;
  app.raceClock = 0;
  app.countdownTimer = 2.6;
  app.startState = { lightsLit: 1, lightsGo: false, dismissed: false };
  app.cameraOffsetX = 0;
  app.finishSummary = null;
  app.prevBoostCount = 0;
  app.lastBeepLights = 0;
  app.standings = computeStandings(app.player, app.rivals, app.world.totalLength);
}

function setupTitleAttract() {
  app.mode = 'title';
  setupRace(app.selectedTrackId, app.selectedCarId);
  app.player.z = 220;
  app.player.speed = app.player.spec.maxSpeed * 0.68;
  app.startState = { lightsLit: 5, lightsGo: true, dismissed: true };
  buildTitleGarageOverlay(uiLayer, app, {
    onSelectTrack: (id) => {
      app.selectedTrackId = id;
      setupTitleAttract();
    },
    onSelectCar: (id) => {
      app.selectedCarId = id;
      setupTitleAttract();
    },
    onStartRace: () => startLiveRace(),
  });
}

function startLiveRace() {
  audio.ensureContext();
  setupRace(app.selectedTrackId, app.selectedCarId);
  app.mode = 'countdown';
  uiLayer.innerHTML = '';
}

function showPauseOverlay() {
  uiLayer.innerHTML = `
    <div class="pause-overlay">
      <div class="panel-card pause-card">
        <div class="pause-title">RACE PAUSED</div>
        <div class="pause-sub">${app.world.track.name} • ${app.player.spec.name}</div>
        <div class="pause-actions">
          <button class="btn-primary" id="btn-resume">Resume</button>
          <button class="btn-secondary" id="btn-pause-restart">Restart</button>
          <button class="btn-secondary" id="btn-pause-garage">Garage</button>
        </div>
      </div>
    </div>
  `;
  uiLayer.querySelector('#btn-resume').addEventListener('click', () => {
    app.mode = 'racing';
    uiLayer.innerHTML = '';
  });
  uiLayer.querySelector('#btn-pause-restart').addEventListener('click', () => startLiveRace());
  uiLayer.querySelector('#btn-pause-garage').addEventListener('click', () => setupTitleAttract());
}

function openFinishPodium() {
  app.mode = 'finished';
  app.standings = computeStandings(app.player, app.rivals, app.world.totalLength);
  const playerEntry = app.standings.find((s) => s.isPlayer);
  app.finishSummary = {
    playerRank: playerEntry ? playerEntry.rank : 1,
    trackName: app.world.track.name,
    totalTime: app.player.totalRaceTime,
    bestLapTime: app.player.bestLapTime,
    apexBoosts: app.player.apexBoostCount,
    standings: app.standings,
  };
  emitFinishConfetti(particles, 56);
  buildFinishPodiumOverlay(uiLayer, app.finishSummary, {
    onNextTrack: () => {
      const idx = TRACKS.findIndex((t) => t.id === app.selectedTrackId);
      app.selectedTrackId = TRACKS[(idx + 1) % TRACKS.length].id;
      startLiveRace();
    },
    onRaceAgain: () => startLiveRace(),
    onGarage: () => setupTitleAttract(),
  });
}

input.onAction = (action) => {
  if (action === 'mute') {
    audio.toggleMute();
  } else if (action === 'pause') {
    if (app.mode === 'racing') {
      app.mode = 'paused';
      showPauseOverlay();
    } else if (app.mode === 'paused') {
      app.mode = 'racing';
      uiLayer.innerHTML = '';
    }
  } else if (action === 'restart') {
    if (app.mode === 'racing' || app.mode === 'paused' || app.mode === 'finished') {
      startLiveRace();
    }
  } else if (action === 'confirm') {
    if (app.mode === 'title') startLiveRace();
  }
};

function stepSimulation(dt) {
  if (app.mode === 'title') {
    app.player.z = (app.player.z + app.player.speed * dt) % app.world.totalLength;
    stepRivalAI(app.rivals, app.player, app.world, dt, app.raceClock);
    particles.step(dt);
    audio.updateEngine(0.25, app.player.spec.engineFreqBase, false);
    return;
  }

  if (app.mode === 'paused') {
    audio.updateEngine(0.2, app.player.spec.engineFreqBase, false);
    return;
  }

  const sampled = input.sample();

  if (app.mode === 'countdown') {
    app.countdownTimer -= dt;
    const elapsed = 2.6 - app.countdownTimer;
    const lightsLit = Math.min(5, Math.max(1, Math.floor(elapsed / 0.48) + 1));
    if (lightsLit > app.lastBeepLights) {
      app.lastBeepLights = lightsLit;
      audio.playBeep(440, 0.12, 0.08);
    }
    app.startState.lightsLit = lightsLit;

    const targetRpm = sampled.throttle ? 0.78 + Math.sin(elapsed * 18) * 0.09 : 0.28;
    app.player.rpm += (targetRpm - app.player.rpm) * Math.min(1, 9 * dt);
    audio.updateEngine(app.player.rpm, app.player.spec.engineFreqBase, true);

    if (app.countdownTimer <= 0) {
      app.startState.lightsGo = true;
      app.mode = 'racing';
      audio.playLaunchHorn();
      if (app.player.rpm >= 0.64 && app.player.rpm <= 0.86) {
        app.player.speed = app.player.spec.maxSpeed * 0.32;
        app.player.apexBoostTimer = 0.85;
        app.player.callout = 'PERFECT LAUNCH';
        app.player.calloutTimer = 1.4;
      }
    }
    return;
  }

  if (app.mode === 'racing') {
    app.raceClock += dt;
    if (app.raceClock > 1.4) app.startState.dismissed = true;
    stepPlayerPhysics(app.player, sampled, app.world, app.rivals, particles, dt);
    if (app.player.apexBoostCount > app.prevBoostCount) {
      app.prevBoostCount = app.player.apexBoostCount;
      audio.playBoostChime();
    }
    stepRivalAI(app.rivals, app.player, app.world, dt, app.raceClock);
    particles.step(dt);
    app.standings = computeStandings(app.player, app.rivals, app.world.totalLength);
    audio.updateEngine(app.player.rpm, app.player.spec.engineFreqBase, true);

    if (app.player.finished) {
      openFinishPodium();
    }
    return;
  }

  if (app.mode === 'finished') {
    app.player.speed = Math.max(app.player.spec.maxSpeed * 0.35, app.player.speed - 2500 * dt);
    app.player.z = (app.player.z + app.player.speed * dt) % app.world.totalLength;
    stepRivalAI(app.rivals, app.player, app.world, dt, app.raceClock);
    particles.step(dt);
    audio.updateEngine(0.35, app.player.spec.engineFreqBase, false);
  }
}

function renderAll() {
  renderer.renderFrame(
    app.world,
    app.player,
    app.rivals,
    particles,
    app.startState,
    app.mode === 'title',
    app.cameraOffsetX || (app.mode === 'finished' ? 0.78 : 0),
  );
  if (app.mode === 'countdown' || app.mode === 'racing' || app.mode === 'paused') {
    renderCornerHud(
      renderer.ctx,
      app.world,
      app.player,
      app.rivals,
      app.standings,
      app.raceClock,
      app.startState,
    );
  } else if (app.mode === 'finished') {
    const ctx = renderer.ctx;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 15, 25, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 622, 336, 74, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd34e';
    ctx.font = '900 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(`FINAL • LAP 3/3`, 42, 652);
    ctx.fillStyle = '#e8effc';
    ctx.font = '800 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`${Math.round(app.player.speed / 100)} KM/H • G${app.player.gear} • ${formatRaceTime(app.raceClock)}`, 42, 678);
    ctx.restore();
  }
}

function exposeDebugState() {
  window.__CRESTLINE_STATE__ = () => ({
    mode: app.mode,
    track: app.world.track.id,
    car: app.player.spec.id,
    speedKmh: Math.round(app.player.speed / 100),
    z: Math.round(app.player.z),
    lap: app.player.lap,
    raceClock: Number(app.raceClock.toFixed(2)),
  });
}

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number(params.get('seed') || 7);

if (shotParam) {
  const staged = stageScreenshotScene(shotParam, seedParam);
  app.mode = staged.mode;
  app.world = staged.world;
  app.player = staged.player;
  app.rivals = staged.rivals;
  app.startState = staged.startState;
  app.raceClock = staged.raceClock;
  app.standings = staged.standings;
  app.cameraOffsetX = staged.cameraOffsetX || 0;
  app.finishSummary = staged.finishSummary || null;

  particles.particles = staged.particles.particles;
  particles.skidMarks = staged.particles.skidMarks;

  if (staged.mode === 'finished' && app.finishSummary) {
    buildFinishPodiumOverlay(uiLayer, app.finishSummary, {
      onNextTrack: () => {},
      onRaceAgain: () => {},
      onGarage: () => {},
    });
  } else {
    uiLayer.innerHTML = '';
  }

  renderAll();
  exposeDebugState();
  window.__CRESTLINE_READY__ = true;
} else {
  setupTitleAttract();
  exposeDebugState();
  window.__CRESTLINE_READY__ = true;

  let lastTime = performance.now();
  let acc = 0;

  const tick = (now) => {
    const frameDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    acc += frameDt;
    while (acc >= FIXED_DT) {
      stepSimulation(FIXED_DT);
      acc -= FIXED_DT;
    }
    renderAll();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
