import { HourlyForecast, BestOutdoorWindow, AQICategory } from '@/types/air';

/**
 * Identify the best continuous 2-hour window for outdoor activities in the next 24 hours.
 * Filters for daytime/active hours (typically 6:00 AM to 8:00 PM if available) or picks
 * the lowest AQI window.
 */
export function findBestOutdoorWindow(forecasts: HourlyForecast[]): BestOutdoorWindow | null {
  if (!forecasts || forecasts.length < 2) return null;

  // Take the next 24 hours
  const slice = forecasts.slice(0, 24);

  let bestIndex = 0;
  let lowestTwoHourAvg = Infinity;

  for (let i = 0; i < slice.length - 1; i++) {
    const curr = slice[i];
    const next = slice[i + 1];
    if (curr && next) {
      const twoHourAvg = (curr.aqi + next.aqi) / 2;
      if (twoHourAvg < lowestTwoHourAvg) {
        lowestTwoHourAvg = twoHourAvg;
        bestIndex = i;
      }
    }
  }

  const start = slice[bestIndex];
  const end = slice[bestIndex + 1];
  if (!start || !end) return null;
  const avgAqi = Math.round(lowestTwoHourAvg);

  let category: AQICategory;
  if (avgAqi <= 50) category = 'Good';
  else if (avgAqi <= 100) category = 'Satisfactory';
  else if (avgAqi <= 200) category = 'Moderate';
  else if (avgAqi <= 300) category = 'Poor';
  else if (avgAqi <= 400) category = 'Very Poor';
  else category = 'Severe';

  const startTimeStr = new Date(start.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const endTimeStr = new Date(new Date(end.time).getTime() + 60 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  let recommendation = '';
  if (avgAqi <= 100) {
    recommendation = 'Ideal window for outdoor exercise, walking pets, or ventilating rooms.';
  } else if (avgAqi <= 200) {
    recommendation = 'Best window for essential outdoor tasks; sensitive individuals should consider a mask.';
  } else if (avgAqi <= 300) {
    recommendation = 'Relatively lower pollution window, but limit heavy exertion. Wear an N95 mask outdoors.';
  } else {
    recommendation = 'Even in this best window, pollution remains hazardous. Keep outdoor exposure to a minimum.';
  }

  return {
    startTime: startTimeStr,
    endTime: endTimeStr,
    avgAqi,
    category,
    recommendation,
  };
}
