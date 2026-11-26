import { describe, it, expect } from 'vitest';
import {
  calculateIndianAQI,
  getAQICategory,
  getWHORatio,
} from '@/lib/aqi/calculator';

describe('CPCB Indian AQI Calculator & Breakpoints', () => {
  it('should categorize Good AQI (0 - 50)', () => {
    expect(getAQICategory(0)).toBe('Good');
    expect(getAQICategory(30)).toBe('Good');
    expect(getAQICategory(50)).toBe('Good');
  });

  it('should categorize Satisfactory AQI (51 - 100)', () => {
    expect(getAQICategory(51)).toBe('Satisfactory');
    expect(getAQICategory(75)).toBe('Satisfactory');
    expect(getAQICategory(100)).toBe('Satisfactory');
  });

  it('should categorize Moderate AQI (101 - 200)', () => {
    expect(getAQICategory(101)).toBe('Moderate');
    expect(getAQICategory(150)).toBe('Moderate');
    expect(getAQICategory(200)).toBe('Moderate');
  });

  it('should categorize Poor AQI (201 - 300)', () => {
    expect(getAQICategory(201)).toBe('Poor');
    expect(getAQICategory(250)).toBe('Poor');
    expect(getAQICategory(300)).toBe('Poor');
  });

  it('should categorize Very Poor AQI (301 - 400)', () => {
    expect(getAQICategory(301)).toBe('Very Poor');
    expect(getAQICategory(350)).toBe('Very Poor');
    expect(getAQICategory(400)).toBe('Very Poor');
  });

  it('should categorize Severe AQI (401 - 500+)', () => {
    expect(getAQICategory(401)).toBe('Severe');
    expect(getAQICategory(480)).toBe('Severe');
    expect(getAQICategory(500)).toBe('Severe');
  });

  it('calculates deterministic sub-index and picks dominant pollutant correctly', () => {
    // Case 1: PM2.5 is dominant (PM2.5 = 150 µg/m³ => Very Poor; PM10 = 80 => Satisfactory)
    const result1 = calculateIndianAQI(150, 80);
    expect(result1.dominantPollutant).toBe('PM2.5');
    expect(result1.category).toBe('Very Poor');
    expect(result1.aqi).toBeGreaterThanOrEqual(301);
    expect(result1.aqi).toBeLessThanOrEqual(400);

    // Case 2: PM10 is dominant (PM10 = 300 µg/m³ => Poor; PM2.5 = 20 => Good)
    const result2 = calculateIndianAQI(20, 300);
    expect(result2.dominantPollutant).toBe('PM10');
    expect(result2.category).toBe('Poor');
    expect(result2.aqi).toBeGreaterThanOrEqual(201);
    expect(result2.aqi).toBeLessThanOrEqual(300);
  });

  it('handles boundary concentration values cleanly', () => {
    // At PM2.5 = 30 µg/m³ -> AQI exactly 50 (Good)
    const resGood = calculateIndianAQI(30, 10);
    expect(resGood.aqi).toBe(50);
    expect(resGood.category).toBe('Good');

    // At PM2.5 = 60 µg/m³ -> AQI exactly 100 (Satisfactory)
    const resSat = calculateIndianAQI(60, 20);
    expect(resSat.aqi).toBe(100);
    expect(resSat.category).toBe('Satisfactory');

    // At PM2.5 = 90 µg/m³ -> AQI exactly 200 (Moderate)
    const resMod = calculateIndianAQI(90, 50);
    expect(resMod.aqi).toBe(200);
    expect(resMod.category).toBe('Moderate');

    // At PM2.5 = 120 µg/m³ -> AQI exactly 300 (Poor)
    const resPoor = calculateIndianAQI(120, 50);
    expect(resPoor.aqi).toBe(300);
    expect(resPoor.category).toBe('Poor');

    // At PM2.5 = 250 µg/m³ -> AQI exactly 400 (Very Poor)
    const resVeryPoor = calculateIndianAQI(250, 50);
    expect(resVeryPoor.aqi).toBe(400);
    expect(resVeryPoor.category).toBe('Very Poor');

    // Extreme smog level PM2.5 = 350 -> Severe capped up to 500
    const resSevere = calculateIndianAQI(350, 500);
    expect(resSevere.category).toBe('Severe');
    expect(resSevere.aqi).toBeGreaterThanOrEqual(401);
  });

  it('correctly calculates WHO 24-hr guideline ratios', () => {
    // 24hr guideline: PM2.5 = 15, PM10 = 45
    const ratio1 = getWHORatio(45, 90);
    expect(ratio1.pm25Ratio).toBe(3.0);
    expect(ratio1.pm10Ratio).toBe(2.0);
    expect(ratio1.pm25Formatted).toBe('3x WHO 24h limit');
    expect(ratio1.pm10Formatted).toBe('2x WHO 24h limit');

    const ratioZero = getWHORatio(0, 0);
    expect(ratioZero.pm25Ratio).toBe(0);
    expect(ratioZero.pm10Ratio).toBe(0);
  });
});
