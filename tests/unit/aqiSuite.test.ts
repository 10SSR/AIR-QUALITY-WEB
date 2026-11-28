import { describe, it, expect } from 'vitest';
import {
  calculateIndianAQI,
  calculatePM25SubIndex,
  calculatePM10SubIndex,
  getAQICategory,
  getDominantPollutant,
  getWHORatio,
} from '@/lib/aqi/calculator';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { AQI_THEME_MAP, getAQITheme } from '@/lib/aqi/theme';
import { DEMO_SNAPSHOTS, MAJOR_CITIES } from '@/lib/aqi/demoData';
import { HourlyForecast } from '@/types/air';

describe('AQI Calculator - Complete CPCB Breakpoint Verification', () => {
  it('correctly calculates sub-indices for PM2.5 across all breakpoints and boundaries', () => {
    // 0-30 -> Good (0-50)
    expect(calculatePM25SubIndex(0)).toBe(0);
    expect(calculatePM25SubIndex(15)).toBe(25);
    expect(calculatePM25SubIndex(30)).toBe(50);

    // 31-60 -> Satisfactory (51-100)
    expect(calculatePM25SubIndex(31)).toBe(51);
    expect(calculatePM25SubIndex(60)).toBe(100);

    // 61-90 -> Moderate (101-200)
    expect(calculatePM25SubIndex(61)).toBe(101);
    expect(calculatePM25SubIndex(75)).toBe(149);
    expect(calculatePM25SubIndex(90)).toBe(200);

    // 91-120 -> Poor (201-300)
    expect(calculatePM25SubIndex(91)).toBe(201);
    expect(calculatePM25SubIndex(120)).toBe(300);

    // 121-250 -> Very Poor (301-400)
    expect(calculatePM25SubIndex(121)).toBe(301);
    expect(calculatePM25SubIndex(250)).toBe(400);

    // 251+ -> Severe (401-500)
    expect(calculatePM25SubIndex(251)).toBe(401);
    expect(calculatePM25SubIndex(500)).toBe(500);
    // Beyond 500 capped at 500
    expect(calculatePM25SubIndex(800)).toBe(500);

    // Negative concentration
    expect(calculatePM25SubIndex(-5)).toBe(0);
  });

  it('correctly calculates sub-indices for PM10 across all breakpoints and boundaries', () => {
    expect(calculatePM10SubIndex(0)).toBe(0);
    expect(calculatePM10SubIndex(50)).toBe(50);
    expect(calculatePM10SubIndex(51)).toBe(51);
    expect(calculatePM10SubIndex(100)).toBe(100);
    expect(calculatePM10SubIndex(101)).toBe(101);
    expect(calculatePM10SubIndex(250)).toBe(200);
    expect(calculatePM10SubIndex(251)).toBe(201);
    expect(calculatePM10SubIndex(350)).toBe(300);
    expect(calculatePM10SubIndex(351)).toBe(301);
    expect(calculatePM10SubIndex(430)).toBe(400);
    expect(calculatePM10SubIndex(431)).toBe(401);
    expect(calculatePM10SubIndex(500)).toBe(441);
    expect(calculatePM10SubIndex(1200)).toBe(500);
    expect(calculatePM10SubIndex(-10)).toBe(0);
  });

  it('computes composite Indian NAQI and dominant pollutant accurately', () => {
    // PM2.5 dominant
    const res1 = calculateIndianAQI(150, 80);
    expect(res1.dominantPollutant).toBe('PM2.5');
    expect(res1.aqi).toBeGreaterThan(300);
    expect(res1.category).toBe('Very Poor');

    // PM10 dominant
    const res2 = calculateIndianAQI(20, 280);
    expect(res2.dominantPollutant).toBe('PM10');
    expect(res2.category).toBe('Poor');

    // Neither dominant / both zero
    const resZero = calculateIndianAQI(0, 0);
    expect(resZero.aqi).toBe(0);
    expect(resZero.category).toBe('Good');
    expect(getDominantPollutant(0, 0)).toBe('PM2.5');
  });

  it('evaluates all AQI category tiers deterministically', () => {
    expect(getAQICategory(30)).toBe('Good');
    expect(getAQICategory(50)).toBe('Good');
    expect(getAQICategory(85)).toBe('Satisfactory');
    expect(getAQICategory(100)).toBe('Satisfactory');
    expect(getAQICategory(150)).toBe('Moderate');
    expect(getAQICategory(200)).toBe('Moderate');
    expect(getAQICategory(250)).toBe('Poor');
    expect(getAQICategory(300)).toBe('Poor');
    expect(getAQICategory(350)).toBe('Very Poor');
    expect(getAQICategory(400)).toBe('Very Poor');
    expect(getAQICategory(450)).toBe('Severe');
    expect(getAQICategory(500)).toBe('Severe');
  });

  it('evaluates WHO guideline ratios strictly against 2021 thresholds', () => {
    const ratio = getWHORatio(45, 90);
    // 45 / 15 = 3x
    expect(ratio.pm25Ratio).toBe(3);
    expect(ratio.pm25Formatted).toBe('3x WHO 24h limit');
    // 90 / 45 = 2x
    expect(ratio.pm10Ratio).toBe(2);
    expect(ratio.pm10Formatted).toBe('2x WHO 24h limit');

    const zeroRatio = getWHORatio(0, 0);
    expect(zeroRatio.pm25Ratio).toBe(0);
    expect(zeroRatio.pm25Formatted).toBe('0x WHO 24h limit');
  });
});

describe('Best Outdoor Window Optimizer', () => {
  it('returns null if hourly forecasts are missing or insufficient', () => {
    expect(findBestOutdoorWindow([])).toBeNull();
    expect(findBestOutdoorWindow([{ time: new Date().toISOString(), pm25: 10, pm10: 20, aqi: 50, category: 'Good' }])).toBeNull();
  });

  it('selects the lowest continuous 2-hour window and formats recommendation', () => {
    const now = new Date();
    const forecasts: HourlyForecast[] = [
      { time: new Date(now.getTime()).toISOString(), pm25: 100, pm10: 200, aqi: 280, category: 'Poor' },
      { time: new Date(now.getTime() + 3600000).toISOString(), pm25: 90, pm10: 180, aqi: 240, category: 'Poor' },
      { time: new Date(now.getTime() + 7200000).toISOString(), pm25: 25, pm10: 50, aqi: 45, category: 'Good' },
      { time: new Date(now.getTime() + 10800000).toISOString(), pm25: 28, pm10: 55, aqi: 48, category: 'Good' },
      { time: new Date(now.getTime() + 14400000).toISOString(), pm25: 120, pm10: 220, aqi: 310, category: 'Very Poor' },
    ];

    const best = findBestOutdoorWindow(forecasts);
    expect(best).not.toBeNull();
    expect(best?.category).toBe('Good');
    expect(best?.avgAqi).toBe(47); // (45 + 48) / 2
    expect(best?.recommendation).toContain('Ideal window');
  });

  it('provides appropriate recommendations for Moderate, Poor, and Hazardous windows', () => {
    const makeWindow = (aqiVal: number) => {
      const now = new Date();
      return findBestOutdoorWindow([
        { time: now.toISOString(), pm25: 50, pm10: 100, aqi: aqiVal, category: 'Moderate' },
        { time: new Date(now.getTime() + 3600000).toISOString(), pm25: 50, pm10: 100, aqi: aqiVal, category: 'Moderate' },
      ]);
    };

    expect(makeWindow(150)?.recommendation).toContain('Best window for essential outdoor tasks');
    expect(makeWindow(250)?.recommendation).toContain('Relatively lower pollution window');
    expect(makeWindow(420)?.recommendation).toContain('hazardous');
  });
});

describe('AQI Theme & Demo Data', () => {
  it('maps theme styles and accessible labels for all 6 categories', () => {
    const goodTheme = getAQITheme('Good');
    expect(goodTheme.hex).toBe('#047857');
    expect(goodTheme.text).toContain('emerald');

    const severeTheme = getAQITheme('Severe');
    expect(severeTheme.bg).toContain('rose');

    const defaultTheme = getAQITheme('Unknown' as any);
    expect(defaultTheme.hex).toBe('#b45309');
  });

  it('validates demo city configurations and demo snapshots', () => {
    expect(MAJOR_CITIES.length).toBe(7);
    const delhi = MAJOR_CITIES.find((c) => c.id === 'delhi');
    expect(delhi).toBeDefined();
    expect(delhi?.lat).toBeCloseTo(28.6139, 2);

    expect(DEMO_SNAPSHOTS['delhi']?.isDemo).toBe(true);
    expect(DEMO_SNAPSHOTS['mumbai']?.category).toBe('Moderate');
    expect(DEMO_SNAPSHOTS['delhi']?.forecastHourly.length).toBe(24);
  });
});
