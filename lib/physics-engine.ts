import SunCalc from 'suncalc';

export interface PhysicsEngineInput {
  latitude: number;
  longitude: number;
  panelAngle: number;
  cloudCover: number;
  temperature: number;
  timestamp: Date;
}

export interface PredictionResult {
  expectedYield: number;
  cosineLoss: number;
  cloudDerating: number;
  temperatureDerating: number;
  sunElevation: number;
}

// System Constants
const PEAK_CAPACITY_WATTS = 450; // Max output of the panel
const TEMP_COEFF = 0.004;        // 0.4% power loss per °C above STC temperature
const BASE_TEMP = 25;            // Standard Test Condition (STC) reference temperature

/** Minimum allowed temperature derating factor (30% loss cap — real cells rarely drop below this). */
const MIN_TEMP_FACTOR = 0.7;

/** Minimum irradiance fraction from cloud cover — even 100% cloud cover lets ~10% ambient light through. */
const MIN_CLOUD_LIGHT_FACTOR = 0.1;

export function calculateExpectedYield(input: PhysicsEngineInput): PredictionResult {
  const { latitude, longitude, panelAngle, cloudCover, temperature, timestamp } = input;

  // 1. Calculate Sun Position
  // SunCalc returns altitude in radians.
  const sunPos = SunCalc.getPosition(timestamp, latitude, longitude);
  const sunElevationDeg = sunPos.altitude * (180 / Math.PI);
  
  // If the sun is below the horizon, expected yield is 0.
  const isSunBelowHorizon = sunElevationDeg <= 0;
  if (isSunBelowHorizon) {
    return {
      expectedYield: 0,
      cosineLoss: 1, // 100% loss
      cloudDerating: 1,
      temperatureDerating: 1,
      sunElevation: sunElevationDeg,
    };
  }

  // 2. Cosine Loss
  // Simplification: Assume the panel is perfectly facing the sun's azimuth.
  // The AOI (Angle of Incidence) is the difference between sun elevation and panel tilt.
  // panelAngle is typically 0 for flat, 90 for vertical. Sun elevation is 0 at horizon, 90 at zenith.
  // We want the angle between the panel normal and the sun rays.
  // If panel tilt is beta and sun elevation is alpha, and we assume matched azimuth:
  // AOI = | (90 - beta) - alpha | or | 90 - (beta + alpha) | depending on orientation convention.
  // Assuming panel angle is the tilt from horizontal (0 = flat). Panel normal elevation is 90 - panelAngle.
  // AOI = | (90 - panelAngle) - sunElevationDeg |
  const panelNormalElevation = 90 - panelAngle;
  const aoi = Math.abs(panelNormalElevation - sunElevationDeg);
  
  // Convert AOI to radians for cosine calculation
  const aoiRad = aoi * (Math.PI / 180);
  let cosineFactor = Math.cos(aoiRad);

  // If the sun is behind the panel, yield is 0 — clamp to prevent negative output.
  const isPanelFacingAway = cosineFactor < 0;
  if (isPanelFacingAway) cosineFactor = 0;
  
  const cosineLoss = 1 - cosineFactor;

  // 3. Cloud Cover Derating
  // Cloud cover is non-linear. Thick clouds block most direct irradiance.
  // A simple approximation: Factor = 1 - (cloudCover / 100)^1.5
  const cloudFraction = cloudCover / 100;
  const cloudFactor = Math.max(MIN_CLOUD_LIGHT_FACTOR, 1 - Math.pow(cloudFraction, 1.5));
  const cloudDerating = 1 - cloudFactor;

  // 4. Temperature Derating
  // Cell temperature is usually higher than ambient. Approximate: T_cell = T_ambient + (Irradiance / 800) * 20
  // Simplification for here: T_cell ≈ T_ambient + 10 when sun is up.
  const cellTemp = temperature + 10;
  let tempFactor = 1;
  const isCellOverheating = cellTemp > BASE_TEMP;
  if (isCellOverheating) {
    tempFactor = 1 - ((cellTemp - BASE_TEMP) * TEMP_COEFF);
  }
  // Clamp: even the hottest real-world conditions rarely exceed 30% power loss
  tempFactor = Math.max(MIN_TEMP_FACTOR, tempFactor);
  const temperatureDerating = 1 - tempFactor;

  // 5. Final Calculation
  const expectedYield = PEAK_CAPACITY_WATTS * cosineFactor * cloudFactor * tempFactor;

  return {
    expectedYield: Math.max(0, expectedYield),
    cosineLoss,
    cloudDerating,
    temperatureDerating,
    sunElevation: sunElevationDeg,
  };
}
