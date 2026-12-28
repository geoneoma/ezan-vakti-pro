import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  computeTiltCompensatedHeading,
  getMagneticCalibrationStatus,
  shortestAngleDelta,
  smoothAngle,
} from '../src/utils/qiblaMath.ts';

test('calculateQiblaBearing returns accurate bearings for Turkish cities', () => {
  const istanbul = calculateQiblaBearing(41.0151, 28.9795);
  assert.ok(istanbul > 151 && istanbul < 153, `Expected Istanbul ~151.6, got ${istanbul}`);

  const ankara = calculateQiblaBearing(39.9208, 32.8541);
  assert.ok(ankara > 159 && ankara < 162, `Expected Ankara ~160.3, got ${ankara}`);

  const izmir = calculateQiblaBearing(38.4192, 27.1287);
  assert.ok(izmir > 142.5 && izmir < 145, `Expected Izmir ~143.7, got ${izmir}`);
});

test('calculateDistanceToKaabaKm returns accurate distance for Istanbul', () => {
  const dist = calculateDistanceToKaabaKm(41.0151, 28.9795);
  assert.ok(dist > 2380 && dist < 2415, `Expected ~2395 km, got ${dist}`);
});

test('computeTiltCompensatedHeading returns normalized degree range [0, 360)', () => {
  // Flat device pointing North (magnetic field along +Y)
  const north = computeTiltCompensatedHeading(0, 0, 9.8, 0, 45, -20);
  assert.ok(north >= 0 && north < 360);
  assert.ok(north < 2 || north > 358, `Expected ~0 deg, got ${north}`);

  // Flat device with slight tilt still produces valid normalized heading
  const tilted = computeTiltCompensatedHeading(1.5, -1.2, 9.5, 25, 30, -15);
  assert.ok(Number.isFinite(tilted) && tilted >= 0 && tilted < 360);
});

test('shortestAngleDelta and smoothAngle handle 359 <-> 0 wrap correctly', () => {
  assert.equal(shortestAngleDelta(358, 2), 4);
  assert.equal(shortestAngleDelta(2, 358), -4);
  assert.equal(shortestAngleDelta(10, 10), 0);

  const smoothed = smoothAngle(358, 2, 0.5);
  assert.ok(smoothed < 1 || smoothed > 359, `Expected ~0 deg, got ${smoothed}`);
});

test('getMagneticCalibrationStatus classifies field strength correctly', () => {
  assert.equal(getMagneticCalibrationStatus(0, 5, 2), 'low');
  assert.equal(getMagneticCalibrationStatus(20, 30, 20), 'good');
  assert.equal(getMagneticCalibrationStatus(80, 60, 40), 'interference');
});
