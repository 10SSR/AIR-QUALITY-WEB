export type AQICategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface HourlyForecast {
  time: string; // ISO 8601
  pm25: number;
  pm10: number;
  aqi: number;
  category: AQICategory;
}

export interface WeatherData {
  temperatureC: number;
  relativeHumidity: number;
  windSpeedKmh: number;
  weatherCode?: number;
}

export interface AirSnapshot {
  location: string;
  lat: number;
  lon: number;
  pm25: number;
  pm10: number;
  aqi: number;
  category: AQICategory;
  dominantPollutant: 'PM2.5' | 'PM10';
  source: string; // e.g. 'OpenAQ (Station XYZ)', 'CPCB (data.gov.in)', 'Open-Meteo'
  stationName: string;
  observedAt: string; // ISO string
  fetchedAt: string;  // ISO string
  forecastHourly: HourlyForecast[];
  weather?: WeatherData;
  isDemo?: boolean;
}

export interface BestOutdoorWindow {
  startTime: string;
  endTime: string;
  avgAqi: number;
  category: AQICategory;
  recommendation: string;
}

export interface CityPreset {
  id: string;
  name: string;
  hindiName: string;
  state: string;
  lat: number;
  lon: number;
}
