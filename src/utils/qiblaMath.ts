export const KAABA_COORDS = {
  latitude: 21.422487,
  longitude: 39.826206,
} as const;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Returns great-circle bearing from (lat, lng) toward the Kaaba in degrees [0, 360).
 */
export function calculateQiblaBearing(latitude: number, longitude: number): number {
  const lat1 = latitude * DEG_TO_RAD;
  const lat2 = KAABA_COORDS.latitude * DEG_TO_RAD;
  const dLng = (KAABA_COORDS.longitude - longitude) * DEG_TO_RAD;

  const y = Math.sin(dLng);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLng);
  const bearing = Math.atan2(y, x) * RAD_TO_DEG;
  return normalizeDegrees(bearing);
}

/**
 * Returns Haversine distance in kilometers from (lat, lng) to the Kaaba.
 */
export function calculateDistanceToKaabaKm(latitude: number, longitude: number): number {
  const earthRadiusKm = 6371;
  const dLat = (KAABA_COORDS.latitude - latitude) * DEG_TO_RAD;
  const dLng = (KAABA_COORDS.longitude - longitude) * DEG_TO_RAD;
  const lat1 = latitude * DEG_TO_RAD;
  const lat2 = KAABA_COORDS.latitude * DEG_TO_RAD;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

/**
 * Computes tilt-compensated magnetic heading (0 = North, 90 = East, 180 = South, 270 = West)
 * using Accelerometer (ax, ay, az) and Magnetometer (mx, my, mz).
 */
export function computeTiltCompensatedHeading(
  ax: number,
  ay: number,
  az: number,
  mx: number,
  my: number,
  mz: number
): number {
  const normA = Math.hypot(ax, ay, az);
  if (normA < 1e-4) {
    // Fallback to flat heading if accelerometer is zero
    return normalizeDegrees(Math.atan2(-mx, my) * RAD_TO_DEG);
  }

  const gx = ax / normA;
  const gy = ay / normA;
  const gz = az / normA;

  // Roll and pitch derived from normalized gravity vector
  const roll = Math.atan2(gy, gz);
  const pitch = Math.atan2(-gx, Math.sqrt(gy * gy + gz * gz));

  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);
  const cosRoll = Math.cos(roll);
  const sinRoll = Math.sin(roll);

  // Tilt-compensated horizontal magnetic components
  const xh = mx * cosPitch + mz * sinPitch;
  const yh = mx * sinRoll * sinPitch + my * cosRoll - mz * sinRoll * cosPitch;

  // Standard compass azimuth (East positive, clockwise from North)
  const heading = Math.atan2(-xh, yh) * RAD_TO_DEG;
  return normalizeDegrees(heading);
}

/**
 * Returns shortest signed angular difference from `fromDeg` to `toDeg` in [-180, +180].
 */
export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  let diff = ((toDeg - fromDeg) % 360 + 540) % 360 - 180;
  if (diff === -180) diff = 180;
  return diff;
}

/**
 * Circular exponential smoothing safe across the 359° ↔ 0° wrap boundary.
 */
export function smoothAngle(prevDeg: number, nextDeg: number, alpha = 0.2): number {
  const clampedAlpha = Math.max(0, Math.min(1, alpha));
  const delta = shortestAngleDelta(prevDeg, nextDeg);
  return normalizeDegrees(prevDeg + delta * clampedAlpha);
}

export type MagneticCalibrationStatus = 'good' | 'low' | 'interference';

/**
 * Estimates magnetic field quality using magnitude (µT).
 * Earth's magnetic field is typically ~25–65 µT.
 */
export function getMagneticCalibrationStatus(
  mx: number,
  my: number,
  mz: number
): MagneticCalibrationStatus {
  const magnitude = Math.hypot(mx, my, mz);
  if (magnitude < 15) return 'low';
  if (magnitude > 80) return 'interference';
  return 'good';
}
