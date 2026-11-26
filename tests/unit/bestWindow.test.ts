import { describe, it, expect } from 'vitest';
import { findBestOutdoorWindow } from '@/lib/aqi/window';
import { HourlyForecast } from '@/types/air';

describe('Best Outdoor Window Selector', () => {
  it('returns null if fewer than 2 forecast points are present', () => {
    expect(findBestOutdoorWindow([])).toBeNull();
    expect(findBestOutdoorWindow([{ time: new Date().toISOString(), pm25: 50, pm10: 100, aqi: 100, category: 'Satisfactory' }])).toBeNull();
  });

  it('identifies the lowest continuous 2-hour window correctly', () => {
    const baseDate = new Date('2026-11-27T00:00:00.000Z');
    const forecasts: HourlyForecast[] = [
      { time: new Date(baseDate.getTime() + 0 * 3600000).toISOString(), pm25: 180, pm10: 250, aqi: 350, category: 'Very Poor' },
      { time: new Date(baseDate.getTime() + 1 * 3600000).toISOString(), pm25: 170, pm10: 240, aqi: 340, category: 'Very Poor' },
      // Afternoon dip
      { time: new Date(baseDate.getTime() + 2 * 3600000).toISOString(), pm25: 60, pm10: 90, aqi: 120, category: 'Moderate' },
      { time: new Date(baseDate.getTime() + 3 * 3600000).toISOString(), pm25: 55, pm10: 85, aqi: 110, category: 'Moderate' },
      // Evening spike
      { time: new Date(baseDate.getTime() + 4 * 3600000).toISOString(), pm25: 220, pm10: 320, aqi: 380, category: 'Very Poor' },
      { time: new Date(baseDate.getTime() + 5 * 3600000).toISOString(), pm25: 250, pm10: 350, aqi: 410, category: 'Severe' },
    ];

    const best = findBestOutdoorWindow(forecasts);
    expect(best).not.toBeNull();
    expect(best?.avgAqi).toBe(115); // (120 + 110) / 2
    expect(best?.category).toBe('Moderate');
    expect(best?.recommendation).toContain('Best window for essential outdoor tasks');
  });
});
