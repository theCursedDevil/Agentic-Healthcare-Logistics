/** Standard INR per km by transport type (mirrors Python scam_detector). */
const RATE_PER_KM = { train: 0.55, bus: 1.20, auto: 12.0, cab: 14.0, combo: 8.0 };
const FIXED       = { train: 30,   bus: 20,   auto: 0,    cab: 50,   combo: 25  };
const SCAM_PCT    = 25; // flag threshold

export function standardFare(type, distanceKm) {
  const rate  = RATE_PER_KM[type] ?? 1.5;
  const fixed = FIXED[type] ?? 0;
  return Math.round(rate * distanceKm + fixed);
}

export function isScamFare(actualFare, type, distanceKm) {
  const std = standardFare(type, distanceKm);
  return std > 0 && ((actualFare - std) / std) * 100 > SCAM_PCT;
}

export function scamPercent(actualFare, type, distanceKm) {
  const std = standardFare(type, distanceKm);
  if (std <= 0) return 0;
  return Math.round(((actualFare - std) / std) * 100);
}

/** Format INR currency */
export function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 0,
  }).format(amount);
}
