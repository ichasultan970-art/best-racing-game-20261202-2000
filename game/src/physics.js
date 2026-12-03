// Player vehicle dynamics: traction circle, early-braking weight transfer, apex boost, drift, slipstream, and scrapes.

import { ROAD_HALF_WIDTH, SEGMENT_LENGTH, TOTAL_LAPS } from './tracks.js';
import {
  emitDriftSmoke,
  emitExhaustFlame,
  emitGravelDust,
  emitScrapeSparks,
  recordSkidMark,
} from './particles.js';

export function createPlayerCar(carSpec, startRank = 4) {
  const row = Math.floor((startRank - 1) / 2);
  const side = startRank % 2 === 1 ? -0.36 : 0.36;
  return {
    spec: carSpec,
    z: 0,
    prevZ: 0,
    x: side,
    y: 0,
    speed: 0,
    rpm: 0.25,
    gear: 1,
    lap: 1,
    hasCrossedStart: false,
    totalProgress: 0,
    screenX: 640,
    screenY: 618,
    driftAngle: 0,
    steerInput: 0,
    frontLoad: 0.5,
    brakeHeat: 0,
    braking: false,
    earlyBraked: false,
    apexCharge: 0,
    apexBoostTimer: 0,
    apexBoostCount: 0,
    slipstreamFactor: 0,
    scrapeCooldown: 0,
    offRoad: false,
    onCurb: false,
    gridRow: row,
    launchBonus: 0,
    lapTimes: [],
    currentLapTime: 0,
    bestLapTime: null,
    totalRaceTime: 0,
    finished: false,
    finishRank: 0,
    callout: null,
    calloutTimer: 0,
  };
}

export function computeTractionCircle(car, trackGrip) {
  const baseGrip = car.spec.grip * trackGrip;
  const loadBonus = 1 + (car.frontLoad - 0.5) * 0.42;
  return baseGrip * loadBonus;
}

export function applyBrakingWeightTransfer(car, isBraking, dt) {
  const target = isBraking ? 0.88 : 0.46;
  const rate = isBraking ? 7.5 : 4.2;
  car.frontLoad += (target - car.frontLoad) * Math.min(1, rate * dt);
  if (isBraking && car.speed > car.spec.maxSpeed * 0.25) {
    car.brakeHeat = Math.min(1, car.brakeHeat + dt * 2.2);
  } else {
    car.brakeHeat = Math.max(0, car.brakeHeat - dt * 1.4);
  }
}

export function computeApexExitBonus(car, segment, dt) {
  if (!segment || Math.abs(segment.curve) < 1.1) {
    if (car.apexCharge > 0.52 && car.speed > car.spec.maxSpeed * 0.42) {
      car.apexBoostTimer = 1.45;
      car.apexBoostCount += 1;
      car.apexCharge = 0;
      car.callout = 'APEX EXIT BOOST';
      car.calloutTimer = 1.35;
      return true;
    }
    car.apexCharge = Math.max(0, car.apexCharge - dt * 0.4);
    return false;
  }

  const innerDir = segment.curve > 0 ? 1 : -1;
  const nearInnerApex = innerDir > 0 ? car.x > 0.36 && car.x < 1.06 : car.x < -0.36 && car.x > -1.06;
  const controlledSpeed = car.speed <= car.spec.maxSpeed * (0.93 - Math.min(0.28, Math.abs(segment.curve) * 0.045));

  if (nearInnerApex && controlledSpeed) {
    const rate = car.earlyBraked ? 1.55 : 0.95;
    car.apexCharge = Math.min(1, car.apexCharge + dt * rate);
  } else {
    car.apexCharge = Math.max(0, car.apexCharge - dt * 0.2);
  }
  return false;
}

export function computeSlipstreamDraft(car, rivals, totalLength) {
  let bestDraft = 0;
  for (const rival of rivals) {
    let dz = rival.z - car.z;
    if (dz < 0) dz += totalLength;
    if (dz > 220 && dz < 2200) {
      const dx = Math.abs(rival.x - car.x);
      if (dx < 0.36) {
        const strength = (1 - dz / 2200) * (1 - dx / 0.36);
        if (strength > bestDraft) bestDraft = strength;
      }
    }
  }
  car.slipstreamFactor = bestDraft * car.spec.draftGain;
  return car.slipstreamFactor;
}

export function resolveGuardrailScrape(car, particles) {
  if (Math.abs(car.x) <= 1.62) return false;
  const sign = car.x > 0 ? 1 : -1;
  car.x = sign * 1.61;
  car.speed *= 0.84;
  car.driftAngle *= 0.45;
  if (car.scrapeCooldown <= 0) {
    car.scrapeCooldown = 0.08;
    emitScrapeSparks(particles, car.screenX + sign * 48, car.screenY - 12, sign, 10);
  }
  return true;
}

export function stepPlayerPhysics(player, input, world, rivals, particles, dt) {
  const { segments, segmentCount, totalLength, track } = world;
  const segIndex = Math.floor(player.z / SEGMENT_LENGTH) % segmentCount;
  const seg = segments[segIndex];
  const speedRatio = player.speed / player.spec.maxSpeed;

  player.prevZ = player.z;
  player.scrapeCooldown = Math.max(0, player.scrapeCooldown - dt);
  player.calloutTimer = Math.max(0, player.calloutTimer - dt);
  player.apexBoostTimer = Math.max(0, player.apexBoostTimer - dt);

  const throttle = input.throttle ? 1 : 0;
  const brake = input.brake ? 1 : 0;
  const driftHeld = Boolean(input.drift);
  const steer = input.steer;

  player.braking = brake > 0;
  applyBrakingWeightTransfer(player, player.braking, dt);

  if (seg.cornerPhase === 'entry' && player.braking && speedRatio > 0.32) {
    player.earlyBraked = true;
  } else if (!seg.cornerPhase) {
    player.earlyBraked = false;
  }

  const grip = computeTractionCircle(player, track.surfaceGrip);
  const draft = computeSlipstreamDraft(player, rivals, totalLength);
  const boostMult = player.apexBoostTimer > 0 ? 1.14 : 1.0;
  const draftMult = 1 + draft * 0.095;
  const effectiveMaxSpeed = player.spec.maxSpeed * boostMult * draftMult;

  if (throttle) {
    const accelCurve = 1 - Math.min(0.72, speedRatio * 0.72);
    player.speed += player.spec.accel * (0.45 + accelCurve) * boostMult * dt;
  } else if (brake) {
    player.speed -= player.spec.braking * dt;
  } else {
    player.speed -= player.spec.accel * 0.24 * dt;
  }

  player.offRoad = Math.abs(player.x) > 1.02;
  player.onCurb = Math.abs(player.x) > 0.94 && Math.abs(player.x) <= 1.08;

  if (player.offRoad) {
    const gravelFloor = effectiveMaxSpeed * player.spec.gravelRetention;
    if (player.speed > gravelFloor) {
      player.speed -= (player.speed - gravelFloor) * Math.min(1, 2.8 * dt);
    }
    if (player.speed > 4500 && Math.random() < 0.75) {
      emitGravelDust(particles, player.screenX + (player.x > 0 ? 34 : -34), player.screenY, 2);
    }
  }

  player.speed = Math.max(0, Math.min(effectiveMaxSpeed, player.speed));

  const steerSpeedScale = Math.min(1, 0.25 + speedRatio * 1.1);
  const driftTurnMult = driftHeld && speedRatio > 0.34 ? 1.32 : 1.0;
  const lateralRate = player.spec.steering * grip * steerSpeedScale * driftTurnMult;
  player.x += steer * lateralRate * dt;

  // Centrifugal force pushes car wide through bends; early braking reduces pushout.
  const pushoutResistance = Math.min(1.22, grip);
  const centrifugal = (seg.curve * 0.44 * speedRatio * speedRatio) / pushoutResistance;
  player.x -= centrifugal * dt;

  // Drift yaw state and visual tire marks / smoke.
  const targetDrift =
    (driftHeld || Math.abs(seg.curve) > 2.4) && speedRatio > 0.38 && Math.abs(steer) > 0.1
      ? steer * (driftHeld ? 0.44 : 0.24)
      : 0;
  player.driftAngle += (targetDrift - player.driftAngle) * Math.min(1, 8.5 * dt);

  if (Math.abs(player.driftAngle) > 0.16 && player.speed > 7500) {
    player.speed *= 1 - (1 - player.spec.driftCarry) * 0.45 * dt;
    recordSkidMark(particles, player.z, player.x, player.driftAngle);
    emitDriftSmoke(particles, player.screenX, player.screenY, -Math.sign(player.driftAngle), 2);
  }

  if (player.apexBoostTimer > 0 && Math.random() < 0.85) {
    emitExhaustFlame(particles, player.screenX, player.screenY);
  }

  // Car-to-car contact with rivals.
  for (const rival of rivals) {
    let dz = Math.abs(rival.z - player.z);
    if (dz > totalLength * 0.5) dz = totalLength - dz;
    if (dz < 175 && Math.abs(rival.x - player.x) < 0.34) {
      const pushDir = player.x >= rival.x ? 1 : -1;
      player.x += pushDir * 0.08;
      rival.x -= pushDir * 0.06;
      player.speed *= 0.965;
      if (player.scrapeCooldown <= 0) {
        player.scrapeCooldown = 0.12;
        emitScrapeSparks(particles, player.screenX - pushDir * 44, player.screenY - 12, -pushDir, 7);
      }
    }
  }

  resolveGuardrailScrape(player, particles);
  computeApexExitBonus(player, seg, dt);

  // Advance distance along track & track lap wraps.
  const prevDist = player.z;
  player.z += player.speed * dt;
  player.currentLapTime += dt;
  player.totalRaceTime += dt;

  if (player.z >= totalLength) {
    player.z -= totalLength;
    if (!player.hasCrossedStart && prevDist > totalLength * 0.75) {
      player.hasCrossedStart = true;
      player.currentLapTime = 0;
    } else if (prevDist > totalLength * 0.65) {
      player.lapTimes.push(player.currentLapTime);
      if (player.bestLapTime === null || player.currentLapTime < player.bestLapTime) {
        player.bestLapTime = player.currentLapTime;
      }
      player.currentLapTime = 0;
      if (player.lap >= TOTAL_LAPS) {
        player.finished = true;
      } else {
        player.lap += 1;
        player.callout = player.lap === TOTAL_LAPS ? 'FINAL LAP' : `LAP ${player.lap}/${TOTAL_LAPS}`;
        player.calloutTimer = 1.6;
      }
    }
  }

  const nextSeg = segments[Math.floor(player.z / SEGMENT_LENGTH) % segmentCount];
  const segT = (player.z % SEGMENT_LENGTH) / SEGMENT_LENGTH;
  player.y = nextSeg.y1 + (nextSeg.y2 - nextSeg.y1) * segT;
  const lapBase = player.hasCrossedStart ? player.lap - 1 : -1;
  player.totalProgress = lapBase * totalLength + player.z;

  // Gearbox + engine RPM readout.
  const gearStep = 1 / 6;
  player.gear = Math.min(6, Math.max(1, Math.floor(speedRatio / gearStep) + 1));
  const inGearRatio = (speedRatio - (player.gear - 1) * gearStep) / gearStep;
  player.rpm = Math.min(0.98, Math.max(0.24, 0.34 + inGearRatio * 0.62));
  player.steerInput = steer;
}
