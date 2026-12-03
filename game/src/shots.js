// Deterministic real-simulation scene staging for ?shot=drift|grid|viaduct|finish.

import { CAR_BY_ID } from './cars.js';
import { SEGMENT_LENGTH, TOTAL_LAPS, TRACK_BY_ID, buildTrackGeometry } from './tracks.js';
import { createPlayerCar, stepPlayerPhysics } from './physics.js';
import { computeStandings, createRivalField, stepRivalAI } from './ai.js';
import {
  ParticleSystem,
  emitDriftSmoke,
  emitExhaustFlame,
  emitFinishConfetti,
  emitGravelDust,
  emitScrapeSparks,
  recordSkidMark,
} from './particles.js';

const STEP = 1 / 60;

function autopilotInput(player, world) {
  const { segments, segmentCount } = world;
  const idx = Math.floor(player.z / SEGMENT_LENGTH) % segmentCount;
  const ahead = segments[(idx + 7) % segmentCount];
  const farAhead = segments[(idx + 14) % segmentCount];
  const targetX = farAhead.racingLineX || ahead.racingLineX;
  const steer = Math.max(-1, Math.min(1, (targetX - player.x) * 2.2));
  const heavyCorner = Math.abs(farAhead.curve) > 3.2;
  const tooFast = player.speed > player.spec.maxSpeed * 0.72;
  return {
    throttle: !(heavyCorner && tooFast),
    brake: heavyCorner && tooFast,
    steer,
    drift: Math.abs(ahead.curve) > 2.2 && player.speed > player.spec.maxSpeed * 0.5,
  };
}

export function stageScreenshotScene(shotName, seed = 7) {
  if (shotName === 'grid') {
    const world = buildTrackGeometry(TRACK_BY_ID.caldera);
    const player = createPlayerCar(CAR_BY_ID['bora-rs'], 4);
    const rivals = createRivalField(world, 4);
    const particles = new ParticleSystem();
    particles.reset(seed);

    player.z = world.totalLength - 980;
    player.x = 0.38;
    player.speed = 0;
    player.rpm = 0.77;
    player.gear = 1;
    player.lap = 1;
    player.totalProgress = player.z - world.totalLength;

    // Pack P1/P2/P3 rivals cleanly ahead in contrasting silhouettes (Vortex, Spectre, Kestrel).
    rivals[0].z = world.totalLength - 420;
    rivals[0].x = -0.36;
    rivals[0].totalProgress = rivals[0].z - world.totalLength;

    rivals[2].z = world.totalLength - 650;
    rivals[2].x = 0.36;
    rivals[2].totalProgress = rivals[2].z - world.totalLength;

    rivals[3].z = world.totalLength - 820;
    rivals[3].x = -0.36;
    rivals[3].totalProgress = rivals[3].z - world.totalLength;

    // Put P5 and P6 cleanly behind camera so bottom-left Launch Zone HUD stays completely unobstructed.
    rivals[1].z = world.totalLength - 1880;
    rivals[1].x = -0.36;
    rivals[1].totalProgress = rivals[1].z - world.totalLength;

    rivals[4].z = world.totalLength - 2140;
    rivals[4].x = 0.36;
    rivals[4].totalProgress = rivals[4].z - world.totalLength;

    emitExhaustFlame(particles, 694, 622);
    particles.step(0.03);

    return {
      mode: 'countdown',
      world,
      player,
      rivals,
      particles,
      raceClock: 0,
      startState: { lightsLit: 4, lightsGo: false, dismissed: false },
      standings: computeStandings(player, rivals, world.totalLength),
    };
  }

  if (shotName === 'viaduct') {
    const world = buildTrackGeometry(TRACK_BY_ID.viaduct);
    const player = createPlayerCar(CAR_BY_ID['vortex-f14'], 1);
    const rivals = createRivalField(world, 4);
    const particles = new ParticleSystem();
    particles.reset(seed);

    player.lap = TOTAL_LAPS;
    player.hasCrossedStart = true;
    player.z = 110 * SEGMENT_LENGTH;
    player.x = -0.18;
    player.speed = player.spec.maxSpeed * 0.96;
    player.gear = 6;
    player.rpm = 0.91;
    player.apexBoostTimer = 0.95;
    player.apexBoostCount = 3;
    player.totalProgress = (TOTAL_LAPS - 1) * world.totalLength + player.z;

    for (let i = 0; i < 90; i += 1) {
      stepPlayerPhysics(player, { throttle: true, brake: false, steer: 0.25, drift: false }, world, rivals, particles, STEP);
    }
    player.apexBoostTimer = 0.94;
    player.apexBoostCount = 4;
    player.callout = null;
    player.calloutTimer = 0;
    player.speed = player.spec.maxSpeed * 1.02;

    rivals[2].lap = TOTAL_LAPS;
    rivals[2].hasCrossedStart = true;
    rivals[2].z = (player.z + 1150) % world.totalLength;
    rivals[2].x = 0.32;
    rivals[2].speed = rivals[2].spec.maxSpeed * 0.9;
    rivals[2].totalProgress = (TOTAL_LAPS - 1) * world.totalLength + rivals[2].z;

    rivals[0].lap = TOTAL_LAPS;
    rivals[0].hasCrossedStart = true;
    rivals[0].z = (player.z + 2450) % world.totalLength;
    rivals[0].x = -0.35;
    rivals[0].totalProgress = (TOTAL_LAPS - 1) * world.totalLength + rivals[0].z;

    // Align central afterburner jet directly under Vortex F-14 tailpipe
    emitExhaustFlame(particles, 594, 616);
    emitExhaustFlame(particles, 598, 616);
    emitScrapeSparks(particles, 650, 610, 1, 9);
    particles.step(0.03);

    return {
      mode: 'racing',
      world,
      player,
      rivals,
      particles,
      raceClock: 88.42,
      startState: { lightsLit: 5, lightsGo: true, dismissed: true },
      standings: computeStandings(player, rivals, world.totalLength),
    };
  }

  if (shotName === 'finish') {
    const world = buildTrackGeometry(TRACK_BY_ID.solstice);
    const player = createPlayerCar(CAR_BY_ID['spectre-v12'], 2);
    const rivals = createRivalField(world, 2);
    const particles = new ParticleSystem();
    particles.reset(seed);

    // Position player near finish line while shifting camera right so CRESTLINE GP gantry sits left of Podium card.
    player.lap = TOTAL_LAPS;
    player.hasCrossedStart = true;
    player.z = 140;
    player.x = -0.18;
    player.speed = player.spec.maxSpeed * 0.97;
    player.gear = 6;
    player.rpm = 0.93;
    player.finished = true;
    player.finishRank = 1;
    player.totalRaceTime = 96.42;
    player.bestLapTime = 31.18;
    player.apexBoostCount = 5;
    player.totalProgress = TOTAL_LAPS * world.totalLength + player.z;

    rivals[0].lap = TOTAL_LAPS;
    rivals[0].hasCrossedStart = true;
    rivals[0].z = 920;
    rivals[0].x = 0.34;
    rivals[0].speed = rivals[0].spec.maxSpeed * 0.93;
    rivals[0].totalProgress = TOTAL_LAPS * world.totalLength - 4800;

    rivals[3].lap = TOTAL_LAPS;
    rivals[3].hasCrossedStart = true;
    rivals[3].z = 1650;
    rivals[3].x = -0.45;
    rivals[3].totalProgress = TOTAL_LAPS * world.totalLength - 13200;

    rivals[1].z = world.totalLength - 3600;
    rivals[1].totalProgress = TOTAL_LAPS * world.totalLength - 23800;
    rivals[2].z = world.totalLength - 4200;
    rivals[2].totalProgress = TOTAL_LAPS * world.totalLength - 38400;
    rivals[4].z = world.totalLength - 4800;
    rivals[4].totalProgress = TOTAL_LAPS * world.totalLength - 52600;

    emitExhaustFlame(particles, 375, 616);
    emitFinishConfetti(particles, 64);
    for (let i = 0; i < 20; i += 1) particles.step(0.02);

    const standings = computeStandings(player, rivals, world.totalLength);
    return {
      mode: 'finished',
      world,
      player,
      rivals,
      particles,
      raceClock: 96.42,
      startState: { lightsLit: 5, lightsGo: true, dismissed: true },
      standings,
      cameraOffsetX: 0.78,
      finishSummary: {
        playerRank: 1,
        trackName: world.track.name,
        totalTime: player.totalRaceTime,
        bestLapTime: player.bestLapTime,
        apexBoosts: player.apexBoostCount,
        standings,
      },
    };
  }

  // Default: 'drift' (Cover screenshot) — Solstice Switchback Lap 2/3 signature hairpin drift + rival pack + sparks & smoke
  const world = buildTrackGeometry(TRACK_BY_ID.solstice);
  const player = createPlayerCar(CAR_BY_ID['kestrel-gt'], 4);
  const rivals = createRivalField(world, 4);
  const particles = new ParticleSystem();
  particles.reset(seed);

  // Run real simulation steps from start so lap state, physics, and AI pack behave authentically,
  // then advance to the signature coastal hairpin curve (around segment 275).
  for (let i = 0; i < 60; i += 1) {
    stepPlayerPhysics(player, autopilotInput(player, world), world, rivals, particles, STEP);
    stepRivalAI(rivals, player, world, STEP, i * STEP);
  }

  player.lap = 2;
  player.hasCrossedStart = true;
  player.z = 286 * SEGMENT_LENGTH;
  player.x = -0.28;
  player.speed = player.spec.maxSpeed * 0.72;
  player.gear = 4;
  player.rpm = 0.81;
  player.braking = true;
  player.apexCharge = 0.86;
  player.apexBoostTimer = 0;
  player.callout = null;
  player.calloutTimer = 0;
  player.totalProgress = world.totalLength + player.z;

  // Step through a controlled apex drift onto the inner asphalt line while laying dense curved twin skid marks.
  for (let i = 0; i < 24; i += 1) {
    stepPlayerPhysics(
      player,
      { throttle: true, brake: i < 8, steer: -0.78, drift: true },
      world,
      rivals,
      particles,
      STEP,
    );
    recordSkidMark(particles, player.z, player.x, player.driftAngle);
    recordSkidMark(particles, player.z - 85, player.x + 0.04, player.driftAngle);
  }
  player.x = -0.52;
  player.driftAngle = -0.48;
  player.steerInput = -0.88;
  player.braking = true;
  player.apexCharge = 0.86;
  player.apexBoostTimer = 0;
  player.calloutTimer = 0;

  // Pack rivals right ahead on the sweeping coastal hairpin.
  rivals[0].lap = 2;
  rivals[0].hasCrossedStart = true;
  rivals[0].z = player.z + 1120;
  rivals[0].x = -0.38;
  rivals[0].braking = true;
  rivals[0].driftAngle = -0.28;
  rivals[0].totalProgress = world.totalLength + rivals[0].z;

  rivals[1].lap = 2;
  rivals[1].hasCrossedStart = true;
  rivals[1].z = player.z + 2150;
  rivals[1].x = 0.56;
  rivals[1].braking = true;
  rivals[1].totalProgress = world.totalLength + rivals[1].z;

  rivals[2].lap = 2;
  rivals[2].hasCrossedStart = true;
  rivals[2].z = player.z + 680;
  rivals[2].x = 0.22;
  rivals[2].braking = true;
  rivals[2].totalProgress = world.totalLength + rivals[2].z;

  rivals[3].lap = 2;
  rivals[3].hasCrossedStart = true;
  rivals[3].z = player.z - 1240;
  rivals[3].totalProgress = world.totalLength + rivals[3].z;
  rivals[4].lap = 2;
  rivals[4].hasCrossedStart = true;
  rivals[4].z = player.z - 2100;
  rivals[4].totalProgress = world.totalLength + rivals[4].z;

  emitDriftSmoke(particles, 565, 616, 1, 14);
  emitScrapeSparks(particles, 478, 615, -1, 16);
  emitGravelDust(particles, 795, 515, 6);
  for (let i = 0; i < 6; i += 1) particles.step(0.02);

  return {
    mode: 'racing',
    world,
    player,
    rivals,
    particles,
    raceClock: 46.82,
    startState: { lightsLit: 5, lightsGo: true, dismissed: true },
    standings: computeStandings(player, rivals, world.totalLength),
  };
}
