import { AQICategory } from '@/types/air';

/**
 * CPCB Indian National Air Quality Index (NAQI) Breakpoints
 * PM2.5 (24-hr avg, µg/m³):
 * Good: 0 - 30 (AQI 0 - 50)
 * Satisfactory: 31 - 60 (AQI 51 - 100)
 * Moderate: 61 - 90 (AQI 101 - 200)
 * Poor: 91 - 120 (AQI 201 - 300)
 * Very Poor: 121 - 250 (AQI 301 - 400)
 * Severe: 251+ (AQI 401 - 500)
 *
 * PM10 (24-hr avg, µg/m³):
 * Good: 0 - 50 (AQI 0 - 50)
 * Satisfactory: 51 - 100 (AQI 51 - 100)
 * Moderate: 101 - 250 (AQI 101 - 200)
 * Poor: 251 - 350 (AQI 201 - 300)
 * Very Poor: 351 - 430 (AQI 301 - 400)
 * Severe: 431+ (AQI 401 - 500)
 */

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const PM25_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
];

const PM10_BREAKPOINTS: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
];

/**
 * Standard CPCB Linear Interpolation Formula:
 * Ip = [ (I_Hi - I_Lo) / (B_Hi - B_Lo) ] * (Cp - B_Lo) + I_Lo
 */
function calculateSubIndex(concentration: number, breakpoints: Breakpoint[]): number {
  if (concentration < 0) return 0;

  for (const bp of breakpoints) {
    if (concentration >= bp.cLow && concentration <= bp.cHigh) {
      const sub = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (concentration - bp.cLow) + bp.iLow;
      return Math.round(sub);
    }
  }

  // Beyond highest breakpoint, linearly extrapolate up to 500 max cap
  const last = breakpoints[breakpoints.length - 1];
  if (last && concentration > last.cHigh) {
    // Severe / hazardous territory - cap at 500 as standard CPCB index maximum
    return 500;
  }

  return 0;
}

export function getAQICategory(aqi: number): AQICategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

export function calculatePM25SubIndex(pm25: number): number {
  return calculateSubIndex(pm25, PM25_BREAKPOINTS);
}

export function calculatePM10SubIndex(pm10: number): number {
  return calculateSubIndex(pm10, PM10_BREAKPOINTS);
}

export function getDominantPollutant(pm25SubIndex: number, pm10SubIndex: number): 'PM2.5' | 'PM10' {
  return pm25SubIndex >= pm10SubIndex ? 'PM2.5' : 'PM10';
}

export interface AQIResult {
  aqi: number;
  category: AQICategory;
  dominantPollutant: 'PM2.5' | 'PM10';
  pm25SubIndex: number;
  pm10SubIndex: number;
}

/**
 * Compute the Indian NAQI deterministically as the maximum of PM2.5 and PM10 sub-indices
 */
export function calculateIndianAQI(pm25: number, pm10: number): AQIResult {
  const pm25SubIndex = calculateSubIndex(pm25, PM25_BREAKPOINTS);
  const pm10SubIndex = calculateSubIndex(pm10, PM10_BREAKPOINTS);

  let aqi: number;
  let dominantPollutant: 'PM2.5' | 'PM10';

  if (pm25SubIndex >= pm10SubIndex) {
    aqi = pm25SubIndex;
    dominantPollutant = 'PM2.5';
  } else {
    aqi = pm10SubIndex;
    dominantPollutant = 'PM10';
  }

  return {
    aqi,
    category: getAQICategory(aqi),
    dominantPollutant,
    pm25SubIndex,
    pm10SubIndex,
  };
}

/**
 * WHO 2021 Global Air Quality Guidelines:
 * PM2.5 annual average guideline: 5 µg/m³, 24-hr guideline: 15 µg/m³
 * PM10 annual average guideline: 15 µg/m³, 24-hr guideline: 45 µg/m³
 */
export function getWHORatio(pm25: number, pm10: number): {
  pm25Ratio: number;
  pm10Ratio: number;
  pm25Formatted: string;
  pm10Formatted: string;
} {
  const WHO_PM25_24HR = 15;
  const WHO_PM10_24HR = 45;

  const pm25Ratio = Math.max(0, Number((pm25 / WHO_PM25_24HR).toFixed(1)));
  const pm10Ratio = Math.max(0, Number((pm10 / WHO_PM10_24HR).toFixed(1)));

  return {
    pm25Ratio,
    pm10Ratio,
    pm25Formatted: `${pm25Ratio}x WHO 24h limit`,
    pm10Formatted: `${pm10Ratio}x WHO 24h limit`,
  };
}
