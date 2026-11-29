import { HourlyForecast, BestOutdoorWindow, AQICategory } from '@/types/air';

function getAqiCategory(avgAqi: number): AQICategory {
  if (avgAqi <= 50) return 'Good';
  if (avgAqi <= 100) return 'Satisfactory';
  if (avgAqi <= 200) return 'Moderate';
  if (avgAqi <= 300) return 'Poor';
  if (avgAqi <= 400) return 'Very Poor';
  return 'Severe';
}

function getWindowRecommendation(avgAqi: number): string {
  if (avgAqi <= 100) return 'Ideal window for outdoor exercise, walking pets, or ventilating rooms.';
  if (avgAqi <= 200) return 'Best window for essential outdoor tasks; sensitive individuals should consider a mask.';
  if (avgAqi <= 300) return 'Relatively lower pollution window, but limit heavy exertion. Wear an N95 mask outdoors.';
  return 'Even in this best window, pollution remains hazardous. Keep outdoor exposure to a minimum.';
}

function findLowestWindowIndex(slice: HourlyForecast[]): { bestIndex: number; lowestAvg: number } {
  let bestIndex = 0;
  let lowestAvg = Infinity;
  for (let i = 0; i < slice.length - 1; i++) {
    const curr = slice[i];
    const next = slice[i + 1];
    if (curr && next) {
      const avg = (curr.aqi + next.aqi) / 2;
      if (avg < lowestAvg) {
        lowestAvg = avg;
        bestIndex = i;
      }
    }
  }
  return { bestIndex, lowestAvg };
}

/**
 * Identify the best continuous 2-hour window for outdoor activities in the next 24 hours.
 */
export function findBestOutdoorWindow(forecasts: HourlyForecast[]): BestOutdoorWindow | null {
  if (!forecasts || forecasts.length < 2) return null;
  const slice = forecasts.slice(0, 24);
  const { bestIndex, lowestAvg } = findLowestWindowIndex(slice);
  const start = slice[bestIndex];
  const end = slice[bestIndex + 1];
  if (!start || !end) return null;

  const avgAqi = Math.round(lowestAvg);
  const fmt = { hour: '2-digit', minute: '2-digit' } as const;
  return {
    startTime: new Date(start.time).toLocaleTimeString([], fmt),
    endTime: new Date(new Date(end.time).getTime() + 60 * 60 * 1000).toLocaleTimeString([], fmt),
    avgAqi,
    category: getAqiCategory(avgAqi),
    recommendation: getWindowRecommendation(avgAqi),
  };
}
